import { redirect } from "next/navigation";
import { hasPermission, type Permission } from "./roles";
import { requireUser } from "./session";

export async function requirePermission(permission: Permission) {
  const user = await requireUser();

  if (!hasPermission(user.role, permission)) {
    redirect("/forbidden");
  }

  return user;
}
