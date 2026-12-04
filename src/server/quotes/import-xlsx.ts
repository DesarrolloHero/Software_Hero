import "server-only";

import { createHash } from "node:crypto";
import { unzipSync } from "fflate";
import { XMLParser } from "fast-xml-parser";
import type { QuoteStatus } from "@/lib/quotes/model";

const MAX_UNCOMPRESSED_BYTES = 32 * 1024 * 1024;
const MAX_ROWS = 20_000;
const MAX_QUOTES = 1_000;
const MAX_LINES = 10_000;
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
const STATUSES = new Set<QuoteStatus>([
  "Borrador",
  "Enviada",
  "Aprobada",
  "Ejecutada",
  "Facturada",
  "Anulada",
]);
const IMPORT_PLACEHOLDER = "No registrado (importación)";

const CATEGORY_RULES: [RegExp, string][] = [
  [/\bfee\b/i, "Fee de agencia"],
  [/post ?produccion|edicion|fotografia|foto\b/i, "Fotografía y video"],
  [/produccion|porduccion/i, "Producción"],
  [/logistic|transporte|trasporte|traslado|envio|tiquete|hospedaje/i, "Logística"],
  [/compra|merch|papeleria|uniforme|escarapela|regalo/i, "Compras y merchandising"],
  [
    /catering|aliment|bebida|food truck|food|almuerzo|refrigerio|snack|postre|paleta|shot|picnic|cafe|treat|vegan|desayuno/i,
    "Alimentos y bebidas",
  ],
  [/locacion|lugar|espacio|venue/i, "Locación"],
  [/artista|animador|host\b|dj\b/i, "Talento y artistas"],
  [
    /experienc|actividad|show|holograma|personaje|juego|visitante|charla|acreditacion|cubrimiento/i,
    "Experiencias",
  ],
  [
    /iluminacion|sonido|audio|microfon|tecnica|video|camara|pantalla|streaming|transmision/i,
    "Técnica (luz, sonido, video)",
  ],
  [/mobiliario|escenografia|decoracion|estructura|mesa|carpa/i, "Mobiliario y escenografía"],
  [/registro|tecnologia|landing|software|kit/i, "Registro y tecnología"],
  [/entreg/i, "Entregables"],
  [/tercer/i, "Tercerización"],
];

const ALIASES = {
  code: ["codigo unico", "codigo cotizacion", "codigo de cotizacion", "codigo"],
  client: ["cliente", "nombre cliente", "cliente nombre"],
  executive: ["ejecutivo", "responsable", "ejecutivo comercial"],
  executionDate: ["fecha ejecucion", "fecha de ejecucion", "ejecucion"],
  quoteDate: ["fecha cotizacion", "fecha de cotizacion"],
  eventName: ["evento", "nombre evento", "nombre del evento"],
  status: ["estado", "status"],
  invoiceNumber: ["numero factura", "factura", "numero de factura"],
  cancelReason: ["motivo anulacion", "razon anulacion"],
  notes: ["observaciones", "notas"],
  category: ["detalle", "categoria", "categoria del servicio"],
  description: ["descripcion", "descripcion del servicio", "servicio"],
  days: ["dias", "dia"],
  quantity: ["cant", "cantidad"],
  unitValue: ["valor unitario", "precio unitario"],
  totalValue: ["valor total", "total venta"],
  unitCost: ["costo unitario", "coste unitario"],
  totalCost: ["costo total", "total costo", "coste total"],
  supplier: ["proveedor", "nombre proveedor"],
  courtesy: ["es cortesia", "cortesia", "es cortesia"],
  courtesyReason: ["motivo cortesia", "razon cortesia"],
  approvedBy: ["aprobado por", "aprobador"],
} as const;

type ExistingCatalogs = {
  clients: { id: string; name: string; isInternal: boolean }[];
  executives: { id: string; name: string }[];
  suppliers: { id: string; name: string }[];
  categories: { id: string; name: string }[];
};

type ImportLine = {
  id: string;
  source_row: number;
  category_id: string | null;
  supplier_id: string | null;
  description: string;
  days: number;
  quantity: number;
  unit_value: number;
  unit_cost: number;
  is_courtesy: boolean;
  courtesy_reason: string | null;
  approved_by: string | null;
};

