import { permissions, roles, type Permission, type Role } from "@/contracts/identity";

export { permissions, roles, type Permission, type Role };

const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: permissions,
  operator: [
    "view_dashboard",
    "view_assets",
    "edit_assets",
    "view_audit",
    "view_personnel",
    "view_providers",
    "view_clients",
    "manage_clients",
    "create_requests",
    "manage_requests",
    "assign_requests",
    "view_all_requests",
  ],
  viewer: ["view_dashboard", "view_assets"],
};

export function hasPermission(role: Role, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export function getRolePermissions(role: Role) {
  return rolePermissions[role];
}

export const roleLabels: Record<Role, string> = {
  owner: "Propietario",
  operator: "Operador",
  viewer: "Solo lectura",
};
