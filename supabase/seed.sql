do $$
declare
  owner_user_id uuid;
begin
  select id
    into owner_user_id
    from auth.users
   where lower(email) = 'owner@agenciahero.test'
   limit 1;

  if owner_user_id is null then
    raise exception 'The test owner user does not exist in auth.users';
  end if;

  insert into public.profiles (id, display_name, status)
  values (owner_user_id, 'Owner de prueba', 'active')
  on conflict (id) do update
    set display_name = excluded.display_name,
        status = excluded.status,
        updated_at = now();

  insert into public.organizations (id, name)
  values ('00000000-0000-4000-8000-000000000001', 'Agencia Hero')
  on conflict (id) do update
    set name = excluded.name;

  insert into public.organizations (id, name)
  values ('00000000-0000-4000-8000-000000000010', 'Nimbo')
  on conflict (id) do update
    set name = excluded.name;

  insert into public.memberships (id, user_id, organization_id, role, status)
  values (
    '00000000-0000-4000-8000-000000000002',
    owner_user_id,
    '00000000-0000-4000-8000-000000000001',
    'owner',
    'active'
  )
  on conflict (user_id, organization_id) do update
    set role = excluded.role,
        status = excluded.status,
        updated_at = now();

  insert into public.memberships (id, user_id, organization_id, role, status)
  values (
    '00000000-0000-4000-8000-000000000011',
    owner_user_id,
    '00000000-0000-4000-8000-000000000010',
    'owner',
    'active'
  )
  on conflict (user_id, organization_id) do update
    set role = excluded.role,
        status = excluded.status,
        updated_at = now();
end
$$;
