import { QUOTE_STATUSES, type AlertType, type Quality, type QuoteStatus } from "./model";
import type { Filters, SortKey } from "./query";

export type RawParams = Record<string, string | string[] | undefined>;

export const SORT_KEYS: SortKey[] = [
  "codigo",
  "fechaEjecucion",
  "estado",
  "numLineas",
  "venta",
  "costo",
  "utilidad",
  "margen",
  "pctVentaConCosto",
  "calidad",
  "alerts",
];
export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const PAGE_SIZE = 25;

const QUALITIES: Quality[] = ["OK", "Revisar", "Revisar - crítico"];
const ALERT_TYPES: AlertType[] = [
  "margen_negativo",
  "costo_excesivo",
  "costo_sin_venta",
  "margen_alto",
  "linea_grande_sin_costo",
  "costo_sin_proveedor",
  "linea_duplicada",
  "margen_bajo",
  "cliente_interno",
  "sin_factura_vencida",
  "fecha_futura",
  "fecha_pendiente",
];

const list = (raw: string | string[] | undefined): string[] =>
  (Array.isArray(raw) ? raw : raw ? [raw] : []).map((v) => v.trim()).filter(Boolean);

const one = (raw: string | string[] | undefined): string | undefined => list(raw)[0];

const isoDate = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
const month = (v: string | undefined) => (v && /^\d{4}-\d{2}$/.test(v) ? v : undefined);

function num(v: string | undefined): number | undefined {
  if (v === undefined || v.trim() === "") return undefined;
  const n = Number(v.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

function pick<T extends string>(values: string[], allowed: readonly T[]): T[] {
  return values.filter((v): v is T => (allowed as readonly string[]).includes(v));
}

export type ListState = {
  filters: Filters;
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
};

/** Convierte los parámetros de la URL en filtros, orden y página. Valores inválidos se ignoran. */
export function parseListParams(raw: RawParams): ListState {
  const margin = one(raw.margen);
  const filters: Filters = {
    code: one(raw.q),
    clientIds: list(raw.cliente),
    executiveIds: list(raw.ejecutivo),
    statuses: pick<QuoteStatus>(list(raw.estado), QUOTE_STATUSES),
    executedFrom: isoDate(one(raw.desde)),
    executedTo: isoDate(one(raw.hasta)),
    month: month(one(raw.mes)),
    categoryIds: list(raw.categoria),
    supplierIds: list(raw.proveedor),
    saleMin: num(one(raw.ventaMin)),
    saleMax: num(one(raw.ventaMax)),
    costMin: num(one(raw.costoMin)),
    costMax: num(one(raw.costoMax)),
    profitMin: num(one(raw.utilidadMin)),
    profitMax: num(one(raw.utilidadMax)),
    marginNegative: margin === "negativo" || undefined,
    marginBelow: margin === "menor25" ? 0.25 : undefined,
    marginAbove: margin === "mayor80" ? 0.8 : undefined,
    marginMin:
      num(one(raw.margenMin)) !== undefined ? (num(one(raw.margenMin)) as number) / 100 : undefined,
    marginMax:
      num(one(raw.margenMax)) !== undefined ? (num(one(raw.margenMax)) as number) / 100 : undefined,
    qualities: pick<Quality>(list(raw.calidad), QUALITIES),
    alertTypes: pick<AlertType>(list(raw.alerta), ALERT_TYPES),
    coverage: (["con", "sin", "parcial"] as const).find((c) => c === one(raw.costo)),
    withCourtesies: one(raw.cortesias) === "si" ? true : undefined,
    internal: one(raw.interno) === "si" ? true : one(raw.interno) === "no" ? false : undefined,
    review: one(raw.revision) === "si" ? true : one(raw.revision) === "no" ? false : undefined,
    text: one(raw.texto),
  };
  const sortRaw = one(raw.orden) as SortKey | undefined;
  const sort = sortRaw && SORT_KEYS.includes(sortRaw) ? sortRaw : "fechaEjecucion";
  const dir = one(raw.dir) === "asc" ? "asc" : "desc";
  const page = Math.max(1, Math.floor(num(one(raw.pagina)) ?? 1));
  const sizeRaw = Number(one(raw.tamano));
  const pageSize = (PAGE_SIZES as readonly number[]).includes(sizeRaw) ? sizeRaw : PAGE_SIZE;
  return { filters, sort, dir, page, pageSize };
}

/** Serializa el estado de la lista para enlaces (ordenar, paginar, exportar). */
export function toQueryString(
  raw: RawParams,
  overrides: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...raw, ...overrides })) {
    for (const v of list(value)) params.append(key, v);
  }
  return params.toString();
}
