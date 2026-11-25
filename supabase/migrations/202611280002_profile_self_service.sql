-- Let each signed-in person edit only their own display name.
alter table public.profiles enable row level security;

create policy "update own profile"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Do not grant access to account status or any other protected profile field.
grant update (display_name, updated_at) on public.profiles to authenticated;
