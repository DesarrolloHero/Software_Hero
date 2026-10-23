import "server-only";

import { redirect } from "next/navigation";
import type { EffectivePermissionsDto, MeDto, Permission, Role } from "@/contracts/identity";
import { getRolePermissions } from "@/lib/auth/roles";
import { authenticate, clearSession, getCurrentDemoSession, setSession } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { getEffectivePermissions, getMe } from "./identity";
import { usesDemoAuth } from "./mode";

const demoOrganization = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Agencia Hero — Demo",
};

function demoMembershipId(role: Role) {
  const suffix =
    role === "owner" ? "2" : role === "employee" ? "5" : role === "operator" ? "3" : "4";
  return `00000000-0000-4000-8000-00000000000${suffix}`;
}

export async function signInWithIdentity(email: string, password: string): Promise<MeDto | null> {
  if (usesDemoAuth()) {
    const user = authenticate(email, password);
    if (!user) return null;
    await setSession(user.id);
    return currentIdentity();
  }

  const client = await createSupabaseServerClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return null;

  // Keep the authenticated client for the identity lookup. A newly-issued
  // session lives in this client's memory before the browser can return the
  // Set-Cookie header on a subsequent request.
  return getMe(client);
}

export async function signOut() {
  if (usesDemoAuth()) return clearSession();
  const client = await createSupabaseServerClient();
  await client.auth.signOut({ scope: "local" });
}

export async function currentIdentity(): Promise<MeDto | null> {
  if (usesDemoAuth()) {
    const session = await getCurrentDemoSession();
    if (!session) return null;
    const { user, expiresAt } = session;
    return {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.name,
        status: "active",
      },
      memberships: [
        {
          id: demoMembershipId(user.role),
          organization: demoOrganization,
          role: user.role,
          status: "active",
        },
      ],
      session: {
        status: "authenticated",
        currentAal: "aal2",
        nextAal: "aal2",
        expiresAt: new Date(expiresAt).toISOString(),
      },
    };
  }

  try {
    return await getMe(await createSupabaseServerClient());
  } catch {
    return null;
  }
}

export async function requireIdentity() {
  const identity = await currentIdentity();
  if (!identity) redirect("/");
  return identity;
}

export async function currentPermissions(
  identity?: MeDto,
): Promise<EffectivePermissionsDto | null> {
  const resolvedIdentity = identity ?? (await currentIdentity());
  if (!resolvedIdentity) return null;
  const membership = resolvedIdentity.memberships.find((item) => item.status === "active");
  if (!membership) return null;

  if (usesDemoAuth()) {
    return {
      userId: resolvedIdentity.user.id,
      organizationId: membership.organization.id,
      membershipId: membership.id,
      role: membership.role,
      permissions: [...getRolePermissions(membership.role)],
      evaluatedAt: new Date().toISOString(),
    };
  }

  return getEffectivePermissions(await createSupabaseServerClient(), membership.organization.id);
}

export async function requireEffectivePermission(permission: Permission) {
  const identity = await requireIdentity();
  if (identity.session.currentAal !== "aal2") redirect("/mfa");
  const effective = await currentPermissions(identity);
  if (!effective?.permissions.includes(permission)) redirect("/forbidden");
  return { identity, effective };
}

export async function requireOrganizationPermission(
  organizationId: string,
  permission: Permission,
) {
  const identity = await requireIdentity();
  if (identity.session.currentAal !== "aal2") redirect("/mfa");

  const membership = identity.memberships.find(
    (item) => item.organization.id === organizationId && item.status === "active",
  );
  if (!membership) redirect("/forbidden");

  const effective = usesDemoAuth()
    ? {
        userId: identity.user.id,
        organizationId,
        membershipId: membership.id,
        role: membership.role,
        permissions: [...getRolePermissions(membership.role)],
        evaluatedAt: new Date().toISOString(),
      }
    : await getEffectivePermissions(await createSupabaseServerClient(), organizationId);

  if (!effective.permissions.includes(permission)) redirect("/forbidden");
  return { identity, effective, membership };
}

export async function requireSessionContext() {
  const identity = await requireIdentity();
  if (identity.session.currentAal !== "aal2") redirect("/mfa");
  const effective = await currentPermissions(identity);
  const membership = identity.memberships.find((item) => item.id === effective?.membershipId);
  if (!effective || !membership) redirect("/forbidden");
  return { identity, effective, membership };
}
