// DEMO DATA: test/visual harness only. Never imported by an application route.
import { aggregateDashboard, getQuickActions } from "@/lib/dashboard/aggregate";
import type {
  DashboardContext,
  DashboardData,
  DashboardItem,
  DashboardSources,
} from "@/lib/dashboard/model";
export async function dashboardFixture(scenario = "pending"): Promise<DashboardData> {
  const context: DashboardContext = {
    user: {
      id: scenario === "other-user" ? "test-b" : "test-a",
      displayName: scenario === "other-user" ? "Segunda persona de prueba" : "Persona de prueba",
      email: "test@example.test",
    },
    organization: { id: "test-org", name: "Organización de prueba" },
    permissions: ["view_dashboard"],
    role: "viewer",
    scopeKey: scenario,
    now: "2026-10-02T15:00:00Z",
    demo: false,
    capabilities: {
      approve: scenario === "approver",
      technical: scenario === "technical",
      globalOverview: scenario === "global",
    },
  };
  if (scenario === "technical") {
    context.role = "operator";
    context.permissions.push("view_audit", "edit_assets", "view_personnel");
  }
  if (scenario === "global") {
    context.role = "owner";
    context.permissions.push("view_audit");
  }
  const row = (id: string, title: string): DashboardItem => ({
    id,
    title,
    organizationId: "test-org",
    userIds: ["test-a"],
    href: "/workspace/requests?id=test",
    priority: "high",
    dueAt: "2026-10-03T15:00:00Z",
    occurredAt: context.now,
  });
  const sources: DashboardSources =
    scenario === "pending"
      ? {}
      : {
          attention: async () => ({ status: "ready", data: [] }),
          projects: async () => ({ status: "ready", data: [] }),
          requests: async () => ({ status: "ready", data: [] }),
          upcoming: async () => ({ status: "ready", data: [] }),
          notifications: async () => ({ status: "ready", data: [] }),
          activity: async () => ({ status: "ready", data: [] }),
          summary: async () => ({ status: "ready", data: [] }),
        };
  if (["approver", "technical", "global", "other-user"].includes(scenario)) {
    sources.attention = async () => ({
      status: "ready",
      data: [row("attention", "Pendiente sintético para revisar")],
    });
    sources.notifications = async () => ({
      status: "ready",
      data: [{ ...row("notification", "Notificación de prueba"), read: false }],
    });
  }
  if (scenario === "approver")
    sources.approvals = async () => ({
      status: "ready",
      data: [row("approval", "Decisión asignada de prueba")],
    });
  if (scenario === "technical")
    sources.technology = async () => ({
      status: "ready",
      data: [row("technology", "Resultado técnico de prueba")],
    });
  if (scenario === "global")
    sources.overview = async () => ({
      status: "ready",
      data: [{ ...row("overview", "Resumen autorizado de prueba"), userIds: [] }],
    });
  if (scenario === "error")
    sources.projects = async () => {
      throw new Error("synthetic failure");
    };
  return {
    context,
    employee: { status: "unavailable", reason: "Vínculo laboral pendiente de prueba" },
    feeds: await aggregateDashboard(context, sources),
    actions: getQuickActions(context),
  };
}
