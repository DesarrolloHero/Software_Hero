import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { getEffectivePermissions } from "@/server/auth/identity";
import { usesDemoAuth } from "@/server/auth/mode";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { loadPermissionMembers } from "./actions";
import { PermissionSettings, type PermissionOrganization } from "./permission-settings";

export default async function PermissionAdministrationPage({
  searchParams,
}: {
  searchParams: Promise<{ organization?: string; email?: string }>;
}) {
  const { organization, email } = await searchParams;
  const { identity, effective } = await requireEffectivePermission("manage_users");
  const activeMemberships = identity.memberships.filter(
    (membership) => membership.status === "active",
  );
  let organizations: PermissionOrganization[] = [];
  if (usesDemoAuth()) {
    organizations = activeMemberships.map(({ organization: item }) => ({
      id: item.id,
      name: item.name,
    }));
  } else {
    const client = await createSupabaseServerClient();
    const rows = await Promise.all(
      activeMemberships.map(async (membership) => {
        try {
          const permissions = await getEffectivePermissions(client, membership.organization.id);
          return permissions.permissions.includes("manage_users")
            ? { id: membership.organization.id, name: membership.organization.name }
            : null;
        } catch {
          return null;
        }
      }),
    );
    organizations = rows.filter((row): row is PermissionOrganization => row !== null);
  }

  const selected = organizations.find((item) => item.id === organization) ?? organizations[0];
  const isDemo = usesDemoAuth();
  const members = selected && !isDemo ? await loadPermissionMembers(selected.id) : [];
  const currentMembership = activeMemberships.find(
    (membership) => membership.id === effective.membershipId,
  );

  return (
    <WorkspaceShell
      module="admin"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={currentMembership?.organization.name ?? selected?.name ?? "Administración"}
    >
      <main className="admin-page">
        <header className="admin-page-heading">
          <div>
            <p className="section-kicker">GESTIÓN INTERNA</p>
            <h1>Permisos del equipo</h1>
            <p>Configura a qué módulos puede acceder cada persona en HERO o Nimbo.</p>
          </div>
          <Link className="admin-account-link" href="/admin">
            ← Administración
          </Link>
        </header>
        {isDemo ? (
          <div className="admin-empty-card">
            <strong>La configuración real de permisos está disponible al conectar Supabase.</strong>
            <p>En modo de demostración no se realizan cambios en cuentas ni organizaciones.</p>
          </div>
        ) : selected ? (
          <PermissionSettings
            organizations={organizations}
            initialOrganizationId={selected.id}
            initialMembers={members}
            initialEmail={email}
          />
        ) : (
          <div className="admin-empty-card">
            <strong>No tienes organizaciones donde administrar accesos.</strong>
            <p>Se requiere el permiso de administración de usuarios en cada organización.</p>
          </div>
        )}
      </main>
    </WorkspaceShell>
  );
}
