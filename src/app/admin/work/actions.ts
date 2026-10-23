"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

const taskSchema = z.object({
  organizationId: z.uuid(),
  title: z.string().trim().min(3).max(180),
  description: z.string().max(10000),
  priority: z.enum(["low", "medium", "high"]),
  dueAt: z.iso.datetime(),
  assignee: z.uuid(),
});
const eventSchema = z.object({
  organizationId: z.uuid(),
  title: z.string().trim().min(3).max(180),
  description: z.string().max(10000),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  location: z.string().max(300),
  assignee: z.uuid(),
});
const value = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const iso = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

export async function createTaskAction(data: FormData) {
  const parsed = taskSchema.safeParse({
    organizationId: value(data, "organizationId"),
    title: value(data, "title"),
    description: value(data, "description"),
    priority: value(data, "priority"),
    dueAt: iso(value(data, "dueAt")),
    assignee: value(data, "assignee"),
  });
  if (!parsed.success) return;
  await requireOrganizationPermission(parsed.data.organizationId, "manage_work");
  const client = await createSupabaseServerClient();
  await client.rpc("create_assigned_task", {
    org: parsed.data.organizationId,
    task_title: parsed.data.title,
    task_description: parsed.data.description,
    task_priority: parsed.data.priority,
    task_due_at: parsed.data.dueAt,
    assignee: parsed.data.assignee,
  });
  revalidatePath("/admin/work");
}
export async function createEventAction(data: FormData) {
  const parsed = eventSchema.safeParse({
    organizationId: value(data, "organizationId"),
    title: value(data, "title"),
    description: value(data, "description"),
    startsAt: iso(value(data, "startsAt")),
    endsAt: iso(value(data, "endsAt")),
    location: value(data, "location"),
    assignee: value(data, "assignee"),
  });
  if (!parsed.success) return;
  await requireOrganizationPermission(parsed.data.organizationId, "manage_work");
  const client = await createSupabaseServerClient();
  await client.rpc("create_assigned_event", {
    org: parsed.data.organizationId,
    event_title: parsed.data.title,
    event_description: parsed.data.description,
    event_starts_at: parsed.data.startsAt,
    event_ends_at: parsed.data.endsAt,
    event_location: parsed.data.location,
    assignee: parsed.data.assignee,
  });
  revalidatePath("/admin/work");
}
