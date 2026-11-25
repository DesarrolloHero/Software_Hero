import { z } from "zod";

const requiredText = (max: number) => z.string().trim().min(1).max(max);
const optionalUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "Usa una dirección http o https sin credenciales.");
const references = z.array(z.string().trim().min(1).max(200)).max(40);
const optionalDate = z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Fecha inválida.");

export const applicationFieldsSchema = z.object({
  organizationId: z.string().uuid(),
  name: requiredText(160),
  description: z.string().trim().max(3000),
  applicationType: z.enum(["web", "saas", "mobile", "internal_tool", "other"]),
  url: optionalUrl,
  status: z.enum(["healthy", "degraded", "offline", "maintenance", "unknown"]),
  statusNote: z.string().trim().max(1000),
  environment: z.enum(["development", "staging", "production", "unknown"]),
  owner: requiredText(160),
  repositoryUrl: optionalUrl,
  hostingProvider: z.string().trim().max(160),
  serverName: z.string().trim().max(160),
  domains: references,
  databaseRefs: references,
  integrationRefs: references,
  lastDeployedAt: optionalDate,
  documentationUrl: optionalUrl,
  lastReviewedAt: optionalDate,
});

export const applicationCreateSchema = applicationFieldsSchema;
export const applicationUpdateSchema = applicationFieldsSchema.extend({ id: z.string().uuid() });
export const applicationDeleteSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
});

export type ApplicationFields = z.infer<typeof applicationFieldsSchema>;
