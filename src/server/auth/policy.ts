import type { AuthenticatorAssuranceLevel, MembershipStatus } from "@/contracts/identity";
import { AuthApiError } from "./errors";

export function assertAal2(level: AuthenticatorAssuranceLevel | null | undefined) {
  if (level !== "aal2") {
    throw new AuthApiError("MFA_REQUIRED", 403, "Se requiere autenticación multifactor.");
  }
}

export function assertActiveMembership(status: MembershipStatus) {
  if (status !== "active") {
    throw new AuthApiError("MEMBERSHIP_INACTIVE", 403, "La membresía no está activa.");
  }
}
