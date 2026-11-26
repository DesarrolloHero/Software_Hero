-- Safe, permission-checked import endpoint for Excel uploads from the Cotizaciones screen.
create or replace function public.quote_import_manual(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  org uuid := (payload->>'organization_id')::uuid;
  file_name_value text := trim(coalesce(payload->>'file_name', ''));
  file_hash_value text := coalesce(payload->>'file_hash', '');
  q jsonb;
  ln jsonb;
  catalog_row jsonb;
  quote_status text;
  n_quotes integer := 0;
  n_lines integer := 0;
  n_skipped integer := 0;
  n_rejected integer := greatest(0, coalesce((payload->>'rejected_count')::integer, 0));
  input_line_count integer := 0;
  prior_import public.quote_imports%rowtype;
begin
  if org is null or not public.has_organization_permission(org, 'manage_quotes') then
    raise exception 'QUOTE_IMPORT_FORBIDDEN' using errcode = '42501';
  end if;
  if file_name_value = '' or length(file_name_value) > 240 or file_hash_value !~ '^[0-9a-f]{64}$' then
    raise exception 'QUOTE_IMPORT_METADATA_INVALID' using errcode = '22023';
  end if;
  if octet_length(payload::text) > 16777216 then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  if jsonb_typeof(payload->'quotes') is distinct from 'array' then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  if jsonb_array_length(payload->'quotes') > 1000 then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  if jsonb_array_length(payload->'quotes') = 0 then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(payload->'catalogs'->'clients', '[]'::jsonb)) is distinct from 'array'
     or jsonb_typeof(coalesce(payload->'catalogs'->'executives', '[]'::jsonb)) is distinct from 'array'
     or jsonb_typeof(coalesce(payload->'catalogs'->'suppliers', '[]'::jsonb)) is distinct from 'array'
     or jsonb_typeof(coalesce(payload->'catalogs'->'categories', '[]'::jsonb)) is distinct from 'array' then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(payload->'quotes') as quote_item(item)
    where jsonb_typeof(quote_item.item->'lines') is distinct from 'array'
  ) then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(payload->'quotes') as quote_item(item)
    where jsonb_array_length(quote_item.item->'lines') = 0
  ) then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;
  select coalesce(sum(jsonb_array_length(quote_item.item->'lines')), 0)::integer
    into input_line_count
    from jsonb_array_elements(payload->'quotes') as quote_item(item);
  if input_line_count > 10000 then
    raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023';
  end if;

  select * into prior_import from public.quote_imports
  where organization_id = org and file_hash = file_hash_value and source = 'manual_file'
  order by created_at desc limit 1;
  if found then
    return jsonb_build_object(
      'quotes', prior_import.quotes_created,
      'lines', prior_import.lines_created,
      'skipped_existing', prior_import.quotes_skipped,
      'rejected', prior_import.rejected_count,
      'already_imported', true
    );
  end if;

  perform set_config('app.quote_import', 'on', true);

  for catalog_row in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'clients', '[]'::jsonb)) loop
    insert into public.quote_clients(organization_id, id, name, is_internal)
    values (org, catalog_row->>'id', catalog_row->>'name', coalesce((catalog_row->>'is_internal')::boolean, false))
    on conflict do nothing;
  end loop;
  for catalog_row in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'executives', '[]'::jsonb)) loop
    insert into public.quote_executives(organization_id, id, name)
    values (org, catalog_row->>'id', catalog_row->>'name')
    on conflict do nothing;
  end loop;
  for catalog_row in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'suppliers', '[]'::jsonb)) loop
    insert into public.quote_suppliers(organization_id, id, name)
    values (org, catalog_row->>'id', catalog_row->>'name')
    on conflict do nothing;
  end loop;
  for catalog_row in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'categories', '[]'::jsonb)) loop
    insert into public.quote_categories(organization_id, id, name)
    values (org, catalog_row->>'id', catalog_row->>'name')
    on conflict do nothing;
  end loop;

  for q in select * from jsonb_array_elements(payload->'quotes') loop
    if exists(select 1 from public.quotes existing where existing.organization_id = org and existing.code = q->>'code') then
      n_skipped := n_skipped + 1;
      continue;
    end if;
    quote_status := coalesce(nullif(q->>'status', ''), 'Ejecutada');
    if quote_status not in ('Borrador', 'Enviada', 'Aprobada', 'Ejecutada', 'Facturada', 'Anulada') then
      raise exception 'QUOTE_IMPORT_STATUS_INVALID' using errcode = '22023';
    end if;
    insert into public.quotes(
      organization_id, code, client_id, executive_id, event_name, quote_date, execution_date,
      status, invoice_number, cancel_reason, notes, source_row
    ) values (
      org, q->>'code', q->>'client_id', q->>'executive_id', q->>'event_name',
      (q->>'quote_date')::date, (q->>'execution_date')::date, quote_status,
      nullif(q->>'invoice_number', ''), nullif(q->>'cancel_reason', ''),
      nullif(q->>'notes', ''), (q->>'source_row')::integer
    );
    n_quotes := n_quotes + 1;

    for ln in select * from jsonb_array_elements(coalesce(q->'lines', '[]'::jsonb)) loop
      n_lines := n_lines + 1;
      if n_lines > 10000 then raise exception 'QUOTE_IMPORT_LIMIT_EXCEEDED' using errcode = '22023'; end if;
      insert into public.quote_lines(
        organization_id, id, quote_code, category_id, supplier_id, description, days, quantity,
        unit_value, unit_cost, is_courtesy, courtesy_reason, approved_by, source_row
      ) values (
        org, ln->>'id', q->>'code', nullif(ln->>'category_id', ''), nullif(ln->>'supplier_id', ''),
        ln->>'description', (ln->>'days')::numeric, (ln->>'quantity')::numeric,
        (ln->>'unit_value')::numeric, (ln->>'unit_cost')::numeric,
        coalesce((ln->>'is_courtesy')::boolean, false), nullif(ln->>'courtesy_reason', ''),
        nullif(ln->>'approved_by', ''), (ln->>'source_row')::integer
      );
    end loop;
  end loop;

  n_skipped := n_skipped + greatest(0, coalesce((payload->>'skipped_existing')::integer, 0));
  insert into public.quote_imports(
    organization_id, file_name, file_hash, source, quotes_created, lines_created, quotes_skipped, rejected_count
  ) values (
    org, file_name_value, file_hash_value, 'manual_file', n_quotes, n_lines, n_skipped, n_rejected
  );
  return jsonb_build_object(
    'quotes', n_quotes,
    'lines', n_lines,
    'skipped_existing', n_skipped,
    'rejected', n_rejected,
    'already_imported', false
  );
end;
$$;

revoke all on function public.quote_import_manual(jsonb) from public, anon;
grant execute on function public.quote_import_manual(jsonb) to authenticated;
