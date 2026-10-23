-- Employee workspace: identity linkage, tasks, calendar and notifications.
alter table public.memberships drop constraint if exists memberships_role_check;
alter table public.memberships add constraint memberships_role_check check (role in ('owner','employee','operator','viewer'));
alter table public.role_permissions drop constraint if exists role_permissions_role_check;
alter table public.role_permissions add constraint role_permissions_role_check check (role in ('owner','employee','operator','viewer'));
alter table public.role_permissions drop constraint if exists role_permissions_permission_check;
alter table public.role_permissions add constraint role_permissions_permission_check check (permission in (
 'view_dashboard','view_assets','edit_assets','delete_assets','manage_users','view_audit','view_personnel',
 'manage_personnel','view_personnel_sensitive','view_providers','manage_providers','view_clients','manage_clients',
 'create_requests','manage_requests','assign_requests','view_all_requests','view_calendar','view_tasks',
 'update_own_tasks','view_notifications','manage_work'));

update public.memberships set role='employee',updated_at=now() where role<>'owner';
delete from public.role_permissions where role<>'owner';
insert into public.role_permissions(role,permission) values
 ('employee','view_dashboard'),('employee','view_providers'),('employee','view_clients'),
 ('employee','create_requests'),('employee','view_calendar'),('employee','view_tasks'),
 ('employee','update_own_tasks'),('employee','view_notifications') on conflict do nothing;
insert into public.role_permissions(role,permission)
select 'owner',permission from unnest(array['view_calendar','view_tasks','update_own_tasks','view_notifications','manage_work']) permission
on conflict do nothing;

alter table public.personnel_employees add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
create unique index if not exists personnel_employee_auth_org_idx on public.personnel_employees(organization_id,auth_user_id) where auth_user_id is not null;
create index if not exists personnel_employee_work_email_lower_idx on public.personnel_employees(lower(work_email));

create or replace function public.is_active_organization_member(target_organization_id uuid)
returns boolean language sql security definer stable set search_path=public,pg_temp as $$
 select exists(select 1 from memberships m join profiles p on p.id=m.user_id
 where m.user_id=auth.uid() and m.organization_id=target_organization_id and m.status='active' and p.status='active');
$$;
revoke all on function public.is_active_organization_member(uuid) from public,anon;
grant execute on function public.is_active_organization_member(uuid) to authenticated;

