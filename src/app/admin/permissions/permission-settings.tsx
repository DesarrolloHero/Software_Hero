"use client";

import { useEffect, useState, useTransition } from "react";
import type { Permission } from "@/contracts/identity";
import type { PermissionMember } from "./actions";
import { loadPermissionMembers, saveMemberPermissions } from "./actions";

export type PermissionOrganization = { id: string; name: string };

export const permissionGroups: {
  title: string;
  items: { permission: Permission; label: string }[];
}[] = [
  {
    title: "Inicio y recursos",
    items: [
      { permission: "view_dashboard", label: "Ver panel" },
      { permission: "view_assets", label: "Ver recursos" },
      { permission: "edit_assets", label: "Editar recursos" },
      { permission: "delete_assets", label: "Eliminar recursos" },
      { permission: "view_audit", label: "Ver actividad" },
    ],
  },
  {
    title: "Personal y directorios",
    items: [
      { permission: "view_personnel", label: "Ver personal" },
      { permission: "manage_personnel", label: "Administrar personal" },
      { permission: "view_personnel_sensitive", label: "Ver información sensible del personal" },
      { permission: "view_providers", label: "Ver proveedores" },
      { permission: "manage_providers", label: "Administrar proveedores" },
      { permission: "view_clients", label: "Ver clientes" },
      { permission: "manage_clients", label: "Administrar clientes" },
    ],
  },
  {
    title: "Solicitudes",
    items: [
      { permission: "create_requests", label: "Crear solicitudes" },
      { permission: "manage_requests", label: "Gestionar solicitudes asignadas" },
      { permission: "assign_requests", label: "Asignar solicitudes" },
      { permission: "view_all_requests", label: "Ver todas las solicitudes" },
    ],
  },
  {
    title: "Trabajo y calendario",
    items: [
      { permission: "view_calendar", label: "Ver calendario" },
      { permission: "view_tasks", label: "Ver tareas" },
      { permission: "update_own_tasks", label: "Actualizar tareas propias" },
      { permission: "view_notifications", label: "Ver notificaciones" },
      { permission: "manage_work", label: "Administrar tareas y calendario" },
    ],
  },
  {
    title: "Despliegues y cotizaciones",
    items: [
      { permission: "view_deployments", label: "Ver despliegues" },
      { permission: "manage_deployments", label: "Administrar despliegues" },
      { permission: "view_quotes", label: "Ver cotizaciones" },
      { permission: "manage_quotes", label: "Administrar cotizaciones" },
      { permission: "approve_quote_margin", label: "Aprobar márgenes de cotización" },
    ],
  },
];

