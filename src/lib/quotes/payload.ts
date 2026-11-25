import { z } from "zod";
import { QUOTE_STATUSES, type Quote, type QuoteLine, type QuoteStatus } from "./model";

const money = z.number().finite().min(0).max(1e12);
const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

export const lineInputSchema = z.object({
  id: z.string().trim().max(40).nullable().optional(),
  categoryId: z.string().trim().min(1).nullable(),
  supplierId: z.string().trim().min(1).nullable(),
  description: text(300).min(1, "La descripción es obligatoria"),
  days: money,
  quantity: money,
  unitValue: money,
  unitCost: money,
  isCourtesy: z.boolean(),
  courtesyReason: optionalText(300),
  approvedBy: optionalText(160),
});

export const quoteInputSchema = z.object({
  code: z.string().trim().max(20).nullable().optional(),
  clientId: z.string().trim().min(1, "Selecciona un cliente"),
  executiveId: z.string().trim().min(1, "Selecciona un ejecutivo"),
  eventName: text(200).min(3, "El nombre del evento es obligatorio"),
  quoteDate: isoDate,
  executionDate: isoDate,
  status: z.enum(QUOTE_STATUSES),
  invoiceNumber: optionalText(60),
  cancelReason: optionalText(500),
  notes: optionalText(2000),
  lines: z.array(lineInputSchema).min(1, "La cotización necesita al menos una línea"),
  confirmDuplicates: z.boolean().optional(),
});

export type QuoteInput = z.infer<typeof quoteInputSchema>;

export function toModelQuote(input: QuoteInput): Quote {
  const lines: QuoteLine[] = input.lines.map((l, index) => ({
    id: l.id ?? `nueva-${index + 1}`,
    descripcion: l.description,
    categoriaId: l.categoryId,
    proveedorId: l.supplierId,
    dias: l.days,
    cantidad: l.quantity,
    valorUnitario: l.unitValue,
    costoUnitario: l.unitCost,
    esCortesia: l.isCourtesy,
    motivoCortesia: l.courtesyReason ?? undefined,
    aprobadoPor: l.approvedBy ?? undefined,
  }));
  return {
    codigo: input.code ?? "",
    clienteId: input.clientId,
    clienteInterno: false,
    ejecutivoId: input.executiveId,
    nombreEvento: input.eventName,
    fechaCotizacion: input.quoteDate,
    fechaEjecucion: input.executionDate,
    estado: input.status as QuoteStatus,
    numeroFactura: input.invoiceNumber ?? undefined,
    motivoAnulacion: input.cancelReason ?? undefined,
    observaciones: input.notes ?? undefined,
    lines,
  };
}

/** Forma que espera la función quote_save. Los campos calculados nunca se envían. */
export function toRpcPayload(input: QuoteInput, organizationId: string) {
  return {
    organization_id: organizationId,
    code: input.code ?? null,
    client_id: input.clientId,
    executive_id: input.executiveId,
    event_name: input.eventName,
    quote_date: input.quoteDate,
    execution_date: input.executionDate,
    status: input.status,
    invoice_number: input.invoiceNumber ?? null,
    cancel_reason: input.cancelReason ?? null,
    notes: input.notes ?? null,
    lines: input.lines.map((l) => ({
      id: l.id ?? null,
      category_id: l.categoryId,
      supplier_id: l.supplierId,
      description: l.description,
      days: l.days,
      quantity: l.quantity,
      unit_value: l.unitValue,
      unit_cost: l.unitCost,
      is_courtesy: l.isCourtesy,
      courtesy_reason: l.courtesyReason ?? null,
      approved_by: l.approvedBy ?? null,
    })),
  };
}
