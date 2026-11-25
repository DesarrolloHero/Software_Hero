-- Alertas de solicitudes: avisos a receptores, asignados y solicitantes, más recordatorios de vencimiento.
-- Reutiliza la tabla notifications; deduplication_key evita duplicados por evento.

create or replace function public.notify_request_alert() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 -- Solicitud enviada: avisa a los receptores de la categoría.
 if new.status in ('open','under_review') and (old.status is distinct from new.status) and old.status='draft' then
  insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
  select new.organization_id,r.user_id,'request_submitted','Nueva solicitud recibida',new.code||' · '||new.title,'/workspace/requests?id='||new.id,'request-submitted:'||new.id
  from request_recipients r join memberships m on m.user_id=r.user_id and m.organization_id=r.organization_id
  where r.organization_id=new.organization_id and r.category_id=new.category_id and m.status='active'
  on conflict(user_id,deduplication_key) do nothing;
 end if;
 -- Información pedida: avisa al solicitante, una vez por versión.
 if new.status='needs_info' and old.status is distinct from new.status then
  insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
  values(new.organization_id,new.requester_id,'request_needs_info','Se requiere información',new.code||' · '||new.title,'/workspace/requests?id='||new.id,'request-needs-info:'||new.id||':'||new.version)
  on conflict(user_id,deduplication_key) do nothing;
 end if;
 -- Cambio de responsable: avisa al nuevo asignado.
 if new.assignee_id is not null and new.assignee_id is distinct from old.assignee_id then
  insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
  values(new.organization_id,new.assignee_id,'request_assigned','Solicitud asignada a ti',new.code||' · '||new.title,'/workspace/requests?id='||new.id,'request-assigned:'||new.id||':'||new.assignee_id)
  on conflict(user_id,deduplication_key) do nothing;
 end if;
 return new;
end $$;
drop trigger if exists notify_after_request_alert on public.internal_requests;
create trigger notify_after_request_alert after update of status,assignee_id on public.internal_requests
for each row execute function public.notify_request_alert();

-- Vencimientos de solicitudes abiertas dentro de las próximas 24 horas, para su responsable.
create or replace function public.generate_due_request_notifications()
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare inserted_count integer;
begin
 insert into notifications(organization_id,user_id,type,title,body,href,deduplication_key)
 select q.organization_id,q.assignee_id,'request_due','Solicitud próxima a vencer',q.code||' · '||q.title,'/workspace/requests?id='||q.id,'request-due:'||q.id||':'||current_date
 from internal_requests q
 where q.assignee_id is not null and q.status in ('open','under_review','pending','in_progress')
   and coalesce(q.committed_due_date,q.requested_due_date)=current_date
 on conflict(user_id,deduplication_key) do nothing;
 get diagnostics inserted_count=row_count;return inserted_count;
end $$;
revoke all on function public.generate_due_request_notifications() from public,anon,authenticated;
grant execute on function public.generate_due_request_notifications() to service_role;

-- Programación horaria si pg_cron está disponible (Supabase lo incluye). Si no, ejecutar las funciones desde un job externo.
do $$
begin
 if exists (select 1 from pg_available_extensions where name='pg_cron') then
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname='hero-due-alerts';
  perform cron.schedule('hero-due-alerts','0 * * * *',
   'select public.generate_due_task_notifications(); select public.generate_due_request_notifications();');
 end if;
end $$;
