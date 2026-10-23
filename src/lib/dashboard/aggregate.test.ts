import { describe, expect, it, vi } from "vitest";
import {
  aggregateDashboard,
  dashboardDestination,
  getQuickActions,
  sortAttention,
  unreadNotifications,
} from "./aggregate";
import { dashboardDate, pendingAge, personalGreeting, upcomingGroup } from "./time";
import type { DashboardContext, DashboardItem } from "./model";

export const testContext = (): DashboardContext => ({
  user: { id: "user-a", displayName: "Persona de prueba", email: "persona@example.test" },
  organization: { id: "org-a", name: "Organización de prueba" },
  role: "viewer",
  permissions: ["view_dashboard"],
  scopeKey: "user-a:membership-a",
  now: "2026-10-02T15:00:00Z",
  demo: false,
  capabilities: { approve: false, technical: false, globalOverview: false },
});
const item = (overrides: Partial<DashboardItem> = {}): DashboardItem => ({
  id: "item-a",
  organizationId: "org-a",
  userIds: ["user-a"],
  title: "Registro de prueba",
  href: "/workspace/requests?id=test",
  ...overrides,
});

describe("dashboard aggregation and isolation", () => {
  it("strips unexpected provider metadata and other recipient IDs", async () => {
    const record = { ...item({ userIds: ["user-a", "user-b"] }), metadata: { private: "hidden" } };
    const feeds = await aggregateDashboard(testContext(), {
      projects: async () => ({ status: "ready", data: [record] }),
    });
    expect(JSON.stringify(feeds.projects)).not.toContain("hidden");
    expect(feeds.projects).toMatchObject({ data: [{ userIds: ["user-a"] }] });
  });
  it("does not query restricted sources or derive approval/global authority from owner", async () => {
    const context = { ...testContext(), role: "owner" as const };
    const restricted = vi.fn(async () => ({ status: "ready" as const, data: [item()] }));
    const feeds = await aggregateDashboard(context, {
      approvals: restricted,
      technology: restricted,
      overview: restricted,
      activity: restricted,
    });
    expect(restricted).not.toHaveBeenCalled();
    expect(feeds.approvals.status).toBe("forbidden");
    expect(feeds.projects.status).toBe("unavailable");
  });
  it("does not call any source without dashboard permission", async () => {
    const load = vi.fn();
    await aggregateDashboard({ ...testContext(), permissions: [] }, { projects: load });
    expect(load).not.toHaveBeenCalled();
  });
  it("isolates two successive users and organizations without cached state", async () => {
    const source = async () => ({
      status: "ready" as const,
      data: [
        item(),
        item({ id: "other-user", userIds: ["user-b"] }),
        item({ id: "other-org", organizationId: "org-b" }),
      ],
    });
    const first = await aggregateDashboard(testContext(), { projects: source });
    const second = await aggregateDashboard(
      { ...testContext(), user: { ...testContext().user, id: "user-b" } },
      { projects: source },
    );
    expect(first.projects).toMatchObject({ status: "ready", data: [{ id: "item-a" }] });
    expect(second.projects).toMatchObject({ status: "ready", data: [{ id: "other-user" }] });
  });
  it("loads approvals only for an explicit capability and keeps them personal", async () => {
    const context = testContext();
    context.capabilities.approve = true;
    const feeds = await aggregateDashboard(context, {
      approvals: async () => ({ status: "ready", data: [item(), item({ userIds: ["another"] })] }),
    });
    expect(feeds.approvals).toMatchObject({ status: "ready", data: [{ id: "item-a" }] });
  });
  it("accepts global records only in the explicit global overview, never cross-organization", async () => {
    const context = testContext();
    context.capabilities.globalOverview = true;
    const source = async () => ({
      status: "ready" as const,
      data: [
        item({ id: "global", userIds: [] }),
        item({ id: "foreign", organizationId: "org-b", userIds: [] }),
      ],
    });
    const feeds = await aggregateDashboard(context, { overview: source, projects: source });
    expect(feeds.overview).toMatchObject({ status: "ready", data: [{ id: "global" }] });
    expect(feeds.projects).toMatchObject({ status: "ready", data: [] });
  });
  it("keeps other blocks when a source fails and does not expose provider error text", async () => {
    const feeds = await aggregateDashboard(testContext(), {
      requests: async () => {
        throw new Error("private provider diagnostics");
      },
      projects: async () => ({ status: "ready", data: [] }),
    });
    expect(feeds.requests.status).toBe("error");
    expect(JSON.stringify(feeds)).not.toContain("private provider");
    expect(feeds.projects).toEqual({ status: "ready", data: [] });
  });
  it("orders priority first, then overdue and nearest deadlines without mutating input", () => {
    const input = [
      item({ id: "low", priority: "low", dueAt: "2026-09-01" }),
      item({ id: "high-future", priority: "high", dueAt: "2026-10-03" }),
      item({ id: "high-late", priority: "high", dueAt: "2026-10-01" }),
      item({ id: "critical", priority: "critical", dueAt: null }),
    ];
    expect(sortAttention(input).map((row) => row.id)).toEqual([
      "critical",
      "high-late",
      "high-future",
      "low",
    ]);
    expect(input[0].id).toBe("low");
  });
  it("does not create unread counts for unavailable notifications or destinations for unknown routes", async () => {
    expect(unreadNotifications({ status: "unavailable", reason: "pending" })).toBeUndefined();
    expect(unreadNotifications({ status: "ready", data: [] })).toBe(0);
    expect(
      unreadNotifications({ status: "ready", data: [item({ read: false }), item({ read: true })] }),
    ).toBe(1);
    const feeds = await aggregateDashboard(testContext(), {
      notifications: async () => ({
        status: "ready",
        data: [item({ href: "javascript:alert(1)" }), item({ href: "/workspace/projects?id=x" })],
      }),
    });
    expect(feeds.notifications).toEqual({ status: "ready", data: [] });
    expect(dashboardDestination("//example.test")).toBeUndefined();
    expect(dashboardDestination("/dashboard?token=private")).toBeUndefined();
  });
  it("exposes only functional quick actions allowed by current permissions", () => {
    expect(getQuickActions(testContext()).map((a) => a.id)).toEqual(["guides"]);
    expect(
      getQuickActions({ ...testContext(), permissions: ["view_dashboard", "view_personnel"] }).map(
        (a) => a.id,
      ),
    ).toEqual(["directory", "guides"]);
    expect(getQuickActions({ ...testContext(), permissions: [] })).toEqual([]);
    expect(getQuickActions(testContext()).some((a) => a.create)).toBe(false);
  });
});

describe("Colombia calendar boundaries", () => {
  it("uses Bogota rather than UTC for greeting and today/tomorrow", () => {
    expect(personalGreeting("2026-10-03T02:00:00Z")).toBe("Buenas noches");
    expect(upcomingGroup("2026-10-03T03:00:00Z", "2026-10-02T23:00:00Z")).toBe("Hoy");
    expect(upcomingGroup("2026-10-03T05:00:00Z", "2026-10-02T23:00:00Z")).toBe("Mañana");
    expect(dashboardDate("bad")).toBe("Fecha por confirmar");
    expect(pendingAge("2026-10-01T15:00:00Z", testContext().now)).toBe("1 día pendiente");
  });
});
