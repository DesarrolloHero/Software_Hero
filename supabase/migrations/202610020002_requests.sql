-- Additive operational requests. No categories, people or elevated grants are seeded.
alter table public.role_permissions drop constraint if exists role_permissions_permission_check;
alter table public.role_permissions add constraint role_permissions_permission_check check (permission in (
 'view_dashboard','view_assets','edit_assets','delete_assets','manage_users','view_audit',
 'view_personnel','manage_personnel','view_personnel_sensitive',
 'view_providers','manage_providers','view_clients','manage_clients',
 'create_requests','manage_requests','assign_requests','view_all_requests',
 'view_calendar','view_tasks','update_own_tasks','view_notifications','manage_work'));
insert into public.role_permissions(role,permission) select role,'create_requests'
from (values ('owner'),('operator'),('viewer')) r(role) on conflict do nothing;

create table public.request_categories (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id),
 name text not null check(length(name) between 1 and 120), description text not null default '',
 active boolean not null default true, sort_order integer not null default 0,
 responsible_area text, subtypes text[] not null default '{}',
 default_assignee uuid, team_visible boolean not null default false,
 cancellation_allowed boolean not null default false,
 approval_required boolean, -- NULL: agency has not confirmed the rule.
 reopen_days integer check(reopen_days between 0 and 365),
 unique(organization_id,id), unique(organization_id,name),
 foreign key(default_assignee,organization_id) references public.memberships(user_id,organization_id)
);
-- Routing relationships, not another employee directory or another role system.
create table public.request_recipients (
 organization_id uuid not null, category_id uuid not null, user_id uuid not null,
 leads_category boolean not null default false,
 primary key(category_id,user_id),
 foreign key(organization_id,category_id) references public.request_categories(organization_id,id),
 foreign key(user_id,organization_id) references public.memberships(user_id,organization_id)
);
create sequence public.request_code_sequence;
create table public.internal_requests (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id),
 requester_id uuid not null, assignee_id uuid,
 category_id uuid, subtype text, code text unique,
 title text not null default '' check(length(title)<=160), description text not null default '' check(length(description)<=10000),
 -- Existing Ticket values; draft/under_review are the only workflow additions.
 status text not null default 'draft' check(status in ('draft','open','under_review','needs_info','pending','approved','rejected','in_progress','resolved','closed','cancelled')),
 priority text not null default 'medium' check(priority in ('low','medium','high')),
 priority_rank integer generated always as (case priority when 'high' then 0 when 'medium' then 1 else 2 end) stored,
 requested_due_date date, committed_due_date date,
 team_visible boolean not null default false,
 version integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 submitted_at timestamptz, completed_at timestamptz, completed_by uuid references auth.users(id), completion_summary text,
 cancelled_at timestamptz, cancelled_by uuid references auth.users(id), cancel_reason text,
 foreign key(requester_id,organization_id) references public.memberships(user_id,organization_id),
 foreign key(assignee_id,organization_id) references public.memberships(user_id,organization_id),
 foreign key(organization_id,category_id) references public.request_categories(organization_id,id),
 check((status='draft' and code is null and submitted_at is null) or (status<>'draft' and code is not null and submitted_at is not null)),
 check(status='draft' or (length(trim(title))>=5 and length(trim(description))>=10 and category_id is not null))
);
create index requests_own_idx on public.internal_requests(organization_id,requester_id,updated_at desc,id);
create index requests_assigned_idx on public.internal_requests(organization_id,assignee_id,updated_at desc,id);
create index requests_category_idx on public.internal_requests(organization_id,category_id,status);
create table public.request_comments (
 id uuid primary key default gen_random_uuid(), request_id uuid not null references public.internal_requests(id) on delete cascade,
 author_id uuid not null references auth.users(id), body text not null check(length(trim(body)) between 1 and 5000), created_at timestamptz not null default now()
);
create table public.request_history (
 id uuid primary key default gen_random_uuid(), request_id uuid not null references public.internal_requests(id) on delete cascade,
 actor_id uuid not null references auth.users(id), action text not null, old_value jsonb not null, new_value jsonb not null,
 created_at timestamptz not null default now()
);
create index request_history_order_idx on public.request_history(request_id,created_at,id);
create index request_comments_order_idx on public.request_comments(request_id,created_at,id);
create table public.request_commands (
 organization_id uuid not null, actor_id uuid not null, key uuid not null, input_hash text not null,
 result jsonb not null, created_at timestamptz not null default now(), primary key(organization_id,actor_id,key)
);

