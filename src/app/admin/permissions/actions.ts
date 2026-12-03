"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { permissions, type Permission } from "@/contracts/identity";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

const assignablePermissions = permissions.filter((permission) => permission !== "manage_users");
const permissionSchema = z.enum(assignablePermissions as [Permission, ...Permission[]]);
const updateSchema = z.object({
  organizationId: z.uuid(),
  userId: z.uuid(),
  permissions: z.array(permissionSchema).max(assignablePermissions.length),
});

export type PermissionMember = {
  membership_id: string;
  user_id: string;
  display_name: string;
  email: string;
  role: string;
  membership_status: string;
  permissions: Permission[];
  customized: boolean;
};

export async function loadPermissionMembers(organizationId: string) {
  await requireOrganizationPermission(organizationId, "manage_users");
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("list_organization_permission_members", {
    target_organization_id: organizationId,
  });
  if (error) throw new Error("No fue posible consultar los accesos de esta organización.");
  return (data ?? []) as PermissionMember[];
}

export async function saveMemberPermissions(input: unknown) {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: "Revisa los permisos seleccionados." };

  const { organizationId, userId, permissions: selected } = parsed.data;
  await requireOrganizationPermission(organizationId, "manage_users");
  const client = await createSupabaseServerClient();
  const { error } = await client.rpc("set_membership_permissions", {
    target_organization_id: organizationId,
    target_user_id: userId,
    selected_permissions: selected,
  });
  if (error) {
    return {
      ok: false as const,
      message:
        error.code === "42501"
          ? "No tienes permiso para cambiar este acceso."
          : "No fue posible guardar los permisos. Inténtalo nuevamente.",
    };
  }

  revalidatePath("/admin/permissions");
  revalidatePath("/workspace");
  return { ok: true as const, message: "Permisos actualizados." };
}
