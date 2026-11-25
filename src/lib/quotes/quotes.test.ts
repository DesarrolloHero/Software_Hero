import { describe, expect, it } from "vitest";
import {
  assertNoComputedInput,
  formatQuoteCode,
  lineTotals,
  qualityOf,
  summarizeQuote,
  validateQuote,
  type Quote,
  type QuoteLine,
} from "./model";
import { applyFilters, paginate, sortRows, toRow, totalsOf, type QuoteRow } from "./query";
import { importHistorical, parseCsv } from "./import";

const ASOF = "2026-11-24";

const line = (over: Partial<QuoteLine> = {}): QuoteLine => ({
  id: "L1",
  descripcion: "Stand modular",
  categoriaId: "cat-1",
  proveedorId: "prov-1",
  dias: 1,
  cantidad: 1,
  valorUnitario: 1_000_000,
  costoUnitario: 600_000,
  esCortesia: false,
  ...over,
});

const quote = (over: Partial<Quote> = {}): Quote => ({
  codigo: "812-26",
  clienteId: "cli-1",
  clienteInterno: false,
  ejecutivoId: "ej-1",
  nombreEvento: "Lanzamiento",
  fechaCotizacion: "2026-10-01",
  fechaEjecucion: "2026-11-01",
  estado: "Ejecutada",
  numeroFactura: "FV-1",
  lines: [line()],
  ...over,
});

describe("cálculos de línea", () => {
  it("valor = días × cantidad × valor unitario; utilidad y margen", () => {
    const t = lineTotals(line({ dias: 2, cantidad: 3, valorUnitario: 100, costoUnitario: 60 }));
    expect(t).toEqual({ valor: 600, costo: 360, utilidad: 240, margen: 0.4 });
  });

  it("sin venta no hay margen", () => {
    expect(lineTotals(line({ valorUnitario: 0 })).margen).toBeNull();
  });
});

describe("alertas de línea y cotización", () => {
  it("marca costo mayor a la venta y costo excesivo como crítico", () => {
    const s = summarizeQuote(quote({ lines: [line({ costoUnitario: 1_600_000 })] }), {
      asOf: ASOF,
    });
    const types = s.alerts.map((a) => a.type);
    expect(types).toContain("margen_negativo");
    expect(types).toContain("costo_excesivo");
    expect(s.calidad).toBe("Revisar - crítico");
  });

  it("línea mayor a $20.000.000 sin costo es crítica", () => {
    const s = summarizeQuote(
      quote({ lines: [line({ valorUnitario: 25_000_000, costoUnitario: 0 })] }),
      { asOf: ASOF },
    );
    expect(
      s.alerts.some((a) => a.type === "linea_grande_sin_costo" && a.severity === "critical"),
    ).toBe(true);
  });

  it("duplicado es crítico y se marca en la segunda línea", () => {
    const s = summarizeQuote(
      quote({ lines: [line({ id: "A" }), line({ id: "B", descripcion: " stand MODULAR " })] }),
      { asOf: ASOF },
    );
    const dup = s.alerts.find((a) => a.type === "linea_duplicada");
    expect(dup?.lineId).toBe("B");
    expect(s.calidad).toBe("Revisar - crítico");
  });

  it("margen de cotización bajo el umbral pide aprobación", () => {
    const s = summarizeQuote(quote({ lines: [line({ costoUnitario: 900_000 })] }), { asOf: ASOF });
    expect(s.alerts.some((a) => a.type === "margen_bajo")).toBe(true);
    expect(s.calidad).toBe("Revisar");
  });

  it("ejecutada sin factura después de 30 días", () => {
    const s = summarizeQuote(quote({ numeroFactura: undefined, fechaEjecucion: "2026-10-01" }), {
      asOf: ASOF,
    });
    expect(s.alerts.some((a) => a.type === "sin_factura_vencida")).toBe(true);
  });

  it("fecha futura en ejecutada es crítica", () => {
    const s = summarizeQuote(quote({ fechaEjecucion: "2026-12-01" }), { asOf: ASOF });
    expect(s.alerts.find((a) => a.type === "fecha_futura")?.severity).toBe("critical");
  });

  it("sin alertas la calidad es OK", () => {
    const s = summarizeQuote(quote({ lines: [line({ costoUnitario: 500_000 })] }), { asOf: ASOF });
    expect(s.alerts).toEqual([]);
    expect(qualityOf([])).toBe("OK");
  });

  it("porcentaje de venta con costo", () => {
    const s = summarizeQuote(
      quote({
        lines: [
          line({ id: "A", valorUnitario: 300, costoUnitario: 100 }),
          line({
            id: "B",
            descripcion: "Otro",
            valorUnitario: 100,
            costoUnitario: 0,
            proveedorId: null,
          }),
        ],
      }),
      { asOf: ASOF },
    );
    expect(s.pctVentaConCosto).toBeCloseTo(0.75);
  });
});