create function public.request_receiver(org uuid, category uuid, person uuid, leader boolean default false)
returns boolean language sql security definer stable set search_path=public,pg_temp as $$
 select exists(select 1 from request_recipients r join memberships m on m.user_id=r.user_id and m.organization_id=r.organization_id
 join profiles p on p.id=r.user_id join role_permissions rp on rp.role=m.role and rp.permission='manage_requests'
 where r.organization_id=org and r.category_id=category and r.user_id=person
 and m.status='active' and p.status='active' and (not leader or r.leads_category));
$$;
create function public.can_read_request(target uuid)
returns boolean language sql security definer stable set search_path=public,pg_temp as $$
 select exists(select 1 from internal_requests r where r.id=target
 and has_organization_permission(r.organization_id,'view_dashboard') and (
 r.requester_id=auth.uid() or (r.status<>'draft' and (
 r.assignee_id=auth.uid() or (r.team_visible and (
 has_organization_permission(r.organization_id,'view_all_requests') or
 request_receiver(r.organization_id,r.category_id,auth.uid())))))));
$$;
create function public.request_category_lead(org uuid, category uuid)
returns boolean language sql security definer stable set search_path=public,pg_temp as $$
 select has_organization_permission(org,'assign_requests') and request_receiver(org,category,auth.uid(),true);
$$;
create function public.request_actions(target uuid)
returns text[] language plpgsql security definer stable set search_path=public,pg_temp as $$
declare r internal_requests; c request_categories; a text[]='{}'; own boolean; worker boolean;
begin
 if not can_read_request(target) then return a; end if;
 select * into r from internal_requests where id=target;
 select * into c from request_categories where id=r.category_id;
 own := r.requester_id=auth.uid();
 worker := r.assignee_id=auth.uid() and has_organization_permission(r.organization_id,'manage_requests');
 if r.status='draft' then
   if own and has_organization_permission(r.organization_id,'create_requests') then return array['save','submit','delete']; end if;
   return a;
 end if;
 if r.status in ('closed','cancelled','rejected') then return a; end if;
 if r.status='resolved' then
   if own and c.reopen_days is not null and now()<=r.completed_at+make_interval(days=>c.reopen_days) then a:=a||'reopen'::text; end if;
   return a;
 end if;
 if own or worker then a:=a||'comment'::text; end if;
 if own and c.cancellation_allowed then a:=a||'cancel'::text; end if;
 if own and r.status='needs_info' then a:=a||'respond'::text; end if;
 if r.assignee_id is null and r.status='open' and request_receiver(r.organization_id,r.category_id,auth.uid()) then a:=a||'take'::text; end if;
 if request_receiver(r.organization_id,r.category_id,auth.uid(),true) and has_organization_permission(r.organization_id,'assign_requests') then a:=a||'assign'::text; end if;
 if worker then
   a:=a||array['priority','commit_date'];
   if r.status='open' then a:=a||'review'::text; end if;
   if r.status in ('under_review','in_progress') then a:=a||'ask_info'::text; end if;
   if r.status='approved' or (r.status='under_review' and c.approval_required is false) then a:=a||'start'::text; end if;
   if r.status='under_review' and c.approval_required is true then a:=a||'request_approval'::text; end if;
   if r.status='in_progress' then a:=a||'complete'::text; end if;
 end if;
 return a;
end $$;

