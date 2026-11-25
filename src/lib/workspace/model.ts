import { z } from "zod";
import type { Permission } from "@/contracts/identity";

// Frontend proposal only. These are NOT approved backend DTOs or permissions.
export const modules = {
  dashboard: {
    title: "Mi panel",
    group: "MI TRABAJO",
    permission: "view_dashboard",
    icon: "home",
    description: "Lo importante, en un solo lugar.",
  },
  applications: {
    title: "Aplicaciones",
    group: "OPERACIÓN",
    permission: "view_assets",
    icon: "grid",
    description: "Encuentra las herramientas de tu equipo y conoce quién las administra.",
  },
  incidents: {
    title: "Incidencias",
    group: "OPERACIÓN",
    permission: "view_dashboard",
    icon: "flag",
    description: "Reporta un problema y sigue su solución.",
  },
  requests: {
    title: "Mis solicitudes",
    group: "MI TRABAJO",
    permission: "view_dashboard",
    icon: "inbox",
    description: "Crea, consulta y realiza seguimiento a tus solicitudes internas.",
  },
  approvals: {
    title: "Aprobaciones",
    group: "OPERACIÓN",
    permission: "manage_users",
    icon: "check",
    description: "Revisa el motivo y el alcance antes de tomar una decisión.",
  },
  alerts: {
    title: "Alertas",
    group: "OPERACIÓN",
    permission: "view_audit",
    icon: "bell",
    description: "Identifica los recursos que necesitan atención.",
  },
  assets: {
    title: "Inventario",
    group: "INFRAESTRUCTURA",
    permission: "view_assets",
    icon: "box",
    description: "Dominios, hosting, servidores y certificados, con su responsable.",
  },
  databases: {
    title: "Bases de datos",
    group: "INFRAESTRUCTURA",
    permission: "view_assets",
    icon: "database",
    description:
      "Consulta las bases internas de Hero y Nimbo Producciones, y las fuentes externas.",
  },
  clients: {
    title: "Clientes",
    group: "ADMINISTRACIÓN",
    permission: "view_clients",
    icon: "building",
    description: "Consulta y organiza los clientes atendidos por el equipo.",
  },
  backups: {
    title: "Respaldos",
    group: "INFRAESTRUCTURA",
    permission: "manage_users",
    icon: "shield",
    description: "Un respaldo realizado no equivale a una recuperación verificada.",
  },
  deployments: {
    title: "Despliegues",
    group: "INFRAESTRUCTURA",
    permission: "view_deployments",
    icon: "layers",
    description: "Consulta versiones publicadas y sus resultados.",
  },
  users: {
    title: "Usuarios",
    group: "ADMINISTRACIÓN",
    permission: "manage_users",
    icon: "users",
    description: "Administra usuarios y permisos de acceso.",
  },
  personnel: {
    title: "Personal HERO y Nimbo",
    group: "ADMINISTRACIÓN",
    permission: "view_personnel",
    icon: "users",
    description: "Consulta el personal activo separado por organización.",
  },
  providers: {
    title: "Proveedores",
    group: "ADMINISTRACIÓN",
    permission: "view_providers",
    icon: "building",
    description: "Consulta y administra proveedores separados por organización.",
  },
  costs: {
    title: "Costos y renovaciones",
    group: "ADMINISTRACIÓN",
    permission: "manage_users",
    icon: "calendar",
    description: "Consulta compromisos, monedas y próximas renovaciones.",
  },
  pricing: {
    title: "Cotizaciones",
    group: "OPERACIÓN",
    permission: "view_quotes",
    icon: "receipt",
    description: "Consulta cotizaciones, márgenes, alertas y tablero comercial.",
  },
  integrations: {
    title: "Integraciones",
    group: "INFRAESTRUCTURA",
    permission: "view_assets",
    icon: "link",
    description: "Conoce cómo se intercambian los datos con otros sistemas.",
  },
  audit: {
    title: "Actividad",
    group: "ADMINISTRACIÓN",
    permission: "view_audit",
    icon: "history",
    description: "Revisa qué cambió, cuándo y sobre qué recurso.",
  },
  documents: {
    title: "Guías y ayuda",
    group: "AYUDA",
    permission: "view_dashboard",
    icon: "book",
    description: "Procedimientos sencillos para las tareas de todos los días.",
  },
  settings: {
    title: "Ajustes",
    group: "AYUDA",
    permission: "view_dashboard",
    icon: "settings",
    description: "Personaliza tu experiencia y preferencias de acceso.",
  },
  notifications: {
    title: "Notificaciones",
    group: "MI TRABAJO",
    permission: "view_dashboard",
    icon: "bell",
    description: "Novedades de tus solicitudes y reportes.",
  },
  admin: {
    title: "Administración",
    group: "GESTIÓN INTERNA",
    permission: "manage_users",
    icon: "shield",
    description: "Accesos administrativos y personal por organización.",
  },
} as const satisfies Record<
  string,
  { title: string; group: string; permission: Permission; icon: string; description: string }
