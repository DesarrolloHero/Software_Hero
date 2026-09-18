import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  aalSchema,
  membershipStatusSchema,
  permissionSchema,
  roleSchema,
  userStatusSchema,
  type EffectivePermissionsDto,
  type MeDto,
  type MembershipDto,
} from "@/contracts/identity";
import { AuthApiError } from "./errors";
import { assertAal2, assertActiveMembership } from "./policy";

type MembershipRow = {
  id: string;
  role: string;
  status: string;
  organizations: { id: string; name: string } | { id: string; name: string }[] | null;
};

function organizationOf(row: MembershipRow) {
  const organization = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
  if (!organization) {
    throw new AuthApiError("ORGANIZATION_NOT_FOUND", 404, "No se encontró la organización.");
  }
  return organization;
}

export async function requireSupabaseUser(client: SupabaseClient): Promise<User> {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    const message = error?.message.toLowerCase() ?? "";
    if (message.includes("session missing")) {
      throw new AuthApiError("SESSION_MISSING", 401, "No existe una sesión.");
    }
    if (message.includes("expired")) {
      throw new AuthApiError("SESSION_EXPIRED", 401, "La sesión expiró.");
    }
    throw new AuthApiError("SESSION_INVALID", 401, "La sesión no es válida.");
  }
  return data.user;
}

export async function getMe(client: SupabaseClient): Promise<MeDto> {
  const user = await requireSupabaseUser(client);
  const [{ data: profile, error: profileError }, { data: memberships, error: membershipsError }] =
    await Promise.all([
      client.from("profiles").select("display_name,status").eq("id", user.id).single(),
      client
        .from("memberships")
        .select("id,role,status,organizations!inner(id,name)")
        .eq("user_id", user.id),
    ]);

  if (profileError || !profile) {
    throw new AuthApiError("USER_NOT_FOUND", 404, "No se encontró el perfil del usuario.");
  }
  const userStatus = userStatusSchema.parse(profile.status);
  if (userStatus === "suspended") {
    throw new AuthApiError("USER_SUSPENDED", 403, "El usuario está suspendido.");
  }
  if (membershipsError) throw membershipsError;

  const membershipDtos: MembershipDto[] = ((memberships ?? []) as MembershipRow[]).map((row) => ({
    id: row.id,
    organization: organizationOf(row),
    role: roleSchema.parse(row.role),
    status: membershipStatusSchema.parse(row.status),
  }));

  const { data: aal, error: aalError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalError || !aal.currentLevel || !aal.nextLevel) {
    throw new AuthApiError("SESSION_INVALID", 401, "No fue posible validar el nivel de sesión.");
  }
  const { data: sessionData } = await client.auth.getSession();
  const expiresAt = sessionData.session?.expires_at;
  if (!expiresAt) {
    throw new AuthApiError("SESSION_EXPIRED", 401, "La sesión expiró.");
  }

  const currentAal = aalSchema.parse(aal.currentLevel);
  const nextAal = aalSchema.parse(aal.nextLevel);

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      displayName: String(profile.display_name),
      status: userStatus,
    },
    memberships: membershipDtos,
    session: {
      status: currentAal === "aal1" && nextAal === "aal2" ? "mfa_required" : "authenticated",
      currentAal,
      nextAal,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    },
  };
}

export async function getEffectivePermissions(
  client: SupabaseClient,
  organizationId: string,
): Promise<EffectivePermissionsDto> {
  const user = await requireSupabaseUser(client);
  const { data: aal } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  assertAal2(aal?.currentLevel ? aalSchema.parse(aal.currentLevel) : null);

  const { data, error } = await client.rpc("get_effective_permissions", {
    target_organization_id: organizationId,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new AuthApiError("MEMBERSHIP_NOT_FOUND", 404, "No se encontró una membresía.");
  }
  const membershipStatus = membershipStatusSchema.parse(row.membership_status);
  assertActiveMembership(membershipStatus);

  return {
    userId: user.id,
    organizationId,
    membershipId: String(row.membership_id),
    role: roleSchema.parse(row.role),
    permissions: permissionSchema.array().parse(row.permissions),
    evaluatedAt: new Date().toISOString(),
  };
}
