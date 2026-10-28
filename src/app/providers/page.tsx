import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { getEffectivePermissions } from "@/server/auth/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { ProviderDirectory } from "./provider-directory";

type ActiveMembership = Awaited<
  ReturnType<typeof requireEffectivePermission>
>["identity"]["memberships"][number];

export type ProviderRow = {
  id: string;
  organization_id: string;
  name: string;
  contact: string | null;
  is_formal: boolean | null;
  service: string;
  account_manager: string | null;
  notes: string | null;
  status: "active" | "inactive";
};

async function loadOrganization(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  membership: ActiveMembership,
) {
  const [effective, result] = await Promise.all([
    getEffectivePermissions(client, membership.organization.id),
    client
      .from("providers")
      .select("id,organization_id,name,contact,is_formal,service,account_manager,notes,status")
      .eq("organization_id", membership.organization.id)
      .order("name"),
  ]);
  if (result.error)
    throw new Error(`No fue posible consultar proveedores: ${result.error.message}`);
  return {
    organization: membership.organization,
    providers: (result.data ?? []) as ProviderRow[],
    canManage: effective.permissions.includes("manage_providers"),
  };
}

export default async function ProvidersPage() {
  const { identity, effective } = await requireEffectivePermission("view_providers");
  const client = await createSupabaseServerClient();
  const memberships = identity.memberships.filter((membership) => membership.status === "active");
  const organizations = await Promise.all(
    memberships.map((membership) => loadOrganization(client, membership)),
  );

  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  return (
    <WorkspaceShell
      module="providers"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <div className="app-shell">
        <header className="topbar">
          <div>
            <Link className="back-link" href="/dashboard">
              ← Volver al panel
            </Link>
            <p className="eyebrow">ADMINISTRACIÓN / PROVEEDORES</p>
            <h1>Directorio de proveedores</h1>
            <p className="lede">
              Contactos y servicios separados por organización y protegidos con RLS.
            </p>
          </div>
          <span className="demo-badge">DATOS SUPABASE</span>
        </header>
        <ProviderDirectory organizations={organizations} />
      </div>
    </WorkspaceShell>
  );
}
