import { describe, expect, it } from "vitest";
import { toModelQuote, toRpcPayload, quoteInputSchema, type QuoteInput } from "./payload";
import { validateQuote } from "./model";

const valid = (over: Partial<QuoteInput> = {}) =>
  quoteInputSchema.parse({
    clientId: "C1",
    executiveId: "E1",
    eventName: "Lanzamiento",
    quoteDate: "2026-10-01",
    executionDate: "2026-10-15",
    status: "Borrador",
    lines: [
      {
        categoryId: "CAT1",
        supplierId: "P1",
        description: "Stand",
        days: 2,
        quantity: 3,
        unitValue: 100,
        unitCost: 60,
        isCourtesy: false,
      },
    ],
    ...over,
  });

describe("formulario de cotización", () => {
  it("rechaza fechas mal formadas, montos negativos y líneas vacías", () => {
    expect(quoteInputSchema.safeParse({ ...valid(), quoteDate: "01/10/2026" }).success).toBe(false);
    expect(quoteInputSchema.safeParse({ ...valid(), lines: [] }).success).toBe(false);
    const bad = { ...valid(), lines: [{ ...valid().lines[0], unitValue: -1 }] };
    expect(quoteInputSchema.safeParse(bad).success).toBe(false);
  });

  it("no envía campos calculados a la base", () => {
    const payload = toRpcPayload(valid(), "org-1");
    const line = payload.lines[0] as Record<string, unknown>;
    for (const key of ["value_total", "cost_total", "profit", "margin", "venta", "costo"]) {
      expect(key in line).toBe(false);
    }
    expect(payload.organization_id).toBe("org-1");
    expect(payload.code).toBeNull();
    expect(line.unit_value).toBe(100);
  });

  it("la validación de dominio bloquea cortesía sin motivo", () => {
    const input = valid({ lines: [{ ...valid().lines[0], unitValue: 0, isCourtesy: true }] });
    const result = validateQuote(toModelQuote(input), { asOf: "2026-11-24" });
    expect(result.blocking.some((m) => m.includes("motivo"))).toBe(true);
  });

  it("una línea nueva recibe un id provisional distinto de las demás", () => {
    const model = toModelQuote(valid({ lines: [valid().lines[0], valid().lines[0]] }));
    expect(new Set(model.lines.map((l) => l.id)).size).toBe(2);
  });
});
