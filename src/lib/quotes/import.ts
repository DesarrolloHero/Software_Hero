import { QUOTE_CODE_PATTERN, type Quote, type QuoteLine } from "./model";

export type Csv = { headers: string[]; rows: Record<string, string>[] };

/** Parser CSV mínimo: comillas dobles, comas, CRLF y BOM. Las filas se numeran desde 2 (la 1 es el encabezado). */
export function parseCsv(text: string): Csv {
  const src = text.replace(/^﻿/, "");
  const records: string[][] = [];
  let field = "";
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    records.push(row);
  }
  const nonEmpty = records.filter((r) => r.some((c) => c.trim() !== ""));
  const [headers = [], ...body] = nonEmpty;
  const normalized = headers.map((h) => h.trim().toLowerCase());
  return {
    headers: normalized,
    rows: body.map((cells) =>
      Object.fromEntries(normalized.map((h, idx) => [h, (cells[idx] ?? "").trim()])),
    ),
  };
}

export type Rejection = { source: string; row: number; reason: string };

export type ImportReport = {
  quotesLoaded: number;
  linesLoaded: number;
  rejected: Rejection[];
};

export type ImportInput = {
  cotizaciones: string;
  lineas: string;
  clientes: string;
  ejecutivos: string;
  proveedores: string;
  categorias: string;
};

type Catalog = Set<string>;

const REQUIRED = {
  cotizaciones: [
    "codigo_cotizacion",
    "id_cliente",
    "id_ejecutivo",
    "nombre_evento",
    "fecha_cotizacion",
    "fecha_ejecucion",
  ],
  lineas: [
    "id_linea",
    "codigo_cotizacion",
    "id_categoria",
    "descripcion",
    "dias",
    "cantidad",
    "valor_unitario",
    "costo_unitario",
  ],
  clientes: ["id_cliente"],
  ejecutivos: ["id_ejecutivo"],
  proveedores: ["id_proveedor"],
  categorias: ["id_categoria"],
} as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function checkHeaders(name: keyof typeof REQUIRED, csv: Csv): string | null {
  const missing = REQUIRED[name].filter((h) => !csv.headers.includes(h));
  return missing.length ? `${name}.csv: faltan columnas ${missing.join(", ")}` : null;
}

function num(value: string): number | null {
  if (value === "") return 0;
  if (!/^-?\d+(\.\d+)?$/.test(value)) return null;
  return Number(value);
}

function bool(value: string): boolean {
  return ["si", "sí", "s", "true", "1", "x"].includes(value.trim().toLowerCase());
}

/**
 * Convierte los CSV normalizados en cotizaciones válidas.
 * Rechaza solo por problemas estructurales (llaves, formato, números).
 * Las alertas históricas (costo faltante, margen, fechas) se conservan, no bloquean.
 * Las cotizaciones entran como Ejecutada.
 */