create table public.work_tasks(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 title text not null check(length(trim(title)) between 3 and 180), description text not null default '' check(length(description)<=10000),
 status text not null default 'pending' check(status in ('pending','in_progress','blocked','completed','cancelled')),
 priority text not null default 'medium' check(priority in ('low','medium','high')), progress smallint not null default 0 check(progress between 0 and 100),
 starts_at timestamptz,due_at timestamptz,client_id uuid references public.clients(id) on delete set null,
 created_by uuid not null references auth.users(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.work_task_assignees(
 task_id uuid not null references public.work_tasks(id) on delete cascade,organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,assigned_at timestamptz not null default now(),primary key(task_id,user_id),
 foreign key(user_id,organization_id) references public.memberships(user_id,organization_id));
create index work_tasks_org_due_idx on public.work_tasks(organization_id,status,due_at);
create index work_task_assignees_user_idx on public.work_task_assignees(user_id,organization_id,task_id);

create table public.calendar_events(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete cascade,
 title text not null check(length(trim(title)) between 3 and 180),description text not null default '',starts_at timestamptz not null,ends_at timestamptz not null,
 location text,status text not null default 'scheduled' check(status in ('scheduled','completed','cancelled')),
 created_by uuid not null references auth.users(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(ends_at>starts_at));
create table public.calendar_event_assignees(
 event_id uuid not null references public.calendar_events(id) on delete cascade,organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,primary key(event_id,user_id),
 foreign key(user_id,organization_id) references public.memberships(user_id,organization_id));
create index calendar_events_org_start_idx on public.calendar_events(organization_id,starts_at);
create index calendar_assignees_user_idx on public.calendar_event_assignees(user_id,organization_id,event_id);

create table public.notifications(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,type text not null,title text not null check(length(title) between 1 and 180),
 body text not null default '',href text,deduplication_key text,read_at timestamptz,created_at timestamptz not null default now(),
 unique(user_id,deduplication_key),foreign key(user_id,organization_id) references public.memberships(user_id,organization_id));
create index notifications_user_unread_idx on public.notifications(user_id,organization_id,read_at,created_at desc);

create or replace function public.is_task_assignee(target_task_id uuid)
returns boolean language sql security definer stable set search_path=public,pg_temp as $$
 select exists(select 1 from work_task_assignees a join work_tasks t on t.id=a.task_id
 where a.task_id=target_task_id and a.user_id=auth.uid() and is_active_organization_member(t.organization_id));
$$;
revoke all on function public.is_task_assignee(uuid) from public,anon;
grant execute on function public.is_task_assignee(uuid) to authenticated;

alter table public.work_tasks enable row level security; alter table public.work_task_assignees enable row level security;
alter table public.calendar_events enable row level security; alter table public.calendar_event_assignees enable row level security;
alter table public.notifications enable row level security;
create policy work_tasks_read on public.work_tasks for select to authenticated using(has_organization_permission(organization_id,'manage_work') or is_task_assignee(id));
create policy work_assignees_read on public.work_task_assignees for select to authenticated using(has_organization_permission(organization_id,'manage_work') or user_id=auth.uid());
create policy calendar_events_read on public.calendar_events for select to authenticated using(has_organization_permission(organization_id,'manage_work') or exists(select 1 from calendar_event_assignees a where a.event_id=id and a.user_id=auth.uid()));
create policy calendar_assignees_read on public.calendar_event_assignees for select to authenticated using(has_organization_permission(organization_id,'manage_work') or user_id=auth.uid());
create policy notifications_read on public.notifications for select to authenticated using(user_id=auth.uid() and is_active_organization_member(organization_id));
create policy work_tasks_owner_write on public.work_tasks for all to authenticated using(has_organization_permission(organization_id,'manage_work')) with check(has_organization_permission(organization_id,'manage_work'));
create policy work_assignees_owner_write on public.work_task_assignees for all to authenticated using(has_organization_permission(organization_id,'manage_work')) with check(has_organization_permission(organization_id,'manage_work'));
create policy calendar_events_owner_write on public.calendar_events for all to authenticated using(has_organization_permission(organization_id,'manage_work')) with check(has_organization_permission(organization_id,'manage_work'));
create policy calendar_assignees_owner_write on public.calendar_event_assignees for all to authenticated using(has_organization_permission(organization_id,'manage_work')) with check(has_organization_permission(organization_id,'manage_work'));
create policy notifications_owner_write on public.notifications for all to authenticated using(has_organization_permission(organization_id,'manage_work')) with check(has_organization_permission(organization_id,'manage_work'));
grant select on public.work_tasks,public.work_task_assignees,public.calendar_events,public.calendar_event_assignees,public.notifications to authenticated;
grant insert,update,delete on public.work_tasks,public.work_task_assignees,public.calendar_events,public.calendar_event_assignees,public.notifications to authenticated;
grant all on public.work_tasks,public.work_task_assignees,public.calendar_events,public.calendar_event_assignees,public.notifications to service_role;

create or replace function public.update_my_task(target_task_id uuid,next_status text,next_progress integer)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare current_status text;org uuid;
begin
 select status,organization_id into current_status,org from work_tasks where id=target_task_id for update;
 if not is_task_assignee(target_task_id) or not has_organization_permission(org,'update_own_tasks') then raise exception 'TASK_FORBIDDEN' using errcode='42501';end if;
 if next_progress not between 0 and 100 or next_status not in ('pending','in_progress','blocked','completed') then raise exception 'TASK_INVALID' using errcode='22023';end if;
 if not ((current_status='pending' and next_status in ('pending','in_progress','blocked')) or(current_status='in_progress' and next_status in ('in_progress','blocked','completed')) or(current_status='blocked' and next_status in ('blocked','in_progress'))) then raise exception 'TASK_TRANSITION_INVALID' using errcode='22023';end if;
 update work_tasks set status=next_status,progress=case when next_status='completed' then 100 else next_progress end,updated_at=now() where id=target_task_id;
 insert into audit_events(actor_user_id,organization_id,event_type,metadata) values(auth.uid(),org,'task.progress_updated',jsonb_build_object('taskId',target_task_id,'status',next_status,'progress',next_progress));
end $$;
revoke all on function public.update_my_task(uuid,text,integer) from public,anon;
grant execute on function public.update_my_task(uuid,text,integer) to authenticated;

create or replace function public.mark_notification_read(target_notification_id uuid)
returns void language sql security definer set search_path=public,pg_temp as $$
 update notifications set read_at=coalesce(read_at,now()) where id=target_notification_id and user_id=auth.uid();
$$;
revoke all on function public.mark_notification_read(uuid) from public,anon;
grant execute on function public.mark_notification_read(uuid) to authenticated;

create or replace function public.notify_work_assignment() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare task_title text;
begin
 select title into task_title from work_tasks where id=new.task_id;
 insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
 values(new.organization_id,new.user_id,'task_assigned','Nueva tarea asignada',task_title,'/my-work','task:'||new.task_id)
 on conflict(user_id,deduplication_key) do nothing;return new;
end $$;
create trigger notify_after_task_assignment after insert on public.work_task_assignees for each row execute function public.notify_work_assignment();

create or replace function public.notify_calendar_assignment() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare event_title text;
begin
 select title into event_title from calendar_events where id=new.event_id;
 insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
 values(new.organization_id,new.user_id,'event_assigned','Nuevo evento en tu calendario',event_title,'/my-work','event:'||new.event_id)
 on conflict(user_id,deduplication_key) do nothing;return new;
end $$;
create trigger notify_after_calendar_assignment after insert on public.calendar_event_assignees for each row execute function public.notify_calendar_assignment();

create or replace function public.notify_approved_request() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.status='approved' and old.status is distinct from new.status then
  insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
  values(new.organization_id,new.requester_id,'request_approved','Solicitud aprobada',coalesce(new.title,new.code),'/workspace/requests?id='||new.id,'request-approved:'||new.id)
  on conflict(user_id,deduplication_key) do nothing;
 end if;return new;
end $$;
create trigger notify_after_request_approved after update of status on public.internal_requests for each row execute function public.notify_approved_request();

create or replace function public.generate_due_task_notifications()
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare inserted_count integer;
begin
 insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
 select t.organization_id,a.user_id,'task_due','Tarea próxima a vencer',t.title,'/my-work','task-due:'||t.id||':'||current_date
 from work_tasks t join work_task_assignees a on a.task_id=t.id
 where t.status in ('pending','in_progress','blocked') and t.due_at>=now() and t.due_at<now()+interval '24 hours'
 on conflict(user_id,deduplication_key) do nothing;
 get diagnostics inserted_count=row_count;return inserted_count;
end $$;
revoke all on function public.generate_due_task_notifications() from public,anon,authenticated;
grant execute on function public.generate_due_task_notifications() to service_role;

create or replace function public.work_people(org uuid)
returns table(user_id uuid,full_name text,work_email text) language sql security definer stable set search_path=public,pg_temp as $$
 select pe.auth_user_id,pe.full_name,pe.work_email from personnel_employees pe
 where pe.organization_id=org and pe.auth_user_id is not null and pe.employment_status='active'
 and has_organization_permission(org,'manage_work') order by pe.full_name;
$$;
revoke all on function public.work_people(uuid) from public,anon;
grant execute on function public.work_people(uuid) to authenticated;

create or replace function public.create_assigned_task(org uuid,task_title text,task_description text,task_priority text,task_due_at timestamptz,assignee uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare created_id uuid;
begin
 if not has_organization_permission(org,'manage_work') then raise exception 'WORK_FORBIDDEN' using errcode='42501';end if;
 if not exists(select 1 from memberships where user_id=assignee and organization_id=org and status='active') then raise exception 'ASSIGNEE_INVALID' using errcode='22023';end if;
 insert into work_tasks(organization_id,title,description,priority,due_at,created_by)
 values(org,trim(task_title),coalesce(task_description,''),task_priority,task_due_at,auth.uid()) returning id into created_id;
 insert into work_task_assignees(task_id,organization_id,user_id) values(created_id,org,assignee);
 return created_id;
end $$;
revoke all on function public.create_assigned_task(uuid,text,text,text,timestamptz,uuid) from public,anon;
grant execute on function public.create_assigned_task(uuid,text,text,text,timestamptz,uuid) to authenticated;

create or replace function public.create_assigned_event(org uuid,event_title text,event_description text,event_starts_at timestamptz,event_ends_at timestamptz,event_location text,assignee uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare created_id uuid;
begin
 if not has_organization_permission(org,'manage_work') then raise exception 'WORK_FORBIDDEN' using errcode='42501';end if;
 if not exists(select 1 from memberships where user_id=assignee and organization_id=org and status='active') then raise exception 'ASSIGNEE_INVALID' using errcode='22023';end if;
 insert into calendar_events(organization_id,title,description,starts_at,ends_at,location,created_by)
 values(org,trim(event_title),coalesce(event_description,''),event_starts_at,event_ends_at,nullif(trim(event_location),''),auth.uid()) returning id into created_id;
 insert into calendar_event_assignees(event_id,organization_id,user_id) values(created_id,org,assignee);
 return created_id;
end $$;
revoke all on function public.create_assigned_event(uuid,text,text,timestamptz,timestamptz,text,uuid) from public,anon;
grant execute on function public.create_assigned_event(uuid,text,text,timestamptz,timestamptz,text,uuid) to authenticated;

create or replace function public.link_personnel_identity(target_user_id uuid,target_email text)
returns void language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare employee record;
begin
 for employee in select id,organization_id,full_name from public.personnel_employees where lower(trim(work_email))=lower(trim(target_email)) and employment_status='active' loop
  update public.personnel_employees set auth_user_id=target_user_id,updated_at=now() where id=employee.id;
  insert into public.profiles(id,display_name,status) values(target_user_id,employee.full_name,'active') on conflict(id) do nothing;
  insert into public.memberships(user_id,organization_id,role,status) values(target_user_id,employee.organization_id,'employee','active') on conflict(user_id,organization_id) do nothing;
 end loop;
end $$;
revoke all on function public.link_personnel_identity(uuid,text) from public,anon,authenticated;
grant execute on function public.link_personnel_identity(uuid,text) to service_role;
do $$ declare u record;begin for u in select id,email from auth.users where email is not null loop perform public.link_personnel_identity(u.id,u.email);end loop;end $$;
create or replace function public.on_auth_user_link_personnel() returns trigger language plpgsql security definer set search_path=public,auth,pg_temp as $$
begin perform public.link_personnel_identity(new.id,new.email);return new;end $$;
drop trigger if exists link_personnel_after_auth_user on auth.users;
create trigger link_personnel_after_auth_user after insert or update of email on auth.users for each row execute function public.on_auth_user_link_personnel();
