import { describe, expect, it } from "vitest";
import { personnelCreateSchema, personnelDeleteSchema, personnelUpdateSchema } from "./personnel";

const organizationId = "00000000-0000-4000-8000-000000000010";
const employeeId = "10000000-0000-4000-8000-000000000001";

describe("personnel contracts", () => {
  it("accepts a complete personnel creation payload", () => {
    const result = personnelCreateSchema.safeParse({
      organizationId,
      employeeNumber: "N-11",
      fullName: "Persona de prueba",
      documentNumber: "10000001",
      bloodType: "O+",
      clothingSize: "M",
      jobTitle: "Productor",
      baseSalary: 2000000,
      transportAllowance: 200000,
      contractType: "Indefinido",
      hireDate: "2026-09-29",
      birthDate: null,
      homeAddress: "Dirección de prueba",
      phone: "3000000000",
      workEmail: "persona@nimbo.test",
      healthProvider: "EPS de prueba",
      occupationalRiskProvider: "ARL de prueba",
      compensationFund: "Caja de prueba",
      pensionFund: "Pensión de prueba",
      severanceFund: "Cesantías de prueba",
      terminationDate: null,
      employmentStatus: "active",
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative salaries and invalid email addresses", () => {
    const result = personnelCreateSchema.safeParse({
      organizationId,
      employeeNumber: "N-11",
      fullName: "Persona de prueba",
      documentNumber: "10000001",
      jobTitle: "Productor",
      baseSalary: -1,
      transportAllowance: 0,
      contractType: "Indefinido",
      hireDate: "2026-09-29",
      homeAddress: "Dirección de prueba",
      phone: "3000000000",
      workEmail: "correo-invalido",
      healthProvider: "EPS",
      occupationalRiskProvider: "ARL",
      compensationFund: "Caja",
      pensionFund: "Pensión",
      severanceFund: "Cesantías",
      employmentStatus: "active",
    });
    expect(result.success).toBe(false);
  });

  it("requires organization ownership for update and delete payloads", () => {
    expect(
      personnelUpdateSchema.safeParse({
        id: employeeId,
        organizationId,
        employeeNumber: "N-11",
        fullName: "Persona actualizada",
        clothingSize: null,
        jobTitle: "Productor",
        contractType: "Indefinido",
        hireDate: "2026-09-29",
        workEmail: "persona@nimbo.test",
        employmentStatus: "active",
      }).success,
    ).toBe(true);
    expect(personnelDeleteSchema.safeParse({ id: employeeId }).success).toBe(false);
  });
});
