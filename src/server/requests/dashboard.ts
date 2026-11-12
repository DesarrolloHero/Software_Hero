import "server-only";
import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import type { DashboardContext, DashboardSources, DashboardItem } from "@/lib/dashboard/model";
import { requestPrioritySchema, requestStatusSchema, statusLabels } from "@/lib/requests/model";
const row = z.object({
  id: z.uuid(),
  organization_id: z.uuid(),
  requester_id: z.uuid(),
  assignee_id: z.uuid().nullable(),
  code: z.string(),
  title: z.string(),
  status: requestStatusSchema,
  priority: requestPrioritySchema,
  committed_due_date: z.string().nullable(),
  updated_at: z.string(),
});
const response = z.object({
  recent: z.array(row),
  attention: z.array(row),
  summary: z.object({
    submitted: z.number().int().optional(),
    open: z.number().int(),
    progress: z.number().int(),
    information: z.number().int(),
    overdue: z.number().int(),
  }),
});
export function requestsDashboardSources(context: DashboardContext): DashboardSources {
  if (context.demo) return {};
  const load = async () => {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .rpc("request_dashboard", { org: context.organization.id })
      .abortSignal(AbortSignal.timeout(8000));
    if (error) {
      if (["42883", "42P01", "PGRST202", "PGRST205"].includes(error.code)) return null;
      throw new Error("Request feed unavailable");
    }
    return response.parse(data);
  };
  let pending: ReturnType<typeof load> | undefined;
  const once = () => (pending ??= load());
  const item = (r: z.infer<typeof row>): DashboardItem => ({
    id: r.id,
    organizationId: r.organization_id,
    userIds: [r.requester_id, ...(r.assignee_id ? [r.assignee_id] : [])],
    title: `${r.code} · ${r.title}`,
    kind: "Solicitud",
    state: statusLabels[r.status],
    priority: r.priority,
    dueAt: r.committed_due_date ? `${r.committed_due_date}T23:59:59-05:00` : null,
    occurredAt: r.updated_at,
    href: `/workspace/requests?id=${r.id}`,
    cta:
      r.status === "needs_info" && r.requester_id === context.user.id
        ? "Responder información"
        : "Revisar solicitud",
  });
  const unavailable = {
    status: "unavailable" as const,
    reason:
      "Desplegar la migración de solicitudes en Supabase. No se usan tickets de demostración.",
  };
  return {
    requests: async () => {
      const data = await once();
      return data ? { status: "ready", data: data.recent.map(item) } : unavailable;
    },
    attention: async () => {
      const data = await once();
      return data ? { status: "ready", data: data.attention.map(item) } : unavailable;
    },
    summary: async () => {
      const data = await once();
      if (!data) return unavailable;
      const submitted =
        data.summary.submitted ??
        data.summary.open + data.summary.progress + data.summary.information;
      const counts = { ...data.summary, submitted };
      return {
            status: "ready",
            data: (
              [
                ["submitted", "Mis solicitudes enviadas", ""],
                ["progress", "Mis solicitudes en proceso", "status=in_progress"],
                ["information", "Solicitudes que debo responder", "status=needs_info"],
                ["overdue", "Mis fechas comprometidas vencidas", "overdue=yes"],
              ] as const
            ).map(([key, title, query]) => ({
              id: `requests-${key}`,
              title,
              count: counts[key],
              organizationId: context.organization.id,
              userIds: [context.user.id],
              href: `/workspace/requests${query ? `?${query}` : ""}`,
            })),
          };
    },
  };
}
