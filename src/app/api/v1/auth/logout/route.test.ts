import { describe, expect, it, vi } from "vitest";

const { signOut, recordAuthEvent } = vi.hoisted(() => ({
  signOut: vi.fn(),
  recordAuthEvent: vi.fn(),
}));
vi.mock("@/server/http/security", () => ({ validateCsrf: async () => null }));
vi.mock("@/server/auth/audit", () => ({ recordAuthEvent }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signOut } }),
}));

import { POST } from "./route";

describe("POST /api/v1/auth/logout", () => {
  it("audits and closes only the current session", async () => {
    signOut.mockResolvedValue({ error: null });
    const response = await POST(new Request("https://control.example/api/v1/auth/logout"));
    expect(response.status).toBe(200);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(recordAuthEvent).toHaveBeenCalledOnce();
    expect((await response.json()).data.loggedOut).toBe(true);
  });
});
