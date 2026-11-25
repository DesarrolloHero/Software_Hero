import { describe, expect, it } from "vitest";
import { linesToCsv, quotesToCsv, toCsv } from "./query";
import { toRow } from "./query";
import type { Quote } from "./model";

const quote: Quote = {
  codigo: "812-26",
  clienteId: "C1",
  clienteInterno: false,
  ejecutivoId: "E1",
  nombreEvento: 'Evento, con "comillas"',
  fechaCotizacion: "2026-10-01",
  fechaEjecucion: "2026-10-15",
  estado: "Ejecutada",
  lines: [
    {
      id: "L1",
      descripcion: "Stand; premium",
      categoriaId: "CAT1",
      proveedorId: null,
      dias: 1,
      cantidad: 2,
      valorUnitario: 100,
      costoUnitario: 60,
      esCortesia: false,
    },
  ],
};

describe("exportación CSV", () => {
  it("escapa comas, punto y coma, comillas y saltos de línea", () => {
    const csv = toCsv(
      ["a", "b"],
      [
        ["x,y", 'dice "hola"'],
        ["línea\nnueva", "ok"],
      ],
    );
    expect(csv).toBe('a,b\r\n"x,y","dice ""hola"""\r\n"línea\nnueva",ok\r\n');
    expect(toCsv(["a"], [["p;q"]])).toContain('"p;q"');
  });

  it("encabezado de cotizaciones con totales y un registro por cotización", () => {
    const rows = [toRow(quote, { asOf: "2026-11-24" })];
    const lines = quotesToCsv(rows).trimEnd().split("\r\n");
    expect(lines[0].split(",")[0]).toBe("codigo");
    expect(lines.length).toBe(2);
    expect(lines[1].startsWith("812-26,")).toBe(true);
    expect(lines[1]).toContain(",200,");
  });

  it("detalle de líneas incluye importes calculados y el texto con separadores", () => {
    const csv = linesToCsv([quote]);
    expect(csv).toContain('"Stand; premium"');
    expect(csv.split("\r\n")[1]).toContain(",200,120,80,");
    expect(csv.split("\r\n")[0]).toContain("valor_total");
  });
});
