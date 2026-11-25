import { describe, expect, it } from "vitest";
import {
  invitePasswordSchema,
  loginRequestSchema,
  membershipStatusSchema,
  permissions,
  roleSchema,
} from "./identity";

describe("identity contract", () => {
  it("accepts the owner and employee-compatible roles", () => {
    expect(roleSchema.options).toEqual(["owner", "employee", "operator", "viewer"]);
    expect(roleSchema.safeParse("admin").success).toBe(false);
  });

  it("keeps the agreed platform and personnel permissions", () => {
    expect(permissions).toEqual([
      "view_dashboard",
      "view_assets",
      "edit_assets",
      "delete_assets",
      "manage_users",
      "view_audit",
      "view_personnel",
      "manage_personnel",
      "view_personnel_sensitive",
      "view_providers",
      "manage_providers",
      "view_clients",
      "manage_clients",
      "create_requests",
      "manage_requests",
      "assign_requests",
      "view_all_requests",
      "view_calendar",
      "view_tasks",
      "update_own_tasks",
      "view_notifications",
      "manage_work",
      "view_deployments",
      "manage_deployments",
      "view_quotes",
      "manage_quotes",
      "approve_quote_margin",
    ]);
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

  it("requires a strong matching password when accepting an invitation", () => {
    expect(
      invitePasswordSchema.safeParse({
        password: "StrongInvite1!",
        confirmation: "StrongInvite1!",
      }).success,
    ).toBe(true);
    expect(
      invitePasswordSchema.safeParse({ password: "weak", confirmation: "different" }).success,
    ).toBe(false);
  });
});