export function PermissionSettings({
  organizations,
  initialOrganizationId,
  initialMembers,
  initialEmail,
}: {
  organizations: PermissionOrganization[];
  initialOrganizationId: string;
  initialMembers: PermissionMember[];
  initialEmail?: string;
}) {
  const [organizationId, setOrganizationId] = useState(initialOrganizationId);
  const [members, setMembers] = useState(initialMembers);
  const [drafts, setDrafts] = useState<Record<string, Permission[]>>({});
  const normalizedInitialEmail = initialEmail?.trim().toLowerCase();
  const [openUser, setOpenUser] = useState<string | null>(
    () =>
      initialMembers.find((member) => member.email.trim().toLowerCase() === normalizedInitialEmail)
        ?.user_id ?? null,
  );
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  function selectOrganization(nextId: string) {
    setOrganizationId(nextId);
    setOpenUser(null);
    setNotice("");
    startTransition(async () => {
      try {
        const nextMembers = await loadPermissionMembers(nextId);
        setMembers(nextMembers);
        setDrafts({});
        setOpenUser(
          nextMembers.find((member) => member.email.trim().toLowerCase() === normalizedInitialEmail)
            ?.user_id ?? null,
        );
      } catch {
        setMembers([]);
        setNotice("No fue posible cargar los accesos de esa organización.");
      }
    });
  }

  function selectedPermissions(member: PermissionMember) {
    return drafts[member.user_id] ?? member.permissions;
  }

  function toggle(member: PermissionMember, permission: Permission) {
    setDrafts((current) => {
      const selected = new Set(current[member.user_id] ?? member.permissions);
      if (selected.has(permission)) selected.delete(permission);
      else selected.add(permission);
      return { ...current, [member.user_id]: [...selected] };
    });
  }

  function save(member: PermissionMember) {
    startTransition(async () => {
      const result = await saveMemberPermissions({
        organizationId,
        userId: member.user_id,
        permissions: selectedPermissions(member),
      });
      setNotice(result.message);
      if (result.ok) {
        setMembers((current) =>
          current.map((row) =>
            row.user_id === member.user_id
              ? { ...row, permissions: selectedPermissions(member), customized: true }
              : row,
          ),
        );
        setDrafts((current) => {
          const next = { ...current };
          delete next[member.user_id];
          return next;
        });
      }
    });
  }

  return (
    <div className="admin-permissions">
      <label className="admin-permissions-organization">
        <span>Organización</span>
        <select value={organizationId} onChange={(event) => selectOrganization(event.target.value)}>
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </label>
      <p className="admin-permissions-note">
        Los cambios aplican solo a la organización seleccionada. El permiso para administrar accesos
        se reserva a las cuentas propietarias.
      </p>
      {notice ? (
        <p className="admin-permissions-notice" role="status">
          {notice}
        </p>
      ) : null}
      {pending ? (
        <p className="admin-permissions-loading" role="status">
          Cargando…
        </p>
      ) : null}
      {!pending && members.length === 0 ? (
        <div className="admin-empty-card">
          <strong>
            {normalizedInitialEmail
              ? "No encontramos una cuenta vinculada a este correo."
              : "No hay cuentas para configurar en esta organización."}
          </strong>
          {normalizedInitialEmail ? (
            <p>
              Confirma que la persona aceptó la invitación y que su correo de acceso coincide con el
              correo laboral.
            </p>
          ) : null}
        </div>
      ) : null}
      {!pending &&
      members.length > 0 &&
      normalizedInitialEmail &&
      !members.some((member) => member.email.trim().toLowerCase() === normalizedInitialEmail) ? (
        <div className="admin-empty-card">
          <strong>No encontramos una cuenta vinculada a {normalizedInitialEmail}.</strong>
          <p>
            Confirma que la persona aceptó la invitación y que su correo de acceso coincide con el
            correo laboral.
          </p>
        </div>
      ) : null}
      <div className="admin-member-list">
        {members.map((member) => {
          const expanded = openUser === member.user_id;
          const selected = selectedPermissions(member);
          const changed = drafts[member.user_id] !== undefined;
          return (
            <article className="admin-member-card" key={member.membership_id}>
              <div className="admin-member-heading">
                <div>
                  <h3>{member.display_name}</h3>
                  <p>{member.email}</p>
                  <p>
                    Rol:{" "}
                    {member.role === "employee"
                      ? "Empleado"
                      : member.role === "operator"
                        ? "Operador"
                        : member.role === "viewer"
                          ? "Solo lectura"
                          : member.role}{" "}
                    · {member.membership_status === "active" ? "Activo" : member.membership_status}
                  </p>
                  <small>
                    {member.customized
                      ? "Permisos personalizados"
                      : "Permisos predeterminados del rol"}
                  </small>
                </div>
                <button
                  type="button"
                  className="button-secondary"
                  aria-expanded={expanded}
                  onClick={() => setOpenUser(expanded ? null : member.user_id)}
                >
                  {expanded ? "Cerrar" : "Configurar permisos"}
                </button>
              </div>
              {expanded ? (
                <>
                  <div className="admin-permission-groups">
                    {permissionGroups.map((group) => (
                      <fieldset key={group.title}>
                        <legend>{group.title}</legend>
                        {group.items.map(({ permission, label }) => (
                          <label
                            className={`permission-option${selected.includes(permission) ? " permission-option-selected" : ""}`}
                            key={permission}
                          >
                            <input
                              type="checkbox"
                              checked={selected.includes(permission)}
                              onChange={() => toggle(member, permission)}
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </fieldset>
                    ))}
                  </div>
                  <div className="admin-permission-actions">
                    <button
                      className="button-secondary"
                      type="button"
                      disabled={!changed || pending}
                      onClick={() =>
                        setDrafts((current) => {
                          const next = { ...current };
                          delete next[member.user_id];
                          return next;
                        })
                      }
                    >
                      Cancelar cambios
                    </button>
                    <button
                      className="button-primary"
                      type="button"
                      disabled={!changed || pending}
                      onClick={() => save(member)}
                    >
                      Guardar permisos
                    </button>
                  </div>
                </>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function PersonnelPermissionEditor({
  organizationId,
  email,
}: {
  organizationId: string;
  email: string;
}) {
  const normalizedEmail = email.trim().toLowerCase();
  const [member, setMember] = useState<PermissionMember | null>(null);
  const [selected, setSelected] = useState<Permission[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    void loadPermissionMembers(organizationId)
      .then((rows) => {
        if (!active) return;
        const found =
          rows.find((row) => row.email.trim().toLowerCase() === normalizedEmail) ?? null;
        setMember(found);
        setSelected(found?.permissions ?? []);
        setMessage("");
      })
      .catch(() => {
        if (active) setMessage("No fue posible cargar los permisos de esta persona.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [organizationId, normalizedEmail]);

  function toggle(permission: Permission) {
    setSelected((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  }

  function save() {
    if (!member) return;
    startTransition(async () => {
      const result = await saveMemberPermissions({
        organizationId,
        userId: member.user_id,
        permissions: selected,
      });
      setMessage(result.message);
      if (result.ok) {
        setMember({ ...member, permissions: selected, customized: true });
      }
    });
  }

  if (loading)
    return (
      <p className="admin-permissions-loading" role="status">
        Cargando permisos…
      </p>
    );
  if (!member) {
    return (
      <p className="admin-permissions-note" role="status">
        {message ||
          "Esta persona aún no tiene una cuenta vinculada. Confirma que aceptó la invitación con su correo laboral."}
      </p>
    );
  }

  return (
    <div className="personnel-inline-permissions">
      <div>
        <strong>
          Rol:{" "}
          {member.role === "employee"
            ? "Empleado"
            : member.role === "operator"
              ? "Operador"
              : member.role === "viewer"
                ? "Solo lectura"
                : member.role}
        </strong>
        <p>
          Selecciona los permisos de esta persona en esta organización. La administración de
          usuarios se reserva a las cuentas propietarias.
        </p>
      </div>
      <div className="admin-permission-groups">
        {permissionGroups.map((group) => (
          <fieldset key={group.title}>
            <legend>{group.title}</legend>
            {group.items.map(({ permission, label }) => (
              <label
                className={`permission-option${selected.includes(permission) ? " permission-option-selected" : ""}`}
                key={permission}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(permission)}
                  onChange={() => toggle(permission)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      {message ? (
        <p className="admin-permissions-notice" role="status">
          {message}
        </p>
      ) : null}
      <div className="admin-permission-actions">
        <button className="button-primary" type="button" disabled={pending} onClick={save}>
          {pending ? "Guardando…" : "Guardar permisos"}
        </button>
      </div>
    </div>
  );
}
