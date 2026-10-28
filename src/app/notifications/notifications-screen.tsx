"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { EmployeeNotification } from "@/server/work/data";
import { markNotificationReadAction } from "@/app/my-work/actions";

const date = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(value));

export function NotificationsScreen({
  notifications,
  itemLabel = "notificación",
  itemLabelPlural = "notificaciones",
  emptyTitle = "Todo al día",
  emptyDescription = "Cuando te asignen una tarea, un evento o aprueben una solicitud, aparecerá aquí.",
}: {
  notifications: EmployeeNotification[];
  itemLabel?: string;
  itemLabelPlural?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = notifications.filter((item) => !item.read_at).length;
  function markRead(notificationId: string) {
    startTransition(
      () => void markNotificationReadAction({ notificationId }).then(() => router.refresh()),
    );
  }
  return (
    <section className="notifications-list" aria-label="Notificaciones recibidas">
      <div className="notifications-summary">
        <span>
          {notifications.length} {notifications.length === 1 ? itemLabel : itemLabelPlural}
        </span>
        <strong>{unread} sin leer</strong>
      </div>
      {notifications.length ? (
        notifications.map((item) => (
          <article
            className={`notification-card ${item.read_at ? "is-read" : "is-unread"}`}
            key={item.id}
          >
            <div className="notification-card-icon" aria-hidden="true">
              {item.read_at ? "✓" : "!"}
            </div>
            <div className="notification-card-body">
              <div className="notification-card-heading">
                <h2>{item.title}</h2>
                <time dateTime={item.created_at}>{date(item.created_at)}</time>
              </div>
              <p>{item.body}</p>
              <div className="notification-card-actions">
                {item.href ? <Link href={item.href}>Abrir detalle</Link> : null}
                {!item.read_at ? (
                  <button type="button" disabled={pending} onClick={() => markRead(item.id)}>
                    Marcar como leída
                  </button>
                ) : (
                  <span className="notification-read-label">Leída</span>
                )}
              </div>
            </div>
          </article>
        ))
      ) : (
        <div className="notifications-empty">
          <span aria-hidden="true">✓</span>
          <h2>{emptyTitle}</h2>
          <p>{emptyDescription}</p>
        </div>
      )}
    </section>
  );
}
