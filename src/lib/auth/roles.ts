export const roles = ["owner", "operator", "viewer"] as const;

export type Role = (typeof roles)[number];

export const permissions = [
  "view_dashboard",
  "view_assets",
  "edit_assets",
  "delete_assets",
  "manage_users",
  "view_audit",
] as const;

export type Permission = (typeof permissions)[number];

const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: permissions,
  operator: ["view_dashboard", "view_assets", "edit_assets", "view_audit"],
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
