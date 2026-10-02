import { z } from "zod";

const optionalText = (maximum: number) => z.string().trim().max(maximum).nullable().optional();

export const providerCreateSchema = z.object({
  organizationId: z.uuid(),
  name: z.string().trim().min(1).max(240),
  contact: optionalText(240),
  isFormal: z.boolean().nullable(),
  service: z.string().trim().min(1).max(240),
  accountManager: optionalText(200),
  notes: optionalText(2000),
  status: z.enum(["active", "inactive"]),
});

export const providerUpdateSchema = providerCreateSchema.extend({ id: z.uuid() });
export const providerDeleteSchema = z.object({ id: z.uuid(), organizationId: z.uuid() });

export type ProviderCreateInput = z.infer<typeof providerCreateSchema>;
export type ProviderUpdateInput = z.infer<typeof providerUpdateSchema>;
export type ProviderActionResult = { ok: true } | { ok: false; error: string };
