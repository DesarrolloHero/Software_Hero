import { z } from "zod";

export const employeeTaskStatusSchema = z.enum(["pending", "in_progress", "blocked", "completed"]);
export const updateOwnTaskSchema = z.object({
  taskId: z.uuid(),
  status: employeeTaskStatusSchema,
  progress: z.number().int().min(0).max(100),
});
export const notificationReadSchema = z.object({ notificationId: z.uuid() });
export type EmployeeTaskStatus = z.infer<typeof employeeTaskStatusSchema>;
export type WorkActionResult = { ok: true } | { ok: false; error: string };
