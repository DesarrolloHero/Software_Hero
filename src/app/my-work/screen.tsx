"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { TeamCalendar, type TeamCalendarItem } from "@/components/work/team-calendar";
import type {
  ApprovedRequest,
  EmployeeEvent,
  EmployeeNotification,
  EmployeeTask,
} from "@/server/work/data";
import { markNotificationReadAction, updateOwnTaskAction } from "./actions";

const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-CO", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "America/Bogota",
      }).format(new Date(value))
    : "Sin fecha";
export function MyWorkScreen({
  userName,
  tasks,
  events,
  notifications,
  requests,
}: {
  userName: string;
  tasks: EmployeeTask[];
  events: EmployeeEvent[];
  notifications: EmployeeNotification[];
  requests: ApprovedRequest[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const calendarItems: TeamCalendarItem[] = [
    ...tasks
      .filter((task) => task.due_at ?? task.starts_at)
      .map((task) => ({
        id: task.id,
        kind: "task" as const,
        title: task.title,
        startsAt: task.due_at ?? task.starts_at!,
        assignees: ["Tú"],
        status: task.status,
        priority: task.priority,
      })),
    ...events.map((event) => ({
      id: event.id,
      kind: "event" as const,
      title: event.title,
      startsAt: event.starts_at,
      endsAt: event.ends_at,
      assignees: ["Tú"],
      status: event.status,
    })),
  ];
  function update(task: EmployeeTask, status: "pending" | "in_progress" | "blocked" | "completed") {
    startTransition(
      () =>
        void updateOwnTaskAction({
          taskId: task.id,
          status,
          progress: status === "completed" ? 100 : task.progress,
        }).then((result) => {
          setMessage(result.ok ? "Tarea actualizada." : result.error);
          if (result.ok) router.refresh();
        }),
    );
  }
  function read(id: string) {
    startTransition(
      () => void markNotificationReadAction({ notificationId: id }).then(() => router.refresh()),
    );
  }
  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <div className="work-grid">
      {message ? (
        <p className="work-message" role="status">
          {message}
        </p>
      ) : null}
      <TeamCalendar
        items={calendarItems}
        title="Mi calendario"
        description="Consulta tus tareas, vencimientos y eventos asignados."
        sidebarContent={
          <>
            <section className="work-calendar-side-card work-calendar-user-card">
              <span className="work-calendar-user-avatar" aria-hidden="true">
                {initials || "U"}
              </span>
              <div>
                <strong>{userName}</strong>
                <small>Tu espacio de trabajo</small>
              </div>
            </section>
            <section className="work-calendar-side-card work-calendar-side-module">
              <div className="work-calendar-side-title">
                <p className="eyebrow">MIS TAREAS</p>
                <strong>{tasks.length}</strong>
              </div>
              {tasks.length ? (
                tasks.map((task) => (
                  <article className="work-calendar-task" key={task.id}>
                    <div>
                      <strong>{task.title}</strong>
                      <small>
                        {task.due_at ? `Vence ${date(task.due_at)}` : "Sin fecha"} · {task.progress}
                        %
                      </small>
                    </div>
                    <div className="work-actions">
                      {task.status === "pending" ? (
                        <button disabled={pending} onClick={() => update(task, "in_progress")}>
                          Iniciar
                        </button>
                      ) : null}
                      {task.status === "in_progress" ? (
                        <button disabled={pending} onClick={() => update(task, "completed")}>
                          Completar
                        </button>
                      ) : null}
                      {task.status === "blocked" ? (
                        <button disabled={pending} onClick={() => update(task, "in_progress")}>
                          Reanudar
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))
              ) : (
                <p className="work-calendar-empty">No tienes tareas asignadas.</p>
              )}
            </section>
            <section className="work-calendar-side-card work-calendar-side-module">
              <div className="work-calendar-side-title">
                <p className="eyebrow">NOTIFICACIONES</p>
                <strong>{notifications.filter((item) => !item.read_at).length}</strong>
              </div>
              {notifications.length ? (
                notifications.slice(0, 3).map((item) => (
                  <article
                    className={`work-calendar-notification ${item.read_at ? "" : "unread"}`}
                    key={item.id}
                  >
                    <div>
                      <strong>{item.title}</strong>
                      <small>{item.body || "Nueva actualización"}</small>
                    </div>
                    {!item.read_at ? (
                      <button disabled={pending} onClick={() => read(item.id)}>
                        Leer
                      </button>
                    ) : (
                      <span>Leída</span>
                    )}
                  </article>
                ))
              ) : (
                <p className="work-calendar-empty">No tienes notificaciones.</p>
              )}
              <Link href="/notifications" className="work-calendar-side-link">
                Ver todas
              </Link>
            </section>
            <section className="work-calendar-side-card work-calendar-side-module">
              <div className="work-calendar-side-title">
                <p className="eyebrow">SOLICITUDES APROBADAS</p>
                <strong>{requests.length}</strong>
              </div>
              {requests.length ? (
                requests.slice(0, 3).map((request) => (
                  <Link
                    className="work-calendar-request"
                    href={`/workspace/requests?id=${request.id}`}
                    key={request.id}
                  >
                    <strong>{request.code || "Solicitud"}</strong>
                    <span>{request.title}</span>
                    <small>{request.status}</small>
                  </Link>
                ))
              ) : (
                <p className="work-calendar-empty">No tienes solicitudes aprobadas.</p>
              )}
              <Link href="/workspace/requests" className="work-calendar-side-link">
                Ver solicitudes
              </Link>
            </section>
          </>
        }
      />
    </div>
  );
}