describe("validaciones bloqueantes", () => {
  it("ejecutar exige costo y proveedor en líneas con valor", () => {
    const r = validateQuote(quote({ lines: [line({ costoUnitario: 0 })] }), {
      asOf: ASOF,
      nextStatus: "Ejecutada",
    });
    expect(r.blocking.some((m) => m.includes("costo y proveedor"))).toBe(true);
  });

  it("cortesía exige motivo y aprobador", () => {
    const r = validateQuote(
      quote({ lines: [line({ valorUnitario: 0, costoUnitario: 0, esCortesia: true })] }),
      { asOf: ASOF },
    );
    expect(r.blocking.filter((m) => m.includes("cortesía")).length).toBe(2);
  });

  it("facturada exige número de factura", () => {
    const r = validateQuote(quote({ numeroFactura: undefined }), {
      asOf: ASOF,
      nextStatus: "Facturada",
    });
    expect(r.blocking.some((m) => m.includes("número de factura"))).toBe(true);
  });

  it("código solo en formato NNN-AA", () => {
    expect(
      validateQuote(quote({ codigo: "12-26" }), { asOf: ASOF }).blocking.length,
    ).toBeGreaterThan(0);
    expect(validateQuote(quote({ codigo: "812-26" }), { asOf: ASOF }).blocking).toEqual([]);
  });

  it("duplicado pide confirmación, no bloquea", () => {
    const r = validateQuote(quote({ lines: [line({ id: "A" }), line({ id: "B" })] }), {
      asOf: ASOF,
    });
    expect(r.blocking).toEqual([]);
    expect(r.confirmations.length).toBe(1);
  });

  it("formato de código y consecutivo", () => {
    expect(formatQuoteCode(812, 2026)).toBe("812-26");
    expect(formatQuoteCode(1078, 2026)).toBe("1078-26");
    expect(() => formatQuoteCode(0, 2026)).toThrow();
  });

  it("rechaza valores manuales en campos calculados", () => {
    expect(() => assertNoComputedInput({ valorTotal: 10 })).toThrow(/valorTotal/);
    expect(() => assertNoComputedInput({ nombre: "x" })).not.toThrow();
  });
});

describe("filtros, totales, orden y paginación", () => {
  const opts = { asOf: ASOF };
  const rows: QuoteRow[] = [
    toRow(
      quote({
        codigo: "801-26",
        clienteId: "cli-1",
        fechaEjecucion: "2026-10-05",
        lines: [line({ valorUnitario: 1_000_000, costoUnitario: 600_000 })],
      }),
      opts,
    ),
    toRow(
      quote({
        codigo: "802-26",
        clienteId: "cli-2",
        fechaEjecucion: "2026-11-05",
        lines: [
          line({ valorUnitario: 1_000_000, costoUnitario: 1_200_000, proveedorId: "prov-9" }),
        ],
      }),
      opts,
    ),
    toRow(
      quote({
        codigo: "803-26",
        clienteId: "cli-1",
        clienteInterno: true,
        fechaEjecucion: "2026-11-10",
        lines: [
          line({
            valorUnitario: 2_000_000,
            costoUnitario: 1_000_000,
            descripcion: "Logística de carga",
          }),
        ],
      }),
      opts,
    ),
  ];

  it("filtros combinables: cliente y mes", () => {
    const out = applyFilters(rows, { clientIds: ["cli-1"], month: "2026-11" });
    expect(out.map((r) => r.codigo)).toEqual(["803-26"]);
  });

  it("margen negativo y búsqueda libre", () => {
    expect(applyFilters(rows, { marginNegative: true }).map((r) => r.codigo)).toEqual(["802-26"]);
    expect(applyFilters(rows, { text: "logística" }).map((r) => r.codigo)).toEqual(["803-26"]);
  });

  it("filtro de cliente interno y de proveedor", () => {
    expect(applyFilters(rows, { internal: true }).map((r) => r.codigo)).toEqual(["803-26"]);
    expect(applyFilters(rows, { supplierIds: ["prov-9"] }).map((r) => r.codigo)).toEqual([
      "802-26",
    ]);
  });

  it("totales con margen ponderado", () => {
    const t = totalsOf(rows);
    expect(t.count).toBe(3);
    expect(t.venta).toBe(4_000_000);
    expect(t.costo).toBe(2_800_000);
    expect(t.margen).toBeCloseTo(0.3);
  });

  it("orden con nulos al final y paginación", () => {
    const sorted = sortRows(rows, "venta", "desc");
    expect(sorted[0].codigo).toBe("803-26");
    const page = paginate(sorted, 2, 2);
    expect(page.items.map((r) => r.codigo)).toEqual(["802-26"]);
    expect(page.pages).toBe(2);
  });
});

