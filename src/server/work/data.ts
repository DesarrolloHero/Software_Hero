import "server-only";

import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

export type EmployeeTask = {
  id: string;
  title: string;
  description: string;
  status: "pending" | "in_progress" | "blocked" | "completed" | "cancelled";
  priority: "low" | "medium" | "high";
  progress: number;
  starts_at: string | null;
  due_at: string | null;
};
export type EmployeeEvent = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  status: string;
};
export type EmployeeNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};
export type ApprovedRequest = {
  id: string;
  code: string | null;
  title: string;
  status: string;
  updated_at: string;
};

export async function getEmployeeWorkspace() {
  const { identity, effective } = await requireEffectivePermission("view_dashboard");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const client = await createSupabaseServerClient();
  const userId = identity.user.id;
  const organizationId = membership.organization.id;
  const [taskAssignments, eventAssignments, notifications, requests] = await Promise.all([
    client
      .from("work_task_assignees")
      .select("task_id")
      .eq("organization_id", organizationId)
      .eq("user_id", userId),
    client
      .from("calendar_event_assignees")
      .select("event_id")
      .eq("organization_id", organizationId)
      .eq("user_id", userId),
    client
      .from("notifications")
      .select("id,type,title,body,href,read_at,created_at")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    client
      .from("internal_requests")
      .select("id,code,title,status,updated_at")
      .eq("organization_id", organizationId)
      .eq("requester_id", userId)
      .in("status", ["approved", "in_progress", "resolved", "closed"])
      .order("updated_at", { ascending: false })
      .limit(20),
  ]);
  for (const result of [taskAssignments, eventAssignments, notifications, requests])
    if (result.error) throw new Error("Employee workspace query failed");
  const taskIds = (taskAssignments.data ?? []).map((row) => row.task_id);
  const eventIds = (eventAssignments.data ?? []).map((row) => row.event_id);
  const [tasks, events] = await Promise.all([
    taskIds.length
      ? client
          .from("work_tasks")
          .select("id,title,description,status,priority,progress,starts_at,due_at")
          .in("id", taskIds)
          .order("due_at", { ascending: true, nullsFirst: false })
      : Promise.resolve({ data: [], error: null }),
    eventIds.length
      ? client
          .from("calendar_events")
          .select("id,title,description,starts_at,ends_at,location,status")
          .in("id", eventIds)
          .gte("ends_at", new Date().toISOString())
          .order("starts_at")
          .limit(30)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (tasks.error || events.error) throw new Error("Employee assignments query failed");
  return {
    identity,
    membership,
    permissions: effective.permissions,
    tasks: (tasks.data ?? []) as EmployeeTask[],
    events: (events.data ?? []) as EmployeeEvent[],
    notifications: (notifications.data ?? []) as EmployeeNotification[],
    requests: (requests.data ?? []) as ApprovedRequest[],
  };
}
