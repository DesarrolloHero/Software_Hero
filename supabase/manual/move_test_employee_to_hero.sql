-- One-time test operation: move the temporary Santiago account from Nimbo to Agencia Hero.
-- Execute the entire file in Supabase SQL Editor so the move is atomic.
begin;

do $$
declare
  target_user_id uuid;
  hero_id constant uuid := '00000000-0000-4000-8000-000000000001';
  nimbo_id constant uuid := '00000000-0000-4000-8000-000000000010';
begin
  select id
    into target_user_id
    from auth.users
   where lower(email) = 'santiagopm1204@gmail.com'
   limit 1;

  if target_user_id is null then
    raise exception 'TEST_USER_NOT_FOUND';
  end if;

  if not exists (
    select 1
      from public.personnel_employees
     where auth_user_id = target_user_id
       and organization_id = nimbo_id
       and employment_status = 'active'
  ) then
    raise exception 'ACTIVE_NIMBO_PERSONNEL_NOT_FOUND';
  end if;

  if exists (
    select 1 from public.work_task_assignees where user_id = target_user_id
    union all
    select 1 from public.calendar_event_assignees where user_id = target_user_id
    union all
    select 1 from public.notifications where user_id = target_user_id
    union all
    select 1 from public.internal_requests
     where requester_id = target_user_id or assignee_id = target_user_id
    union all
    select 1 from public.request_recipients where user_id = target_user_id
  ) then
    raise exception 'USER_HAS_ORGANIZATION_REFERENCES';
  end if;

  insert into public.memberships (user_id, organization_id, role, status)
  values (target_user_id, hero_id, 'employee', 'active')
  on conflict (user_id, organization_id) do update
    set role = case
          when public.memberships.role = 'owner' then 'owner'
          else 'employee'
        end,
        status = 'active',
        updated_at = now();

  update public.personnel_employees
     set organization_id = hero_id,
         updated_at = now()
   where auth_user_id = target_user_id
     and organization_id = nimbo_id;

  delete from public.memberships
   where user_id = target_user_id
     and organization_id = nimbo_id;
end
$$;

commit;

select
  u.email,
  o.name as organization,
  m.role,
  m.status,
  pe.full_name,
  pe.employment_status
from auth.users u
join public.memberships m on m.user_id = u.id
join public.organizations o on o.id = m.organization_id
join public.personnel_employees pe
  on pe.auth_user_id = u.id
 and pe.organization_id = m.organization_id
where lower(u.email) = 'santiagopm1204@gmail.com';
