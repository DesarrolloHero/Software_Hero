-- Cotizaciones: catálogos, encabezado, líneas, bitácora y reglas que la base hace cumplir.
-- Las llaves de catálogo son texto porque vienen de los CSV históricos (id_cliente, id_ejecutivo, ...).
-- Importación histórica: la sesión activa app.quote_import = 'on' omite solo los bloqueos de estado
-- (costo/proveedor al ejecutar y fecha futura), para conservar las alertas históricas.

-- Catálogos -------------------------------------------------------------------
create table public.quote_clients (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  name text not null check (length(trim(name)) between 1 and 240),
  is_internal boolean not null default false,
  active boolean not null default true,
  primary key (organization_id, id),
  unique (organization_id, name)
);

create table public.quote_executives (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  name text not null check (length(trim(name)) between 1 and 240),
  active boolean not null default true,
  primary key (organization_id, id),
  unique (organization_id, name)
);

create table public.quote_suppliers (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  name text not null check (length(trim(name)) between 1 and 240),
  nit text,
  legal_name text,
  active boolean not null default true,
  primary key (organization_id, id),
  unique (organization_id, name)
);

create table public.quote_categories (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  id text not null check (length(id) between 1 and 40),
  name text not null check (length(trim(name)) between 1 and 120),
  active boolean not null default true,
  primary key (organization_id, id),
  unique (organization_id, name)
);

-- Encabezado ------------------------------------------------------------------
-- ponytail: consecutivo global. Ajustar el START al último código histórico + 1 antes de la primera venta.
create sequence public.quote_code_seq start with 813;

create table public.quotes (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null check (code ~ '^[0-9]{3}-[0-9]{2}$'),
  client_id text not null,
  executive_id text not null,
  client_is_internal boolean not null default false,
  event_name text not null check (length(trim(event_name)) > 0),
  quote_date date not null,
  execution_date date not null,
  status text not null default 'Borrador'
    check (status in ('Borrador', 'Enviada', 'Aprobada', 'Ejecutada', 'Facturada', 'Anulada')),
  invoice_number text,
  cancel_reason text,
  notes text,
  source_row integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, code),
  foreign key (organization_id, client_id) references public.quote_clients(organization_id, id),
  foreign key (organization_id, executive_id) references public.quote_executives(organization_id, id),
  check (status <> 'Facturada' or length(trim(coalesce(invoice_number, ''))) > 0),
  check (status <> 'Anulada' or length(trim(coalesce(cancel_reason, ''))) > 0)
);
create index quotes_status_execution_idx on public.quotes (organization_id, status, execution_date);
create index quotes_client_idx on public.quotes (organization_id, client_id);
create index quotes_executive_idx on public.quotes (organization_id, executive_id);

-- Líneas: los importes son columnas generadas; no admiten valores manuales ----
create table public.quote_lines (
  organization_id uuid not null,
  id text not null check (length(id) between 1 and 40),
  quote_code text not null,
  category_id text,
  supplier_id text,
  description text not null check (length(trim(description)) > 0),
  days numeric(12, 2) not null default 1 check (days >= 0),
  quantity numeric(12, 2) not null default 1 check (quantity >= 0),
  unit_value numeric(16, 2) not null default 0 check (unit_value >= 0),
  unit_cost numeric(16, 2) not null default 0 check (unit_cost >= 0),
  is_courtesy boolean not null default false,
  courtesy_reason text,
  approved_by text,
  source_row integer,
  value_total numeric(18, 2) generated always as (days * quantity * unit_value) stored,
  cost_total numeric(18, 2) generated always as (days * quantity * unit_cost) stored,
  profit numeric(18, 2) generated always as (days * quantity * unit_value - days * quantity * unit_cost) stored,
  margin numeric(10, 6) generated always as (
    case when days * quantity * unit_value > 0
      then (days * quantity * unit_value - days * quantity * unit_cost) / (days * quantity * unit_value)
    end
  ) stored,
  primary key (organization_id, id),
  foreign key (organization_id, quote_code) references public.quotes(organization_id, code),
  foreign key (organization_id, category_id) references public.quote_categories(organization_id, id),
  foreign key (organization_id, supplier_id) references public.quote_suppliers(organization_id, id),
  check (not (is_courtesy or days * quantity * unit_value = 0) or (length(trim(coalesce(courtesy_reason, ''))) > 0 and length(trim(coalesce(approved_by, ''))) > 0))
);
create index quote_lines_quote_idx on public.quote_lines (organization_id, quote_code);
create index quote_lines_supplier_idx on public.quote_lines (organization_id, supplier_id);

-- Bitácora: nada se borra. Cada cambio de campo queda con valor anterior y nuevo ---
create table public.quote_audit (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  quote_code text not null,
  line_id text,
  actor_id uuid default auth.uid(),
  action text not null check (action in ('insert', 'update')),
  field text not null,
  old_value jsonb,
  new_value jsonb,
  occurred_at timestamptz not null default now()
);
create index quote_audit_quote_idx on public.quote_audit (organization_id, quote_code, occurred_at);

