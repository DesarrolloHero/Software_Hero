import { describe, expect, it } from "vitest";
import { AuthApiError } from "./errors";
import { assertAal2, assertActiveMembership } from "./policy";

describe("authorization policy", () => {
  it("requires AAL2 for protected permissions", () => {
    expect(() => assertAal2("aal2")).not.toThrow();
    try {
      assertAal2("aal1");
      throw new Error("Expected AAL1 to be rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(AuthApiError);
      expect(error).toMatchObject({ code: "MFA_REQUIRED", status: 403 });
    }
  });

  it("grants access only to active memberships", () => {
    expect(() => assertActiveMembership("active")).not.toThrow();
    for (const status of ["invited", "suspended", "revoked"] as const) {
      try {
        assertActiveMembership(status);
        throw new Error("Expected inactive membership to be rejected");
      } catch (error) {
        expect(error).toBeInstanceOf(AuthApiError);
        expect(error).toMatchObject({ code: "MEMBERSHIP_INACTIVE", status: 403 });
      }
    }
  });
});
