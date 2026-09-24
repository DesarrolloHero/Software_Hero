import { redirect } from "next/navigation";
import type { Permission } from "./roles";
import { requireEffectivePermission } from "@/server/auth/current";

export async function requirePermission(permission: Permission) {
  const { identity, effective } = await requireEffectivePermission(permission);
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) redirect("/forbidden");
  return {
    id: identity.user.id,
    name: identity.user.displayName,
    email: identity.user.email,
    role: membership.role,
  };
}
