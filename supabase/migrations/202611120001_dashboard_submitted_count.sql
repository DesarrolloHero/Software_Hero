-- Keep the dashboard's submitted total distinct from the open-status count.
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
    'submitted',count(*) filter(where status<>'draft'),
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