type ImportQuote = {
  code: string;
  client_id: string;
  executive_id: string | null;
  event_name: string;
  quote_date: string | null;
  execution_date: string | null;
  status: QuoteStatus;
  invoice_number: string | null;
  cancel_reason: string | null;
  notes: string | null;
  source_row: number;
  lines: ImportLine[];
};

type ParsedRow = {
  row: number;
  code: string | null;
  client: string | null;
  executive: string | null;
  executionDate: string | null;
  quoteDate: string | null;
  eventName: string | null;
  status: QuoteStatus | null;
  statusRaw: string | null;
  invoiceNumber: string | null;
  cancelReason: string | null;
  notes: string | null;
  category: string | null;
  description: string | null;
  days: number | null;
  quantity: number | null;
  unitValue: number | null;
  fileTotalValue: number | null;
  unitCost: number | null;
  fileTotalCost: number | null;
  supplier: string | null;
  isCourtesy: boolean | null;
  courtesyReason: string | null;
  approvedBy: string | null;
  invalidValues: string[];
};

type Warning = { message: string; count: number };
type Rejection = { code: string | null; rows: number[]; reason: string };

export type QuoteImportPreview = {
  fileName: string;
  fileHash: string;
  rowsRead: number;
  blankRows: number;
  quotesReady: number;
  linesReady: number;
  skippedExisting: number;
  linesSkippedExisting: number;
  rejectedTotal: number;
  rejected: Rejection[];
  warnings: Warning[];
  totalMismatches: { value: number; cost: number };
  samples: {
    code: string;
    client: string;
    executive: string | null;
    eventName: string;
    quoteDate: string | null;
    executionDate: string | null;
    status: QuoteStatus;
    lines: number;
    value: number;
    cost: number;
  }[];
  lineSamples: {
    code: string;
    category: string;
    supplier: string;
    description: string;
    days: number;
    quantity: number;
    unitValue: number;
    unitCost: number;
    valueTotal: number;
    costTotal: number;
    courtesy: boolean;
  }[];
  catalogs: {
    clients: { id: string; name: string; is_internal: boolean }[];
    executives: { id: string; name: string }[];
    suppliers: { id: string; name: string }[];
    categories: { id: string; name: string }[];
  };
  quotes: ImportQuote[];
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  removeNSPrefix: true,
});

function arrayOf<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function plainText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(plainText).join("");
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("#text" in obj) return plainText(obj["#text"]);
    return Object.entries(obj)
      .filter(([key]) => !key.startsWith("@_"))
      .map(([, child]) => plainText(child))
      .join("");
  }
  return "";
}

function readAttribute(value: unknown, suffix: string): string | null {
  if (!value || typeof value !== "object") return null;
  const match = Object.entries(value as Record<string, unknown>).find(
    ([key]) => key.startsWith("@_") && key.slice(2).split(":").at(-1) === suffix,
  );
  return match ? String(match[1]) : null;
}

function safeUnzip(bytes: Uint8Array) {
  if (bytes.byteLength < 22) throw new Error("El archivo no parece ser un libro .xlsx válido.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  const lowerBound = Math.max(0, bytes.byteLength - 65_557);
  for (let offset = bytes.byteLength - 22; offset >= lowerBound; offset--) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      eocd = offset;
      break;
    }
  }
  if (eocd < 0) throw new Error("El Excel está incompleto o dañado.");
  const centralOffset = view.getUint32(eocd + 16, true);
  const centralSize = view.getUint32(eocd + 12, true);
  if (centralOffset + centralSize > bytes.byteLength)
    throw new Error("La estructura del Excel no es válida.");

  const decoder = new TextDecoder();
  let position = centralOffset;
  let uncompressedTotal = 0;
  let entries = 0;
  while (position < centralOffset + centralSize) {
    if (view.getUint32(position, true) !== 0x02014b50)
      throw new Error("La estructura del Excel no es válida.");
    const compressed = view.getUint32(position + 20, true);
    const uncompressed = view.getUint32(position + 24, true);
    const nameLength = view.getUint16(position + 28, true);
    const extraLength = view.getUint16(position + 30, true);
    const commentLength = view.getUint16(position + 32, true);
    const nameStart = position + 46;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    if (name.startsWith("/") || name.split("/").includes(".."))
      throw new Error("El Excel contiene rutas internas no válidas.");
    if (uncompressed > MAX_UNCOMPRESSED_BYTES || compressed > bytes.byteLength) {
      throw new Error("El Excel excede el tamaño permitido para procesarlo.");
    }
    uncompressedTotal += uncompressed;
    entries += 1;
    if (uncompressedTotal > MAX_UNCOMPRESSED_BYTES || entries > 2_000) {
      throw new Error("El Excel tiene demasiados datos internos para procesarlo.");
    }
    position = nameStart + nameLength + extraLength + commentLength;
  }
  return unzipSync(bytes);
}

