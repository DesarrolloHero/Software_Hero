-- Permisos de cotizaciones y lectura por RLS. La matriz final por rol está pendiente:
-- por ahora solo el owner recibe permisos (mínimo privilegio para los demás roles).

alter table public.role_permissions drop constraint if exists role_permissions_permission_check;
alter table public.role_permissions add constraint role_permissions_permission_check check (permission in (
 'view_dashboard','view_assets','edit_assets','delete_assets','manage_users','view_audit',
 'view_personnel','manage_personnel','view_personnel_sensitive','view_providers','manage_providers',
 'view_clients','manage_clients','create_requests','manage_requests','assign_requests','view_all_requests',
 'view_calendar','view_tasks','update_own_tasks','view_notifications','manage_work',
 'view_deployments','manage_deployments',
 'view_quotes','manage_quotes','approve_quote_margin'
));

insert into public.role_permissions(role,permission) values
 ('owner','view_quotes'),('owner','manage_quotes'),('owner','approve_quote_margin')
on conflict do nothing;

-- Lectura: cualquier usuario con view_quotes, activo y con AAL2 (lo aplica has_organization_permission).
create policy quote_clients_read on public.quote_clients for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
create policy quote_executives_read on public.quote_executives for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
create policy quote_suppliers_read on public.quote_suppliers for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
create policy quote_categories_read on public.quote_categories for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
create policy quotes_read on public.quotes for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
create policy quote_lines_read on public.quote_lines for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));
create policy quote_audit_read on public.quote_audit for select to authenticated
 using (public.has_organization_permission(organization_id, 'view_quotes'));

grant select on public.quote_clients, public.quote_executives, public.quote_suppliers, public.quote_categories,
 public.quotes, public.quote_lines, public.quote_audit, public.quote_summary to authenticated;
