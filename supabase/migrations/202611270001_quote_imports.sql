-- Registro de importaciones de cotizaciones y carga idempotente del histórico.
-- Guarda solo conteos y hash del archivo; nunca los datos de clientes.

create table public.quote_imports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  file_name text not null check (length(trim(file_name)) > 0),
  file_hash text not null check (file_hash ~ '^[0-9a-f]{64}$'),
  source text not null default 'historical' check (source in ('historical', 'manual_file')),
  quotes_created integer not null default 0 check (quotes_created >= 0),
  lines_created integer not null default 0 check (lines_created >= 0),
  quotes_skipped integer not null default 0 check (quotes_skipped >= 0),
  rejected_count integer not null default 0 check (rejected_count >= 0),
  created_at timestamptz not null default now()
);
create index quote_imports_hash_idx on public.quote_imports (organization_id, file_hash);
alter table public.quote_imports enable row level security;
revoke all on table public.quote_imports from anon, authenticated;
grant all on table public.quote_imports to service_role;
create policy quote_imports_read on public.quote_imports for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
grant select on table public.quote_imports to authenticated;

-- Reimportar: las cotizaciones cuyo código ya existe se omiten y se cuentan; no se sobrescriben.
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
    insert into public.quotes(organization_id, code, client_id, executive_id, event_name, quote_date, execution_date, status, invoice_number, notes, source_row)
    values (org, q->>'code', q->>'client_id', q->>'executive_id', q->>'event_name', (q->>'quote_date')::date, (q->>'execution_date')::date,
            'Ejecutada', nullif(q->>'invoice_number', ''), nullif(q->>'notes', ''), (q->>'source_row')::integer);
    n_quotes := n_quotes + 1;
    for ln in select * from jsonb_array_elements(q->'lines') loop
      insert into public.quote_lines(organization_id, id, quote_code, category_id, supplier_id, description, days, quantity,
                                     unit_value, unit_cost, is_courtesy, courtesy_reason, approved_by, source_row)
      values (org, ln->>'id', q->>'code', nullif(ln->>'category_id', ''), nullif(ln->>'supplier_id', ''), ln->>'description',
              (ln->>'days')::numeric, (ln->>'quantity')::numeric, (ln->>'unit_value')::numeric, (ln->>'unit_cost')::numeric,
              coalesce((ln->>'is_courtesy')::boolean, false), nullif(ln->>'courtesy_reason', ''), nullif(ln->>'approved_by', ''),
              (ln->>'source_row')::integer);
      n_lines := n_lines + 1;
    end loop;
  end loop;
  return jsonb_build_object('quotes', n_quotes, 'lines', n_lines, 'skipped_existing', n_skipped);
end $$;
revoke all on function public.quote_import_historical(jsonb) from public, anon, authenticated;
grant execute on function public.quote_import_historical(jsonb) to service_role;