function parseWorkbook(bytes: Uint8Array) {
  const files = safeUnzip(bytes);
  const workbookXml = files["xl/workbook.xml"];
  const relsXml = files["xl/_rels/workbook.xml.rels"];
  if (!workbookXml || !relsXml)
    throw new Error("El archivo no contiene una estructura de Excel reconocida.");
  const workbook = parser.parse(new TextDecoder().decode(workbookXml)).workbook as Record<
    string,
    unknown
  >;
  const relationships = parser.parse(new TextDecoder().decode(relsXml)).Relationships as Record<
    string,
    unknown
  >;
  const sheets = arrayOf(
    (workbook?.sheets as { sheet?: unknown } | undefined)?.sheet as
      Record<string, unknown> | Record<string, unknown>[] | undefined,
  );
  const sheet = sheets[0];
  const relationshipId = readAttribute(sheet, "id");
  const relationList = arrayOf(
    relationships?.Relationship as Record<string, unknown> | Record<string, unknown>[] | undefined,
  );
  const target = relationList.find((item) => readAttribute(item, "Id") === relationshipId);
  const targetPath = readAttribute(target, "Target");
  if (!sheet || !targetPath) throw new Error("No encontramos la primera hoja del Excel.");
  const normalizedTarget = targetPath.startsWith("/")
    ? targetPath.slice(1)
    : targetPath.startsWith("xl/")
      ? targetPath
      : `xl/${targetPath}`;
  const sheetXml = files[normalizedTarget];
  if (!sheetXml) throw new Error("No fue posible leer la primera hoja del Excel.");

  const sharedXml = files["xl/sharedStrings.xml"];
  const sharedRoot = sharedXml
    ? (parser.parse(new TextDecoder().decode(sharedXml)).sst as Record<string, unknown>)
    : undefined;
  const sharedStrings = arrayOf(
    sharedRoot?.si as unknown as Record<string, unknown> | Record<string, unknown>[] | undefined,
  ).map((item) => plainText(item.t ?? item));
  const sheetRoot = parser.parse(new TextDecoder().decode(sheetXml)).worksheet as Record<
    string,
    unknown
  >;
  const rows = arrayOf(
    (sheetRoot?.sheetData as { row?: unknown } | undefined)?.row as
      Record<string, unknown> | Record<string, unknown>[] | undefined,
  );
  if (!rows.length || rows.length > MAX_ROWS)
    throw new Error(`El Excel debe tener entre 1 y ${MAX_ROWS.toLocaleString("es-CO")} filas.`);

  const decodedRows = rows
    .map((row) => {
      const number = Number(readAttribute(row, "r"));
      const cellObjects = arrayOf(
        row.c as Record<string, unknown> | Record<string, unknown>[] | undefined,
      );
      const values = new Map<number, string>();
      for (const cell of cellObjects) {
        const reference = readAttribute(cell, "r");
        const column = reference ? columnNumber(reference) : 0;
        const type = readAttribute(cell, "t");
        let value = plainText(cell.v);
        if (type === "s") value = sharedStrings[Number(value)] ?? "";
        else if (type === "inlineStr") value = plainText(cell.is);
        if (column > 0) values.set(column, value.trim());
      }
      return { number, values };
    })
    .filter((row) => Number.isInteger(row.number) && row.number > 0);
  return decodedRows;
}

