-- Temporary private backups produced before downloading a website.
create table if not exists public.deployment_backups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  deployment_id uuid not null references public.web_deployments(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  object_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 240),
  status text not null default 'processing' check (status in ('processing','ready','failed','expired')),
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  checksum text,
  error_message text,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);
create index if not exists deployment_backups_org_created_idx on public.deployment_backups(organization_id,created_at desc);
alter table public.deployment_backups enable row level security;
create policy deployment_backups_read on public.deployment_backups for select to authenticated
using (public.has_organization_permission(organization_id,'view_deployments'));
create policy deployment_backups_insert on public.deployment_backups for insert to authenticated
with check (public.has_organization_permission(organization_id,'manage_deployments') and created_by=auth.uid());
create policy deployment_backups_update on public.deployment_backups for update to authenticated
using (public.has_organization_permission(organization_id,'manage_deployments'))
with check (public.has_organization_permission(organization_id,'manage_deployments'));
create policy deployment_backups_delete on public.deployment_backups for delete to authenticated
using (public.has_organization_permission(organization_id,'manage_deployments'));
grant select,insert,update,delete on public.deployment_backups to authenticated;
grant all on public.deployment_backups to service_role;

insert into storage.buckets (id, name, public, file_size_limit)
values ('deployment-backups','deployment-backups',false,524288000)
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit;

create policy deployment_backups_storage_read on storage.objects for select to authenticated
using (bucket_id='deployment-backups' and public.has_organization_permission((storage.foldername(name))[1]::uuid,'view_deployments'));
create policy deployment_backups_storage_insert on storage.objects for insert to authenticated
with check (bucket_id='deployment-backups' and public.has_organization_permission((storage.foldername(name))[1]::uuid,'manage_deployments'));
create policy deployment_backups_storage_delete on storage.objects for delete to authenticated
using (bucket_id='deployment-backups' and public.has_organization_permission((storage.foldername(name))[1]::uuid,'manage_deployments'));