>;
export type Module = keyof typeof modules;
export const moduleKeys = Object.keys(modules) as Module[];
export const navigationModuleKeys = moduleKeys.filter(
  (module) =>
    ![
      "incidents",
      "alerts",
      "assets",
      "databases",
      "integrations",
      "users",
      "costs",
      "audit",
      "admin",
    ].includes(module),
);
export const modulePaths: Record<Module, string> = {
  dashboard: "/dashboard",
  applications: "/workspace/applications",
  incidents: "/workspace/incidents",
  requests: "/workspace/requests",
  approvals: "/workspace/approvals",
  alerts: "/alerts",
  assets: "/assets",
  databases: "/workspace/databases",
  clients: "/clients",
  backups: "/workspace/backups",
  deployments: "/workspace/deployments",
  users: "/users",
  personnel: "/personnel",
  providers: "/providers",
  costs: "/workspace/costs",
  pricing: "/quotes",
  integrations: "/workspace/integrations",
  audit: "/workspace/audit",
  documents: "/workspace/documents",
  settings: "/workspace/settings",
  notifications: "/workspace/notifications",
  admin: "/admin",
};
export const routeModuleKeys: Module[] = moduleKeys;
export const href = (module: Module) => modulePaths[module];
export function canView(module: Module, permissions: readonly Permission[]) {
  return permissions.includes(modules[module].permission);
}

