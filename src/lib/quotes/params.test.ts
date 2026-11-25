import { describe, expect, it } from "vitest";
import { parseListParams, toQueryString } from "./params";

describe("parámetros de la lista de cotizaciones", () => {
  it("lee filtros combinables y multiselección", () => {
    const s = parseListParams({
      cliente: ["C1", "C2"],
      estado: ["Ejecutada", "Estado inválido"],
      mes: "2026-11",
      margen: "menor25",
      calidad: "Revisar - crítico",
      alerta: ["costo_excesivo"],
      costo: "parcial",
      interno: "si",
    });
    expect(s.filters.clientIds).toEqual(["C1", "C2"]);
    expect(s.filters.statuses).toEqual(["Ejecutada"]);
    expect(s.filters.month).toBe("2026-11");
    expect(s.filters.marginBelow).toBe(0.25);
    expect(s.filters.qualities).toEqual(["Revisar - crítico"]);
    expect(s.filters.alertTypes).toEqual(["costo_excesivo"]);
    expect(s.filters.coverage).toBe("parcial");
    expect(s.filters.internal).toBe(true);
  });

  it("convierte rangos de margen en porcentaje y acepta coma decimal", () => {
    const s = parseListParams({ margenMin: "10", margenMax: "80,5", ventaMin: "1000000" });
    expect(s.filters.marginMin).toBeCloseTo(0.1);
    expect(s.filters.marginMax).toBeCloseTo(0.805);
    expect(s.filters.saleMin).toBe(1_000_000);
  });

  it("ignora valores inválidos y usa orden y página por defecto", () => {
    const s = parseListParams({
      orden: "drop table",
      dir: "x",
      pagina: "abc",
      desde: "2026/11/01",
    });
    expect(s.sort).toBe("fechaEjecucion");
    expect(s.dir).toBe("desc");
    expect(s.page).toBe(1);
    expect(s.filters.executedFrom).toBeUndefined();
  });

  it("tamaño de página solo acepta 10, 25, 50 o 100", () => {
    expect(parseListParams({ tamano: "50" }).pageSize).toBe(50);
    expect(parseListParams({ tamano: "7" }).pageSize).toBe(25);
    expect(parseListParams({}).pageSize).toBe(25);
  });

  it("serializa sin perder multiselección y permite quitar una clave", () => {
    const raw = { cliente: ["C1", "C2"], q: "812" };
    expect(toQueryString(raw, { orden: "venta", dir: "asc" })).toBe(
      "cliente=C1&cliente=C2&q=812&orden=venta&dir=asc",
    );
    expect(toQueryString(raw, { q: undefined })).toBe("cliente=C1&cliente=C2");
  });
});
