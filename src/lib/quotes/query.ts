import {
  summarizeQuote,
  lineTotals,
  type Alert,
  type AlertType,
  type Quality,
  type Quote,
  type QuoteStatus,
  type QuoteSummary,
  type SummaryOptions,
} from "./model";

export type QuoteRow = QuoteSummary & {
  codigo: string;
  clienteId: string;
  clienteInterno: boolean;
  ejecutivoId: string | null;
  enRevision: boolean;
  estado: QuoteStatus;
  fechaEjecucion: string | null;
  categoriaIds: string[];
  proveedorIds: string[];
  tieneCortesias: boolean;
  /** Descripciones de líneas en minúsculas, para la búsqueda libre. */
  textoLineas: string;
  cobertura: "con" | "sin" | "parcial";
};

export function toRow(quote: Quote, opts: SummaryOptions): QuoteRow {
  const summary = summarizeQuote(quote, opts);
  const withValue = quote.lines.filter((l) => lineTotals(l).valor > 0);
  const withCost = withValue.filter((l) => lineTotals(l).costo > 0);
  const cobertura: QuoteRow["cobertura"] =
    withCost.length === 0 ? "sin" : withCost.length === withValue.length ? "con" : "parcial";
  return {
    ...summary,
    codigo: quote.codigo,
    clienteId: quote.clienteId,
    clienteInterno: quote.clienteInterno,
    ejecutivoId: quote.ejecutivoId,
    enRevision: quote.enRevision ?? false,
    estado: quote.estado,
    fechaEjecucion: quote.fechaEjecucion,
    categoriaIds: unique(quote.lines.map((l) => l.categoriaId)),
    proveedorIds: unique(quote.lines.map((l) => l.proveedorId)),
    tieneCortesias: quote.lines.some((l) => l.esCortesia || lineTotals(l).valor === 0),
    textoLineas: quote.lines.map((l) => l.descripcion.toLowerCase()).join(" \n "),
    cobertura,
  };
}

function unique<T>(values: (T | null)[]): T[] {
  return [...new Set(values.filter((v): v is T => v !== null))];
}

export type Filters = {
  /** Código exacto o parcial. */
  code?: string;
  clientIds?: string[];
  executiveIds?: string[];
  statuses?: QuoteStatus[];
  /** Rango sobre fecha de ejecución (YYYY-MM-DD). */
  executedFrom?: string;
  executedTo?: string;
  /** Mes/año de ejecución (YYYY-MM). */
  month?: string;
  categoryIds?: string[];
  supplierIds?: string[];
  saleMin?: number;
  saleMax?: number;
  costMin?: number;
  costMax?: number;
  profitMin?: number;
  profitMax?: number;
  marginMin?: number;
  marginMax?: number;
  /** Atajos: margen < 0, margen < 25 %, margen > 80 %. */
  marginNegative?: boolean;
  marginBelow?: number;
  marginAbove?: number;
  qualities?: Quality[];
  alertTypes?: AlertType[];
  coverage?: QuoteRow["cobertura"];
  withCourtesies?: boolean;
  internal?: boolean;
  review?: boolean;
  text?: string;
};

export function applyFilters<T extends QuoteRow>(rows: T[], f: Filters): T[] {
  const code = f.code?.trim().toLowerCase();
  const text = f.text?.trim().toLowerCase();
  const inList = <T>(list: T[] | undefined, value: T) => !list?.length || list.includes(value);
  const anyIn = <T>(list: T[] | undefined, values: T[]) =>
    !list?.length || values.some((v) => list.includes(v));

  return rows.filter((r) => {
    if (code && !r.codigo.toLowerCase().includes(code)) return false;
    if (!inList(f.clientIds, r.clienteId)) return false;
    if (
      f.executiveIds?.length &&
      (r.ejecutivoId === null || !f.executiveIds.includes(r.ejecutivoId))
    )
      return false;
    if (!inList(f.statuses, r.estado)) return false;
    if ((f.executedFrom || f.executedTo || f.month) && r.fechaEjecucion === null) return false;
    if (f.executedFrom && (r.fechaEjecucion ?? "") < f.executedFrom) return false;
    if (f.executedTo && (r.fechaEjecucion ?? "") > f.executedTo) return false;
    if (f.month && !(r.fechaEjecucion ?? "").startsWith(f.month)) return false;
    if (!anyIn(f.categoryIds, r.categoriaIds)) return false;
    if (!anyIn(f.supplierIds, r.proveedorIds)) return false;
    if (f.saleMin !== undefined && r.venta < f.saleMin) return false;
    if (f.saleMax !== undefined && r.venta > f.saleMax) return false;
    if (f.costMin !== undefined && r.costo < f.costMin) return false;
    if (f.costMax !== undefined && r.costo > f.costMax) return false;
    if (f.profitMin !== undefined && r.utilidad < f.profitMin) return false;
    if (f.profitMax !== undefined && r.utilidad > f.profitMax) return false;
    if (f.marginNegative && !(r.margen !== null && r.margen < 0)) return false;
    if (f.marginBelow !== undefined && !(r.margen !== null && r.margen < f.marginBelow))
      return false;
    if (f.marginAbove !== undefined && !(r.margen !== null && r.margen > f.marginAbove))
      return false;
    if (f.marginMin !== undefined && !(r.margen !== null && r.margen >= f.marginMin)) return false;
    if (f.marginMax !== undefined && !(r.margen !== null && r.margen <= f.marginMax)) return false;
    if (!inList(f.qualities, r.calidad)) return false;
    if (
      !anyIn(
        f.alertTypes,
        r.alerts.map((a: Alert) => a.type),
      )
    )
      return false;
    if (f.coverage && r.cobertura !== f.coverage) return false;
    if (f.withCourtesies !== undefined && r.tieneCortesias !== f.withCourtesies) return false;
    if (f.internal !== undefined && r.clienteInterno !== f.internal) return false;
    if (f.review !== undefined && r.enRevision !== f.review) return false;
    if (text && !r.textoLineas.includes(text)) return false;
    return true;
  });
}

