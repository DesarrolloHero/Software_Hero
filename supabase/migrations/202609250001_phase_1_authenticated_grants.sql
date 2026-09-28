-- The test project disables automatic Data API grants. Keep anonymous access
-- closed and expose only the identity rows protected by the existing RLS rules.
revoke all on table public.profiles from anon;
revoke all on table public.organizations from anon;
revoke all on table public.memberships from anon;
revoke all on table public.role_permissions from anon;
revoke all on table public.audit_events from anon;

grant usage on schema public to authenticated;
grant select on table public.profiles to authenticated;
grant select on table public.organizations to authenticated;
grant select on table public.memberships to authenticated;

-- Effective permissions and audit writes must go through their SECURITY
-- DEFINER functions instead of direct table access.
revoke all on table public.role_permissions from authenticated;
revoke all on table public.audit_events from authenticated;

grant execute on function public.get_effective_permissions(uuid) to authenticated;
grant execute on function public.record_auth_audit_event(text, uuid, jsonb) to authenticated;
