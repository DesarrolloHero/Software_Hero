import { beforeEach, describe, it, expect, vi } from "vitest";
const state = vi.hoisted(() => ({
  calls: [] as { table: string; method: string; args: unknown[] }[],
  error: null as { code: string } | null,
  auth: vi.fn(),
}));
vi.mock("@/server/auth/current", () => ({ requireEffectivePermission: state.auth }));
vi.mock("@/server/auth/mode", () => ({ usesDemoAuth: () => false }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc: async () => ({ data: [], error: state.error }),
    from: (table: string) => {
      const builder: Record<string, unknown> = {};
      for (const method of [
        "select",
        "eq",
        "neq",
        "in",
        "is",
        "lt",
        "not",
        "gte",
        "lte",
        "or",
        "order",
        "range",
      ]) {
        builder[method] = (...args: unknown[]) => {
          state.calls.push({ table, method, args });
          return builder;
        };
      }
      builder.then = (resolve: (value: unknown) => void) =>
        resolve({ data: [], count: 0, error: state.error });
      return builder;
    },
  }),
}));
import { loadRequests, requestContext, type RequestContext } from "./service";
const userId = "10000000-0000-4000-8000-000000000001",
  org = "00000000-0000-4000-8000-000000000001",
  membershipId = "50000000-0000-4000-8000-000000000001";
function context(): RequestContext {
  const membership = {
    id: membershipId,
    organization: { id: org, name: "Test" },
    role: "viewer" as const,
    status: "active" as const,
  };
  return {
    demo: false,
    membership,
    identity: {
      user: { id: userId, displayName: "Test", email: "test@example.test", status: "active" },
      memberships: [membership],
      session: {
        status: "authenticated",
        currentAal: "aal2",
        nextAal: "aal2",
        expiresAt: new Date().toISOString(),
      },
    },
    effective: {
      userId,
      organizationId: org,
      membershipId,
      role: "viewer",
      permissions: ["view_dashboard", "create_requests"],
      evaluatedAt: new Date().toISOString(),
    },
  };
}
beforeEach(() => {
  state.calls = [];
  state.error = null;
  state.auth.mockReset();
});
describe("request server reads", () => {
  it("rejects an inconsistent authenticated organization context", async () => {
    const c = context();
    state.auth.mockResolvedValue({
      ...c,
      effective: { ...c.effective, organizationId: crypto.randomUUID() },
    });
    await expect(requestContext()).rejects.toThrow("Invalid request context");
  });
  it("never queries records for an unauthorized all/team tab", async () => {
    for (const tab of ["all", "team"]) {
      expect(await loadRequests(context(), { tab })).toMatchObject({ status: "forbidden" });
    }
    expect(state.calls.some((c) => c.table === "internal_requests")).toBe(false);
  });
  it("applies user/organization scope and pagination before returning rows", async () => {
    expect(await loadRequests(context(), { page: "2", q: "SOL-42", status: "open" })).toMatchObject(
      { status: "ready", rows: [], total: 0 },
    );
    const calls = state.calls.filter((c) => c.table === "internal_requests");
    expect(calls).toContainEqual({
      table: "internal_requests",
      method: "eq",
      args: ["organization_id", org],
    });
    expect(calls).toContainEqual({
      table: "internal_requests",
      method: "eq",
      args: ["requester_id", userId],
    });
    expect(calls).toContainEqual({ table: "internal_requests", method: "range", args: [20, 39] });
    expect(
      calls.some((c) => c.method === "select" && String(c.args[0]).includes("description")),
    ).toBe(false);
  });
  it("does not report empty success when the migration is absent", async () => {
    state.error = { code: "42P01" };
    expect(await loadRequests(context(), {})).toMatchObject({
      status: "unavailable",
      canCreate: false,
    });
  });
});
