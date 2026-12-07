-- Owners can complete an in-progress request and delete it in one atomic command.
-- The audit event is kept; comments and history cascade with the request.
create or replace function public.request_actions(target uuid)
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
   if exists(select 1 from memberships m where m.user_id=auth.uid() and m.organization_id=r.organization_id and m.role='owner' and m.status='active') then a:=a||'delete_completed'::text; end if;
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
   if r.status='in_progress' and exists(select 1 from memberships m where m.user_id=auth.uid() and m.organization_id=r.organization_id and m.role='owner' and m.status='active') then a:=a||'complete_and_delete'::text; end if;
 end if;
 return a;
end $$;

create or replace function public.execute_request_command(org uuid, command_key uuid, payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare r internal_requests; old_r internal_requests; c request_categories; previous request_commands;
 op text=payload->>'operation'; target uuid=nullif(payload->>'id','')::uuid;
 message text=trim(coalesce(payload->>'message','')); recipient uuid; result jsonb; remove boolean:=false;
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
 elsif op='delete_completed' then
   -- Owner-only hard delete of a completed request. request_actions already gates this; re-check here.
   if r.status<>'resolved' or not exists(select 1 from memberships m where m.user_id=auth.uid() and m.organization_id=org and m.role='owner' and m.status='active') then raise exception 'REQUEST_FORBIDDEN' using errcode='42501'; end if;
   remove:=true;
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
 elsif op in ('complete','complete_and_delete') then
   remove:=op='complete_and_delete';
   if remove and not exists(select 1 from memberships m where m.user_id=auth.uid() and m.organization_id=org and m.role='owner' and m.status='active') then raise exception 'REQUEST_FORBIDDEN' using errcode='42501'; end if;
   r.status:='resolved'; r.completed_at:=now(); r.completed_by:=auth.uid(); r.completion_summary:=message;
 elsif op='cancel' then
   r.status:='cancelled'; r.cancelled_at:=now(); r.cancelled_by:=auth.uid(); r.cancel_reason:=message;
 elsif op='reopen' then
   r.status:='under_review'; -- Previous completion fields and history are preserved.
 end if;
 if op in ('ask_info','respond','complete','complete_and_delete','cancel','reopen','comment','request_approval') and length(message) not between 3 and 5000 then raise exception 'REQUEST_MESSAGE_REQUIRED'; end if;
 if remove then
   delete from internal_requests where id=target;
 elsif op<>'delete' then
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
