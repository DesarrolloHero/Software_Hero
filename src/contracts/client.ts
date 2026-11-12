import { z } from "zod";

const optionalText = (maximum: number) => z.string().trim().max(maximum).nullable().optional();

export const clientCreateSchema = z.object({
  organizationId: z.uuid(),
  classificationOne: optionalText(160),
  classificationTwo: optionalText(160),
  name: z.string().trim().min(1).max(240),
  identification: optionalText(120),
  address: optionalText(300),
  phones: optionalText(160),
  city: optionalText(160),
  status: z.enum(["active", "inactive"]),
});

export const clientUpdateSchema = clientCreateSchema.extend({ id: z.uuid() });
export const clientArchiveSchema = z.object({ id: z.uuid(), organizationId: z.uuid() });

export type ClientCreateInput = z.infer<typeof clientCreateSchema>;
export type ClientUpdateInput = z.infer<typeof clientUpdateSchema>;
export type ClientActionResult = { ok: true } | { ok: false; error: string };