-- Funciones y triggers ---------------------------------------------------------
create or replace function public.quote_before_write() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'quotes' then
    if tg_op = 'INSERT' then
      if new.code is null or new.code = '' then
        new.code := lpad(nextval('quote_code_seq')::text, 3, '0') || '-' || to_char(current_date, 'YY');
      end if;
      if new.code !~ '^[0-9]{3}-[0-9]{2}$' then
        raise exception 'El código de cotización debe tener formato NNN-AA';
      end if;
    end if;
    if tg_op = 'UPDATE' and new.code is distinct from old.code then
      raise exception 'El código de cotización no es editable';
    end if;
    if tg_op = 'UPDATE' and old.status = 'Facturada' then
      raise exception 'La cotización % está facturada y no admite cambios', old.code;
    end if;
    if tg_op = 'UPDATE' and old.status = 'Anulada' then
      raise exception 'La cotización % está anulada y no admite cambios', old.code;
    end if;
    select c.is_internal into new.client_is_internal
      from public.quote_clients c where c.organization_id = new.organization_id and c.id = new.client_id;
    if new.status in ('Ejecutada', 'Facturada') and new.execution_date > current_date
       and coalesce(current_setting('app.quote_import', true), '') <> 'on' then
      raise exception 'La fecha de ejecución no puede ser futura';
    end if;
    new.updated_at := now();
    return new;
  end if;

  -- quote_lines
  if exists (select 1 from public.quotes q where q.organization_id = new.organization_id and q.code = new.quote_code and q.status in ('Facturada', 'Anulada')) then
    raise exception 'La cotización % no admite cambios de líneas', new.quote_code;
  end if;
  return new;
end $$;

create trigger quotes_before_write before insert or update on public.quotes
for each row execute function public.quote_before_write();
create trigger quote_lines_before_write before insert or update on public.quote_lines
for each row execute function public.quote_before_write();

create or replace function public.quote_block_delete() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'Las cotizaciones y sus líneas no se borran: anúlelas con motivo';
end $$;
create trigger quotes_no_delete before delete on public.quotes
for each row execute function public.quote_block_delete();
create trigger quote_lines_no_delete before delete on public.quote_lines
for each row execute function public.quote_block_delete();

-- Bloqueos de estado: ejecutar exige costo y proveedor en líneas con valor.
create or replace function public.quote_check_execution() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.status = 'Ejecutada' and old.status is distinct from new.status
     and coalesce(current_setting('app.quote_import', true), '') <> 'on'
     and exists (
       select 1 from public.quote_lines l
        where l.organization_id = new.organization_id and l.quote_code = new.code
          and l.value_total > 0 and (l.cost_total = 0 or l.supplier_id is null)
     ) then
    raise exception 'Para ejecutar la cotización % cada línea con valor debe tener costo y proveedor', new.code;
  end if;
  if new.status = 'Facturada' and old.status is distinct from new.status then
    -- Facturar exige que la ejecución ya haya ocurrido.
    if new.execution_date > current_date then
      raise exception 'La fecha de ejecución no puede ser futura';
    end if;
  end if;
  return new;
end $$;
create trigger quotes_check_execution after update of status on public.quotes
for each row execute function public.quote_check_execution();

-- Bitácora: una fila por campo cambiado.
create or replace function public.quote_write_audit() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  n jsonb := to_jsonb(new);
  k text;
  code text := coalesce(n->>'quote_code', n->>'code');
  line text := case when tg_table_name = 'quote_lines' then n->>'id' end;
begin
  for k in select jsonb_object_keys(n) loop
    if k in ('updated_at', 'created_at', 'value_total', 'cost_total', 'profit', 'margin') then continue; end if;
    if (o->k) is distinct from (n->k) then
      insert into public.quote_audit(organization_id, quote_code, line_id, action, field, old_value, new_value)
      values (new.organization_id, code, line, lower(tg_op), k, o->k, n->k);
    end if;
  end loop;
  return null;
end $$;
create trigger quotes_audit after insert or update on public.quotes
for each row execute function public.quote_write_audit();
create trigger quote_lines_audit after insert or update on public.quote_lines
for each row execute function public.quote_write_audit();

create or replace function public.quote_block_audit_change() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'La bitácora de cotizaciones es de solo lectura';
end $$;
create trigger quote_audit_readonly before update or delete on public.quote_audit
for each row execute function public.quote_block_audit_change();

-- Totales por cotización (solo lectura). ----------------------------------------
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

-- Acceso: denegado por defecto. Las políticas por rol se definen con la matriz de permisos aprobada.
alter table public.quote_clients enable row level security;
alter table public.quote_executives enable row level security;
alter table public.quote_suppliers enable row level security;
alter table public.quote_categories enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_lines enable row level security;
alter table public.quote_audit enable row level security;
revoke all on table public.quote_clients, public.quote_executives, public.quote_suppliers, public.quote_categories,
  public.quotes, public.quote_lines, public.quote_audit, public.quote_summary from anon, authenticated;
grant all on table public.quote_clients, public.quote_executives, public.quote_suppliers, public.quote_categories,
  public.quotes, public.quote_lines, public.quote_audit, public.quote_summary to service_role;
grant usage, select on sequence public.quote_code_seq to service_role;
