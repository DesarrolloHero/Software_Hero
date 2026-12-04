import { describe, expect, it } from "vitest";
import { summarizeQuote, type Quote } from "./model";
import { applyFilters, toRow, sortRows } from "./query";

const base: Quote = {
  codigo: "002-26",
  clienteId: "C1",
  clienteInterno: false,
  ejecutivoId: "E1",
  nombreEvento: "Histórica sin fecha",
  fechaCotizacion: null,
  fechaEjecucion: null,
  estado: "Ejecutada",
  lines: [
    {
      id: "L1",
      descripcion: "Stand",
      categoriaId: null,
      proveedorId: "P1",
      dias: 1,
      cantidad: 1,
      valorUnitario: 100,
      costoUnitario: 60,
      esCortesia: false,
    },
  ],
};
const asOf = "2026-12-03";

describe("fechas pendientes", () => {
  it("una cotización sin fecha de ejecución se resume sin errores y marca fecha pendiente", () => {
    const s = summarizeQuote(base, { asOf });
    expect(s.alerts.some((a) => a.type === "fecha_pendiente" && a.severity === "info")).toBe(true);
    expect(s.alerts.some((a) => a.type === "sin_factura_vencida")).toBe(false);
    expect(s.alerts.some((a) => a.type === "fecha_futura")).toBe(false);
    expect(s.venta).toBe(100);
  });

  it("los filtros de fecha excluyen las pendientes cuando se usan", () => {
    const rows = [
      toRow(base, { asOf }),
      toRow(
        { ...base, codigo: "003-26", fechaEjecucion: "2026-10-05", fechaCotizacion: "2026-10-01" },
        { asOf },
      ),
    ];
    expect(applyFilters(rows, {}).length).toBe(2);
    expect(applyFilters(rows, { month: "2026-10" }).map((r) => r.codigo)).toEqual(["003-26"]);
    expect(applyFilters(rows, { executedFrom: "2026-01-01" }).map((r) => r.codigo)).toEqual([
      "003-26",
    ]);
  });

  it("ordenar por fecha no falla con fechas pendientes", () => {
    const rows = [
      toRow(base, { asOf }),
      toRow({ ...base, codigo: "003-26", fechaEjecucion: "2026-10-05" }, { asOf }),
    ];
    const sorted = sortRows(rows, "fechaEjecucion", "asc");
    expect(sorted.length).toBe(2);
    expect(sorted[1].codigo).toBe("002-26");
  });
});

describe("revisión", () => {
  it("el filtro de revisión separa las cotizaciones marcadas", () => {
    const rows = [
      toRow(
        {
          ...base,
          codigo: "811-26",
          fechaEjecucion: "2026-09-09",
          enRevision: true,
          motivoRevision: "Cantidad capturada como dinero",
        },
        { asOf },
      ),
      toRow(
        { ...base, codigo: "003-26", fechaEjecucion: "2026-10-05", enRevision: false },
        { asOf },
      ),
    ];
    expect(applyFilters(rows, { review: true }).map((r) => r.codigo)).toEqual(["811-26"]);
    expect(applyFilters(rows, { review: false }).map((r) => r.codigo)).toEqual(["003-26"]);
    expect(applyFilters(rows, {}).length).toBe(2);
  });
});
