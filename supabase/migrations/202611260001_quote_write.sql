-- Escritura de cotizaciones: guardar (crear/editar), anular, importación histórica y reglas de borrado.
-- Decisiones:
--  * Consecutivo por año (máximo del año + 1). Los históricos llegan a 1078 en 2026, así que el código
--    puede tener 3 o más dígitos: NNN-AA con NNN >= 3 dígitos.
--  * No se borran cotizaciones. Las líneas solo se pueden quitar mientras la cotización está en Borrador.
--  * Todo cambio pasa por la función quote_save (transaccional) y queda en la bitácora.

alter table public.quotes drop constraint if exists quotes_code_check;
alter table public.quotes add constraint quotes_code_check check (code ~ '^[0-9]{3,}-[0-9]{2}$');

drop sequence if exists public.quote_code_seq;

create or replace function public.quote_before_write() returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  next_n integer;
  yy text := to_char(current_date, 'YY');
begin
  if tg_table_name = 'quotes' then
    if tg_op = 'INSERT' then
      if new.code is null or new.code = '' then
        perform pg_advisory_xact_lock(hashtext('quote_code:' || new.organization_id::text || ':' || yy));
        select coalesce(max(substring(q.code from '^([0-9]+)-')::integer), 0) + 1 into next_n
          from public.quotes q
         where q.organization_id = new.organization_id and substring(q.code from '-([0-9]{2})$') = yy;
        -- lpad trunca si el número tiene más dígitos: solo se rellena por debajo de 1000.
        new.code := (case when next_n < 1000 then lpad(next_n::text, 3, '0') else next_n::text end) || '-' || yy;
      end if;
      if new.code !~ '^[0-9]{3,}-[0-9]{2}$' then
        raise exception 'El código de cotización debe tener formato NNN-AA';
      end if;
    end if;
    if tg_op = 'UPDATE' and new.code is distinct from old.code then
      raise exception 'El código de cotización no es editable';
    end if;
    if tg_op = 'UPDATE' and old.status in ('Facturada', 'Anulada') then
      raise exception 'La cotización % está % y no admite cambios', old.code, old.status;
    end if;
    select c.is_internal into new.client_is_internal
      from public.quote_clients c where c.organization_id = new.organization_id and c.id = new.client_id;
    if new.status in ('Ejecutada', 'Facturada') and new.execution_date > current_date
       and coalesce(current_setting('app.quote_import', true), '') <> 'on' then
      raise exception 'La fecha de ejecución no puede ser futura';
    end if;
    new.updated_at := now();
    return new;
  end if;

  -- quote_lines
  if exists (select 1 from public.quotes q where q.organization_id = new.organization_id and q.code = new.quote_code and q.status in ('Facturada', 'Anulada')) then
    raise exception 'La cotización % no admite cambios de líneas', new.quote_code;
  end if;
  return new;
end $$;

-- Las líneas solo se quitan en Borrador.
create or replace function public.quote_block_line_delete() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if exists (select 1 from public.quotes q where q.organization_id = old.organization_id and q.code = old.quote_code and q.status = 'Borrador') then
    return old;
  end if;
  raise exception 'Solo se pueden quitar líneas de cotizaciones en Borrador';
end $$;
drop trigger if exists quote_lines_no_delete on public.quote_lines;
create trigger quote_lines_delete_draft_only before delete on public.quote_lines
for each row execute function public.quote_block_line_delete();

-- El control de ejecución (costo y proveedor) se evalúa al confirmar la transacción,
-- para que vea las líneas ya guardadas por quote_save.
drop trigger if exists quotes_check_execution on public.quotes;
create constraint trigger quotes_check_execution after update of status on public.quotes
deferrable initially deferred for each row execute function public.quote_check_execution();

-- Bitácora también para líneas quitadas.
alter table public.quote_audit drop constraint if exists quote_audit_action_check;
alter table public.quote_audit add constraint quote_audit_action_check check (action in ('insert', 'update', 'delete'));
create or replace function public.quote_write_line_delete_audit() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.quote_audit(organization_id, quote_code, line_id, action, field, old_value, new_value)
  values (old.organization_id, old.quote_code, old.id, 'delete', 'linea', to_jsonb(old), null);
  return old;
end $$;
create trigger quote_lines_delete_audit after delete on public.quote_lines
for each row execute function public.quote_write_line_delete_audit();

