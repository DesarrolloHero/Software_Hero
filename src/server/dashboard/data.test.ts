import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDashboardContext, getDashboardData, getEmployeeSummary } from "./data";
import type { DashboardContext } from "@/lib/dashboard/model";
const mocks = vi.hoisted(() => ({ authorize: vi.fn(), createClient: vi.fn() }));
vi.mock("@/server/auth/current", () => ({ requireEffectivePermission: mocks.authorize }));
vi.mock("@/server/supabase/server", () => ({ createSupabaseServerClient: mocks.createClient }));
vi.mock("@/server/auth/mode", () => ({ usesDemoAuth: () => false }));
const context = (): DashboardContext => ({
  user: { id: "u", displayName: "Prueba", email: "user@example.test" },
  organization: { id: "o", name: "Prueba" },
  permissions: ["view_dashboard", "view_personnel"],
  role: "operator",
  scopeKey: "u:m",
  now: "2026-10-02T15:00:00Z",
  demo: false,
  capabilities: { approve: false, technical: true, globalOverview: false },
});
beforeEach(() => vi.clearAllMocks());
describe("dashboard server boundary", () => {
  it("preserves invalid-session and forbidden redirects from existing authorization", async () => {
    const denied = new Error("existing redirect");
    mocks.authorize.mockRejectedValue(denied);
    await expect(getDashboardContext()).rejects.toBe(denied);
    expect(mocks.authorize).toHaveBeenCalledWith("view_dashboard");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });
  it("never looks up personnel without the existing permission", async () => {
    const result = await getEmployeeSummary({ ...context(), permissions: ["view_dashboard"] });
    expect(result.status).toBe("unavailable");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });
  it("scopes employee lookup at the origin and selects no private columns", async () => {
    const query = { select: vi.fn(), eq: vi.fn(), limit: vi.fn(), abortSignal: vi.fn() };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.limit.mockReturnValue(query);
    query.abortSignal.mockResolvedValue({
      data: [{ id: "e", full_name: "Persona de prueba", job_title: "Cargo de prueba" }],
      error: null,
    });
    mocks.createClient.mockResolvedValue({ from: vi.fn().mockReturnValue(query) });
    const result = await getEmployeeSummary(context());
    expect(query.select).toHaveBeenCalledWith("id,full_name,job_title");
    expect(query.eq).toHaveBeenCalledWith("organization_id", "o");
    expect(query.eq).toHaveBeenCalledWith("work_email", "user@example.test");
    expect(query.eq).toHaveBeenCalledWith("employment_status", "active");
    expect(result).toMatchObject({
      status: "ready",
      data: { jobTitle: "Cargo de prueba", department: null },
    });
  });
  it("keeps operational states when the employee source fails", async () => {
    mocks.createClient.mockRejectedValue(new Error("connection timeout"));
    const result = await getDashboardData(context());
    expect(result.employee.status).toBe("error");
    expect(result.feeds.projects.status).toBe("unavailable");
    expect(JSON.stringify(result)).not.toContain("connection timeout");
  });
});
