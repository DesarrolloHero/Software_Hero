// Synthetic data for tests only. Never imported by production routes.
import { filterSchema, type RequestsData, type RequestRow } from "@/lib/requests/model";
export const requestTestUser = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Persona de prueba",
  role: "viewer" as const,
  permissions: ["view_dashboard", "create_requests"] as (
    | "view_dashboard"
    | "create_requests"
    | "manage_requests"
    | "assign_requests"
    | "view_all_requests"
  )[],
  organization: "Organización de prueba",
};
export function requestsFixture(
  scenario = "list",
  params: Record<string, string | undefined> = {},
): RequestsData {
  const row: RequestRow = {
    id: "30000000-0000-4000-8000-000000000001",
    organization_id: "00000000-0000-4000-8000-000000000001",
    requester_id: requestTestUser.id,
    assignee_id: null,
    category_id: "20000000-0000-4000-8000-000000000001",
    subtype: null,
    code: "SOL-PRUEBA",
    title: "Preparar materiales de prueba",
    description: "Descripción sintética para comprobar el formulario y la presentación.",
    status: "open",
    priority: "high",
    requested_due_date: "2026-10-08",
    committed_due_date: null,
    version: 2,
    created_at: "2026-10-02T15:00:00Z",
    updated_at: "2026-10-02T15:00:00Z",
    submitted_at: "2026-10-02T15:00:00Z",
  };
  const data: RequestsData = {
    status: "ready",
    categories: [
      {
        id: row.category_id!,
        name: "Categoría de prueba",
        description: "Solo para verificar el flujo visual",
        active: true,
        sort_order: 0,
        responsible_area: "Área de prueba",
        subtypes: ["Subtipo de prueba"],
        cancellation_allowed: true,
        approval_required: false,
        reopen_days: null,
      },
    ],
    rows: [row],
    total: 1,
    tabs: ["created", "drafts"],
    canCreate: true,
    filters: filterSchema.parse(params),
    counts: { pending: 1, progress: 0, information: 0, overdue: 0 },
  };
  if (scenario === "leader") data.tabs = ["created", "assigned", "drafts", "team", "queue"];
  if (scenario === "global") data.tabs = ["created", "drafts", "all"];
  if (scenario === "empty") {
    data.rows = [];
    data.total = 0;
    data.counts = { pending: 0, progress: 0, information: 0, overdue: 0 };
  }
  if (scenario === "unavailable" || scenario === "error") {
    data.status = scenario;
    data.canCreate = false;
    data.rows = [];
    data.categories = [];
    data.message = "Fuente de prueba no disponible.";
    delete data.counts;
  }
  if (scenario === "catalog-empty") data.categories = [];
  if (scenario === "draft") {
    row.status = "draft";
    row.code = null;
    row.submitted_at = null;
    data.filters.tab = "drafts";
  }
  if (params.id || scenario === "detail" || scenario === "draft")
    data.detail = {
      row,
      actions:
        scenario === "draft"
          ? ["save", "submit", "delete"]
          : scenario === "leader"
            ? ["assign", "take"]
            : ["comment", "cancel"],
      people: [
        {
          id: requestTestUser.id,
          display_name: "Persona de prueba",
          eligible: scenario === "leader",
        },
      ],
      comments: [],
      history: [
        {
          id: "40000000-0000-4000-8000-000000000001",
          actor_id: requestTestUser.id,
          action: "submit",
          created_at: row.created_at,
          old_value: { status: "draft" },
          new_value: { status: "open" },
        },
      ],
      moreComments: false,
      moreHistory: false,
    };
  return data;
}