-- Guardar cotización con sus líneas, en una sola transacción. Respeta RLS y el permiso manage_quotes.
create or replace function public.quote_save(payload jsonb) returns text language plpgsql set search_path = public, pg_temp as $$
declare
  org uuid := (payload->>'organization_id')::uuid;
  code_in text := nullif(payload->>'code', '');
  result_code text;
  ln jsonb;
  kept_ids text[] := '{}';
begin
  if not public.has_organization_permission(org, 'manage_quotes') then
    raise exception 'PERMISSION_DENIED: se requiere manage_quotes' using errcode = '42501';
  end if;

  if code_in is null then
    insert into public.quotes(organization_id, client_id, executive_id, event_name, quote_date, execution_date, status, invoice_number, cancel_reason, notes)
    values (org, payload->>'client_id', payload->>'executive_id', payload->>'event_name',
            (payload->>'quote_date')::date, (payload->>'execution_date')::date, coalesce(payload->>'status', 'Borrador'),
            nullif(payload->>'invoice_number', ''), nullif(payload->>'cancel_reason', ''), nullif(payload->>'notes', ''))
    returning code into result_code;
  else
    -- Primero líneas y después encabezado: así el estado nuevo (p. ej. Facturada) no bloquea las líneas.
    select q.code into result_code from public.quotes q where q.organization_id = org and q.code = code_in;
    if result_code is null then
      raise exception 'La cotización % no existe', code_in;
    end if;
  end if;

  for ln in select * from jsonb_array_elements(coalesce(payload->'lines', '[]'::jsonb)) loop
    -- Un id de línea nunca cambia de cotización: sin esta comprobación el upsert sobrescribiría la línea ajena.
    if nullif(ln->>'id', '') is not null and exists (
         select 1 from public.quote_lines l
          where l.organization_id = org and l.id = ln->>'id' and l.quote_code <> result_code) then
      raise exception 'La línea % pertenece a otra cotización', ln->>'id';
    end if;
    insert into public.quote_lines(organization_id, id, quote_code, category_id, supplier_id, description, days, quantity,
                                   unit_value, unit_cost, is_courtesy, courtesy_reason, approved_by)
    values (org,
            coalesce(nullif(ln->>'id', ''), gen_random_uuid()::text),
            result_code,
            nullif(ln->>'category_id', ''), nullif(ln->>'supplier_id', ''), ln->>'description',
            (ln->>'days')::numeric, (ln->>'quantity')::numeric, (ln->>'unit_value')::numeric, (ln->>'unit_cost')::numeric,
            coalesce((ln->>'is_courtesy')::boolean, false), nullif(ln->>'courtesy_reason', ''), nullif(ln->>'approved_by', ''))
    on conflict (organization_id, id) do update set
      category_id = excluded.category_id,
      supplier_id = excluded.supplier_id,
      description = excluded.description,
      days = excluded.days,
      quantity = excluded.quantity,
      unit_value = excluded.unit_value,
      unit_cost = excluded.unit_cost,
      is_courtesy = excluded.is_courtesy,
      courtesy_reason = excluded.courtesy_reason,
      approved_by = excluded.approved_by;
    kept_ids := kept_ids || (ln->>'id');
  end loop;

  -- Si el payload trae 'lines', las que no vengan se quitan. Solo en Borrador (lo exige el trigger).
  if payload ? 'lines' then
    delete from public.quote_lines l
     where l.organization_id = org and l.quote_code = result_code
       and not (l.id = any(kept_ids));
  end if;

  if code_in is not null then
  update public.quotes set
      client_id = payload->>'client_id',
      executive_id = payload->>'executive_id',
      event_name = payload->>'event_name',
      quote_date = (payload->>'quote_date')::date,
      execution_date = (payload->>'execution_date')::date,
      status = coalesce(payload->>'status', status),
      invoice_number = nullif(payload->>'invoice_number', ''),
      cancel_reason = nullif(payload->>'cancel_reason', ''),
      notes = nullif(payload->>'notes', '')
    where organization_id = org and code = result_code;
  end if;

  return result_code;
end $$;

-- Anular: nunca borra. Exige motivo (lo exige la restricción de la tabla).
create or replace function public.quote_cancel(org uuid, code_in text, reason text) returns text language plpgsql set search_path = public, pg_temp as $$
begin
  if not public.has_organization_permission(org, 'manage_quotes') then
    raise exception 'PERMISSION_DENIED: se requiere manage_quotes' using errcode = '42501';
  end if;
  update public.quotes set status = 'Anulada', cancel_reason = reason
   where organization_id = org and code = code_in and status <> 'Anulada';
  if not found then
    raise exception 'La cotización % no existe o ya está anulada', code_in;
  end if;
  return code_in;
