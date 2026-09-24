import { describe, expect, it, vi } from "vitest";

const { currentIdentity, currentPermissions } = vi.hoisted(() => ({
  currentIdentity: vi.fn(),
  currentPermissions: vi.fn(),
}));
vi.mock("@/server/auth/current", () => ({ currentIdentity, currentPermissions }));

import { GET } from "./route";

describe("GET /api/v1/me/permissions", () => {
  it("returns permissions evaluated by the backend", async () => {
    currentIdentity.mockResolvedValue({
      user: { id: "user-1" },
      memberships: [
        {
          id: "membership-1",
          organization: { id: "46cc7304-8b15-4275-ab6a-b01300744a84", name: "Hero" },
          role: "viewer",
          status: "active",
        },
      ],
    });
    currentPermissions.mockResolvedValue({
      userId: "user-1",
      organizationId: "46cc7304-8b15-4275-ab6a-b01300744a84",
      membershipId: "membership-1",
      role: "viewer",
      permissions: ["view_dashboard", "view_assets"],
      evaluatedAt: "2026-09-18T23:00:00.000Z",
    });
    const response = await GET(
      new Request(
        "https://control.example/api/v1/me/permissions?organizationId=46cc7304-8b15-4275-ab6a-b01300744a84",
      ),
    );
    expect(response.status).toBe(200);
    expect((await response.json()).data.permissions).toEqual(["view_dashboard", "view_assets"]);
  });

  it("rejects a malformed organization id", async () => {
    const response = await GET(
      new Request("https://control.example/api/v1/me/permissions?organizationId=invalid"),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });
});
