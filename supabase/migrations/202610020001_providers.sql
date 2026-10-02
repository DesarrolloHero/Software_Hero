-- Organization-scoped provider directory and dedicated permissions.
alter table public.role_permissions
  drop constraint if exists role_permissions_permission_check;

alter table public.role_permissions
  add constraint role_permissions_permission_check check (
    permission in (
      'view_dashboard', 'view_assets', 'edit_assets', 'delete_assets',
      'manage_users', 'view_audit', 'view_personnel', 'manage_personnel',
      'view_personnel_sensitive', 'view_providers', 'manage_providers'
    )
  );

insert into public.role_permissions (role, permission) values
  ('owner', 'view_providers'),
  ('owner', 'manage_providers'),
  ('operator', 'view_providers')
on conflict do nothing;

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  source_row integer,
  name text not null check (char_length(name) between 1 and 240),
  contact text check (contact is null or char_length(contact) <= 240),
  is_formal boolean,
  service text not null check (char_length(service) between 1 and 240),
  account_manager text check (account_manager is null or char_length(account_manager) <= 200),
  notes text check (notes is null or char_length(notes) <= 2000),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

create index if not exists providers_organization_status_name_idx
  on public.providers (organization_id, status, name);

alter table public.providers enable row level security;

drop policy if exists "read organization providers" on public.providers;
create policy "read organization providers" on public.providers
for select to authenticated
using (public.has_organization_permission(organization_id, 'view_providers'));

drop policy if exists "insert organization providers" on public.providers;
create policy "insert organization providers" on public.providers
for insert to authenticated
with check (public.has_organization_permission(organization_id, 'manage_providers'));

drop policy if exists "update organization providers" on public.providers;
create policy "update organization providers" on public.providers
for update to authenticated
using (public.has_organization_permission(organization_id, 'manage_providers'))
with check (public.has_organization_permission(organization_id, 'manage_providers'));

drop policy if exists "delete organization providers" on public.providers;
create policy "delete organization providers" on public.providers
for delete to authenticated
using (public.has_organization_permission(organization_id, 'manage_providers'));

grant select on public.providers to authenticated;
grant insert (organization_id, source_row, name, contact, is_formal, service, account_manager, notes, status)
  on public.providers to authenticated;
grant update (name, contact, is_formal, service, account_manager, notes, status, updated_at)
  on public.providers to authenticated;
grant delete on public.providers to authenticated;
grant all on public.providers to service_role;
