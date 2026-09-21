import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInWithPassword, getAuthenticatorAssuranceLevel, issueCsrfToken } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  getAuthenticatorAssuranceLevel: vi.fn(),
  issueCsrfToken: vi.fn(),
}));

vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { signInWithPassword, mfa: { getAuthenticatorAssuranceLevel } },
  }),
}));

vi.mock("@/server/auth/audit", () => ({ recordAuthEvent: vi.fn() }));

vi.mock("@/server/http/security", async (loadOriginal) => {
  const original = await loadOriginal<typeof import("@/server/http/security")>();
  return { ...original, issueCsrfToken };
});

import { POST } from "./route";

function loginRequest(body: unknown) {
  return new Request("https://control.example/api/v1/auth/login", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "control.example",
      origin: "https://control.example",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/v1/auth/login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    issueCsrfToken.mockResolvedValue("csrf-test-token");
  });

  it("creates an aal1 session that requires MFA", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getAuthenticatorAssuranceLevel.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });

    const response = await POST(loginRequest({ email: "owner@example.com", password: "secret" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-csrf-token")).toBe("csrf-test-token");
    expect((await response.json()).data).toEqual({ status: "mfa_required", currentAal: "aal1" });
  });

  it("does not disclose whether the account exists", async () => {
    signInWithPassword.mockResolvedValue({ error: new Error("invalid") });
    const response = await POST(loginRequest({ email: "nobody@example.com", password: "wrong" }));
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejects invalid request bodies", async () => {
    const response = await POST(loginRequest({ email: "invalid", password: "" }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(signInWithPassword).not.toHaveBeenCalled();
  });
});