const text = z.string().trim().min(1).max(500);
export const resourceSchema = z.object({
  id: text,
  kind: z.enum([
    "application",
    "domain",
    "hosting",
    "server",
    "certificate",
    "provider",
    "cost",
    "integration",
    "backup",
    "deployment",
    "user",
    "client",
  ]),
  name: text,
  description: z.string().max(3000),
  owner: text,
  status: z.enum(["unknown", "healthy", "degraded", "offline", "pending", "completed", "failed"]),
  environment: z.enum(["development", "staging", "production", "unknown"]),
  url: z.string().max(2000),
  provider: z.string().max(500),
  relatedId: z.string().max(500),
  checkedAt: z.string().nullable(),
  renewalAt: z.string().nullable(),
  details: z.record(z.string(), z.string().max(3000)),
});
export type Resource = z.infer<typeof resourceSchema>;
export function resourceModule(resource: Resource | Database): Module {
  if ("type" in resource) return "databases";
  const map: Partial<Record<Resource["kind"], Module>> = {
    application: "applications",
    provider: "providers",
    cost: "costs",
    integration: "integrations",
    backup: "backups",
    deployment: "deployments",
    user: "users",
    client: "clients",
  };
  return map[resource.kind] ?? "assets";
}
const databaseCommon = resourceSchema.omit({ kind: true }).extend({
  classification: z.enum(["public", "internal", "confidential", "restricted", "unknown"]),
});
export const databaseSchema = z.discriminatedUnion("type", [
  databaseCommon.extend({
    type: z.literal("internal"),
    businessUnit: z.enum(["hero", "nimbo"]).default("hero"),
    engine: text,
    backupStatus: z.enum(["unknown", "pending", "running", "completed", "failed"]),
    restoredAt: z.string().nullable(),
  }),
  databaseCommon.extend({
    type: z.literal("external"),
    organization: text,
    access: z.enum(["read_only", "read_write", "api", "webhook", "file_import", "sync", "other"]),
    direction: z.enum(["inbound", "outbound", "bidirectional"]),
    authorizationExpiresAt: z.string().nullable(),
    lastSyncAt: z.string().nullable(),
  }),
]);
export type Database = z.infer<typeof databaseSchema>;
export const currencySchema = z.enum(["COP", "USD", "EUR"]);
export const tariffSchema = z.object({
  id: text,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500),
  unit: z.string().trim().min(1).max(60),
  currency: currencySchema,
  rate: z.number().positive().max(1_000_000_000_000),
  active: z.boolean(),
  updatedAt: text,
});
export type Tariff = z.infer<typeof tariffSchema>;
export const quoteSchema = z.object({
  id: text,
  client: z.string().trim().min(1).max(160),
  createdAt: text,
  validUntil: z.string().trim().min(1).max(30),
  currency: currencySchema,
  status: z.enum(["draft", "sent", "accepted", "rejected"]),
  notes: z.string().max(2000),
  lines: z
    .array(
      z.object({
        tariffId: text,
        description: z.string().trim().min(1).max(160),
        unit: z.string().trim().min(1).max(60),
        quantity: z.number().positive().max(1_000_000),
        unitPrice: z.number().positive().max(1_000_000_000_000),
      }),
    )
    .min(1)
    .max(100),
});
export type Quote = z.infer<typeof quoteSchema>;
export const ticketSchema = z.object({
  id: text,
  type: z.enum(["incident", "request"]),
  title: text,
  resourceId: text,
  description: z.string().trim().min(10).max(3000),
  category: text,
  priority: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum([
    "open",
    "draft",
    "under_review",
    "in_progress",
    "resolved",
    "closed",
    "pending",
    "approved",
    "rejected",
    "cancelled",
    "needs_info",
  ]),
  reporter: text,
  assignee: text,
  createdAt: text,
  updatedAt: text,
  comments: z.array(
    z.object({ id: text, body: z.string().trim().min(1).max(1000), at: text, actor: text }),
  ),
});
export type Ticket = z.infer<typeof ticketSchema>;
export const eventSchema = z.object({
  id: text,
  title: z.string().trim().min(1).max(1500),
  at: text,
  module: z.enum(moduleKeys as [Module, ...Module[]]),
  targetId: text,
  read: z.boolean(),
});
export const workspaceSchema = z.object({
  version: z.literal(1),
  resources: z.array(resourceSchema).max(1000),
  databases: z.array(databaseSchema).max(1000),
  tickets: z.array(ticketSchema).max(1000),
  events: z.array(eventSchema).max(1000),
  tariffs: z.array(tariffSchema).max(1000).default([]),
  quotes: z.array(quoteSchema).max(1000).default([]),
});
export type WorkspaceData = z.infer<typeof workspaceSchema>;
export const emptyData = (): WorkspaceData => ({
  version: 1,
  resources: [],
  databases: [],
  tickets: [],
  events: [],
  tariffs: [],
  quotes: [],
});
export const labels: Record<string, string> = {
  unknown: "Sin verificar",
  healthy: "Operativo",
  degraded: "Requiere revisión",
  offline: "No disponible",
  pending: "Pendiente",
  completed: "Completado",
  failed: "Fallido",
  running: "En ejecución",
  open: "Abierta",
  in_progress: "En atención",
  resolved: "Resuelta",
  closed: "Cerrada",
  approved: "Aprobada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
  needs_info: "Necesita información",
  development: "Desarrollo",
  staging: "Pruebas",
  production: "Producción",
  low: "Baja",
  medium: "Media",
  high: "Alta",
  critical: "Crítica",
  application: "Aplicación",
  domain: "Dominio",
  hosting: "Hosting",
  server: "Servidor",
  certificate: "Certificado",
  provider: "Proveedor",
  cost: "Servicio",
  integration: "Integración",
  backup: "Respaldo",
  deployment: "Despliegue",
  user: "Usuario",
  internal: "Interna",
  external: "Externa",
  public: "Pública",
  confidential: "Confidencial",
  restricted: "Restringida",
  read_only: "Solo lectura",
  read_write: "Lectura y escritura",
  api: "API",
  webhook: "Webhook",
  file_import: "Importación",
  sync: "Sincronización",
  other: "Otro",
  inbound: "Hacia Hero",
  outbound: "Desde Hero",
  bidirectional: "Ambas direcciones",
};
export function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export function ticketTransitions(ticket: Ticket, manage: boolean): Ticket["status"][] {
  if (ticket.type === "incident")
    return manage
      ? ((
          {
            open: ["in_progress"],
            in_progress: ["resolved"],
            resolved: ["closed", "in_progress"],
            closed: [],
          } as Record<string, Ticket["status"][]>
        )[ticket.status] ?? [])
      : [];
  if (["approved", "rejected", "cancelled"].includes(ticket.status)) return [];
  return manage ? ["approved", "rejected", "needs_info"] : ["cancelled"];
}
