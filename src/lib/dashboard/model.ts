import type { Permission, Role, UserDto } from "@/contracts/identity";
import type { Ticket } from "@/lib/workspace/model";

// Presentation projections, not new domain DTOs or backend permissions.
export const feedKeys = [
  "attention",
  "summary",
  "projects",
  "upcoming",
  "requests",
  "approvals",
  "incidents",
  "alerts",
  "notifications",
  "activity",
  "overview",
  "technology",
] as const;
export type FeedKey = (typeof feedKeys)[number];
export type Source<T> =
  | { status: "ready"; data: T }
  | { status: "unavailable"; reason: string }
  | { status: "forbidden" }
  | { status: "error"; message: string };

export type EmployeeSummary = {
  id: string;
  fullName: string;
  jobTitle: string;
  department: string | null;
  association: "work_email";
};
export type DashboardContext = {
  user: Pick<UserDto, "id" | "displayName" | "email">;
  organization: { id: string; name: string };
  role: Role;
  permissions: Permission[];
  scopeKey: string;
  now: string;
  demo: boolean;
  capabilities: { approve: boolean; technical: boolean; globalOverview: boolean };
};
export type DashboardItem = {
  id: string;
  organizationId: string;
  userIds: string[];
  title: string;
  description?: string;
  kind?: string;
  entity?: string;
  responsible?: string;
  actor?: string;
  state?: string;
  priority?: Ticket["priority"];
  dueAt?: string | null;
  occurredAt?: string;
  pendingSince?: string;
  userFunction?: string;
  href?: string;
  cta?: string;
  count?: number;
  read?: boolean;
};
export type DashboardFeed = Source<DashboardItem[]>;
export type QuickAction = {
  id: string;
  label: string;
  href: string;
  icon: string;
  create?: boolean;
};
export type DashboardData = {
  context: DashboardContext;
  employee: Source<EmployeeSummary | null>;
  feeds: Record<FeedKey, DashboardFeed>;
  actions: QuickAction[];
};
export type DashboardSources = Partial<
  Record<FeedKey, (context: DashboardContext) => Promise<DashboardFeed>>
>;

export const feedCopy: Record<FeedKey, { title: string; empty: string; missing: string }> = {
  attention: {
    title: "Requiere tu atención",
    empty: "Todo al día en tus solicitudes. No tienes solicitudes que requieran tu atención.",
    missing: "Responsabilidades asignadas, reglas de prioridad y fechas límite.",
  },
  summary: {
    title: "Resumen personal",
    empty: "No hay indicadores personales disponibles.",
    missing: "Indicadores calculados sobre tus asignaciones y pendientes autorizados.",
  },
  projects: {
    title: "Mis proyectos",
    empty: "No tienes proyectos asignados actualmente.",
    missing: "Proyectos, cliente, función de cada persona, responsable y próximo hito.",
  },
  upcoming: {
    title: "Próximamente",
    empty: "No tienes fechas próximas registradas.",
    missing: "Fechas de proyectos, eventos, entregas y renovaciones relacionadas contigo.",
  },
  requests: {
    title: "Mis solicitudes",
    empty: "No tienes solicitudes recientes.",
    missing: "Solicitudes creadas por ti o asignadas a ti, estado y responsable.",
  },
  approvals: {
    title: "Pendiente de tu aprobación",
    empty: "No tienes decisiones pendientes.",
    missing: "Casos asignados, aprobadores autorizados y reglas de decisión.",
  },
  incidents: {
    title: "Incidencias que te afectan",
    empty: "No tienes incidencias relacionadas.",
    missing: "Incidencias de tu alcance, responsables y severidad.",
  },
  alerts: {
    title: "Alertas relevantes",
    empty: "No hay alertas registradas en tu alcance.",
    missing: "Alertas verificadas, entidad afectada, vencimiento y responsable.",
  },
  notifications: {
    title: "Notificaciones",
    empty: "No tienes notificaciones nuevas.",
    missing: "Bandeja por destinatario, estado de lectura y enlace al origen.",
  },
  activity: {
    title: "Actividad reciente",
    empty: "No hay actividad reciente disponible para tu cuenta.",
    missing: "Actividad autorizada por persona y organización, con actor, acción y fecha.",
  },
  overview: {
    title: "Resumen HERO",
    empty: "No hay decisiones o proyectos que requieran atención.",
    missing: "Alcance global autorizado, proyectos y decisiones relevantes para Dirección.",
  },
  technology: {
    title: "Estado tecnológico",
    empty: "No hay novedades tecnológicas registradas en tu alcance.",
    missing: "Aplicaciones relacionadas, alertas técnicas y resultados reales de despliegues.",
  },
};
