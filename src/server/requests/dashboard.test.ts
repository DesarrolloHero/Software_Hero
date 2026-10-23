import { beforeEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc: (...args: unknown[]) => ({ abortSignal: () => mocks.rpc(...args) }),
  }),
}));
import { requestsDashboardSources } from "./dashboard";
import type { DashboardContext } from "@/lib/dashboard/model";
const context: DashboardContext = {
  user: { id: "user", displayName: "Test", email: "test@example.test" },
  organization: { id: "org", name: "Test" },
  role: "viewer",
  permissions: ["view_dashboard"],
  scopeKey: "user:org",
  now: new Date().toISOString(),
  demo: false,
  capabilities: { approve: false, technical: false, globalOverview: false },
};
beforeEach(() => vi.clearAllMocks());
describe("requests to Mi panel adapter", () => {
  it("shares one server query among feeds and preserves real zero counts", async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        recent: [],
        attention: [],
        summary: { open: 0, progress: 0, information: 0, overdue: 0 },
      },
      error: null,
    });
    const sources = requestsDashboardSources(context);
    const [recent, summary] = await Promise.all([
      sources.requests!(context),
      sources.summary!(context),
    ]);
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(recent).toEqual({ status: "ready", data: [] });
    expect(summary).toMatchObject({
      status: "ready",
      data: [{ count: 0 }, { count: 0 }, { count: 0 }, { count: 0 }],
    });
  });
  it("does not turn a missing migration into an empty operational result", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    expect(await requestsDashboardSources(context).requests!(context)).toMatchObject({
      status: "unavailable",
    });
    expect(requestsDashboardSources({ ...context, demo: true })).toEqual({});
  });
});
