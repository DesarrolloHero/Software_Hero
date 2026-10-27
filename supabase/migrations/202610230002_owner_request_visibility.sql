-- Owners with view_all_requests can review every submitted request in their
-- active organization. Drafts remain private to their creator.
create or replace function public.can_read_request(target uuid)
returns boolean
language sql
security definer
stable
set search_path=public,pg_temp
as $$
  select exists(
    select 1
    from public.internal_requests r
    where r.id=target
      and public.has_organization_permission(r.organization_id,'view_dashboard')
      and (
        r.requester_id=auth.uid()
        or (
          r.status<>'draft'
          and (
            public.has_organization_permission(r.organization_id,'view_all_requests')
            or r.assignee_id=auth.uid()
            or (
              r.team_visible
              and public.request_receiver(r.organization_id,r.category_id,auth.uid())
            )
          )
        )
      )
  );
$$;

revoke all on function public.can_read_request(uuid) from public,anon;
grant execute on function public.can_read_request(uuid) to authenticated;

-- The personal dashboard also shows the organization's submitted requests to
-- a user with global request visibility, while employees keep their own scope.
create or replace function public.request_dashboard(org uuid)
returns jsonb
language plpgsql
security invoker
stable
set search_path=public,pg_temp
as $$
declare
  recent jsonb;
  attention jsonb;
  summary jsonb;
  can_view_all boolean;
begin
  if not public.has_organization_permission(org,'view_dashboard') then
    raise exception 'REQUEST_FORBIDDEN' using errcode='42501';
  end if;

  can_view_all := public.has_organization_permission(org,'view_all_requests');

  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb)
  into recent
  from (
    select id,organization_id,requester_id,assignee_id,code,title,status,priority,
           committed_due_date,updated_at
    from public.internal_requests
    where organization_id=org
      and status<>'draft'
      and (can_view_all or requester_id=auth.uid() or assignee_id=auth.uid())
    order by updated_at desc,id
    limit 5
  ) x;

  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb)
  into attention
  from (
    select id,organization_id,requester_id,assignee_id,code,title,status,priority,
           committed_due_date,updated_at
    from public.internal_requests
    where organization_id=org
      and (
        (can_view_all and status in ('open','under_review','pending','approved','in_progress','needs_info'))
        or (requester_id=auth.uid() and status='needs_info')
        or (
          assignee_id=auth.uid()
          and status in ('open','under_review','approved','in_progress')
          and public.has_organization_permission(org,'manage_requests')
        )
      )
    order by priority_rank,committed_due_date nulls last,updated_at,id
    limit 5
  ) x;

  select jsonb_build_object(
    'open',count(*) filter(where status='open'),
    'progress',count(*) filter(where status='in_progress'),
    'information',count(*) filter(where status='needs_info'),
    'overdue',count(*) filter(
      where status not in ('draft','resolved','closed','cancelled','rejected')
        and committed_due_date<(now() at time zone 'America/Bogota')::date
    )
  )
  into summary
  from public.internal_requests
  where organization_id=org
    and (can_view_all or requester_id=auth.uid());

  return jsonb_build_object('recent',recent,'attention',attention,'summary',summary);
end
$$;

revoke all on function public.request_dashboard(uuid) from public,anon;
grant execute on function public.request_dashboard(uuid) to authenticated;