-- Only this function may mutate operational records. Every command is atomic.
create function public.execute_request_command(org uuid, command_key uuid, payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare r internal_requests; old_r internal_requests; c request_categories; previous request_commands;
 op text=payload->>'operation'; target uuid=nullif(payload->>'id','')::uuid;
 message text=trim(coalesce(payload->>'message','')); recipient uuid; result jsonb;
begin
 if not has_organization_permission(org,'view_dashboard') then raise exception 'REQUEST_FORBIDDEN' using errcode='42501'; end if;
 if command_key is null or jsonb_typeof(payload)<>'object' or length(payload::text)>30000 then raise exception 'REQUEST_INVALID'; end if;
 if (nullif(payload->>'requested_due_date','') is not null and (payload->>'requested_due_date') !~ '^\d{4}-\d{2}-\d{2}$') or
 (nullif(payload->>'committed_due_date','') is not null and (payload->>'committed_due_date') !~ '^\d{4}-\d{2}-\d{2}$') then raise exception 'REQUEST_INVALID'; end if;
 perform pg_advisory_xact_lock(hashtextextended(org::text||auth.uid()::text||command_key::text,0));
 select * into previous from request_commands where organization_id=org and actor_id=auth.uid() and key=command_key;
 if found then
   if previous.input_hash<>encode(sha256(convert_to(payload::text,'UTF8')),'hex') then raise exception 'REQUEST_KEY_REUSED'; end if;
   return previous.result;
 end if;
 if target is null then
   if op not in ('save','submit') or not has_organization_permission(org,'create_requests') then raise exception 'REQUEST_FORBIDDEN' using errcode='42501'; end if;
   insert into internal_requests(organization_id,requester_id) values(org,auth.uid()) returning * into r;
   target:=r.id;
 else
   select * into r from internal_requests where id=target and organization_id=org for update;
   if not found or not can_read_request(target) then raise exception 'REQUEST_FORBIDDEN' using errcode='42501'; end if;
   if r.version is distinct from (payload->>'version')::integer then raise exception 'REQUEST_CONFLICT' using errcode='40001'; end if;
 end if;
 old_r:=r;
 if not op=any(request_actions(target)) then raise exception 'REQUEST_TRANSITION_DENIED' using errcode='42501'; end if;
 if op in ('save','submit') then
   r.title:=trim(coalesce(payload->>'title','')); r.description:=trim(coalesce(payload->>'description',''));
   r.category_id:=nullif(payload->>'category_id','')::uuid; r.subtype:=nullif(payload->>'subtype','');
   r.priority:=coalesce(payload->>'priority','medium'); r.requested_due_date:=nullif(payload->>'requested_due_date','')::date;
   if r.priority not in ('low','medium','high') or length(r.title)>160 or length(r.description)>10000 then raise exception 'REQUEST_INVALID'; end if;
   if r.category_id is not null then
     select * into c from request_categories where id=r.category_id and organization_id=org and active;
     if not found or (r.subtype is not null and not r.subtype=any(c.subtypes)) then raise exception 'REQUEST_CATEGORY_INVALID'; end if;
   end if;
   if op='submit' then
     if c.id is null or length(r.title)<5 or length(r.description)<10 then raise exception 'REQUEST_INVALID'; end if;
     r.code:=nextval('request_code_sequence')::text;
     r.code:='SOL-'||lpad(r.code,greatest(8,length(r.code)),'0'); r.status:='open'; r.submitted_at:=now();
     r.team_visible:=c.team_visible;
     if c.default_assignee is not null then
       if not request_receiver(org,c.id,c.default_assignee) then raise exception 'REQUEST_ROUTING_INVALID'; end if;
       r.assignee_id:=c.default_assignee;
     end if;
   end if;
 elsif op='delete' then
   delete from internal_requests where id=target and status='draft';
 elsif op='take' then
   -- Row lock + version make a second claimant fail, never overwrite the first.
   r.assignee_id:=auth.uid();
 elsif op='assign' then
   recipient:=nullif(payload->>'assignee_id','')::uuid;
   if recipient is null or not request_receiver(org,r.category_id,recipient) then raise exception 'REQUEST_ASSIGNEE_INVALID'; end if;
   r.assignee_id:=recipient;
 elsif op='review' then r.status:='under_review';
 elsif op='ask_info' then r.status:='needs_info';
 elsif op='respond' then r.status:='under_review';
 elsif op='start' then r.status:='in_progress';
 elsif op='request_approval' then r.status:='pending';
 elsif op='priority' then
   r.priority:=payload->>'priority';
   if r.priority is null or r.priority not in ('low','medium','high') then raise exception 'REQUEST_INVALID'; end if;
 elsif op='commit_date' then
   r.committed_due_date:=nullif(payload->>'committed_due_date','')::date;
 elsif op='complete' then
   r.status:='resolved'; r.completed_at:=now(); r.completed_by:=auth.uid(); r.completion_summary:=message;
 elsif op='cancel' then
   r.status:='cancelled'; r.cancelled_at:=now(); r.cancelled_by:=auth.uid(); r.cancel_reason:=message;
 elsif op='reopen' then
   r.status:='under_review'; -- Previous completion fields and history are preserved.
 end if;
 if op in ('ask_info','respond','complete','cancel','reopen','comment','request_approval') and length(message) not between 3 and 5000 then raise exception 'REQUEST_MESSAGE_REQUIRED'; end if;
 if op<>'delete' then
   update internal_requests set title=r.title,description=r.description,category_id=r.category_id,subtype=r.subtype,
   priority=r.priority,requested_due_date=r.requested_due_date,committed_due_date=r.committed_due_date,
   status=r.status,code=r.code,submitted_at=r.submitted_at,assignee_id=r.assignee_id,team_visible=r.team_visible,
   completed_at=r.completed_at,completed_by=r.completed_by,completion_summary=r.completion_summary,
   cancelled_at=r.cancelled_at,cancelled_by=r.cancelled_by,cancel_reason=r.cancel_reason,
   updated_at=now(),version=version+1 where id=target returning * into r;
   if message<>'' then insert into request_comments(request_id,author_id,body) values(target,auth.uid(),message); end if;
   insert into request_history(request_id,actor_id,action,old_value,new_value) values(target,auth.uid(),op,
     jsonb_build_object('status',old_r.status,'assignee_id',old_r.assignee_id,'priority',old_r.priority,'committed_due_date',old_r.committed_due_date,'requested_due_date',old_r.requested_due_date),
     jsonb_build_object('status',r.status,'assignee_id',r.assignee_id,'priority',r.priority,'committed_due_date',r.committed_due_date,'requested_due_date',r.requested_due_date));
 end if;
 insert into audit_events(actor_user_id,organization_id,event_type,request_id,metadata)
 values(auth.uid(),org,'request.'||op,command_key,jsonb_build_object('requestId',target));
 result:=jsonb_build_object('id',target,'version',r.version);
 insert into request_commands(organization_id,actor_id,key,input_hash,result) values(org,auth.uid(),command_key,encode(sha256(convert_to(payload::text,'UTF8')),'hex'),result);
 return result;
end $$;

alter table public.request_categories enable row level security;
alter table public.request_recipients enable row level security;
alter table public.internal_requests enable row level security;
alter table public.request_comments enable row level security;
alter table public.request_history enable row level security;
alter table public.request_commands enable row level security;
create policy requests_catalog_read on public.request_categories for select to authenticated using(has_organization_permission(organization_id,'view_dashboard'));
create policy requests_routing_read on public.request_recipients for select to authenticated using(has_organization_permission(organization_id,'view_dashboard') and (user_id=auth.uid() or request_category_lead(organization_id,category_id)));
create policy requests_read on public.internal_requests for select to authenticated using(can_read_request(id));
create policy requests_comments_read on public.request_comments for select to authenticated using(can_read_request(request_id));
create policy requests_history_read on public.request_history for select to authenticated using(can_read_request(request_id));
revoke all on public.request_categories,public.request_recipients,public.internal_requests,public.request_comments,public.request_history,public.request_commands from public,anon,authenticated;
grant select on public.request_categories,public.request_recipients,public.internal_requests,public.request_comments,public.request_history to authenticated;
grant all on public.request_categories,public.request_recipients,public.internal_requests,public.request_comments,public.request_history,public.request_commands to service_role;
revoke all on sequence public.request_code_sequence from public,anon,authenticated;
grant usage,select on sequence public.request_code_sequence to service_role;
revoke all on function public.request_receiver(uuid,uuid,uuid,boolean),public.can_read_request(uuid),public.request_actions(uuid),public.execute_request_command(uuid,uuid,jsonb) from public,anon;
grant execute on function public.can_read_request(uuid),public.request_actions(uuid),public.execute_request_command(uuid,uuid,jsonb) to authenticated;
-- Used by RLS; only reveals routing eligibility in an organization the caller belongs to via the wrapper below.
revoke all on function public.request_receiver(uuid,uuid,uuid,boolean) from authenticated;
revoke all on function public.request_category_lead(uuid,uuid) from public,anon;
grant execute on function public.request_category_lead(uuid,uuid) to authenticated;

create function public.request_people(target uuid)
returns table(id uuid, display_name text, eligible boolean)
language sql security definer stable set search_path=public,pg_temp as $$
 select p.id,p.display_name,request_receiver(r.organization_id,r.category_id,p.id)
 from internal_requests r join profiles p on (
 p.id in (r.requester_id,r.assignee_id,r.completed_by,r.cancelled_by) or
 exists(select 1 from request_comments c where c.request_id=r.id and c.author_id=p.id) or
 exists(select 1 from request_history h where h.request_id=r.id and h.actor_id=p.id) or
 exists(select 1 from request_history h where h.request_id=r.id and p.id::text in (h.old_value->>'assignee_id',h.new_value->>'assignee_id')) or
 ('assign'=any(request_actions(r.id)) and request_receiver(r.organization_id,r.category_id,p.id)))
 where r.id=target and can_read_request(target);
$$;
revoke all on function public.request_people(uuid) from public,anon;
grant execute on function public.request_people(uuid) to authenticated;

-- Same RLS-protected source for Mi panel; no copied tickets or private metadata.
create function public.request_dashboard(org uuid)
returns jsonb language plpgsql security invoker stable set search_path=public,pg_temp as $$
declare recent jsonb; attention jsonb; summary jsonb;
begin
 if not has_organization_permission(org,'view_dashboard') then raise exception 'REQUEST_FORBIDDEN' using errcode='42501'; end if;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]') into recent from (
 select id,organization_id,requester_id,assignee_id,code,title,status,priority,committed_due_date,updated_at
 from internal_requests where organization_id=org and status<>'draft' and (requester_id=auth.uid() or assignee_id=auth.uid())
 order by updated_at desc,id limit 5) x;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]') into attention from (
 select id,organization_id,requester_id,assignee_id,code,title,status,priority,committed_due_date,updated_at
 from internal_requests where organization_id=org and (
 (requester_id=auth.uid() and status='needs_info') or (assignee_id=auth.uid() and status in ('open','under_review','approved','in_progress') and has_organization_permission(org,'manage_requests')))
 order by priority_rank,committed_due_date nulls last,updated_at,id limit 5) x;
 select jsonb_build_object('open',count(*) filter(where status='open'),'progress',count(*) filter(where status='in_progress'),
 'information',count(*) filter(where status='needs_info'),'overdue',count(*) filter(where status not in ('draft','resolved','closed','cancelled','rejected') and committed_due_date<(now() at time zone 'America/Bogota')::date))
 into summary from internal_requests where organization_id=org and requester_id=auth.uid();
 return jsonb_build_object('recent',recent,'attention',attention,'summary',summary);
end $$;
revoke all on function public.request_dashboard(uuid) from public,anon;
grant execute on function public.request_dashboard(uuid) to authenticated;

create function public.request_list_people(targets uuid[])
returns table(request_id uuid, requester_name text, assignee_name text)
language sql security definer stable set search_path=public,pg_temp as $$
 select r.id,p.display_name,a.display_name from internal_requests r
 join profiles p on p.id=r.requester_id left join profiles a on a.id=r.assignee_id
 where cardinality(targets)<=20 and r.id=any(targets) and can_read_request(r.id);
$$;
revoke all on function public.request_list_people(uuid[]) from public,anon;
grant execute on function public.request_list_people(uuid[]) to authenticated;

-- Filter options expose only people already responsible for readable requests.
create function public.request_filter_people(org uuid)
returns table(id uuid, display_name text)
language sql security definer stable set search_path=public,pg_temp as $$
 select distinct p.id,p.display_name from internal_requests r join profiles p on p.id=r.assignee_id
 where r.organization_id=org and r.status<>'draft' and can_read_request(r.id)
 order by p.display_name,p.id limit 200;
$$;
revoke all on function public.request_filter_people(uuid) from public,anon;
grant execute on function public.request_filter_people(uuid) to authenticated;
