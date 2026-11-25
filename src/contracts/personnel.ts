import { z } from "zod";

const nullableText = z.string().trim().max(200).nullable().optional();
const nullableDate = z.union([z.iso.date(), z.literal(""), z.null()]).optional();

export const personnelCreateSchema = z.object({
  organizationId: z.uuid(),
  employeeNumber: z.string().trim().min(1).max(50),
  fullName: z.string().trim().min(1).max(200),
  documentNumber: z.string().trim().min(1).max(80),
  bloodType: nullableText,
  clothingSize: nullableText,
  jobTitle: z.string().trim().min(1).max(160),
  baseSalary: z.number().finite().nonnegative(),
  transportAllowance: z.number().finite().nonnegative(),
  contractType: z.string().trim().min(1).max(100),
  hireDate: z.iso.date(),
  birthDate: nullableDate,
  homeAddress: z.string().trim().min(1).max(300),
  phone: z.string().trim().min(1).max(50),
  workEmail: z.email().max(254),
  healthProvider: z.string().trim().min(1).max(160),
  occupationalRiskProvider: z.string().trim().min(1).max(160),
  compensationFund: z.string().trim().min(1).max(160),
  pensionFund: z.string().trim().min(1).max(160),
  severanceFund: z.string().trim().min(1).max(160),
  terminationDate: nullableDate,
  employmentStatus: z.enum(["active", "inactive"]),
});

export const personnelUpdateSchema = z.object({
  id: z.uuid(),
  organizationId: z.uuid(),
  employeeNumber: z.string().trim().min(1).max(50),
  fullName: z.string().trim().min(1).max(200),
  clothingSize: nullableText,
  jobTitle: z.string().trim().min(1).max(160),
  contractType: z.string().trim().min(1).max(100),
  hireDate: z.iso.date(),
  workEmail: z.email().max(254),
  employmentStatus: z.enum(["active", "inactive"]),
});

export const personnelDeleteSchema = z.object({
  id: z.uuid(),
  organizationId: z.uuid(),
});

export type PersonnelCreateInput = z.infer<typeof personnelCreateSchema>;
export type PersonnelUpdateInput = z.infer<typeof personnelUpdateSchema>;
export type PersonnelActionResult =
  | { ok: true; message?: string; warning?: boolean }
  | { ok: false; error: string };
