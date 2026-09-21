import { describe, expect, it, vi } from "vitest";

const { getMe } = vi.hoisted(() => ({ getMe: vi.fn() }));
vi.mock("@/server/auth/identity", () => ({ getMe }));
vi.mock("@/server/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { GET } from "./route";

describe("GET /api/v1/me", () => {
  it("returns user, memberships and AAL state without caching", async () => {
    getMe.mockResolvedValue({
      user: { id: "user-1", email: "owner@example.com", displayName: "Owner", status: "active" },
      memberships: [
        {
          id: "membership-1",
          organization: { id: "organization-1", name: "Hero" },
          role: "owner",
          status: "active",
        },
      ],
      session: {
        status: "authenticated",
        currentAal: "aal2",
        nextAal: "aal2",
        expiresAt: "2026-09-19T00:00:00.000Z",
      },
    });
    const response = await GET(new Request("https://control.example/api/v1/me"));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(body.data.session.currentAal).toBe("aal2");
    expect(body.data.memberships[0].role).toBe("owner");
  });
});
