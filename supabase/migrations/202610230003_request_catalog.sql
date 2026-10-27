-- Initial request catalogue and owner routing for every organization.
-- Re-running this migration is safe: categories are keyed by organization/name.
insert into public.role_permissions (role, permission)
values
  ('owner', 'create_requests'),
  ('owner', 'manage_requests'),
  ('owner', 'assign_requests'),
  ('owner', 'view_all_requests')
on conflict do nothing;

insert into public.request_categories (
  id,
  organization_id,
  name,
  description,
  active,
  sort_order,
  responsible_area,
  subtypes,
  team_visible,
  cancellation_allowed,
  approval_required,
  reopen_days
)
select
  gen_random_uuid(),
  organization.id,
  category.name,
  category.description,
  true,
  category.sort_order,
  category.responsible_area,
  category.subtypes,
  false,
  true,
  false,
  7
from public.organizations organization
cross join (
  values
    (
      'Compras y pagos',
      'Solicita una compra, pago, reembolso o anticipo.',
      10,
      'Administración',
      array['Compra', 'Pago a proveedor', 'Reembolso', 'Anticipo']::text[]
    ),
    (
      'Tecnología y accesos',
      'Solicita soporte técnico, equipos, software o permisos de acceso.',
      20,
      'Tecnología',
      array['Soporte técnico', 'Equipo', 'Software', 'Acceso']::text[]
    ),
    (
      'Talento humano',
      'Gestiona certificados, permisos, novedades y necesidades laborales.',
      30,
      'Talento humano',
      array['Certificado', 'Permiso', 'Novedad', 'Dotación']::text[]
    ),
    (
      'Producción y operación',
      'Solicita recursos o apoyo para una producción o actividad operativa.',
      40,
      'Operaciones',
      array['Producción', 'Logística', 'Proveedor', 'Otro']::text[]
    )
) as category(name, description, sort_order, responsible_area, subtypes)
on conflict (organization_id, name) do update
set
  description = excluded.description,
  active = true,
  sort_order = excluded.sort_order,
  responsible_area = excluded.responsible_area,
  subtypes = excluded.subtypes,
  cancellation_allowed = excluded.cancellation_allowed,
  approval_required = excluded.approval_required,
  reopen_days = excluded.reopen_days;

-- Route each category to every active owner of its organization. The first
-- active owner is also selected as the automatic assignee for new requests.
insert into public.request_recipients (organization_id, category_id, user_id, leads_category)
select category.organization_id, category.id, membership.user_id, true
from public.request_categories category
join public.memberships membership
  on membership.organization_id = category.organization_id
 and membership.role = 'owner'
 and membership.status = 'active'
join public.profiles profile
  on profile.id = membership.user_id
 and profile.status = 'active'
where category.active
on conflict (category_id, user_id) do update
set leads_category = true;

update public.request_categories category
set default_assignee = (
  select membership.user_id
  from public.memberships membership
  join public.profiles profile
    on profile.id = membership.user_id
   and profile.status = 'active'
  where membership.organization_id = category.organization_id
    and membership.role = 'owner'
    and membership.status = 'active'
  order by membership.created_at, membership.user_id
  limit 1
)
where category.active
  and exists (
    select 1
    from public.memberships membership
    join public.profiles profile
      on profile.id = membership.user_id
     and profile.status = 'active'
    where membership.organization_id = category.organization_id
      and membership.role = 'owner'
      and membership.status = 'active'
  );
