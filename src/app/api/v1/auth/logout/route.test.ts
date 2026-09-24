import { describe, expect, it, vi } from "vitest";

const { signOut } = vi.hoisted(() => ({
  signOut: vi.fn(),
}));
vi.mock("@/server/http/security", () => ({ validateCsrf: async () => null }));
vi.mock("@/server/auth/current", () => ({ signOut }));

import { POST } from "./route";

describe("POST /api/v1/auth/logout", () => {
  it("closes the current session and returns no body", async () => {
    signOut.mockResolvedValue(undefined);
    const response = await POST(new Request("https://control.example/api/v1/auth/logout"));
    expect(response.status).toBe(204);
    expect(signOut).toHaveBeenCalledOnce();
    expect(await response.text()).toBe("");
  });
});
