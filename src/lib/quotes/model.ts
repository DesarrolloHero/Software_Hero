// Cotizaciones: cálculos, alertas, validaciones y códigos. Función pura, sin acceso a datos.

export const QUOTE_STATUSES = [
  "Borrador",
  "Enviada",
  "Aprobada",
  "Ejecutada",
  "Facturada",
  "Anulada",
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_CATEGORIES = [
  "Producción",
  "Logística",
  "Compras y merchandising",
  "Alimentos y bebidas",
  "Fee de agencia",
  "Locación",
  "Experiencias",
  "Técnica (luz, sonido, video)",
  "Mobiliario y escenografía",
  "Registro y tecnología",
  "Entregables",
  "Talento y artistas",
  "Tercerización",
  "Fotografía y video",
  "Otros",
] as const;

// Parámetros por defecto. El margen mínimo es parametrizable por llamada.
export const DEFAULT_LOW_MARGIN = 0.25;
export const HIGH_MARGIN = 0.8;
export const CRITICAL_LINE_VALUE = 20_000_000;
export const COST_TO_VALUE_CRITICAL_RATIO = 1.5;
export const INVOICE_OVERDUE_DAYS = 30;

// NNN-AA: consecutivo de 3 o más dígitos (los históricos llegan a 1078) y año de 2 dígitos.
export const QUOTE_CODE_PATTERN = /^\d{3,}-\d{2}$/;

export type QuoteLine = {
  id: string;
  descripcion: string;
  categoriaId: string | null;
  proveedorId: string | null;
  dias: number;
  cantidad: number;
  valorUnitario: number;
  costoUnitario: number;
  esCortesia: boolean;
  motivoCortesia?: string;
  aprobadoPor?: string;
  filaOrigen?: number;
};

export type Quote = {
  codigo: string;
  clienteId: string;
  clienteInterno: boolean;
  ejecutivoId: string | null;
  nombreEvento: string;
  fechaCotizacion: string | null; // YYYY-MM-DD; nula si no hay fecha en el histórico
  fechaEjecucion: string | null; // YYYY-MM-DD; nula = fecha pendiente
  enRevision?: boolean;
  motivoRevision?: string | null;
  estado: QuoteStatus;
  numeroFactura?: string;
  motivoAnulacion?: string;
  observaciones?: string;
  filaOrigen?: number;
  lines: QuoteLine[];
};

export type Severity = "info" | "warning" | "critical";
export type AlertType =
  | "margen_negativo"
  | "costo_excesivo"
  | "costo_sin_venta"
  | "margen_alto"
  | "linea_grande_sin_costo"
  | "costo_sin_proveedor"
  | "linea_duplicada"
  | "margen_bajo"
  | "cliente_interno"
  | "sin_factura_vencida"
  | "fecha_futura"
  | "fecha_pendiente";

export type Alert = {
  type: AlertType;
  severity: Severity;
  message: string;
  lineId?: string;
};

export type Quality = "OK" | "Revisar" | "Revisar - crítico";

export function lineTotals(line: QuoteLine) {
  const valor = line.dias * line.cantidad * line.valorUnitario;
  const costo = line.dias * line.cantidad * line.costoUnitario;
  const utilidad = valor - costo;
  const margen = valor > 0 ? utilidad / valor : null;
  return { valor, costo, utilidad, margen };
}

function lineAlerts(line: QuoteLine): Alert[] {
  const { valor, costo, margen } = lineTotals(line);
  const alerts: Alert[] = [];
  const add = (type: AlertType, severity: Severity, message: string) =>
    alerts.push({ type, severity, message, lineId: line.id });

  if (valor > 0 && costo > valor) {
    add("margen_negativo", "warning", "Costo mayor que la venta de la línea");
  }
  if (valor > 0 && costo > valor * COST_TO_VALUE_CRITICAL_RATIO) {
    add(
      "costo_excesivo",
      "critical",
      "Costo mayor a 1,5 veces la venta: posible error de digitación",
    );
  }
  if (valor === 0 && costo > 0) {
    add("costo_sin_venta", "warning", "Tiene costo pero valor $0");
  }
  if (costo > 0 && margen !== null && margen > HIGH_MARGIN) {
    add("margen_alto", "warning", "Margen mayor a 80 %: validar costo");
  }
  if (valor > CRITICAL_LINE_VALUE && costo === 0) {
    add("linea_grande_sin_costo", "critical", "Línea mayor a $20.000.000 sin costo");
  }
  if (costo > 0 && !line.proveedorId) {
    add("costo_sin_proveedor", "warning", "Tiene costo pero no tiene proveedor");
  }
  return alerts;
}

function lineKey(line: QuoteLine) {
  return [line.descripcion.trim().toLowerCase(), line.cantidad, line.valorUnitario].join("|");
}

/** Índices de líneas que repiten descripción, cantidad y valor de una línea anterior. */
export function findDuplicateLineIds(lines: QuoteLine[]): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const line of lines) {
    const key = lineKey(line);
    if (seen.has(key)) duplicates.push(line.id);
    else seen.add(key);
  }
  return duplicates;
}

export function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export type SummaryOptions = { asOf: string; lowMargin?: number };

export type QuoteSummary = {
  numLineas: number;
  venta: number;
  costo: number;
  utilidad: number;
  margen: number | null;
  pctVentaConCosto: number | null;
  alerts: Alert[];
  calidad: Quality;
};

