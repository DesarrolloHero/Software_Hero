import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import {
  ApplicationsDirectory,
  type ApplicationRecord,
} from "@/app/applications/applications-directory";
import "@/app/applications/applications.css";

export async function ApplicationsPage() {
  const { identity, effective } = await requireEffectivePermission("view_assets");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");

  const client = await createSupabaseServerClient();
  const result = await client
    .from("applications")
    .select(
      "id,organization_id,name,description,application_type,url,status,status_note,status_checked_at,environment,owner,repository_url,hosting_provider,server_name,domains,database_refs,integration_refs,last_deployed_at,documentation_url,last_reviewed_at",
    )
    .eq("organization_id", membership.organization.id)
    .order("name");

  if (result.error) throw new Error("No fue posible consultar el catálogo de aplicaciones.");

  return (
    <WorkspaceShell
      module="applications"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <div className="applications-page">
        <header className="applications-header">
          <div>
            <p className="applications-eyebrow">OPERACIÓN / APLICACIONES</p>
            <h1>Aplicaciones</h1>
            <p>
              Catálogo de herramientas, responsables y relaciones técnicas de{" "}
              {membership.organization.name}.
            </p>
          </div>
          <span className="applications-source">
            <i /> DATOS SUPABASE
          </span>
        </header>
        <p className="applications-scope-note">
          El catálogo guarda metadatos. No comprueba disponibilidad ni guarda contraseñas, tokens o
          claves.
        </p>
        <ApplicationsDirectory
          organizationId={membership.organization.id}
          rows={(result.data ?? []) as ApplicationRecord[]}
          canManage={effective.permissions.includes("edit_assets")}
          canArchive={effective.permissions.includes("delete_assets")}
        />
      </div>
    </WorkspaceShell>
  );
}
