import { href, moduleKeys } from "@/lib/workspace/model";
import {
  feedCopy,
  feedKeys,
  type DashboardContext,
  type DashboardFeed,
  type DashboardItem,
  type DashboardSources,
  type FeedKey,
  type QuickAction,
} from "./model";

const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 } as const;
const timestamp = (value?: string | null) =>
  value && Number.isFinite(Date.parse(value)) ? Date.parse(value) : Infinity;

export function sortAttention(items: DashboardItem[]) {
  return [...items].sort(
    (a, b) =>
      priorityOrder[a.priority ?? "low"] - priorityOrder[b.priority ?? "low"] ||
      timestamp(a.dueAt) - timestamp(b.dueAt) ||
      timestamp(a.pendingSince) - timestamp(b.pendingSince) ||
      a.id.localeCompare(b.id),
  );
}

// Only registered local destinations; never use an untrusted/external URL as a CTA.
export function dashboardDestination(value?: string): string | undefined {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\r\n]/.test(value))
    return undefined;
  const url = new URL(value, "https://hero.invalid");
  if (
    url.origin !== "https://hero.invalid" ||
    !moduleKeys.some((key) => href(key) === url.pathname)
  )
    return undefined;
  if ([...url.searchParams.keys()].some((key) => !["id", "status", "q", "overdue"].includes(key)))
    return undefined;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function mayLoadFeed(key: FeedKey, context: DashboardContext) {
  if (!context.permissions.includes("view_dashboard")) return false;
  if (key === "approvals") return context.capabilities.approve;
  if (key === "overview") return context.capabilities.globalOverview;
  if (key === "technology" || key === "alerts") return context.capabilities.technical;
  if (key === "activity") return context.permissions.includes("view_audit");
  return true;
}

export async function aggregateDashboard(context: DashboardContext, sources: DashboardSources) {
  const settled = await Promise.allSettled(
    feedKeys.map(async (key): Promise<DashboardFeed> => {
      if (!mayLoadFeed(key, context)) return { status: "forbidden" };
      const load = sources[key];
      if (!load) return { status: "unavailable", reason: feedCopy[key].missing };
      const result = await load(context);
      if (result.status !== "ready") return result;
      const items = result.data.filter(
        (item) =>
          item.organizationId === context.organization.id &&
          (item.userIds.includes(context.user.id) ||
            (key === "overview" && context.capabilities.globalOverview)),
      );
      const safe: DashboardItem[] = items.map((item) => ({
        id: item.id,
        organizationId: item.organizationId,
        userIds: [context.user.id],
        title: item.title,
        description: item.description,
        kind: item.kind,
        entity: item.entity,
        responsible: item.responsible,
        actor: item.actor,
        state: item.state,
        priority: item.priority,
        dueAt: item.dueAt,
        occurredAt: item.occurredAt,
        pendingSince: item.pendingSince,
        userFunction: item.userFunction,
        href: dashboardDestination(item.href),
        cta: item.cta,
        count: item.count,
        read: item.read,
      }));
      // Items with navigation semantics need a real destination. Do not invent click targets.
      let selected = ["notifications", "summary", "attention"].includes(key)
        ? safe.filter((item) => item.href)
        : safe;
      if (key === "summary")
        selected = selected.filter((item) => Number.isInteger(item.count) && item.count! >= 0);
      if (key === "attention") selected = sortAttention(selected);
      else if (key === "upcoming")
        selected = selected
          .filter(
            (item) =>
              timestamp(item.dueAt) !== Infinity &&
              timestamp(item.dueAt) >= Date.parse(context.now),
          )
          .sort((a, b) => timestamp(a.dueAt) - timestamp(b.dueAt));
      else if (["notifications", "activity", "requests"].includes(key))
        selected.sort(
          (a, b) =>
            (timestamp(b.occurredAt) === Infinity ? 0 : timestamp(b.occurredAt)) -
            (timestamp(a.occurredAt) === Infinity ? 0 : timestamp(a.occurredAt)),
        );
      return { status: "ready", data: selected };
    }),
  );
  return Object.fromEntries(
    feedKeys.map((key, index) => {
      const result = settled[index];
      return [
        key,
        result.status === "fulfilled"
          ? result.value
          : {
              status: "error",
              message: `No pudimos cargar ${feedCopy[key].title.toLocaleLowerCase("es")}.`,
            },
      ];
    }),
  ) as Record<FeedKey, DashboardFeed>;
}

export function getQuickActions(context: DashboardContext): QuickAction[] {
  if (!context.permissions.includes("view_dashboard")) return [];
  return [
    ...(context.permissions.includes("create_requests") && !context.demo
      ? [
          {
            id: "new-request",
            label: "Nueva solicitud",
            href: "/workspace/requests?new=1",
            icon: "inbox",
            create: true,
          },
        ]
      : []),
    ...(context.permissions.includes("view_personnel") && !context.demo
      ? [{ id: "directory", label: "Directorio HERO", href: "/personnel", icon: "users" }]
      : []),
    { id: "guides", label: "Guías y ayuda", href: href("documents"), icon: "book" },
  ];
}

export function unreadNotifications(feed: DashboardFeed) {
  return feed.status === "ready"
    ? feed.data.filter((item) => item.read === false).length
    : undefined;
}
