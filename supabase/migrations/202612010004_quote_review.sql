-- Revisión de cotizaciones: marca independiente del estado comercial.
-- Una cotización en revisión sigue su estado normal; queda pendiente hasta que alguien la revise.
-- Facturadas y anuladas no se pueden enviar a revisión (siguen bloqueadas por quote_before_write).

alter table public.quotes add column if not exists review boolean not null default false;
alter table public.quotes add column if not exists review_reason text;
alter table public.quotes add column if not exists review_at timestamptz;
alter table public.quotes add column if not exists review_by uuid;

alter table public.quotes drop constraint if exists quotes_review_reason_check;
alter table public.quotes add constraint quotes_review_reason_check check (
  not review or length(trim(coalesce(review_reason, ''))) > 0
);

create index if not exists quotes_review_idx on public.quotes (organization_id) where review;

-- Enviar a revisión o quitar de revisión. Exige permiso manage_quotes y motivo al enviar.
create or replace function public.quote_set_review(org uuid, code_in text, on_flag boolean, reason text) returns text
language plpgsql set search_path = public, pg_temp as $$
begin
  if not public.has_organization_permission(org, 'manage_quotes') then
    raise exception 'PERMISSION_DENIED: se requiere manage_quotes' using errcode = '42501';
  end if;
  if on_flag and length(trim(coalesce(reason, ''))) < 3 then
    raise exception 'Escribe el motivo de la revisión';
  end if;
  update public.quotes
     set review = on_flag,
         review_reason = case when on_flag then trim(reason) else null end,
         review_at = case when on_flag then now() else null end,
         review_by = case when on_flag then auth.uid() else null end
   where organization_id = org and code = code_in;
  if not found then
    raise exception 'La cotización % no existe', code_in;
  end if;
  return code_in;
end $$;
revoke all on function public.quote_set_review(uuid, text, boolean, text) from public, anon;
grant execute on function public.quote_set_review(uuid, text, boolean, text) to authenticated;

-- Carga histórica: incluye la marca de revisión que trae el normalizador.
create or replace function public.quote_import_historical(payload jsonb) returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  org uuid := (payload->>'organization_id')::uuid;
  q jsonb; ln jsonb;
  n_quotes integer := 0; n_lines integer := 0; n_skipped integer := 0;
begin
  perform set_config('app.quote_import', 'on', true);

  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'clients', '[]'::jsonb)) loop
    insert into public.quote_clients(organization_id, id, name, is_internal) values (org, ln->>'id', ln->>'name', coalesce((ln->>'is_internal')::boolean, false))
    on conflict (organization_id, id) do update set name = excluded.name, is_internal = excluded.is_internal;
  end loop;
  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'executives', '[]'::jsonb)) loop
    insert into public.quote_executives(organization_id, id, name) values (org, ln->>'id', ln->>'name')
    on conflict (organization_id, id) do update set name = excluded.name;
  end loop;
  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'suppliers', '[]'::jsonb)) loop
    insert into public.quote_suppliers(organization_id, id, name) values (org, ln->>'id', ln->>'name')
    on conflict (organization_id, id) do update set name = excluded.name;
  end loop;
  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'categories', '[]'::jsonb)) loop
    insert into public.quote_categories(organization_id, id, name) values (org, ln->>'id', ln->>'name')
    on conflict (organization_id, id) do update set name = excluded.name;
  end loop;

  for q in select * from jsonb_array_elements(payload->'quotes') loop
    if exists (select 1 from public.quotes e where e.organization_id = org and e.code = q->>'code') then
      n_skipped := n_skipped + 1;
      continue;
    end if;
    insert into public.quotes(organization_id, code, client_id, executive_id, event_name, quote_date, execution_date, status, invoice_number, notes, source_row,
                              review, review_reason, review_at)
    values (org, q->>'code', q->>'client_id', nullif(q->>'executive_id', ''), q->>'event_name', (q->>'quote_date')::date, (q->>'execution_date')::date,
            'Ejecutada', nullif(q->>'invoice_number', ''), nullif(q->>'notes', ''), (q->>'source_row')::integer,
            coalesce((q->>'review')::boolean, false), nullif(q->>'review_reason', ''),
            case when coalesce((q->>'review')::boolean, false) then now() end);
    n_quotes := n_quotes + 1;
    for ln in select * from jsonb_array_elements(q->'lines') loop
      insert into public.quote_lines(organization_id, id, quote_code, category_id, supplier_id, description, days, quantity,
                                     unit_value, unit_cost, is_courtesy, courtesy_reason, approved_by, source_row,
                                     source_value_total, source_cost_total)
      values (org, ln->>'id', q->>'code', nullif(ln->>'category_id', ''), nullif(ln->>'supplier_id', ''), ln->>'description',
              (ln->>'days')::numeric, (ln->>'quantity')::numeric, (ln->>'unit_value')::numeric, (ln->>'unit_cost')::numeric,
              coalesce((ln->>'is_courtesy')::boolean, false), nullif(ln->>'courtesy_reason', ''), nullif(ln->>'approved_by', ''),
              (ln->>'source_row')::integer,
              nullif(ln->>'source_value_total', '')::numeric, nullif(ln->>'source_cost_total', '')::numeric);
      n_lines := n_lines + 1;
    end loop;
  end loop;
  return jsonb_build_object('quotes', n_quotes, 'lines', n_lines, 'skipped_existing', n_skipped);
end $$;
revoke all on function public.quote_import_historical(jsonb) from public, anon, authenticated;
grant execute on function public.quote_import_historical(jsonb) to service_role;