function columnNumber(reference: string) {
  let result = 0;
  for (const char of reference.toUpperCase().match(/^[A-Z]+/)?.[0] ?? "") {
    result = result * 26 + char.charCodeAt(0) - 64;
  }
  return result;
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function clean(value: string | undefined) {
  const text = (value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return !text || ["n/a", "na", "-", "none"].includes(text.toLowerCase()) ? null : text;
}

function numberValue(value: string | null) {
  if (!value) return null;
  let text = value.replace(/[$\s]/g, "");
  if (!text) return null;
  if (text.includes(",") && text.includes(".")) {
    text =
      text.lastIndexOf(".") > text.lastIndexOf(",")
        ? text.replace(/,/g, "")
        : text.replace(/\./g, "").replace(",", ".");
  } else if (text.includes(",")) {
    const parts = text.split(",");
    text = parts.at(-1)?.length === 3 ? text.replace(/,/g, "") : text.replace(",", ".");
  }
  const result = Number(text);
  return Number.isFinite(result) ? result : null;
}

function booleanValue(value: string | null) {
  if (value === null) return null;
  const normalized = normalize(value);
  if (["si", "true", "1", "x", "yes"].includes(normalized)) return true;
  if (["no", "false", "0"].includes(normalized)) return false;
  return null;
}

function dateValue(value: string | null) {
  if (!value) return null;
  if (/^\d+(\.\d+)?$/.test(value)) {
    const ms = EXCEL_EPOCH + Math.floor(Number(value)) * 86_400_000;
    const date = new Date(ms);
    return Number.isNaN(date.valueOf()) ? null : date.toISOString().slice(0, 10);
  }
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const local = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  let year: number;
  let month: number;
  let day: number;
  if (iso) [, year, month, day] = [iso[0], Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (local) {
    day = Number(local[1]);
    month = Number(local[2]);
    year = Number(local[3]);
    if (year < 100) year += 2000;
  } else return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
    ? `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`
    : null;
}

function parseCode(raw: string | null) {
  const match = raw?.match(/^\s*(\d{1,3})\s*-+\s*(\d{2})\s*$/);
  return match ? `${match[1].padStart(3, "0")}-${match[2]}` : null;
}

function mode<T>(values: (T | null)[]) {
  const counts = new Map<T, number>();
  for (const value of values) if (value !== null) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function stableId(prefix: string, name: string) {
  return `${prefix}-${createHash("sha256").update(normalize(name)).digest("hex").slice(0, 16).toUpperCase()}`;
}

function catalogId<T extends { id: string; name: string }>(
  name: string,
  existing: T[],
  prefix: string,
) {
  return (
    existing.find((item) => normalize(item.name) === normalize(name))?.id ?? stableId(prefix, name)
  );
}

function addWarning(warnings: Map<string, number>, label: string, count = 1) {
  if (count > 0) warnings.set(label, (warnings.get(label) ?? 0) + count);
}

function catalogNames(values: (string | null)[]) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

export function parseQuoteWorkbook(
  bytes: Uint8Array,
  fileName: string,
  existingCatalogs: ExistingCatalogs,
  existingCodes: string[],
): QuoteImportPreview {
  const rows = parseWorkbook(bytes);
  const headerCandidate = rows.slice(0, 10).find((row) => {
    const headings = [...row.values.values()].map(normalize);
    return (
      headings.some((item) => ALIASES.code.includes(item as never)) &&
      headings.some((item) => ALIASES.client.includes(item as never)) &&
      headings.some((item) => ALIASES.executionDate.includes(item as never))
    );
  });
  if (!headerCandidate)
    throw new Error("No encontramos encabezados para código, cliente y fecha de ejecución.");

  const headers = new Map<number, string>();
  for (const [column, value] of headerCandidate.values) headers.set(column, normalize(value));
  const columnFor = (key: keyof typeof ALIASES) => {
    const aliasSet = new Set<string>(ALIASES[key]);
    for (const [column, heading] of headers) if (aliasSet.has(heading)) return column;
    return null;
  };
  const columns = Object.fromEntries(
    Object.keys(ALIASES).map((key) => [key, columnFor(key as keyof typeof ALIASES)]),
  ) as Record<keyof typeof ALIASES, number | null>;
  const required: (keyof typeof ALIASES)[] = [
    "code",
    "client",
    "executive",
    "executionDate",
    "category",
    "description",
    "days",
    "quantity",
    "unitValue",
  ];
  const missing = required.filter((key) => columns[key] === null).map((key) => key);
  if (missing.length) {
    const labels: Record<string, string> = {
      code: "código de cotización",
      client: "cliente",
      executive: "ejecutivo",
      executionDate: "fecha de ejecución",
      category: "detalle o categoría",
      description: "descripción",
      days: "días",
      quantity: "cantidad",
      unitValue: "valor unitario",
    };
    throw new Error(
      `Faltan columnas obligatorias: ${missing.map((key) => labels[key]).join(", ")}.`,
    );
  }

  const get = (row: Map<number, string>, key: keyof typeof ALIASES) => {
    const index = columns[key];
    return index === null ? null : clean(row.get(index));
  };
  const parsed: ParsedRow[] = [];
  let blankRows = 0;
  let rowsRead = 0;
  for (const row of rows) {
    if (row.number <= headerCandidate.number) continue;
    if (![...row.values.values()].some((value) => value.trim())) {
      blankRows += 1;
      continue;
    }
    rowsRead += 1;
    if (rowsRead > MAX_ROWS) throw new Error("El Excel excede el máximo de filas permitidas.");
    const rawCode = get(row.values, "code");
    if (normalize(get(row.values, "description") ?? "") === "descripcion") continue;
    const rawStatus = get(row.values, "status");
    const status = rawStatus
      ? ([...STATUSES].find((candidate) => normalize(candidate) === normalize(rawStatus)) ?? null)
      : null;
    const eventDate = dateValue(get(row.values, "executionDate"));
    const invalidValues: string[] = [];
    const readNumber = (key: keyof typeof ALIASES, label: string, ceiling: number) => {
      const raw = get(row.values, key);
      const parsedNumber = numberValue(raw);
      if (raw && (parsedNumber === null || parsedNumber < 0 || parsedNumber > ceiling))
        invalidValues.push(label);
      return parsedNumber;
    };
    const days = readNumber("days", "días", 1_000_000_000);
    const quantity = readNumber("quantity", "cantidad", 1_000_000_000);
    const unitValue = readNumber("unitValue", "valor unitario", 1_000_000_000_000);
    const unitCost = readNumber("unitCost", "costo unitario", 1_000_000_000_000);
    const totalValue = readNumber("totalValue", "total venta", 1_000_000_000_000_000);
    const totalCost = readNumber("totalCost", "total costo", 1_000_000_000_000_000);
    if ((days ?? 1) * (quantity ?? 1) * (unitValue ?? 0) > 9_999_999_999_999_999)
      invalidValues.push("total calculado de venta");
    if ((days ?? 1) * (quantity ?? 1) * (unitCost ?? 0) > 9_999_999_999_999_999)
      invalidValues.push("total calculado de costo");
    const rawCourtesy = get(row.values, "courtesy");
    const isCourtesy = booleanValue(rawCourtesy);
    if (rawCourtesy !== null && isCourtesy === null) invalidValues.push("cortesía");
    parsed.push({
      row: row.number,
      code: parseCode(rawCode),
      client: get(row.values, "client"),
      executive: get(row.values, "executive"),
      executionDate: eventDate,
      quoteDate: dateValue(get(row.values, "quoteDate")),
      eventName: get(row.values, "eventName"),
      status,
      statusRaw: rawStatus,
      invoiceNumber: get(row.values, "invoiceNumber"),
      cancelReason: get(row.values, "cancelReason"),
      notes: get(row.values, "notes"),
      category: get(row.values, "category"),
      description: get(row.values, "description"),
      days,
      quantity,
      unitValue,
      fileTotalValue: totalValue,
      unitCost,
      fileTotalCost: totalCost,
      supplier: get(row.values, "supplier"),
      isCourtesy,
      courtesyReason: get(row.values, "courtesyReason"),
      approvedBy: get(row.values, "approvedBy"),
      invalidValues,
    });
  }

  const rejected: Rejection[] = [];
  const warnings = new Map<string, number>();
  const groups = new Map<string, ParsedRow[]>();
  for (const row of parsed) {
    if (!row.code) {
      rejected.push({
        code: null,
        rows: [row.row],
        reason: "Código vacío o con formato inválido (usa NNN-AA).",
      });
      continue;
    }
    const group = groups.get(row.code) ?? [];
    group.push(row);
    groups.set(row.code, group);
  }

  const existingCodeSet = new Set(existingCodes);
  const skippedGroups = [...groups.entries()].filter(([code]) => existingCodeSet.has(code));
  const skipped = skippedGroups.map(([code]) => code);
  const skippedLineCount = skippedGroups.reduce((sum, [, lines]) => sum + lines.length, 0);
  const accepted: {
    quote: ImportQuote;
    clientName: string;
    executiveName: string | null;
    linesInput: ParsedRow[];
  }[] = [];
  let totalMismatchesValue = 0;
  let totalMismatchesCost = 0;

  for (const [code, lines] of groups) {
    if (existingCodeSet.has(code)) continue;
    const rowsOfGroup = lines.map((line) => line.row);
    const invalidLines = lines.filter((line) => line.invalidValues.length > 0);
    if (invalidLines.length) {
      const fields = [...new Set(invalidLines.flatMap((line) => line.invalidValues))].join(", ");
      rejected.push({
        code,
        rows: invalidLines.map((line) => line.row),
        reason: `Hay valores no válidos o fuera de rango en: ${fields}.`,
      });
      continue;
    }
    if (
      lines.some((line) => line.isCourtesy === true && (!line.courtesyReason || !line.approvedBy))
    ) {
      rejected.push({
        code,
        rows: rowsOfGroup,
        reason: "Las líneas marcadas como cortesía necesitan motivo y aprobador.",
      });
      continue;
    }
    if (lines.some((line) => line.quantity !== null && line.quantity >= 100_000)) {
      rejected.push({
        code,
        rows: rowsOfGroup,
        reason: "Cantidad de 100.000 o más; revisa si el valor monetario quedó en la columna Cant.",
      });
      continue;
    }
    const clients = new Set(
      lines.map((line) => line.client).filter((value): value is string => Boolean(value)),
    );
    const executives = new Set(
      lines.map((line) => line.executive).filter((value): value is string => Boolean(value)),
    );
    if (clients.size !== 1) {
      rejected.push({
        code,
        rows: rowsOfGroup,
        reason: `Cliente inconsistente o vacío (${clients.size} valores distintos).`,
      });
      continue;
    }
    if (executives.size > 1) {
      rejected.push({
        code,
        rows: rowsOfGroup,
        reason: `Ejecutivo inconsistente (${executives.size} valores distintos).`,
      });
      continue;
    }
    // Sin fecha de ejecución: se acepta como fecha pendiente (nula), con advertencia.
    const executionDate = mode(lines.map((line) => line.executionDate)) ?? null;
    if (!executionDate) addWarning(warnings, "Sin fecha de ejecución: queda como fecha pendiente.");
    if (new Set(lines.map((line) => line.executionDate).filter(Boolean)).size > 1) {
      addWarning(
        warnings,
        "El código tiene fechas de ejecución distintas; se usó la más repetida.",
      );
    }
    const statuses = lines
      .map((line) => line.status)
      .filter((value): value is QuoteStatus => value !== null);
    if (lines.some((line) => line.statusRaw && !line.status)) {
      rejected.push({ code, rows: rowsOfGroup, reason: "El estado tiene un valor no reconocido." });
      continue;
    }
    const status = mode(statuses) ?? "Ejecutada";
    if (status === "Facturada" && !mode(lines.map((line) => line.invoiceNumber))) {
      rejected.push({
        code,
        rows: rowsOfGroup,
        reason: "Las cotizaciones facturadas necesitan número de factura.",
      });
      continue;
    }
    if (status === "Anulada" && !mode(lines.map((line) => line.cancelReason))) {
      rejected.push({
        code,
        rows: rowsOfGroup,
        reason: "Las cotizaciones anuladas necesitan un motivo.",
      });
      continue;
    }
    const clientName = [...clients][0];
    // Sin ejecutivo en el Excel: queda pendiente (nulo), con advertencia.
    const executiveName = [...executives][0] ?? null;
    if (!executiveName) addWarning(warnings, "Sin ejecutivo: queda como ejecutivo pendiente.");
    const eventName = mode(lines.map((line) => line.eventName)) ?? `Cotización histórica ${code}`;
    const quoteDate = mode(lines.map((line) => line.quoteDate)) ?? executionDate;
    if (!mode(lines.map((line) => line.quoteDate)) && executionDate)
      addWarning(warnings, "No había fecha de cotización; se usó la fecha de ejecución.");
    if (!mode(lines.map((line) => line.eventName)))
      addWarning(warnings, "No había nombre de evento; se generó uno con el código.");
    if (new Set(lines.map((line) => line.quoteDate).filter(Boolean)).size > 1)
      addWarning(
        warnings,
        "El código tiene fechas de cotización distintas; se usó la más repetida.",
      );
    if (new Set(lines.map((line) => line.eventName).filter(Boolean)).size > 1)
      addWarning(warnings, "El código tiene nombres de evento distintos; se usó el más repetido.");

    const outLines: ImportLine[] = [];
    for (const line of lines) {
      const days = line.days ?? 1;
      const quantity = line.quantity ?? 1;
      const unitValue = Math.round((line.unitValue ?? 0) * 100) / 100;
      const unitCost = Math.round((line.unitCost ?? 0) * 100) / 100;
      if (line.days === null || line.quantity === null)
        addWarning(warnings, "Días o cantidad vacíos; se asumió 1.");
      if (line.unitCost === null) addWarning(warnings, "Costo unitario vacío; se asumió 0.");
      if (!line.supplier) addWarning(warnings, "Líneas sin proveedor.");
      if (!line.description)
        addWarning(warnings, "Líneas sin descripción; se completó con texto genérico.");
      if (line.unitValue !== null && Math.round(line.unitValue * 100) !== line.unitValue * 100)
        addWarning(
          warnings,
          "Valores unitarios con más de dos decimales; se redondearon a centavos.",
        );
      if (line.unitCost !== null && Math.round(line.unitCost * 100) !== line.unitCost * 100)
        addWarning(
          warnings,
          "Costos unitarios con más de dos decimales; se redondearon a centavos.",
        );
      const formulaValue = days * quantity * unitValue;
      const formulaCost = days * quantity * unitCost;
      if (line.fileTotalValue !== null && Math.abs(formulaValue - line.fileTotalValue) > 1) {
        totalMismatchesValue += 1;
        addWarning(
          warnings,
          "Totales de venta del Excel distintos del cálculo días × cantidad × valor unitario.",
        );
      }
      if (line.fileTotalCost !== null && Math.abs(formulaCost - line.fileTotalCost) > 1) {
        totalMismatchesCost += 1;
        addWarning(
          warnings,
          "Totales de costo del Excel distintos del cálculo días × cantidad × costo unitario.",
        );
      }
      const courtesy = line.isCourtesy === true || formulaValue === 0;
      if (courtesy)
        addWarning(warnings, "Líneas con valor $0; se marcaron como cortesía sin motivo original.");
      const categoryName = line.category ? categoryFor(line.category) : null;
      if (line.category && categoryName === "Otros")
        addWarning(warnings, "Categorías que se guardarán como Otros.");
      if (
        line.category &&
        categoryName &&
        categoryName !== "Otros" &&
        categoryName !== line.category
      )
        addWarning(warnings, "Categorías originales normalizadas a las secciones del módulo.");
      const existingSupplier = line.supplier
        ? catalogId(line.supplier, existingCatalogs.suppliers, "IMP-S")
        : null;
      const existingCategory = categoryName
        ? catalogId(categoryName, existingCatalogs.categories, "IMP-CAT")
        : null;
      outLines.push({
        id: `${code}-L${line.row}`,
        source_row: line.row,
        category_id: existingCategory,
        supplier_id: existingSupplier,
        description: line.description ?? "Sin descripción (importación)",
        days,
        quantity,
        unit_value: unitValue,
        unit_cost: unitCost,
        is_courtesy: courtesy,
        courtesy_reason: courtesy ? (line.courtesyReason ?? IMPORT_PLACEHOLDER) : null,
        approved_by: courtesy ? (line.approvedBy ?? IMPORT_PLACEHOLDER) : null,
      });
    }

    const clientId = catalogId(clientName, existingCatalogs.clients, "IMP-CLI");
    const executiveId = executiveName
      ? catalogId(executiveName, existingCatalogs.executives, "IMP-EJE")
      : null;
    const quote: ImportQuote = {
      code,
      client_id: clientId,
      executive_id: executiveId,
      event_name: eventName,
      quote_date: quoteDate,
      execution_date: executionDate,
      status,
      invoice_number: mode(lines.map((line) => line.invoiceNumber)),
      cancel_reason: mode(lines.map((line) => line.cancelReason)),
      notes: mode(lines.map((line) => line.notes)),
      source_row: Math.min(...rowsOfGroup),
      lines: outLines,
    };
    accepted.push({ quote, clientName, executiveName, linesInput: lines });
  }

  const quoteRows = accepted.map((item) => item.quote);
  const clients = catalogNames(accepted.map((item) => item.clientName)).map((name) => ({
    id: catalogId(name, existingCatalogs.clients, "IMP-CLI"),
    name,
    is_internal:
      existingCatalogs.clients.find((item) => normalize(item.name) === normalize(name))
        ?.isInternal ?? /\b(hero|nimbo)\b/i.test(name),
  }));
  const executives = catalogNames(accepted.map((item) => item.executiveName)).map((name) => ({
    id: catalogId(name, existingCatalogs.executives, "IMP-EJE"),
    name,
  }));
  const supplierNames = catalogNames(
    accepted.flatMap((item) => item.linesInput.map((line) => line.supplier)),
  );
  const suppliers = supplierNames.map((name) => ({
    id: catalogId(name, existingCatalogs.suppliers, "IMP-S"),
    name,
  }));
  const categoryNames = catalogNames(
    accepted.flatMap((item) =>
      item.linesInput.map((line) => (line.category ? categoryFor(line.category) : null)),
    ),
  );
  const categories = categoryNames.map((name) => ({
    id: catalogId(name, existingCatalogs.categories, "IMP-CAT"),
    name,
  }));

  const lineCount = quoteRows.reduce((sum, quote) => sum + quote.lines.length, 0);
  if (quoteRows.length > MAX_QUOTES || lineCount > MAX_LINES) {
    throw new Error(
      `El archivo supera el límite de ${MAX_QUOTES} cotizaciones o ${MAX_LINES.toLocaleString("es-CO")} líneas por importación.`,
    );
  }
  const samples = accepted.slice(0, 20).map(({ quote, clientName, executiveName }) => ({
    code: quote.code,
    client: clientName,
    executive: executiveName,
    eventName: quote.event_name,
    quoteDate: quote.quote_date,
    executionDate: quote.execution_date,
    status: quote.status,
    lines: quote.lines.length,
    value: quote.lines.reduce((sum, line) => sum + line.days * line.quantity * line.unit_value, 0),
    cost: quote.lines.reduce((sum, line) => sum + line.days * line.quantity * line.unit_cost, 0),
  }));
  const lineSamples = accepted
    .flatMap(({ quote, linesInput }) =>
      linesInput.map((source, index) => {
        const line = quote.lines[index];
        return {
          code: quote.code,
          category: source.category ? categoryFor(source.category) : "Sin categoría",
          supplier: source.supplier ?? "Sin proveedor",
          description: line.description,
          days: line.days,
          quantity: line.quantity,
          unitValue: line.unit_value,
          unitCost: line.unit_cost,
          valueTotal: line.days * line.quantity * line.unit_value,
          costTotal: line.days * line.quantity * line.unit_cost,
          courtesy: line.is_courtesy,
        };
      }),
    )
    .slice(0, 30);
  return {
    fileName: fileName.replace(/[\r\n]/g, "_").slice(0, 240),
    fileHash: createHash("sha256").update(bytes).digest("hex"),
    rowsRead,
    blankRows,
    quotesReady: quoteRows.length,
    linesReady: lineCount,
    skippedExisting: skipped.length,
    linesSkippedExisting: skippedLineCount,
    rejectedTotal: rejected.length,
    rejected: rejected.slice(0, 100),
    warnings: [...warnings.entries()].map(([message, count]) => ({ message, count })),
    totalMismatches: { value: totalMismatchesValue, cost: totalMismatchesCost },
    samples,
    lineSamples,
    catalogs: { clients, executives, suppliers, categories },
    quotes: quoteRows,
  };
}

function categoryFor(raw: string): string {
  const folded = normalize(raw);
  for (const [rule, category] of CATEGORY_RULES) if (rule.test(folded)) return category;
  return "Otros";
}
