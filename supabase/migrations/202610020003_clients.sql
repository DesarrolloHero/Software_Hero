-- Organization-scoped client directory imported from Agencia Hero's workbook.
alter table public.role_permissions
  drop constraint if exists role_permissions_permission_check;

alter table public.role_permissions
  add constraint role_permissions_permission_check check (
    permission in (
      'view_dashboard', 'view_assets', 'edit_assets', 'delete_assets',
      'manage_users', 'view_audit', 'view_personnel', 'manage_personnel',
      'view_personnel_sensitive', 'view_providers', 'manage_providers',
      'view_clients', 'manage_clients',
      'create_requests', 'manage_requests', 'assign_requests', 'view_all_requests',
      'view_calendar', 'view_tasks', 'update_own_tasks',
      'view_notifications', 'manage_work'
    )
  );

insert into public.role_permissions (role, permission) values
  ('owner', 'view_clients'),
  ('owner', 'manage_clients'),
  ('operator', 'view_clients'),
  ('operator', 'manage_clients')
on conflict do nothing;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  source_row integer,
  classification_one text check (classification_one is null or char_length(classification_one) <= 160),
  classification_two text check (classification_two is null or char_length(classification_two) <= 160),
  name text not null check (char_length(name) between 1 and 240),
  identification text check (identification is null or char_length(identification) <= 120),
  address text check (address is null or char_length(address) <= 300),
  phones text check (phones is null or char_length(phones) <= 160),
  city text check (city is null or char_length(city) <= 160),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name, identification)
);

create index if not exists clients_organization_status_name_idx
  on public.clients (organization_id, status, name);

alter table public.clients enable row level security;

drop policy if exists "read organization clients" on public.clients;
create policy "read organization clients" on public.clients
for select to authenticated
using (public.has_organization_permission(organization_id, 'view_clients'));

drop policy if exists "insert organization clients" on public.clients;
create policy "insert organization clients" on public.clients
for insert to authenticated
with check (public.has_organization_permission(organization_id, 'manage_clients'));

drop policy if exists "update organization clients" on public.clients;
create policy "update organization clients" on public.clients
for update to authenticated
using (public.has_organization_permission(organization_id, 'manage_clients'))
with check (public.has_organization_permission(organization_id, 'manage_clients'));

drop policy if exists "delete organization clients" on public.clients;
create policy "delete organization clients" on public.clients
for delete to authenticated
using (public.has_organization_permission(organization_id, 'manage_clients'));

grant select on public.clients to authenticated;
grant insert (organization_id, source_row, classification_one, classification_two, name, identification, address, phones, city, status)
  on public.clients to authenticated;
grant update (classification_one, classification_two, name, identification, address, phones, city, status, updated_at)
  on public.clients to authenticated;
grant delete on public.clients to authenticated;
grant all on public.clients to service_role;
