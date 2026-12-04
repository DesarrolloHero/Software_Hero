-- SOLO LECTURA. Una fila por línea de cotización. Exportar el resultado completo a CSV.
select
  q.code,
  q.client_id,
  c.name as client_name,
  q.executive_id,
  e.name as executive_name,
  q.quote_date::text as quote_date,
  q.execution_date::text as execution_date,
  q.status,
  q.source_row as quote_source_row,
  l.id as line_id,
  l.source_row as line_source_row,
  s.name as supplier_name,
  cat.name as category_name,
  l.description,
  l.days,
  l.quantity,
  l.unit_value,
  l.unit_cost,
  l.value_total,
  l.cost_total,
  l.profit,
  l.is_courtesy
from public.quotes q
left join public.quote_lines l
  on l.organization_id = q.organization_id and l.quote_code = q.code
left join public.quote_clients c
  on c.organization_id = q.organization_id and c.id = q.client_id
left join public.quote_executives e
  on e.organization_id = q.organization_id and e.id = q.executive_id
left join public.quote_suppliers s
  on s.organization_id = l.organization_id and s.id = l.supplier_id
left join public.quote_categories cat
  on cat.organization_id = l.organization_id and cat.id = l.category_id
where q.organization_id = '00000000-0000-4000-8000-000000000001'
order by q.code, l.source_row;
