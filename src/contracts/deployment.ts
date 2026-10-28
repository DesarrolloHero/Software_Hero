import { z } from "zod";

export const deploymentCreateSchema = z.object({
  organizationId: z.uuid(),
  name: z.string().trim().min(1).max(160),
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(253)
    .regex(/^[a-z0-9.-]+$/),
  hostingProvider: z.string().trim().min(1).max(120).default("Hostinger"),
  environment: z.enum(["production", "staging", "development"]),
  hostingUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
  repositoryUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
  domainExpiresAt: z.string().date().optional().or(z.literal("")),
});
export type DeploymentCreateInput = z.infer<typeof deploymentCreateSchema>;
export type DeploymentActionResult = { ok: true } | { ok: false; error: string };
