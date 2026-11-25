import { z } from "zod";

export const roles = ["owner", "employee", "operator", "viewer"] as const;
export const permissions = [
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
] as const;

export const roleSchema = z.enum(roles);
export const permissionSchema = z.enum(permissions);
export const userStatusSchema = z.enum(["active", "suspended"]);
export const membershipStatusSchema = z.enum(["invited", "active", "suspended", "revoked"]);
export const aalSchema = z.enum(["aal1", "aal2"]);

export type Role = z.infer<typeof roleSchema>;
export type Permission = z.infer<typeof permissionSchema>;
export type UserStatus = z.infer<typeof userStatusSchema>;
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;
export type AuthenticatorAssuranceLevel = z.infer<typeof aalSchema>;

export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(1024),
});

export const invitePasswordSchema = z
  .object({
    password: z
      .string()
      .min(12, "La contraseña debe tener al menos 12 caracteres.")
      .max(128, "La contraseña es demasiado larga.")
      .regex(/[a-z]/, "La contraseña debe incluir una letra minúscula.")
      .regex(/[A-Z]/, "La contraseña debe incluir una letra mayúscula.")
      .regex(/[0-9]/, "La contraseña debe incluir un número.")
      .regex(/[^A-Za-z0-9]/, "La contraseña debe incluir un símbolo."),
    confirmation: z.string(),
  })
  .refine(({ password, confirmation }) => password === confirmation, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmation"],
  });

export const mfaFactorRequestSchema = z.object({
  factorId: z.string().uuid(),
});

export const mfaVerifyRequestSchema = mfaFactorRequestSchema.extend({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
});

export type UserDto = {
  id: string;
  email: string;
  displayName: string;
  status: UserStatus;
};

export type OrganizationSummaryDto = { id: string; name: string };

export type MembershipDto = {
  id: string;
  organization: OrganizationSummaryDto;
  role: Role;
  status: MembershipStatus;
};

export type SessionDto = {
  status: "authenticated" | "mfa_required";
  currentAal: AuthenticatorAssuranceLevel;
  nextAal: AuthenticatorAssuranceLevel;
  expiresAt: string;
};

export type MeDto = {
  user: UserDto;
  memberships: MembershipDto[];
  session: SessionDto;
};

export type EffectivePermissionsDto = {
  userId: string;
  organizationId: string;
  membershipId: string;
  role: Role;
  permissions: Permission[];
  evaluatedAt: string;
};

export type ApiSuccess<T> = { data: T; meta: { requestId: string } };

export const apiErrorCodes = [
  "VALIDATION_ERROR",
  "INVALID_CREDENTIALS",
  "SESSION_MISSING",
  "SESSION_INVALID",
  "SESSION_EXPIRED",
  "SESSION_REFRESH_FAILED",
  "MFA_REQUIRED",
  "MFA_ENROLLMENT_REQUIRED",
  "MFA_CHALLENGE_INVALID",
  "USER_NOT_FOUND",
  "USER_SUSPENDED",
  "MEMBERSHIP_NOT_FOUND",
  "MEMBERSHIP_INACTIVE",
  "ORGANIZATION_NOT_FOUND",
  "PERMISSION_DENIED",
  "CSRF_VALIDATION_FAILED",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
] as const;

export type ApiErrorCode = (typeof apiErrorCodes)[number];
export type ApiError = {
  error: { code: ApiErrorCode; message: string; requestId: string; details?: unknown };
};
