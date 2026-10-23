import { beforeEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ context: vi.fn(), rpc: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/server/requests/service", () => ({ requestContext: mocks.context }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ rpc: mocks.rpc }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
import { executeRequest } from "./requests";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.context.mockResolvedValue({
    demo: false,
    effective: { organizationId: "org-from-session" },
  });
});
describe("requests server action boundary", () => {
  it("does not swallow auth redirects or call persistence for invalid sessions", async () => {
    mocks.context.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(executeRequest({})).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects malformed input and demo writes before RPC", async () => {
    expect(await executeRequest({ operation: "approve" })).toMatchObject({ ok: false });
    expect(mocks.rpc).not.toHaveBeenCalled();
    mocks.context.mockResolvedValue({ demo: true });
    expect(await executeRequest({ key: crypto.randomUUID(), operation: "save" })).toMatchObject({
      ok: false,
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("derives organization from session and strips injected actor/scope fields", async () => {
    const id = crypto.randomUUID(),
      key = crypto.randomUUID();
    mocks.rpc.mockResolvedValue({ data: { id, version: 2 }, error: null });
    expect(
      await executeRequest({
        key,
        operation: "save",
        organizationId: "forged",
        requester_id: "forged",
      }),
    ).toEqual({ ok: true, id, version: 2 });
    expect(mocks.rpc).toHaveBeenCalledWith("execute_request_command", {
      org: "org-from-session",
      command_key: key,
      payload: { operation: "save" },
    });
    expect(mocks.revalidate).toHaveBeenCalledWith("/dashboard");
  });
  it("reports conflicts and never announces success or invalidates after failure", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "40001", message: "private diagnostics" },
    });
    const result = await executeRequest({ key: crypto.randomUUID(), operation: "save" });
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("cambió") });
    expect(JSON.stringify(result)).not.toContain("private");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
