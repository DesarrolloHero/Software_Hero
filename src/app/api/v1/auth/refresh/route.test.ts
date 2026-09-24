import { describe, expect, it, vi } from "vitest";

const { refreshSession, currentIdentity } = vi.hoisted(() => ({
  refreshSession: vi.fn(),
  currentIdentity: vi.fn(),
}));
vi.mock("@/server/http/security", () => ({ validateCsrf: async () => null }));
vi.mock("@/server/auth/mode", () => ({ usesDemoAuth: () => false }));
vi.mock("@/server/auth/current", () => ({ currentIdentity }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { refreshSession } }),
}));

import { POST } from "./route";

describe("POST /api/v1/auth/refresh", () => {
  it("rotates the session without exposing tokens", async () => {
    refreshSession.mockResolvedValue({
      data: { session: { expires_at: 1_800_000_000 } },
      error: null,
    });
    currentIdentity.mockResolvedValue({
      session: {
        status: "authenticated",
        currentAal: "aal2",
        nextAal: "aal2",
        expiresAt: "2027-01-15T08:00:00.000Z",
      },
    });
    const response = await POST(new Request("https://control.example/api/v1/auth/refresh"));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.data.session.expiresAt).toBeDefined();
    expect(JSON.stringify(body)).not.toMatch(/access_token|refresh_token/);
  });

  it("reports refresh failures as an authentication error", async () => {
    refreshSession.mockResolvedValue({ data: { session: null }, error: new Error("expired") });
    const response = await POST(new Request("https://control.example/api/v1/auth/refresh"));
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("SESSION_REFRESH_FAILED");
  });
});