export function summarizeQuote(quote: Quote, opts: SummaryOptions): QuoteSummary {
  const lowMargin = opts.lowMargin ?? DEFAULT_LOW_MARGIN;
  let venta = 0;
  let costo = 0;
  let ventaConCosto = 0;
  const alerts: Alert[] = [];

  for (const line of quote.lines) {
    const totals = lineTotals(line);
    venta += totals.valor;
    costo += totals.costo;
    if (totals.costo > 0) ventaConCosto += totals.valor;
    alerts.push(...lineAlerts(line));
  }
  const utilidad = venta - costo;
  const margen = venta > 0 ? utilidad / venta : null;

  for (const lineId of findDuplicateLineIds(quote.lines)) {
    alerts.push({
      type: "linea_duplicada",
      severity: "critical",
      message: "Línea duplicada: misma descripción, cantidad y valor",
      lineId,
    });
  }
  if (margen !== null && margen < lowMargin) {
    alerts.push({
      type: "margen_bajo",
      severity: "warning",
      message: `Margen de la cotización menor a ${Math.round(lowMargin * 100)} %: requiere aprobación de gerencia`,
    });
  }
  if (quote.clienteInterno) {
    alerts.push({ type: "cliente_interno", severity: "info", message: "Cliente interno HERO" });
  }
  const executed = quote.estado === "Ejecutada" || quote.estado === "Facturada";
  if (quote.fechaEjecucion === null) {
    alerts.push({
      type: "fecha_pendiente",
      severity: "info",
      message: "Fecha de ejecución pendiente",
    });
  }
  if (executed && quote.fechaEjecucion && daysBetween(opts.asOf, quote.fechaEjecucion) > 0) {
    alerts.push({
      type: "fecha_futura",
      severity: "critical",
      message: "Fecha de ejecución futura en cotización ejecutada o facturada",
    });
  }
  if (
    quote.estado === "Ejecutada" &&
    !quote.numeroFactura &&
    quote.fechaEjecucion &&
    daysBetween(quote.fechaEjecucion, opts.asOf) > INVOICE_OVERDUE_DAYS
  ) {
    alerts.push({
      type: "sin_factura_vencida",
      severity: "warning",
      message: `Ejecutada sin factura después de ${INVOICE_OVERDUE_DAYS} días`,
    });
  }

  return {
    numLineas: quote.lines.length,
    venta,
    costo,
    utilidad,
    margen,
    pctVentaConCosto: venta > 0 ? ventaConCosto / venta : null,
    alerts,
    calidad: qualityOf(alerts),
  };
}

export function qualityOf(alerts: Alert[]): Quality {
  if (alerts.length === 0) return "OK";
  const critical = alerts.some(
    (a) => a.severity === "critical" || a.type === "fecha_futura" || a.type === "linea_duplicada",
  );
  return critical ? "Revisar - crítico" : "Revisar";
}

export type ValidationResult = {
  /** Bloquean guardar o cambiar de estado. */
  blocking: string[];
  /** Requieren confirmación explícita del usuario. */
  confirmations: string[];
};

export function validateQuote(
  quote: Quote,
  opts: { asOf: string; nextStatus?: QuoteStatus },
): ValidationResult {
  const blocking: string[] = [];
  const confirmations: string[] = [];
  const status = opts.nextStatus ?? quote.estado;

  if (!QUOTE_CODE_PATTERN.test(quote.codigo)) {
    blocking.push("El código de cotización debe tener formato NNN-AA (ej. 812-26)");
  }
  for (const line of quote.lines) {
    const { valor, costo } = lineTotals(line);
    if (line.esCortesia || valor === 0) {
      if (!line.motivoCortesia?.trim()) {
        blocking.push(`Línea "${line.descripcion}": la cortesía exige motivo`);
      }
      if (!line.aprobadoPor?.trim()) {
        blocking.push(`Línea "${line.descripcion}": la cortesía exige aprobador`);
      }
    }
    if (status === "Ejecutada" && valor > 0 && (costo === 0 || !line.proveedorId)) {
      blocking.push(`Línea "${line.descripcion}": para ejecutar requiere costo y proveedor`);
    }
  }
  if (status === "Ejecutada" || status === "Facturada") {
    if (quote.fechaEjecucion && daysBetween(opts.asOf, quote.fechaEjecucion) > 0) {
      blocking.push("La fecha de ejecución no puede ser futura");
    }
  }
  if (status === "Facturada" && !quote.numeroFactura?.trim()) {
    blocking.push("Para pasar a Facturada se requiere el número de factura");
  }
  if (status === "Anulada" && !quote.motivoAnulacion?.trim()) {
    blocking.push("Anular una cotización exige motivo");
  }
  if (findDuplicateLineIds(quote.lines).length > 0) {
    confirmations.push("Hay líneas duplicadas (misma descripción, cantidad y valor). ¿Confirmas?");
  }
  return { blocking, confirmations };
}

/** Facturada y Anulada quedan bloqueadas para edición. */
export function isEditable(quote: Pick<Quote, "estado">): boolean {
  return quote.estado !== "Facturada" && quote.estado !== "Anulada";
}

export function formatQuoteCode(sequence: number, year: number): string {
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error("El consecutivo debe ser un entero positivo");
  }
  return `${String(sequence).padStart(3, "0")}-${String(year % 100).padStart(2, "0")}`;
}

/** Los campos calculados nunca vienen de la entrada del usuario. */
const COMPUTED_KEYS = [
  "valorTotal",
  "costoTotal",
  "utilidad",
  "margen",
  "venta",
  "costo",
  "numLineas",
  "numAlertas",
  "estadoCalidad",
] as const;

export function assertNoComputedInput(input: Record<string, unknown>): void {
  const found = COMPUTED_KEYS.filter((key) => key in input);
  if (found.length > 0) {
    throw new Error(`Campos calculados no admiten valores manuales: ${found.join(", ")}`);
  }
}
