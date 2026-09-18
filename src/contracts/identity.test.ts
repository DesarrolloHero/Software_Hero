import { describe, expect, it } from "vitest";
import { loginRequestSchema, membershipStatusSchema, permissions, roleSchema } from "./identity";

describe("identity contract", () => {
  it("accepts only the three agreed roles", () => {
    expect(roleSchema.options).toEqual(["owner", "operator", "viewer"]);
    expect(roleSchema.safeParse("admin").success).toBe(false);
  });

  it("keeps the six agreed permissions", () => {
    expect(permissions).toHaveLength(6);
    expect(permissions).toContain("manage_users");
  });

  it("supports all membership lifecycle states", () => {
    for (const status of ["invited", "active", "suspended", "revoked"]) {
      expect(membershipStatusSchema.safeParse(status).success).toBe(true);
    }
  });

  it("normalizes email and rejects malformed login payloads", () => {
    expect(loginRequestSchema.parse({ email: " OWNER@EXAMPLE.COM ", password: "secret" })).toEqual({
      email: "owner@example.com",
      password: "secret",
    });
    expect(loginRequestSchema.safeParse({ email: "bad", password: "" }).success).toBe(false);
  });
});
