-- Let an organization manager set a specific permission list for one membership.
create table if not exists public.membership_permission_sets (
  membership_id uuid primary key references public.memberships(id) on delete cascade,
  permissions text[] not null default '{}',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint membership_permission_sets_allowed check (
    permissions <@ array[
      'view_dashboard','view_assets','edit_assets','delete_assets','view_audit',
      'view_personnel','manage_personnel','view_personnel_sensitive','view_providers','manage_providers',
      'view_clients','manage_clients','create_requests','manage_requests','assign_requests',
      'view_all_requests','view_calendar','view_tasks','update_own_tasks','view_notifications',
      'manage_work','view_deployments','manage_deployments','view_quotes','manage_quotes',
      'approve_quote_margin'
    ]::text[]
  )
);

alter table public.membership_permission_sets enable row level security;
revoke all on public.membership_permission_sets from anon, authenticated;

create or replace function public.get_effective_permissions(target_organization_id uuid)
returns table (membership_id uuid, role text, membership_status text, permissions text[])
language sql security definer set search_path = public stable as $$
  select m.id, m.role, m.status,
    coalesce(custom.permissions, array_agg(rp.permission order by rp.permission)
      filter (where rp.permission is not null), array[]::text[])
  from memberships m
  left join role_permissions rp on rp.role = m.role
  left join membership_permission_sets custom on custom.membership_id = m.id
  join profiles p on p.id = m.user_id
  where m.user_id = (select auth.uid())
    and m.organization_id = target_organization_id
    and p.status = 'active'
    and coalesce((select auth.jwt()->>'aal'), 'aal1') = 'aal2'
  group by m.id, m.role, m.status, custom.permissions;
$$;
revoke all on function public.get_effective_permissions(uuid) from public;
grant execute on function public.get_effective_permissions(uuid) to authenticated;

create or replace function public.has_organization_permission(
  target_organization_id uuid,
  required_permission text
)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1
    from memberships m
    join profiles p on p.id = m.user_id
    left join membership_permission_sets custom on custom.membership_id = m.id
    where m.user_id = (select auth.uid())
      and m.organization_id = target_organization_id
      and m.status = 'active'
      and p.status = 'active'
      and coalesce((select auth.jwt()->>'aal'), 'aal1') = 'aal2'
      and case when custom.membership_id is not null
        then required_permission = any(custom.permissions)
        else exists(select 1 from role_permissions rp where rp.role = m.role and rp.permission = required_permission)
      end
  );
$$;
revoke all on function public.has_organization_permission(uuid, text) from public;
grant execute on function public.has_organization_permission(uuid, text) to authenticated;

create or replace function public.list_organization_permission_members(target_organization_id uuid)
returns table (
  membership_id uuid,
  user_id uuid,
  display_name text,
  email text,
  role text,
  membership_status text,
  permissions text[],
  customized boolean
)
language plpgsql security definer set search_path = public, auth, pg_temp as $$
begin
  if not public.has_organization_permission(target_organization_id, 'manage_users') then
    raise exception 'PERMISSION_DENIED' using errcode = '42501';
  end if;

  return query
    select m.id, m.user_id, p.display_name, u.email::text, m.role, m.status,
      coalesce(custom.permissions, array_agg(rp.permission order by rp.permission)
        filter (where rp.permission is not null), array[]::text[]),
      custom.membership_id is not null
    from public.memberships m
    join public.profiles p on p.id = m.user_id
    join auth.users u on u.id = m.user_id
    left join public.role_permissions rp on rp.role = m.role
    left join public.membership_permission_sets custom on custom.membership_id = m.id
    where m.organization_id = target_organization_id
      and m.status in ('active','invited','suspended')
      and m.role <> 'owner'
    group by m.id, m.user_id, p.display_name, u.email, m.role, m.status,
      custom.permissions, custom.membership_id
    order by p.display_name;
end;
$$;
revoke all on function public.list_organization_permission_members(uuid) from public, anon;
grant execute on function public.list_organization_permission_members(uuid) to authenticated;

create or replace function public.set_membership_permissions(
  target_organization_id uuid,
  target_user_id uuid,
  selected_permissions text[]
)
returns void language plpgsql security definer set search_path = public, auth, pg_temp as $$
declare target_membership public.memberships%rowtype;
begin
  if not public.has_organization_permission(target_organization_id, 'manage_users') then
    raise exception 'PERMISSION_DENIED' using errcode = '42501';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'CANNOT_EDIT_SELF' using errcode = '42501';
  end if;

  select * into target_membership from public.memberships
  where user_id = target_user_id and organization_id = target_organization_id
    and status in ('active','invited','suspended') and role <> 'owner'
  for update;
  if not found then raise exception 'MEMBERSHIP_NOT_FOUND' using errcode = 'P0002'; end if;
  if selected_permissions is null or not (selected_permissions <@ array[
    'view_dashboard','view_assets','edit_assets','delete_assets','view_audit',
    'view_personnel','manage_personnel','view_personnel_sensitive','view_providers','manage_providers',
    'view_clients','manage_clients','create_requests','manage_requests','assign_requests',
    'view_all_requests','view_calendar','view_tasks','update_own_tasks','view_notifications',
    'manage_work','view_deployments','manage_deployments','view_quotes','manage_quotes',
    'approve_quote_margin'
  ]::text[]) then
    raise exception 'INVALID_PERMISSION' using errcode = '22023';
  end if;

  insert into public.membership_permission_sets(membership_id, permissions, updated_by, updated_at)
  values(target_membership.id, array(select distinct unnest(selected_permissions)), auth.uid(), now())
  on conflict(membership_id) do update set
    permissions = excluded.permissions, updated_by = excluded.updated_by, updated_at = excluded.updated_at;

  insert into public.audit_events(actor_user_id, organization_id, event_type, request_id, metadata)
  values(auth.uid(), target_organization_id, 'membership.permissions_updated', gen_random_uuid(),
    jsonb_build_object('targetUserId', target_user_id, 'permissions', selected_permissions));
end;
$$;
revoke all on function public.set_membership_permissions(uuid, uuid, text[]) from public, anon;
grant execute on function public.set_membership_permissions(uuid, uuid, text[]) to authenticated;
