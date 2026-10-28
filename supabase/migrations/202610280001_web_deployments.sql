-- Organization-scoped inventory for websites and domains.
alter table public.role_permissions drop constraint if exists role_permissions_permission_check;
alter table public.role_permissions add constraint role_permissions_permission_check check (permission in (
 'view_dashboard','view_assets','edit_assets','delete_assets','manage_users','view_audit',
 'view_personnel','manage_personnel','view_personnel_sensitive','view_providers','manage_providers',
 'view_clients','manage_clients','create_requests','manage_requests','assign_requests','view_all_requests',
 'view_calendar','view_tasks','update_own_tasks','view_notifications','manage_work',
 'view_deployments','manage_deployments'
));

insert into public.role_permissions(role,permission) values
 ('owner','view_deployments'),('owner','manage_deployments')
on conflict do nothing;

create table if not exists public.web_deployments (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 1 and 160),
 domain text not null check (char_length(trim(domain)) between 3 and 253),
 hosting_provider text not null default 'Hostinger' check (char_length(trim(hosting_provider)) between 1 and 120),
 environment text not null default 'production' check (environment in ('production','staging','development')),
 repository_url text check (repository_url is null or char_length(repository_url) <= 500),
 hosting_url text check (hosting_url is null or char_length(hosting_url) <= 500),
 status text not null default 'unknown' check (status in ('unknown','online','offline','degraded')),
 http_status integer check (http_status is null or http_status between 100 and 599),
 response_ms integer check (response_ms is null or response_ms >= 0),
 last_checked_at timestamptz,
 ssl_expires_at timestamptz,
 domain_expires_at date,
 notes text check (notes is null or char_length(notes) <= 2000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (organization_id, domain)
);
create index if not exists web_deployments_org_status_idx on public.web_deployments(organization_id,status,name);
alter table public.web_deployments enable row level security;
drop policy if exists web_deployments_read on public.web_deployments;
create policy web_deployments_read on public.web_deployments for select to authenticated
using (public.has_organization_permission(organization_id,'view_deployments'));
drop policy if exists web_deployments_insert on public.web_deployments;
create policy web_deployments_insert on public.web_deployments for insert to authenticated
with check (public.has_organization_permission(organization_id,'manage_deployments'));
drop policy if exists web_deployments_update on public.web_deployments;
create policy web_deployments_update on public.web_deployments for update to authenticated
using (public.has_organization_permission(organization_id,'manage_deployments'))
with check (public.has_organization_permission(organization_id,'manage_deployments'));
drop policy if exists web_deployments_delete on public.web_deployments;
create policy web_deployments_delete on public.web_deployments for delete to authenticated
using (public.has_organization_permission(organization_id,'manage_deployments'));
grant select on public.web_deployments to authenticated;
grant insert (organization_id,name,domain,hosting_provider,environment,repository_url,hosting_url,status,domain_expires_at,notes) on public.web_deployments to authenticated;
grant update (name,domain,hosting_provider,environment,repository_url,hosting_url,status,http_status,response_ms,last_checked_at,ssl_expires_at,domain_expires_at,notes,updated_at) on public.web_deployments to authenticated;
grant delete on public.web_deployments to authenticated;
grant all on public.web_deployments to service_role;

insert into public.web_deployments(organization_id,name,domain,hosting_provider,environment,hosting_url)
select o.id,v.name,v.domain,'Hostinger','production',v.hosting_url
from public.organizations o
cross join (values
 ('Nimbo Producciones','nimboproducciones.com','https://hpanel.hostinger.com/'),
 ('Hero Sports','herosports.com.co','https://hpanel.hostinger.com/'),
 ('Agencia Hero','agenciahero.com','https://hpanel.hostinger.com/')
) v(name,domain,hosting_url)
where (v.domain='nimboproducciones.com' and lower(o.name) like '%nimbo%')
   or (v.domain<>'nimboproducciones.com' and lower(o.name) like '%hero%')
on conflict (organization_id,domain) do nothing;
