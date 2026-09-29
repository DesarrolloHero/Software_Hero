-- Personnel is organization-scoped business data. It is intentionally kept
-- separate from auth identities in public.profiles.

alter table public.role_permissions
  drop constraint if exists role_permissions_permission_check;

alter table public.role_permissions
  add constraint role_permissions_permission_check check (
    permission in (
      'view_dashboard', 'view_assets', 'edit_assets', 'delete_assets',
      'manage_users', 'view_audit', 'view_personnel', 'manage_personnel',
      'view_personnel_sensitive'
    )
  );

insert into public.organizations (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Agencia Hero'),
  ('00000000-0000-4000-8000-000000000010', 'Nimbo')
on conflict (id) do update set name = excluded.name;

insert into public.role_permissions (role, permission) values
  ('owner', 'view_personnel'),
  ('owner', 'manage_personnel'),
  ('owner', 'view_personnel_sensitive'),
  ('operator', 'view_personnel')
on conflict do nothing;

create table if not exists public.personnel_employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  source_row integer not null check (source_row > 0),
  employee_number text not null,
  full_name text not null check (char_length(full_name) between 1 and 200),
  document_number text not null,
  blood_type text,
  clothing_size text,
  job_title text not null,
  base_salary numeric(14, 2) not null check (base_salary >= 0),
  transport_allowance numeric(14, 2) not null default 0 check (transport_allowance >= 0),
  total_compensation numeric(14, 2) not null check (total_compensation >= 0),
  contract_type text not null,
  hire_date date not null,
  birth_date date,
  home_address text not null,
  phone text not null,
  work_email text not null,
  health_provider text not null,
  occupational_risk_provider text not null,
  compensation_fund text not null,
  pension_fund text not null,
  severance_fund text not null,
  termination_date date,
  employment_status text not null default 'active' check (employment_status in ('active', 'inactive')),
  imported_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, document_number),
  unique (organization_id, work_email)
);

create index if not exists personnel_employees_organization_idx
  on public.personnel_employees (organization_id, employment_status, full_name);

create table if not exists public.personnel_medical_exams (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.personnel_employees(id) on delete cascade,
  exam_type text not null check (exam_type in ('entry', 'periodic_1', 'periodic_2', 'exit')),
  exam_date date not null,
  unique (employee_id, exam_type)
);

create table if not exists public.personnel_uniform_deliveries (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.personnel_employees(id) on delete cascade,
  delivery_year integer not null check (delivery_year between 2000 and 2100),
  delivery_number integer not null check (delivery_number between 1 and 3),
  delivered_on date not null,
  unique (employee_id, delivery_year, delivery_number)
);

alter table public.personnel_employees enable row level security;
alter table public.personnel_medical_exams enable row level security;
alter table public.personnel_uniform_deliveries enable row level security;

create or replace function public.has_organization_permission(
  target_organization_id uuid,
  required_permission text
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from memberships m
    join profiles p on p.id = m.user_id
    join role_permissions rp on rp.role = m.role
    where m.user_id = (select auth.uid())
      and m.organization_id = target_organization_id
      and m.status = 'active'
      and p.status = 'active'
      and rp.permission = required_permission
      and coalesce((select auth.jwt()->>'aal'), 'aal1') = 'aal2'
  );
$$;

revoke all on function public.has_organization_permission(uuid, text) from public;
grant execute on function public.has_organization_permission(uuid, text) to authenticated;

create policy "read permitted personnel" on public.personnel_employees
for select to authenticated
using (public.has_organization_permission(organization_id, 'view_personnel'));

-- Direct authenticated reads expose only the non-sensitive directory fields.
revoke all on table public.personnel_employees from anon, authenticated;
grant select (
  id, organization_id, employee_number, full_name, clothing_size, job_title,
  contract_type, hire_date, work_email, employment_status, updated_at
) on public.personnel_employees to authenticated;

revoke all on table public.personnel_medical_exams from anon, authenticated;
revoke all on table public.personnel_uniform_deliveries from anon, authenticated;

grant all on table public.personnel_employees to service_role;
grant all on table public.personnel_medical_exams to service_role;
grant all on table public.personnel_uniform_deliveries to service_role;

create or replace function public.get_sensitive_personnel(target_organization_id uuid)
returns setof public.personnel_employees
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not public.has_organization_permission(
    target_organization_id,
    'view_personnel_sensitive'
  ) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  return query
  select pe.*
  from public.personnel_employees pe
  where pe.organization_id = target_organization_id
  order by pe.full_name;
end;
$$;

revoke all on function public.get_sensitive_personnel(uuid) from public;
grant execute on function public.get_sensitive_personnel(uuid) to authenticated;