describe("importación histórica", () => {
  const cotizaciones = [
    "codigo_cotizacion,id_cliente,id_ejecutivo,nombre_evento,fecha_cotizacion,fecha_ejecucion,numero_factura,es_cliente_interno,observaciones",
    '812-26,C1,E1,"Evento, con coma",2026-01-10,2026-02-01,FV-9,no,',
    "813-26,C9,E1,Malo,2026-01-10,2026-02-01,,no,",
  ].join("\r\n");
  const lineas = [
    "id_linea,codigo_cotizacion,id_categoria,descripcion,id_proveedor,dias,cantidad,valor_unitario,costo_unitario,es_cortesia,motivo_cortesia,aprobado_por",
    "L1,812-26,CAT1,Stand,P1,1,2,1000000,0,no,,",
    "L2,812-26,CAT1,Luz,,1,1,500000,200000,no,,",
  ].join("\n");
  const base = {
    cotizaciones,
    lineas,
    clientes: "id_cliente,nombre,activo\nC1,Cliente uno,si",
    ejecutivos: "id_ejecutivo,nombre,activo\nE1,Ejecutivo,si",
    proveedores: "id_proveedor,nombre,nit,razon_social,activo\nP1,Prov,1,Prov SAS,si",
    categorias: "id_categoria,nombre,activo\nCAT1,Producción,si",
  };

  it("parsea comillas, comas y CRLF", () => {
    const csv = parseCsv(cotizaciones);
    expect(csv.rows[0].nombre_evento).toBe("Evento, con coma");
    expect(csv.rows.length).toBe(2);
  });

  it("carga como Ejecutada, conserva alertas históricas y rechaza llaves inexistentes", () => {
    const { quotes, report } = importHistorical(base);
    expect(report.quotesLoaded).toBe(1);
    expect(report.linesLoaded).toBe(2);
    expect(quotes[0].estado).toBe("Ejecutada");
    expect(quotes[0].filaOrigen).toBe(2);
    expect(report.rejected.some((r) => r.reason.includes("id_cliente inexistente"))).toBe(true);
    const s = summarizeQuote(quotes[0], { asOf: ASOF });
    expect(s.alerts.some((a) => a.type === "costo_sin_proveedor")).toBe(true);
  });

  it("rechaza cotización completa si una línea tiene proveedor inexistente", () => {
    const { quotes, report } = importHistorical({
      ...base,
      lineas: lineas.replace("P1,1,2", "PX,1,2"),
    });
    expect(quotes.length).toBe(0);
    expect(report.rejected.some((r) => r.reason.includes("rechazada por líneas inválidas"))).toBe(
      true,
    );
  });

  it("falta de columnas obligatorias corta la carga con motivo", () => {
    const { quotes, report } = importHistorical({ ...base, lineas: "id_linea\nL1" });
    expect(quotes.length).toBe(0);
    expect(report.rejected[0].reason).toContain("faltan columnas");
  });
});
