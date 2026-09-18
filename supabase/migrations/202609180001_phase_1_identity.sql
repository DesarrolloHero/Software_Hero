create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  role text not null check (role in ('owner', 'operator', 'viewer')),
  status text not null default 'invited' check (status in ('invited', 'active', 'suspended', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, organization_id)
);

create table if not exists public.role_permissions (
  role text not null check (role in ('owner', 'operator', 'viewer')),
  permission text not null check (
    permission in ('view_dashboard', 'view_assets', 'edit_assets', 'delete_assets', 'manage_users', 'view_audit')
  ),
  primary key (role, permission)
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  event_type text not null,
  request_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

insert into public.role_permissions (role, permission) values
  ('owner', 'view_dashboard'), ('owner', 'view_assets'), ('owner', 'edit_assets'),
  ('owner', 'delete_assets'), ('owner', 'manage_users'), ('owner', 'view_audit'),
  ('operator', 'view_dashboard'), ('operator', 'view_assets'), ('operator', 'edit_assets'),
  ('operator', 'view_audit'), ('viewer', 'view_dashboard'), ('viewer', 'view_assets')
on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.role_permissions enable row level security;
alter table public.audit_events enable row level security;

create policy "read own profile" on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "read own memberships" on public.memberships for select to authenticated
using (user_id = (select auth.uid()));

create policy "read member organizations" on public.organizations for select to authenticated
using (exists (
  select 1 from public.memberships m
  where m.organization_id = organizations.id and m.user_id = (select auth.uid()) and m.status = 'active'
));

create or replace function public.get_effective_permissions(target_organization_id uuid)
returns table (membership_id uuid, role text, membership_status text, permissions text[])
language sql
security definer
set search_path = public
stable
as $$
  select m.id, m.role, m.status, coalesce(array_agg(rp.permission order by rp.permission)
    filter (where rp.permission is not null), array[]::text[])
  from memberships m
  left join role_permissions rp on rp.role = m.role
  join profiles p on p.id = m.user_id
  where m.user_id = (select auth.uid())
    and m.organization_id = target_organization_id
    and p.status = 'active'
    and coalesce((select auth.jwt()->>'aal'), 'aal1') = 'aal2'
  group by m.id, m.role, m.status;
$$;

revoke all on function public.get_effective_permissions(uuid) from public;
grant execute on function public.get_effective_permissions(uuid) to authenticated;

create or replace function public.record_auth_audit_event(
  event_name text,
  event_request_id uuid,
  event_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into audit_events(actor_user_id, event_type, request_id, metadata)
  values ((select auth.uid()), event_name, event_request_id, event_metadata - 'password' - 'token');
end;
$$;

revoke all on function public.record_auth_audit_event(text, uuid, jsonb) from public;
grant execute on function public.record_auth_audit_event(text, uuid, jsonb) to authenticated;
