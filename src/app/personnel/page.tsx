import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { getEffectivePermissions } from "@/server/auth/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { PersonnelDirectory } from "./personnel-directory";

type ActiveMembership = Awaited<
  ReturnType<typeof requireEffectivePermission>
>["identity"]["memberships"][number];

export type PersonnelDirectoryRow = {
  id: string;
  organization_id: string;
  employee_number: string;
  full_name: string;
  clothing_size: string | null;
  job_title: string;
  contract_type: string;
  hire_date: string;
  work_email: string;
  employment_status: "active" | "inactive";
};

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error) {
    const candidate = error as { message?: unknown; details?: unknown; code?: unknown };
    return [candidate.code, candidate.message, candidate.details]
      .filter((part): part is string => typeof part === "string" && part.length > 0)
      .join(": ");
  }
  return String(error);
}

function isTemporaryConnectionError(error: unknown) {
  return /fetch failed|timeout|timed out|und_err_connect_timeout/i.test(errorMessage(error));
}

async function loadOrganization(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  membership: ActiveMembership,
  attempt = 0,
): Promise<{
  organization: ActiveMembership["organization"];
  personnel: PersonnelDirectoryRow[];
  canManage: boolean;
  canManageUsers: boolean;
}> {
  try {
    const [effective, personnelResult] = await Promise.all([
      getEffectivePermissions(client, membership.organization.id),
      client
        .from("personnel_employees")
        .select(
          "id,organization_id,employee_number,full_name,clothing_size,job_title,contract_type,hire_date,work_email,employment_status",
        )
        .eq("organization_id", membership.organization.id)
        .order("full_name"),
    ]);
    if (personnelResult.error) throw personnelResult.error;
    return {
      organization: membership.organization,
      personnel: (personnelResult.data ?? []) as PersonnelDirectoryRow[],
      canManage: effective.permissions.includes("manage_personnel"),
      canManageUsers: effective.permissions.includes("manage_users"),
    };
  } catch (error) {
    if (attempt === 0 && isTemporaryConnectionError(error)) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return loadOrganization(client, membership, 1);
    }
    throw new Error(
      `No fue posible consultar el personal de ${membership.organization.name}: ${errorMessage(error)}`,
      { cause: error },
    );
  }
}

export default async function PersonnelPage({
  searchParams,
}: {
  searchParams: Promise<{ organization?: string }>;
}) {
  const { organization } = await searchParams;
  const { identity, effective } = await requireEffectivePermission("view_personnel");
  const client = await createSupabaseServerClient();
  const memberships = identity.memberships.filter((membership) => membership.status === "active");

  const organizations = await Promise.all(
    memberships.map((membership) => loadOrganization(client, membership)),
  );

  return (
    <WorkspaceShell
      module="personnel"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName="Directorio por organización"
    >
      <header className="page-heading">
        <div>
          <p className="section-kicker">PERSONAL HERO Y NIMBO</p>
          <h1>
            Directorio de personas<span className="heading-dot">.</span>
          </h1>
          <p>Encuentra a tu equipo y consulta su información laboral por empresa.</p>
        </div>
      </header>

      <PersonnelDirectory organizations={organizations} initialOrganizationId={organization} />
    </WorkspaceShell>
  );
}
