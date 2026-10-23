import "server-only";
import { z } from "zod";
import { requireEffectivePermission } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { aggregateDashboard, getQuickActions } from "@/lib/dashboard/aggregate";
import { requestsDashboardSources } from "@/server/requests/dashboard";
import type {
  DashboardContext,
  DashboardData,
  EmployeeSummary,
  Source,
} from "@/lib/dashboard/model";

export async function getDashboardContext(): Promise<DashboardContext> {
  const { identity, effective } = await requireEffectivePermission("view_dashboard");
  const membership = identity.memberships.find(
    (item) => item.id === effective.membershipId && item.status === "active",
  );
  if (
    !membership ||
    effective.userId !== identity.user.id ||
    membership.organization.id !== effective.organizationId
  )
    throw new Error("Invalid dashboard context");
  return {
    user: {
      id: identity.user.id,
      displayName: identity.user.displayName,
      email: identity.user.email,
    },
    organization: membership.organization,
    role: effective.role,
    permissions: effective.permissions,
    scopeKey: `${identity.user.id}:${membership.id}`,
    now: new Date().toISOString(),
    demo: usesDemoAuth(),
    capabilities: {
      approve: false, // No approval assignment service exists; manage_users is not approval authority.
      globalOverview: false, // Owner does not imply global operational scope.
      technical:
        effective.permissions.includes("edit_assets") &&
        effective.permissions.includes("view_audit"),
    },
  };
}

const employeeRow = z.object({ id: z.string(), full_name: z.string(), job_title: z.string() });
export async function getEmployeeSummary(
  context: DashboardContext,
): Promise<Source<EmployeeSummary | null>> {
  if (context.demo)
    return {
      status: "unavailable",
      reason: "Vínculo con el empleado real; la sesión actual es de demostración.",
    };
  if (!context.permissions.includes("view_personnel"))
    return {
      status: "unavailable",
      reason:
        "Vínculo de tu cuenta con el empleado y consulta autorizada de tu información laboral.",
    };
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("personnel_employees")
    .select("id,full_name,job_title")
    .eq("organization_id", context.organization.id)
    .eq("work_email", context.user.email.trim().toLowerCase())
    .eq("employment_status", "active")
    .limit(2)
    .abortSignal(AbortSignal.timeout(8000));
  if (error) throw new Error("Personnel lookup unavailable");
  const rows = z.array(employeeRow).parse(data ?? []);
  if (rows.length !== 1)
    return {
      status: "unavailable",
      reason: "Asociación confirmada de esta cuenta con un empleado activo de la organización.",
    };
  return {
    status: "ready",
    data: {
      id: rows[0].id,
      fullName: rows[0].full_name,
      jobTitle: rows[0].job_title,
      department: null,
      association: "work_email",
    },
  };
}

export async function getDashboardData(context: DashboardContext): Promise<DashboardData> {
  // Requests use their real RLS-protected source; missing migrations remain explicit.
  const [employee, feeds] = await Promise.allSettled([
    getEmployeeSummary(context),
    aggregateDashboard(context, requestsDashboardSources(context)),
  ]);
  if (feeds.status === "rejected") throw new Error("Dashboard aggregation unavailable");
  return {
    context,
    employee:
      employee.status === "fulfilled"
        ? employee.value
        : { status: "error", message: "No pudimos consultar tu información laboral." },
    feeds: feeds.value,
    actions: getQuickActions(context),
  };
}
