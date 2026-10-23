"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  tasks,
  events,
  notifications,
  requests,
}: {
  tasks: EmployeeTask[];
  events: EmployeeEvent[];
  notifications: EmployeeNotification[];
  requests: ApprovedRequest[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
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
  return (
    <div className="work-grid">
      {message ? (
        <p className="work-message" role="status">
          {message}
        </p>
      ) : null}
      <section className="work-card work-wide">
        <h2>Mis tareas</h2>
        {tasks.length ? (
          tasks.map((task) => (
            <article className="work-item" key={task.id}>
              <div>
                <strong>{task.title}</strong>
                <p>{task.description || "Sin descripción"}</p>
                <small>
                  Vence: {date(task.due_at)} · Avance {task.progress}%
                </small>
              </div>
              <div className="work-actions">
                <span>{task.status}</span>
                {task.status === "pending" ? (
                  <button disabled={pending} onClick={() => update(task, "in_progress")}>
                    Iniciar
                  </button>
                ) : null}
                {task.status === "in_progress" ? (
                  <>
                    <button disabled={pending} onClick={() => update(task, "blocked")}>
                      Bloquear
                    </button>
                    <button disabled={pending} onClick={() => update(task, "completed")}>
                      Completar
                    </button>
                  </>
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
          <p>No tienes tareas asignadas.</p>
        )}
      </section>
      <section className="work-card">
        <h2>Calendario</h2>
        {events.length ? (
          events.map((event) => (
            <article className="work-item" key={event.id}>
              <div>
                <strong>{event.title}</strong>
                <p>{date(event.starts_at)}</p>
                <small>{event.location || "Sin ubicación"}</small>
              </div>
            </article>
          ))
        ) : (
          <p>No tienes eventos próximos.</p>
        )}
      </section>
      <section className="work-card">
        <h2>Notificaciones</h2>
        {notifications.length ? (
          notifications.map((item) => (
            <article className={`work-item ${item.read_at ? "" : "unread"}`} key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
                {item.href ? <Link href={item.href}>Abrir</Link> : null}
              </div>
              {!item.read_at ? (
                <button disabled={pending} onClick={() => read(item.id)}>
                  Marcar leída
                </button>
              ) : null}
            </article>
          ))
        ) : (
          <p>No tienes notificaciones.</p>
        )}
      </section>
      <section className="work-card work-wide">
        <h2>Solicitudes aprobadas</h2>
        {requests.length ? (
          requests.map((request) => (
            <article className="work-item" key={request.id}>
              <div>
                <strong>
                  {request.code || "Solicitud"} · {request.title}
                </strong>
                <p>Estado: {request.status}</p>
              </div>
              <Link href={`/workspace/requests?id=${request.id}`}>Ver detalle</Link>
            </article>
          ))
        ) : (
          <p>Todavía no tienes solicitudes aprobadas o activas.</p>
        )}
      </section>
    </div>
  );
}
