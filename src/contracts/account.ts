import { z } from "zod";
import { invitePasswordSchema } from "./identity";

export const accountNameSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
});

export const accountEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

export const accountPasswordSchema = invitePasswordSchema;
