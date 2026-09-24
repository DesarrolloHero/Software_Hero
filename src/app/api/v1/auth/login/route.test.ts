import { beforeEach, describe, expect, it, vi } from "vitest";

const { signIn, currentIdentity, issueCsrfToken } = vi.hoisted(() => ({
  signIn: vi.fn(),
  currentIdentity: vi.fn(),
  issueCsrfToken: vi.fn(),
}));

vi.mock("@/server/auth/current", () => ({ signIn, currentIdentity }));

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

  it("returns the complete identity contract after login", async () => {
    signIn.mockResolvedValue(true);
    currentIdentity.mockResolvedValue({
      user: { id: "user-1", email: "owner@example.com", displayName: "Owner", status: "active" },
      memberships: [],
      session: {
        status: "mfa_required",
        currentAal: "aal1",
        nextAal: "aal2",
        expiresAt: "2026-09-25T00:00:00.000Z",
      },
    });

    const response = await POST(loginRequest({ email: "owner@example.com", password: "secret" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-csrf-token")).toBe("csrf-test-token");
    const body = await response.json();
    expect(body.data.status).toBe("mfa_required");
    expect(body.data.user.displayName).toBe("Owner");
    expect(body.data.session.currentAal).toBe("aal1");
  });

  it("does not disclose whether the account exists", async () => {
    signIn.mockResolvedValue(false);
    const response = await POST(loginRequest({ email: "nobody@example.com", password: "wrong" }));
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejects invalid request bodies", async () => {
    const response = await POST(loginRequest({ email: "invalid", password: "" }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(signIn).not.toHaveBeenCalled();
  });
});
