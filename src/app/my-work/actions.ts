"use server";

import { revalidatePath } from "next/cache";
import {
  notificationReadSchema,
  updateOwnTaskSchema,
  type WorkActionResult,
} from "@/contracts/work";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

const failure = (error: string): WorkActionResult => ({ ok: false, error });

export async function updateOwnTaskAction(input: unknown): Promise<WorkActionResult> {
  const parsed = updateOwnTaskSchema.safeParse(input);
  if (!parsed.success) return failure("Revisa el estado y el porcentaje de avance.");
  await requireEffectivePermission("update_own_tasks");
  const client = await createSupabaseServerClient();
  const { error } = await client.rpc("update_my_task", {
    target_task_id: parsed.data.taskId,
    next_status: parsed.data.status,
    next_progress: parsed.data.progress,
  });
  if (error) return failure("No fue posible actualizar la tarea con la transición solicitada.");
  revalidatePath("/my-work");
  return { ok: true };
}

export async function markNotificationReadAction(input: unknown): Promise<WorkActionResult> {
  const parsed = notificationReadSchema.safeParse(input);
  if (!parsed.success) return failure("Notificación inválida.");
  await requireEffectivePermission("view_notifications");
  const client = await createSupabaseServerClient();
  const { error } = await client.rpc("mark_notification_read", {
    target_notification_id: parsed.data.notificationId,
  });
  if (error) return failure("No fue posible marcar la notificación.");
  revalidatePath("/my-work");
  return { ok: true };
}
