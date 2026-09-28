import { describe, expect, it, vi } from "vitest";

const { listFactors, unenroll, enroll } = vi.hoisted(() => ({
  listFactors: vi.fn(),
  unenroll: vi.fn(),
  enroll: vi.fn(),
}));

vi.mock("@/server/http/security", () => ({ validateCsrf: async () => null }));
vi.mock("@/server/auth/identity", () => ({ requireSupabaseUser: vi.fn() }));
vi.mock("@/server/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { mfa: { listFactors, unenroll, enroll } },
  }),
}));

import { POST } from "./route";

describe("POST /api/v1/auth/mfa/enroll", () => {
  it("removes stale TOTP enrollments before creating a new factor", async () => {
    listFactors.mockResolvedValue({
      data: {
        all: [
          {
            id: "00000000-0000-4000-8000-000000000010",
            factor_type: "totp",
            status: "unverified",
          },
        ],
      },
      error: null,
    });
    unenroll.mockResolvedValue({ data: {}, error: null });
    enroll.mockResolvedValue({
      data: {
        id: "00000000-0000-4000-8000-000000000011",
        totp: {
          qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" />',
          uri: "otpauth://totp/test",
        },
      },
      error: null,
    });

    const response = await POST(
      new Request("https://control.example/api/v1/auth/mfa/enroll", { method: "POST" }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(unenroll).toHaveBeenCalledWith({
      factorId: "00000000-0000-4000-8000-000000000010",
    });
    expect(enroll).toHaveBeenCalledWith({
      factorType: "totp",
      friendlyName: "HERO CONTROL",
    });
    expect(body.data.factorId).toBe("00000000-0000-4000-8000-000000000011");
  });
});