end $$;

-- Importación histórica (solo service_role): cotizaciones ya ejecutadas, con sus alertas.
create or replace function public.quote_import_historical(payload jsonb) returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  org uuid := (payload->>'organization_id')::uuid;
  q jsonb; ln jsonb;
  n_quotes integer := 0; n_lines integer := 0;
begin
  perform set_config('app.quote_import', 'on', true);

  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'clients', '[]'::jsonb)) loop
    insert into public.quote_clients(organization_id, id, name, is_internal) values (org, ln->>'id', ln->>'name', coalesce((ln->>'is_internal')::boolean, false))
    on conflict (organization_id, id) do update set name = excluded.name, is_internal = excluded.is_internal;
  end loop;
  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'executives', '[]'::jsonb)) loop
    insert into public.quote_executives(organization_id, id, name) values (org, ln->>'id', ln->>'name')
    on conflict (organization_id, id) do update set name = excluded.name;
  end loop;
  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'suppliers', '[]'::jsonb)) loop
    insert into public.quote_suppliers(organization_id, id, name) values (org, ln->>'id', ln->>'name')
    on conflict (organization_id, id) do update set name = excluded.name;
  end loop;
  for ln in select * from jsonb_array_elements(coalesce(payload->'catalogs'->'categories', '[]'::jsonb)) loop
    insert into public.quote_categories(organization_id, id, name) values (org, ln->>'id', ln->>'name')
    on conflict (organization_id, id) do update set name = excluded.name;
  end loop;

  for q in select * from jsonb_array_elements(payload->'quotes') loop
    insert into public.quotes(organization_id, code, client_id, executive_id, event_name, quote_date, execution_date, status, invoice_number, notes, source_row)
    values (org, q->>'code', q->>'client_id', q->>'executive_id', q->>'event_name', (q->>'quote_date')::date, (q->>'execution_date')::date,
            'Ejecutada', nullif(q->>'invoice_number', ''), nullif(q->>'notes', ''), (q->>'source_row')::integer);
    n_quotes := n_quotes + 1;
    for ln in select * from jsonb_array_elements(q->'lines') loop
      insert into public.quote_lines(organization_id, id, quote_code, category_id, supplier_id, description, days, quantity,
                                     unit_value, unit_cost, is_courtesy, courtesy_reason, approved_by, source_row)
      values (org, ln->>'id', q->>'code', nullif(ln->>'category_id', ''), nullif(ln->>'supplier_id', ''), ln->>'description',
              (ln->>'days')::numeric, (ln->>'quantity')::numeric, (ln->>'unit_value')::numeric, (ln->>'unit_cost')::numeric,
              coalesce((ln->>'is_courtesy')::boolean, false), nullif(ln->>'courtesy_reason', ''), nullif(ln->>'approved_by', ''),
              (ln->>'source_row')::integer);
      n_lines := n_lines + 1;
    end loop;
  end loop;
  return jsonb_build_object('quotes', n_quotes, 'lines', n_lines);
end $$;
revoke all on function public.quote_import_historical(jsonb) from public, anon, authenticated;
grant execute on function public.quote_import_historical(jsonb) to service_role;

-- Permisos de escritura: solo con manage_quotes.
create policy quotes_insert on public.quotes for insert to authenticated
 with check (public.has_organization_permission(organization_id, 'manage_quotes'));
create policy quotes_update on public.quotes for update to authenticated
 using (public.has_organization_permission(organization_id, 'manage_quotes'))
 with check (public.has_organization_permission(organization_id, 'manage_quotes'));
create policy quote_lines_insert on public.quote_lines for insert to authenticated
 with check (public.has_organization_permission(organization_id, 'manage_quotes'));
create policy quote_lines_update on public.quote_lines for update to authenticated
 using (public.has_organization_permission(organization_id, 'manage_quotes'))
 with check (public.has_organization_permission(organization_id, 'manage_quotes'));
create policy quote_lines_delete on public.quote_lines for delete to authenticated
 using (public.has_organization_permission(organization_id, 'manage_quotes'));
grant insert, update on public.quotes to authenticated;
grant insert, update, delete on public.quote_lines to authenticated;
revoke all on function public.quote_save(jsonb) from public, anon;
revoke all on function public.quote_cancel(uuid, text, text) from public, anon;
grant execute on function public.quote_save(jsonb) to authenticated;
grant execute on function public.quote_cancel(uuid, text, text) to authenticated;
