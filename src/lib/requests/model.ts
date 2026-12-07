import { z } from "zod";
import { ticketSchema } from "@/lib/workspace/model";

export const requestStatusSchema = ticketSchema.shape.status;
export const requestPrioritySchema = ticketSchema.shape.priority.exclude(["critical"]);
export const statusLabels: Record<z.infer<typeof requestStatusSchema>, string> = {
  draft: "Borrador",
  open: "Enviada",
  under_review: "En revisión",
  needs_info: "Requiere información",
  pending: "Pendiente de aprobación",
  approved: "Aprobada",
  rejected: "Rechazada",
  in_progress: "En proceso",
  resolved: "Completada",
  closed: "Cerrada",
  cancelled: "Cancelada",
};
export const priorityLabels = { low: "Baja", medium: "Normal", high: "Alta" };
export const operations = [
  "save",
  "submit",
  "delete",
  "take",
  "assign",
  "review",
  "ask_info",
  "respond",
  "start",
  "priority",
  "commit_date",
  "complete",
  "complete_and_delete",
  "delete_completed",
  "cancel",
  "reopen",
  "comment",
  "request_approval",
] as const;
export type Operation = (typeof operations)[number];
export const operationLabels: Record<Operation, string> = {
  save: "Guardar borrador",
  submit: "Enviar solicitud",
  delete: "Eliminar borrador",
  take: "Tomar solicitud",
  assign: "Asignar / reasignar",
  review: "Pasar a revisión",
  ask_info: "Solicitar información",
  respond: "Responder información",
  start: "Iniciar trabajo",
  priority: "Cambiar prioridad",
  commit_date: "Acordar fecha comprometida",
  complete: "Completar solicitud",
  complete_and_delete: "Completar y eliminar solicitud",
  delete_completed: "Eliminar solicitud completada",
  cancel: "Cancelar solicitud",
  reopen: "Reportar que sigue pendiente",
  comment: "Agregar comentario",
  request_approval: "Dejar pendiente de aprobaci?n",
};
const date = z.union([z.literal(""), z.iso.date()]).optional();
export const commandSchema = z
  .object({
    key: z.uuid(),
    operation: z.enum(operations),
    id: z.uuid().optional(),
    version: z.number().int().positive().optional(),
    title: z.string().trim().max(160).optional(),
    description: z.string().trim().max(10000).optional(),
    category_id: z.union([z.uuid(), z.literal("")]).optional(),
    subtype: z.string().max(120).optional(),
    priority: requestPrioritySchema.optional(),
    requested_due_date: date,
    committed_due_date: date,
    assignee_id: z.uuid().optional(),
    message: z.string().trim().max(5000).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.id && !v.version)
      ctx.addIssue({
        code: "custom",
        path: ["version"],
        message: "Actualiza el detalle antes de continuar.",
      });
    if (v.operation === "submit") {
      if (!v.title || v.title.length < 5)
        ctx.addIssue({
          code: "custom",
          path: ["title"],
          message: "Escribe al menos 5 caracteres.",
        });
      if (!v.description || v.description.length < 10)
        ctx.addIssue({
          code: "custom",
          path: ["description"],
          message: "Explica tu necesidad con al menos 10 caracteres.",
        });
      if (!v.category_id)
        ctx.addIssue({
          code: "custom",
          path: ["category_id"],
          message: "Selecciona una categoría.",
        });
    }
    if (
      [
        "ask_info",
        "respond",
        "complete",
        "complete_and_delete",
        "cancel",
        "reopen",
        "comment",
        "request_approval",
      ].includes(v.operation) &&
      (!v.message || v.message.length < 3)
    )
      ctx.addIssue({
        code: "custom",
        path: ["message"],
        message: "Escribe al menos 3 caracteres.",
      });
  });
export type Command = z.infer<typeof commandSchema>;
export type CommandResult =
  | { ok: true; id: string; version: number }
  | { ok: false; message: string; fields?: Record<string, string[]> };
export const categorySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  active: z.boolean(),
  sort_order: z.number(),
  responsible_area: z.string().nullable(),
  subtypes: z.array(z.string()),
  cancellation_allowed: z.boolean(),
  approval_required: z.boolean().nullable(),
  reopen_days: z.number().nullable(),
});
export type Category = z.infer<typeof categorySchema>;
export const rowSchema = z.object({
  id: z.uuid(),
  organization_id: z.uuid(),
  requester_id: z.uuid(),
  assignee_id: z.uuid().nullable(),
  category_id: z.uuid().nullable(),
  assignee_name: z.string().nullable().optional(),
  requester_name: z.string().optional(),
  subtype: z.string().nullable(),
  code: z.string().nullable(),
  title: z.string(),
  description: z.string().optional(),
  status: requestStatusSchema,
  priority: requestPrioritySchema,
  requested_due_date: z.string().nullable(),
  committed_due_date: z.string().nullable(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  submitted_at: z.string().nullable(),
  completed_at: z.string().nullable().optional(),
  completed_by: z.string().nullable().optional(),
  completion_summary: z.string().nullable().optional(),
  cancelled_at: z.string().nullable().optional(),
  cancel_reason: z.string().nullable().optional(),
});
export type RequestRow = z.infer<typeof rowSchema>;
export type RequestDetail = {
  row: RequestRow;
  actions: Operation[];
  people: { id: string; display_name: string; eligible: boolean }[];
  comments: { id: string; author_id: string; body: string; created_at: string }[];
  history: {
    id: string;
    actor_id: string;
    action: string;
    created_at: string;
    old_value: Record<string, unknown>;
    new_value: Record<string, unknown>;
  }[];
  moreComments: boolean;
  moreHistory: boolean;
};
export const tabs = ["created", "assigned", "drafts", "team", "all", "queue"] as const;
export type Tab = (typeof tabs)[number];
export const tabLabels: Record<Tab, string> = {
  created: "Creadas por mí",
  assigned: "Asignadas a mí",
  drafts: "Borradores",
  team: "Mi equipo",
  all: "Todas",
  queue: "Por asignar",
};
export const filterSchema = z.object({
  tab: z.enum(tabs).catch("created"),
  q: z.string().max(100).catch(""),
  status: z.union([requestStatusSchema, z.literal("")]).catch(""),
  category: z.union([z.uuid(), z.literal("")]).catch(""),
  assignee: z.union([z.uuid(), z.literal("")]).catch(""),
  priority: z.union([requestPrioritySchema, z.literal("")]).catch(""),
  from: z.union([z.iso.date(), z.literal("")]).catch(""),
  to: z.union([z.iso.date(), z.literal("")]).catch(""),
  overdue: z.enum(["yes", ""]).catch(""),
  sort: z
    .enum(["updated", "newest", "oldest", "priority", "requested", "committed"])
    .catch("updated"),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
});
export type Filters = z.infer<typeof filterSchema>;
export type RequestsData = {
  status: "ready" | "unavailable" | "error" | "forbidden";
  categories: Category[];
  assignees?: { id: string; display_name: string }[];
  rows: RequestRow[];
  total: number;
  tabs: Tab[];
  canCreate: boolean;
  filters: Filters;
  detail?: RequestDetail | null;
  counts?: { pending: number; progress: number; information: number; overdue: number };
  message?: string;
};
export function isOverdue(row: Pick<RequestRow, "status" | "committed_due_date">, today: string) {
  return (
    !["draft", "resolved", "closed", "cancelled", "rejected"].includes(row.status) &&
    !!row.committed_due_date &&
    row.committed_due_date < today
  );
}
export function colombiaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
