-- Totales de origen: el Excel histórico manda sus propios VALOR TOTAL y COSTO TOTAL.
-- Regla: si la línea tiene total de origen, ese total es el importe; si no, se usa días × cantidad × unitario.
-- Las líneas creadas en la aplicación no tienen total de origen y siguen con la fórmula.
-- Los totales generados ya no pueden derivar de la fórmula sola, porque pierden lo que dice el archivo.

drop view if exists public.quote_summary;

alter table public.quote_lines add column if not exists source_value_total numeric(18, 2);
alter table public.quote_lines add column if not exists source_cost_total numeric(18, 2);

alter table public.quote_lines drop column value_total;
alter table public.quote_lines drop column cost_total;
alter table public.quote_lines drop column profit;
alter table public.quote_lines drop column margin;

alter table public.quote_lines add column value_total numeric(18, 2) generated always as (
  coalesce(source_value_total, days * quantity * unit_value)
) stored;
alter table public.quote_lines add column cost_total numeric(18, 2) generated always as (
  coalesce(source_cost_total, days * quantity * unit_cost)
) stored;
alter table public.quote_lines add column profit numeric(18, 2) generated always as (
  coalesce(source_value_total, days * quantity * unit_value)
  - coalesce(source_cost_total, days * quantity * unit_cost)
) stored;
alter table public.quote_lines add column margin numeric(10, 6) generated always as (
  case when coalesce(source_value_total, days * quantity * unit_value) > 0
    then (coalesce(source_value_total, days * quantity * unit_value)
          - coalesce(source_cost_total, days * quantity * unit_cost))
         / coalesce(source_value_total, days * quantity * unit_value)
  end
) stored;

-- La regla de cortesía usa el mismo total efectivo que los importes: total de origen si existe, si no la fórmula.
alter table public.quote_lines drop constraint if exists quote_lines_check;
alter table public.quote_lines add constraint quote_lines_check check (
  not (is_courtesy or coalesce(source_value_total, days * quantity * unit_value) = 0)
  or (length(trim(coalesce(courtesy_reason, ''))) > 0 and length(trim(coalesce(approved_by, ''))) > 0)
);

create view public.quote_summary with (security_invoker = true) as
select
  q.organization_id,
  q.code,
  count(l.id) as num_lineas,
  coalesce(sum(l.value_total), 0) as venta_total,
  coalesce(sum(l.cost_total), 0) as costo_total,
  coalesce(sum(l.profit), 0) as utilidad,
  case when coalesce(sum(l.value_total), 0) > 0
    then sum(l.profit) / sum(l.value_total) end as margen,
  case when coalesce(sum(l.value_total), 0) > 0
    then coalesce(sum(l.value_total) filter (where l.cost_total > 0), 0) / sum(l.value_total) end as pct_venta_con_costo
from public.quotes q
left join public.quote_lines l on l.organization_id = q.organization_id and l.quote_code = q.code
group by q.organization_id, q.code;
grant select on public.quote_summary to authenticated;
grant all on public.quote_summary to service_role;

-- Carga histórica nueva: incluye los totales de origen en cada línea.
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

-- Corrección de la carga ya existente: escribe los totales de origen y la marca de cortesía en líneas que ya están.
-- No crea ni borra cotizaciones. Cada cambio queda en la bitácora. Solo service_role.
create or replace function public.quote_apply_source_totals(payload jsonb) returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  org uuid := (payload->>'organization_id')::uuid;
  q jsonb; ln jsonb; n_updated integer := 0; n_missing integer := 0; n_rows integer;
begin
  for q in select * from jsonb_array_elements(payload->'quotes') loop
    for ln in select * from jsonb_array_elements(q->'lines') loop
      update public.quote_lines
         set source_value_total = nullif(ln->>'source_value_total', '')::numeric,
             source_cost_total = nullif(ln->>'source_cost_total', '')::numeric,
             is_courtesy = coalesce((ln->>'is_courtesy')::boolean, false),
             courtesy_reason = nullif(ln->>'courtesy_reason', ''),
             approved_by = nullif(ln->>'approved_by', '')
       where organization_id = org and id = ln->>'id' and quote_code = q->>'code';
      get diagnostics n_rows = row_count;
      if n_rows = 1 then n_updated := n_updated + 1; else n_missing := n_missing + 1; end if;
    end loop;
  end loop;
  return jsonb_build_object('lines_updated', n_updated, 'lines_not_found', n_missing);
end $$;
revoke all on function public.quote_apply_source_totals(jsonb) from public, anon, authenticated;
grant execute on function public.quote_apply_source_totals(jsonb) to service_role;
