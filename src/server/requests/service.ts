import "server-only";
import { z } from "zod";
import { requireEffectivePermission } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";
import { createSupabaseServerClient } from "@/server/supabase/server";
import {
  categorySchema,
  rowSchema,
  filterSchema,
  operations,
  colombiaToday,
  type RequestsData,
  type Filters,
  type Tab,
} from "@/lib/requests/model";

export async function requestContext() {
  const context = await requireEffectivePermission("view_dashboard");
  const membership = context.identity.memberships.find(
    (m) => m.id === context.effective.membershipId && m.status === "active",
  );
  if (
    !membership ||
    membership.organization.id !== context.effective.organizationId ||
    context.effective.userId !== context.identity.user.id
  )
    throw new Error("Invalid request context");
  return { ...context, membership, demo: usesDemoAuth() };
}
export type RequestContext = Awaited<ReturnType<typeof requestContext>>;
export const listColumns =
  "id,organization_id,requester_id,assignee_id,category_id,subtype,code,title,status,priority,requested_due_date,committed_due_date,version,created_at,updated_at,submitted_at";
const missing = (code?: string) => ["42P01", "42883", "PGRST202", "PGRST205"].includes(code ?? "");
export async function loadRequests(
  context: RequestContext,
  params: Record<string, string | undefined>,
): Promise<RequestsData> {
  const filters = filterSchema.parse(params);
  const base: RequestsData = {
    status: "unavailable",
    categories: [],
    rows: [],
    total: 0,
    tabs: ["created", "drafts"],
    canCreate: false,
    filters,
  };
  if (context.demo)
    return {
      ...base,
      message:
        "Las solicitudes requieren una sesión real de Supabase. No se simula persistencia en modo demo.",
    };
  const client = await createSupabaseServerClient();
  const org = context.effective.organizationId,
    user = context.identity.user.id,
    perms = context.effective.permissions;
  try {
    const [catalog, routing, filterPeople] = await Promise.all([
      client
        .from("request_categories")
        .select(
          "id,name,description,active,sort_order,responsible_area,subtypes,cancellation_allowed,approval_required,reopen_days",
        )
        .eq("organization_id", org)
        .order("sort_order"),
      client
        .from("request_recipients")
        .select("category_id,leads_category")
        .eq("organization_id", org)
        .eq("user_id", user),
      client.rpc("request_filter_people", { org }),
    ]);
    if (catalog.error || routing.error) {
      const error = catalog.error ?? routing.error;
      return {
        ...base,
        status: missing(error?.code) ? "unavailable" : "error",
        message: missing(error?.code)
          ? "Integración pendiente: instalar la migración de solicitudes y configurar el catálogo."
          : "No pudimos cargar tus solicitudes. Reintenta.",
      };
    }
    const categories = z.array(categorySchema).parse(catalog.data);
    const receivers = z
      .array(z.object({ category_id: z.uuid(), leads_category: z.boolean() }))
      .parse(routing.data);
    const team = receivers.filter((r) => r.leads_category).map((r) => r.category_id);
    const ownCategories = receivers.map((r) => r.category_id);
    const allowed: Tab[] = [
      "created",
      ...(perms.includes("manage_requests") ? ["assigned" as const] : []),
      "drafts",
      ...(perms.includes("assign_requests") && perms.includes("manage_requests") && team.length
        ? ["team" as const]
        : []),
      ...(perms.includes("view_all_requests") ? ["all" as const] : []),
      ...(perms.includes("manage_requests") && ownCategories.length ? ["queue" as const] : []),
    ];
    const result = {
      ...base,
      categories,
      assignees: filterPeople.error
        ? undefined
        : z.array(z.object({ id: z.uuid(), display_name: z.string() })).parse(filterPeople.data),
      tabs: allowed,
      canCreate: perms.includes("create_requests"),
    };
    if (!allowed.includes(filters.tab))
      return { ...result, status: "forbidden", message: "No tienes acceso a esta vista." };
    function scoped(count = false) {
      let query = client
        .from("internal_requests")
        .select(count ? "id" : listColumns, { count: "exact", head: count })
        .eq("organization_id", org);
      if (filters.tab === "drafts") query = query.eq("requester_id", user).eq("status", "draft");
      else {
        query = query.neq("status", "draft");
        if (filters.tab === "created") query = query.eq("requester_id", user);
        if (filters.tab === "assigned") query = query.eq("assignee_id", user);
        if (filters.tab === "team") query = query.in("category_id", team).eq("team_visible", true);
        if (filters.tab === "queue")
          query = query
            .in("category_id", ownCategories)
            .is("assignee_id", null)
            .eq("status", "open");
      }
      return query;
    }
    let query = scoped();
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.category) query = query.eq("category_id", filters.category);
    if (filters.priority) query = query.eq("priority", filters.priority);
    if (filters.assignee) query = query.eq("assignee_id", filters.assignee);
    if (filters.from) query = query.gte("created_at", `${filters.from}T00:00:00-05:00`);
    if (filters.to) query = query.lte("created_at", `${filters.to}T23:59:59.999999-05:00`);
    if (filters.overdue)
      query = query
        .lt("committed_due_date", colombiaToday())
        .not("status", "in", "(draft,resolved,closed,cancelled,rejected)");
    const q = filters.q.replace(/[^\p{L}\p{N}\s-]/gu, "").trim();
    if (q) query = query.or(`title.ilike.%${q}%,code.ilike.%${q}%`);
    const sorting: Record<Filters["sort"], { column: string; ascending: boolean }> = {
      updated: { column: "updated_at", ascending: false },
      newest: { column: "created_at", ascending: false },
      oldest: { column: "created_at", ascending: true },
      priority: { column: "priority", ascending: true },
      requested: { column: "requested_due_date", ascending: true },
      committed: { column: "committed_due_date", ascending: true },
    };
    // Priority's alphabetic order is high, low, medium; use numeric generated rank below instead.
    const order = sorting[filters.sort];
    query = query
      .order(filters.sort === "priority" ? "priority_rank" : order.column, {
        ascending: order.ascending,
        nullsFirst: false,
      })
      .order("id")
      .range((filters.page - 1) * 20, filters.page * 20 - 1);
    const [list, ...counts] = await Promise.all([
      query,
      scoped(true).eq("status", "open"),
      scoped(true).eq("status", "in_progress"),
      scoped(true).eq("status", "needs_info"),
      scoped(true)
        .lt("committed_due_date", colombiaToday())
        .not("status", "in", "(draft,resolved,closed,cancelled,rejected)"),
    ]);
    if (list.error) throw list.error;
    const data: RequestsData = {
      ...result,
      status: "ready",
      rows: z.array(rowSchema).parse(list.data),
      total: list.count ?? 0,
    };
    if (data.rows.length) {
      const labels = await client.rpc("request_list_people", {
        targets: data.rows.map((r) => r.id),
      });
      if (!labels.error) {
        const names = z
          .array(
            z.object({
              request_id: z.uuid(),
              requester_name: z.string(),
              assignee_name: z.string().nullable(),
            }),
          )
          .parse(labels.data);
        data.rows = data.rows.map((r) => ({ ...r, ...names.find((n) => n.request_id === r.id) }));
      }
    }
    if (counts.every((c) => !c.error))
      data.counts = {
        pending: counts[0].count ?? 0,
        progress: counts[1].count ?? 0,
        information: counts[2].count ?? 0,
        overdue: counts[3].count ?? 0,
      };
    if (params.id) {
      if (!z.uuid().safeParse(params.id).success) return { ...data, detail: null };
      const cp = Math.max(1, Math.min(100000, Number(params.cp) || 1)),
        hp = Math.max(1, Math.min(100000, Number(params.hp) || 1));
      const [detail, actions, people, comments, history] = await Promise.all([
        client
          .from("internal_requests")
          .select("*")
          .eq("organization_id", org)
          .eq("id", params.id)
          .maybeSingle(),
        client.rpc("request_actions", { target: params.id }),
        client.rpc("request_people", { target: params.id }),
        client
          .from("request_comments")
          .select("id,author_id,body,created_at")
          .eq("request_id", params.id)
          .order("created_at")
          .order("id")
          .range((cp - 1) * 20, cp * 20),
        client
          .from("request_history")
          .select("id,actor_id,action,created_at,old_value,new_value")
          .eq("request_id", params.id)
          .order("created_at")
          .order("id")
          .range((hp - 1) * 20, hp * 20),
      ]);
      if (detail.error || actions.error || people.error || comments.error || history.error)
        throw new Error("Detail unavailable");
      data.detail = detail.data
        ? {
            row: rowSchema.parse(detail.data),
            actions: z.array(z.enum(operations)).parse(actions.data),
            people: z
              .array(z.object({ id: z.uuid(), display_name: z.string(), eligible: z.boolean() }))
              .parse(people.data),
            comments: z
              .array(
                z.object({
                  id: z.uuid(),
                  author_id: z.uuid(),
                  body: z.string(),
                  created_at: z.string(),
                }),
              )
              .parse(comments.data)
              .slice(0, 20),
            history: z
              .array(
                z.object({
                  id: z.uuid(),
                  actor_id: z.uuid(),
                  action: z.string(),
                  created_at: z.string(),
                  old_value: z.record(z.string(), z.unknown()),
                  new_value: z.record(z.string(), z.unknown()),
                }),
              )
              .parse(history.data)
              .slice(0, 20),
            moreComments: (comments.data?.length ?? 0) > 20,
            moreHistory: (history.data?.length ?? 0) > 20,
          }
        : null;
    }
    return data;
  } catch {
    return {
      ...base,
      status: "error",
      message: "No pudimos cargar tus solicitudes. Reintenta sin cambiar los datos.",
    };
  }
}
