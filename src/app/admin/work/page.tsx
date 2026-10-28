import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createEventAction, createTaskAction } from "./actions";
import { TeamCalendar, type TeamCalendarItem } from "@/components/work/team-calendar";
import "../../my-work/work.css";

type TaskRow = {
  id: string;
  title: string;
  status: string;
  priority: "low" | "medium" | "high";
  starts_at: string | null;
  due_at: string | null;
};
type EventRow = { id: string; title: string; status: string; starts_at: string; ends_at: string };
type TaskAssigneeRow = { task_id: string; user_id: string };
type EventAssigneeRow = { event_id: string; user_id: string };

export default async function WorkAdministrationPage() {
  const { identity, effective } = await requireEffectivePermission("manage_work");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const client = await createSupabaseServerClient();
  const { data: people, error } = await client.rpc("work_people", {
    org: membership.organization.id,
  });
  if (error) throw new Error("Employee directory unavailable");
  const [tasksResult, eventsResult, taskAssigneesResult, eventAssigneesResult] = await Promise.all([
    client
      .from("work_tasks")
      .select("id,title,status,priority,starts_at,due_at")
      .eq("organization_id", membership.organization.id)
      .neq("status", "cancelled")
      .order("due_at", { ascending: true, nullsFirst: false }),
    client
      .from("calendar_events")
      .select("id,title,status,starts_at,ends_at")
      .eq("organization_id", membership.organization.id)
      .neq("status", "cancelled")
      .order("starts_at"),
    client
      .from("work_task_assignees")
      .select("task_id,user_id")
      .eq("organization_id", membership.organization.id),
    client
      .from("calendar_event_assignees")
      .select("event_id,user_id")
      .eq("organization_id", membership.organization.id),
  ]);
  if (
    [tasksResult, eventsResult, taskAssigneesResult, eventAssigneesResult].some(
      (result) => result.error,
    )
  )
    throw new Error("Team calendar unavailable");
  const peopleById = new Map<string, string>(
    (people ?? []).map(
      (person: { user_id: string; full_name: string }) =>
        [person.user_id, person.full_name] as [string, string],
    ),
  );
  const taskAssignees = new Map<string, string[]>();
  for (const row of (taskAssigneesResult.data ?? []) as TaskAssigneeRow[]) {
    taskAssignees.set(row.task_id, [
      ...(taskAssignees.get(row.task_id) ?? []),
      peopleById.get(row.user_id) ?? "Usuario activo",
    ]);
  }
  const eventAssignees = new Map<string, string[]>();
  for (const row of (eventAssigneesResult.data ?? []) as EventAssigneeRow[]) {
    eventAssignees.set(row.event_id, [
      ...(eventAssignees.get(row.event_id) ?? []),
      peopleById.get(row.user_id) ?? "Usuario activo",
    ]);
  }
  const calendarItems: TeamCalendarItem[] = [
    ...((tasksResult.data ?? []) as TaskRow[])
      .filter((task) => task.due_at ?? task.starts_at)
      .map((task) => ({
        id: task.id,
        kind: "task" as const,
        title: task.title,
        startsAt: task.due_at ?? task.starts_at!,
        assignees: taskAssignees.get(task.id) ?? [],
        status: task.status,
        priority: task.priority,
      })),
    ...((eventsResult.data ?? []) as EventRow[]).map((event) => ({
      id: event.id,
      kind: "event" as const,
      title: event.title,
      startsAt: event.starts_at,
      endsAt: event.ends_at,
      assignees: eventAssignees.get(event.id) ?? [],
      status: event.status,
    })),
  ];
  return (
    <WorkspaceShell
      module="dashboard"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <div className="work-page">
        <header className="work-header">
          <div>
            <p className="eyebrow">OWNER / ASIGNACIONES</p>
            <h1>Trabajo del equipo</h1>
            <p>{membership.organization.name}</p>
          </div>
          <Link href="/dashboard">Volver al panel</Link>
        </header>
        <TeamCalendar items={calendarItems} />
        <div className="work-grid work-admin-forms">
          <section className="work-card">
            <h2>Asignar tarea</h2>
            <form action={createTaskAction} className="entry-form">
              <input type="hidden" name="organizationId" value={membership.organization.id} />
              <label>
                Título
                <input name="title" required minLength={3} />
              </label>
              <label>
                Descripción
                <textarea name="description" rows={4} />
              </label>
              <label>
                Prioridad
                <select name="priority">
                  <option value="low">Baja</option>
                  <option value="medium">Media</option>
                  <option value="high">Alta</option>
                </select>
              </label>
              <label>
                Vencimiento
                <input name="dueAt" type="datetime-local" required />
              </label>
              <label>
                Responsable
                <select name="assignee" required>
                  {(people ?? []).map((person: { user_id: string; full_name: string }) => (
                    <option key={person.user_id} value={person.user_id}>
                      {person.full_name}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">Asignar tarea</button>
            </form>
          </section>
          <section className="work-card">
            <h2>Programar evento</h2>
            <form action={createEventAction} className="entry-form">
              <input type="hidden" name="organizationId" value={membership.organization.id} />
              <label>
                Título
                <input name="title" required minLength={3} />
              </label>
              <label>
                Descripción
                <textarea name="description" rows={3} />
              </label>
              <label>
                Inicio
                <input name="startsAt" type="datetime-local" required />
              </label>
              <label>
                Fin
                <input name="endsAt" type="datetime-local" required />
              </label>
              <label>
                Ubicación
                <input name="location" />
              </label>
              <label>
                Participante
                <select name="assignee" required>
                  {(people ?? []).map((person: { user_id: string; full_name: string }) => (
                    <option key={person.user_id} value={person.user_id}>
                      {person.full_name}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">Programar evento</button>
            </form>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
