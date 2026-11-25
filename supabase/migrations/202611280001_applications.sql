-- Catálogo de aplicaciones por organización. Guarda metadatos; nunca secretos ni credenciales.
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 3000),
  application_type text not null default 'other'
    check (application_type in ('web', 'saas', 'mobile', 'internal_tool', 'other')),
  url text check (url is null or char_length(url) <= 1000),
  status text not null default 'unknown'
    check (status in ('healthy', 'degraded', 'offline', 'maintenance', 'unknown')),
  status_note text not null default '' check (char_length(status_note) <= 1000),
  status_checked_at timestamptz,
  environment text not null default 'unknown'
    check (environment in ('development', 'staging', 'production', 'unknown')),
  owner text not null default 'Sin asignar' check (char_length(trim(owner)) between 1 and 160),
  repository_url text check (repository_url is null or char_length(repository_url) <= 1000),
  hosting_provider text not null default '' check (char_length(hosting_provider) <= 160),
  server_name text not null default '' check (char_length(server_name) <= 160),
  domains text[] not null default '{}',
  database_refs text[] not null default '{}',
  integration_refs text[] not null default '{}',
  last_deployed_at date,
  documentation_url text check (documentation_url is null or char_length(documentation_url) <= 1000),
  last_reviewed_at date,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index applications_org_name_unique on public.applications(organization_id, lower(name));
create index applications_org_status_idx on public.applications(organization_id, status, name);
create index applications_org_environment_idx on public.applications(organization_id, environment);

alter table public.applications enable row level security;
create policy applications_read on public.applications for select to authenticated
  using (public.has_organization_permission(organization_id, 'view_assets'));
create policy applications_create on public.applications for insert to authenticated
  with check (public.has_organization_permission(organization_id, 'edit_assets'));
create policy applications_update on public.applications for update to authenticated
  using (public.has_organization_permission(organization_id, 'edit_assets'))
  with check (public.has_organization_permission(organization_id, 'edit_assets'));
create policy applications_delete on public.applications for delete to authenticated
  using (public.has_organization_permission(organization_id, 'delete_assets'));

revoke all on public.applications from anon, authenticated;
grant select, insert, update, delete on public.applications to authenticated;
grant all on public.applications to service_role;
