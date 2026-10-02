import { describe, expect, it } from "vitest";
import { providerCreateSchema } from "./provider";

describe("provider contract", () => {
  it("accepts a complete provider", () => {
    expect(
      providerCreateSchema.safeParse({
        organizationId: "00000000-0000-4000-8000-000000000001",
        name: "Proveedor de prueba",
        contact: null,
        isFormal: true,
        service: "Impresión",
        accountManager: "Equipo",
        notes: null,
        status: "active",
      }).success,
    ).toBe(true);
  });

  it("rejects a provider without a service", () => {
    expect(
      providerCreateSchema.safeParse({
        organizationId: "00000000-0000-4000-8000-000000000001",
        name: "Proveedor",
        isFormal: null,
        service: "",
        status: "active",
      }).success,
    ).toBe(false);
  });
});