export function importHistorical(input: ImportInput): { quotes: Quote[]; report: ImportReport } {
  const files = {
    cotizaciones: parseCsv(input.cotizaciones),
    lineas: parseCsv(input.lineas),
    clientes: parseCsv(input.clientes),
    ejecutivos: parseCsv(input.ejecutivos),
    proveedores: parseCsv(input.proveedores),
    categorias: parseCsv(input.categorias),
  } as const;
  const report: ImportReport = { quotesLoaded: 0, linesLoaded: 0, rejected: [] };

  const headerErrors = (Object.keys(REQUIRED) as (keyof typeof REQUIRED)[])
    .map((name) => checkHeaders(name, files[name]))
    .filter((e): e is string => e !== null);
  if (headerErrors.length) {
    for (const reason of headerErrors)
      report.rejected.push({ source: "encabezados", row: 1, reason });
    return { quotes: [], report };
  }

  const catalog = (
    name: "clientes" | "ejecutivos" | "proveedores" | "categorias",
    key: string,
  ): Catalog => {
    const ids = new Set<string>();
    files[name].rows.forEach((row, i) => {
      const id = row[key];
      if (!id) report.rejected.push({ source: `${name}.csv`, row: i + 2, reason: `${key} vacío` });
      else if (ids.has(id))
        report.rejected.push({
          source: `${name}.csv`,
          row: i + 2,
          reason: `${key} duplicado: ${id}`,
        });
      else ids.add(id);
    });
    return ids;
  };
  const clientes = catalog("clientes", "id_cliente");
  const ejecutivos = catalog("ejecutivos", "id_ejecutivo");
  const proveedores = catalog("proveedores", "id_proveedor");
  const categorias = catalog("categorias", "id_categoria");

  const quotes = new Map<string, Quote>();
  const seenCodes = new Set<string>();

  files.cotizaciones.rows.forEach((row, i) => {
    const fila = i + 2;
    const reject = (reason: string) =>
      report.rejected.push({ source: "cotizaciones.csv", row: fila, reason });
    const codigo = row.codigo_cotizacion;
    if (!QUOTE_CODE_PATTERN.test(codigo)) return reject(`código inválido: "${codigo}"`);
    if (seenCodes.has(codigo)) return reject(`código duplicado: ${codigo}`);
    if (!clientes.has(row.id_cliente)) return reject(`id_cliente inexistente: ${row.id_cliente}`);
    // Ejecutivo vacío = pendiente (nulo). Un id escrito debe existir en el catálogo.
    if (row.id_ejecutivo && !ejecutivos.has(row.id_ejecutivo))
      return reject(`id_ejecutivo inexistente: ${row.id_ejecutivo}`);
    // Fechas vacías = pendientes (nulas). Solo se rechaza un valor escrito que no es fecha.
    if (row.fecha_cotizacion && !DATE.test(row.fecha_cotizacion))
      return reject(`fecha_cotizacion inválida: ${row.fecha_cotizacion}`);
    if (row.fecha_ejecucion && !DATE.test(row.fecha_ejecucion))
      return reject(`fecha_ejecucion inválida: ${row.fecha_ejecucion}`);
    seenCodes.add(codigo);
    quotes.set(codigo, {
      codigo,
      clienteId: row.id_cliente,
      clienteInterno: bool(row.es_cliente_interno ?? ""),
      ejecutivoId: row.id_ejecutivo || null,
      nombreEvento: row.nombre_evento,
      fechaCotizacion: row.fecha_cotizacion || null,
      fechaEjecucion: row.fecha_ejecucion || null,
      estado: "Ejecutada",
      numeroFactura: row.numero_factura || undefined,
      observaciones: row.observaciones || undefined,
      filaOrigen: fila,
      lines: [],
    });
  });

  // Una línea inválida rechaza la cotización completa: no se cargan totales parciales.
  const badQuotes = new Set<string>();
  const lineIds = new Set<string>();
  files.lineas.rows.forEach((row, i) => {
    const fila = i + 2;
    const quote = quotes.get(row.codigo_cotizacion);
    const fail = (reason: string) => {
      report.rejected.push({ source: "lineas.csv", row: fila, reason });
      badQuotes.add(row.codigo_cotizacion);
    };
    if (!quote)
      return report.rejected.push({
        source: "lineas.csv",
        row: fila,
        reason: `codigo_cotizacion sin cotización cargada: ${row.codigo_cotizacion}`,
      });
    if (lineIds.has(row.id_linea)) return fail(`id_linea duplicado: ${row.id_linea}`);
    lineIds.add(row.id_linea);
    if (row.id_categoria && !categorias.has(row.id_categoria))
      return fail(`id_categoria inexistente: ${row.id_categoria}`);
    if (row.id_proveedor && !proveedores.has(row.id_proveedor))
      return fail(`id_proveedor inexistente: ${row.id_proveedor}`);
    const dias = num(row.dias);
    const cantidad = num(row.cantidad);
    const valor = num(row.valor_unitario);
    const costo = num(row.costo_unitario);
    if (dias === null || cantidad === null || valor === null || costo === null)
      return fail("número inválido en días, cantidad, valor o costo");
    if (dias < 0 || cantidad < 0 || valor < 0 || costo < 0)
      return fail("días, cantidad, valor o costo negativos");
    const line: QuoteLine = {
      id: row.id_linea,
      descripcion: row.descripcion,
      categoriaId: row.id_categoria || null,
      proveedorId: row.id_proveedor || null,
      dias,
      cantidad,
      valorUnitario: valor,
      costoUnitario: costo,
      esCortesia: bool(row.es_cortesia ?? ""),
      motivoCortesia: row.motivo_cortesia || undefined,
      aprobadoPor: row.aprobado_por || undefined,
      filaOrigen: fila,
    };
    quote.lines.push(line);
  });

  const loaded: Quote[] = [];
  for (const [codigo, quote] of quotes) {
    if (badQuotes.has(codigo)) {
      report.rejected.push({
        source: "cotizaciones.csv",
        row: quote.filaOrigen ?? 0,
        reason: `${codigo} rechazada por líneas inválidas`,
      });
      continue;
    }
    report.quotesLoaded += 1;
    report.linesLoaded += quote.lines.length;
    loaded.push(quote);
  }
  return { quotes: loaded, report };
}
