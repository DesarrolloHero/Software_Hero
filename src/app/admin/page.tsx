import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { Icon } from "@/components/workspace/ui";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { getEffectivePermissions } from "@/server/auth/identity";
import { usesDemoAuth } from "@/server/auth/mode";
import { createSupabaseServerClient } from "@/server/supabase/server";
import "./admin.css";

export default async function AdminPage() {
  const { identity, effective } = await requireEffectivePermission("manage_users");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");

  const client = usesDemoAuth() ? null : await createSupabaseServerClient();
  const organizations = client
    ? await Promise.all(
        identity.memberships
          .filter((item) => item.status === "active")
          .map(async (item) => {
            try {
              const permissions = await getEffectivePermissions(client, item.organization.id);
              if (!permissions.permissions.includes("view_personnel")) return null;
              const { count, error } = await client
                .from("personnel_employees")
                .select("id", { count: "exact", head: true })
                .eq("organization_id", item.organization.id);
              return {
                id: item.organization.id,
                name: item.organization.name,
                peopleCount: error ? null : (count ?? 0),
              };
            } catch {
              return null;
            }
          }),
      ).then((rows) => rows.filter((row): row is NonNullable<typeof row> => row !== null))
    : [];

  return (
    <WorkspaceShell
      module="admin"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <main className="admin-page">
        <header className="admin-page-heading">
          <div>
            <p className="section-kicker">GESTIÓN INTERNA</p>
            <h1>Panel de administración</h1>
            <p>Accesos al personal y a las herramientas de gestión de tus organizaciones.</p>
          </div>
          <Link className="admin-account-link" href="/workspace/settings">
            <Icon name="settings" size={17} /> Ajustes de mi cuenta
          </Link>
        </header>

        <section className="admin-panel-section" aria-labelledby="admin-personnel-title">
          <div className="admin-section-heading">
            <div>
              <p className="section-kicker">PERSONAL POR ORGANIZACIÓN</p>
              <h2 id="admin-personnel-title">Directorio de personas</h2>
            </div>
            <div className="admin-section-links">
              <Link className="admin-text-link" href="/admin/permissions">
                Administrar permisos →
              </Link>
              {organizations.length ? (
                <Link className="admin-text-link" href="/personnel">
                  Abrir directorio completo →
                </Link>
              ) : null}
            </div>
          </div>

          {organizations.length ? (
            <div className="admin-organization-grid">
              {organizations.map((organization) => (
                <Link
                  className="admin-organization-card"
                  href={`/personnel?organization=${encodeURIComponent(organization.id)}`}
                  key={organization.id}
                >
                  <span className="admin-card-icon">
                    <Icon name="users" size={21} />
                  </span>
                  <span className="admin-organization-copy">
                    <strong>{organization.name}</strong>
                    <small>
                      {organization.peopleCount === null
                        ? "Consultar directorio"
                        : `${organization.peopleCount} personas registradas`}
                    </small>
                  </span>
                  <Icon name="arrow" size={18} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="admin-empty-card">
              <Icon name="users" size={22} />
              <div>
                <strong>Directorio disponible al conectar una organización</strong>
                <p>
                  En producción se mostrarán aquí las organizaciones a las que tienes acceso, como
                  Agencia Hero y Nimbo.
                </p>
              </div>
            </div>
          )}
        </section>

        {effective.permissions.includes("manage_work") ? (
          <section className="admin-panel-section" aria-labelledby="admin-tools-title">
            <div className="admin-section-heading">
              <div>
                <p className="section-kicker">OPERACIÓN DEL EQUIPO</p>
                <h2 id="admin-tools-title">Herramientas de gestión</h2>
              </div>
            </div>
            <div className="admin-tools-grid">
              <Link className="admin-tool-card" href="/admin/overview">
                <Icon name="chart" size={21} />
                <span>
                  <strong>Resultados de la empresa</strong>
                  <small>Solicitudes, tareas y actividad por organización.</small>
                </span>
                <Icon name="arrow" size={18} />
              </Link>
              <Link className="admin-tool-card" href="/admin/work">
                <Icon name="calendar" size={21} />
                <span>
                  <strong>Tareas y calendario</strong>
                  <small>Organiza el trabajo y los eventos del equipo.</small>
                </span>
                <Icon name="arrow" size={18} />
              </Link>
            </div>
          </section>
        ) : null}
      </main>
    </WorkspaceShell>
  );
}
