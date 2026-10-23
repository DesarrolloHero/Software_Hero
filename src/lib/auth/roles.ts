import { permissions, roles, type Permission, type Role } from "@/contracts/identity";

export { permissions, roles, type Permission, type Role };

const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: permissions,
  employee: [
    "view_dashboard",
    "view_providers",
    "view_clients",
    "create_requests",
    "view_calendar",
    "view_tasks",
    "update_own_tasks",
    "view_notifications",
  ],
  operator: [
    "view_dashboard",
    "view_providers",
    "view_clients",
    "create_requests",
    "view_calendar",
    "view_tasks",
    "update_own_tasks",
    "view_notifications",
  ],
  viewer: [
    "view_dashboard",
    "view_providers",
    "view_clients",
    "create_requests",
    "view_calendar",
    "view_tasks",
    "update_own_tasks",
    "view_notifications",
  ],
};

export function hasPermission(role: Role, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export function getRolePermissions(role: Role) {
  return rolePermissions[role];
}

export const roleLabels: Record<Role, string> = {
  owner: "Propietario",
  employee: "Empleado",
  operator: "Operador",
  viewer: "Solo lectura",
};