export type Totals = {
  count: number;
  venta: number;
  costo: number;
  utilidad: number;
  /** Margen ponderado: suma de utilidad / suma de venta. */
  margen: number | null;
};

export function totalsOf(rows: QuoteRow[]): Totals {
  const venta = rows.reduce((s, r) => s + r.venta, 0);
  const costo = rows.reduce((s, r) => s + r.costo, 0);
  const utilidad = venta - costo;
  return {
    count: rows.length,
    venta,
    costo,
    utilidad,
    margen: venta > 0 ? utilidad / venta : null,
  };
}

export type SortKey = keyof Pick<
  QuoteRow,
  | "codigo"
  | "fechaEjecucion"
  | "estado"
  | "numLineas"
  | "venta"
  | "costo"
  | "utilidad"
  | "margen"
  | "pctVentaConCosto"
  | "calidad"
  | "alerts"
>;

export function sortRows<T extends QuoteRow>(rows: T[], key: SortKey, dir: "asc" | "desc"): T[] {
  const value = (r: T): string | number | null =>
    key === "alerts" ? r.alerts.length : (r[key] as string | number | null);
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    // Los valores nulos (sin margen, sin venta) van al final en ambos sentidos.
    if (va === null && vb === null) return a.codigo.localeCompare(b.codigo);
    if (va === null) return 1;
    if (vb === null) return -1;
    if (va < vb) return -1 * sign;
    if (va > vb) return 1 * sign;
    return a.codigo.localeCompare(b.codigo);
  });
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: current, pages, total: items.length };
}

/** Agrupa venta, costo y utilidad por una clave. Ordena de mayor a menor venta. */
export function aggregateBy(rows: QuoteRow[], keyOf: (r: QuoteRow) => string[] | string) {
  const groups = new Map<string, { key: string; venta: number; costo: number; count: number }>();
  for (const row of rows) {
    const keyValue = keyOf(row);
    const keys = Array.isArray(keyValue) ? keyValue : [keyValue];
    for (const key of keys) {
      const g = groups.get(key) ?? { key, venta: 0, costo: 0, count: 0 };
      g.venta += row.venta;
      g.costo += row.costo;
      g.count += 1;
      groups.set(key, g);
    }
  }
  return [...groups.values()]
    .map((g) => ({
      ...g,
      utilidad: g.venta - g.costo,
      margen: g.venta > 0 ? (g.venta - g.costo) / g.venta : null,
    }))
    .sort((a, b) => b.venta - a.venta);
}

/** Porcentaje de la venta total que concentran los N primeros clientes. */
export function concentration(rows: QuoteRow[], topN = 10): number | null {
  const total = rows.reduce((s, r) => s + r.venta, 0);
  if (total <= 0) return null;
  const byClient = aggregateBy(rows, (r) => r.clienteId);
  const top = byClient.slice(0, topN).reduce((s, g) => s + g.venta, 0);
  return top / total;
}

const csvCell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export const QUOTE_CSV_HEADERS = [
  "codigo",
  "cliente_id",
  "ejecutivo_id",
  "fecha_ejecucion",
  "estado",
  "num_lineas",
  "venta_total",
  "costo_total",
  "utilidad",
  "margen",
  "pct_venta_con_costo",
  "estado_calidad",
  "num_alertas",
];

export function quotesToCsv(rows: QuoteRow[]): string {
  return toCsv(
    QUOTE_CSV_HEADERS,
    rows.map((r) => [
      r.codigo,
      r.clienteId,
      r.ejecutivoId,
      r.fechaEjecucion,
      r.estado,
      r.numLineas,
      r.venta,
      r.costo,
      r.utilidad,
      r.margen === null ? "" : r.margen.toFixed(4),
      r.pctVentaConCosto === null ? "" : r.pctVentaConCosto.toFixed(4),
      r.calidad,
      r.alerts.length,
    ]),
  );
}

export function linesToCsv(quotes: Quote[]): string {
  return toCsv(
    [
      "codigo",
      "id_linea",
      "id_categoria",
      "descripcion",
      "id_proveedor",
      "dias",
      "cantidad",
      "valor_unitario",
      "costo_unitario",
      "valor_total",
      "costo_total",
      "utilidad",
      "es_cortesia",
      "motivo_cortesia",
      "aprobado_por",
    ],
    quotes.flatMap((q) =>
      q.lines.map((l) => {
        const t = lineTotals(l);
        return [
          q.codigo,
          l.id,
          l.categoriaId,
          l.descripcion,
          l.proveedorId,
          l.dias,
          l.cantidad,
          l.valorUnitario,
          l.costoUnitario,
          t.valor,
          t.costo,
          t.utilidad,
          l.esCortesia ? "sí" : "no",
          l.motivoCortesia ?? "",
          l.aprobadoPor ?? "",
        ];
      }),
    ),
  );
}
