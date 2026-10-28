import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { getEffectivePermissions } from "@/server/auth/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { ClientDirectory } from "./client-directory";

type ActiveMembership = Awaited<
  ReturnType<typeof requireEffectivePermission>
>["identity"]["memberships"][number];

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error) {
    const value = error as { code?: unknown; message?: unknown; details?: unknown };
    return [value.code, value.message, value.details]
      .filter((part): part is string => typeof part === "string" && part.length > 0)
      .join(": ");
  }
  return String(error);
}

export type ClientRow = {
  id: string;
  organization_id: string;
  source_row: number | null;
  classification_one: string | null;
  classification_two: string | null;
  name: string;
  identification: string | null;
  address: string | null;
  phones: string | null;
  city: string | null;
  status: "active" | "inactive";
};

async function loadOrganization(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  membership: ActiveMembership,
) {
  const [effective, result] = await Promise.all([
    getEffectivePermissions(client, membership.organization.id),
    client
      .from("clients")
      .select(
        "id,organization_id,source_row,classification_one,classification_two,name,identification,address,phones,city,status",
      )
      .eq("organization_id", membership.organization.id)
      .order("name"),
  ]);
  if (result.error) {
    throw new Error(`No fue posible consultar clientes: ${errorMessage(result.error)}`);
  }
  return {
    organization: membership.organization,
    clients: (result.data ?? []) as ClientRow[],
    canManage: effective.permissions.includes("manage_clients"),
  };
}

export default async function ClientsPage() {
  const { identity, effective } = await requireEffectivePermission("view_clients");
  const client = await createSupabaseServerClient();
  const memberships = identity.memberships.filter((membership) => membership.status === "active");
  const organizations = await Promise.all(
    memberships.map((membership) => loadOrganization(client, membership)),
  );

  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  return (
    <WorkspaceShell
      module="clients"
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
            <p className="eyebrow">COMERCIAL / CLIENTES</p>
            <h1>Directorio de clientes</h1>
            <p className="lede">
              Registro centralizado por organización, protegido por permisos y RLS.
            </p>
          </div>
          <span className="demo-badge">DATOS SUPABASE</span>
        </header>
        <ClientDirectory organizations={organizations} />
      </div>
    </WorkspaceShell>
  );
}
