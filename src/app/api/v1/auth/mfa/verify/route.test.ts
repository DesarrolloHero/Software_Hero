import { describe, expect, it, vi } from "vitest";

const { verify } = vi.hoisted(() => ({ verify: vi.fn() }));
vi.mock("@/server/http/security", () => ({ validateCsrf: async () => null }));
vi.mock("@/server/auth/identity", () => ({ requireSupabaseUser: vi.fn() }));
vi.mock("@/server/auth/audit", () => ({ recordAuthEvent: vi.fn() }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { mfa: { verify } } }),
}));

import { POST } from "./route";

const validBody = {
  factorId: "46cc7304-8b15-4275-ab6a-b01300744a84",
  challengeId: "72b496a5-63a8-4bcd-b44e-680eaea94a88",
  code: "123456",
};

describe("POST /api/v1/auth/mfa/verify", () => {
  it("promotes a verified session to AAL2", async () => {
    verify.mockResolvedValue({ error: null });
    const response = await POST(
      new Request("https://control.example/api/v1/auth/mfa/verify", {
        method: "POST",
        body: JSON.stringify(validBody),
      }),
    );
    expect(response.status).toBe(200);
    expect((await response.json()).data.currentAal).toBe("aal2");
  });

  it("rejects an invalid challenge without leaking provider details", async () => {
    verify.mockResolvedValue({ error: new Error("provider detail") });
    const response = await POST(
      new Request("https://control.example/api/v1/auth/mfa/verify", {
        method: "POST",
        body: JSON.stringify(validBody),
      }),
    );
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.error.code).toBe("MFA_CHALLENGE_INVALID");
    expect(JSON.stringify(body)).not.toContain("provider detail");
  });
});
