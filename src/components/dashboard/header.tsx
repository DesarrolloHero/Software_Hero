"use client";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import type { DashboardData } from "@/lib/dashboard/model";
import { unreadNotifications } from "@/lib/dashboard/aggregate";
import { dashboardDate, personalGreeting } from "@/lib/dashboard/time";
import { roleLabels } from "@/lib/auth/roles";
import { Dialog, Icon } from "@/components/workspace/ui";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MissingInformation, RetryBlock } from "./states";

export function PersonalHeader({ data }: { data: DashboardData }) {
  const [now, setNow] = useState(data.context.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toISOString()), 60000);
    return () => clearInterval(timer);
  }, []);
  const firstName = data.context.user.displayName.trim().split(/\s+/)[0];
  const employee = data.employee.status === "ready" ? data.employee.data : null;
  return (
    <header className="dashboard-personal-header">
      <div>
        <p className="section-kicker">MI PANEL · MI TRABAJO</p>
        <h1>
          {personalGreeting(now)}
          {firstName ? `, ${firstName}` : ""}
          <span className="heading-dot">.</span>
        </h1>
        <p className="dashboard-intro">¿Qué necesitas saber o hacer hoy?</p>
        <div className="dashboard-identity">
          {employee?.jobTitle ? (
            <span>{employee.jobTitle}</span>
          ) : (
            <MissingInformation>Cargo y vínculo de tu cuenta con el empleado.</MissingInformation>
          )}
          {employee?.department ? (
            <span>{employee.department}</span>
          ) : (
            <MissingInformation>Área oficial de Agencia Hero.</MissingInformation>
          )}
        </div>
        {data.employee.status === "error" ? <RetryBlock message={data.employee.message} /> : null}
      </div>
      <div className="dashboard-date">
        <Icon name="calendar" />
        <time dateTime={now}>{dashboardDate(now)}</time>
        <small>Hora de Colombia</small>
      </div>
      <div className="dashboard-user-meta">
        <span>{data.context.user.displayName}</span>
        <small>{roleLabels[data.context.role]}</small>
      </div>
    </header>
  );
}

export function DashboardHeaderActions({ data }: { data: DashboardData }) {
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: KeyboardEvent | PointerEvent) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event instanceof PointerEvent && controls.current?.contains(event.target as Node)) return;
      controls.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((element) => {
        element.open = false;
        if (event instanceof KeyboardEvent) element.querySelector("summary")?.focus();
      });
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, []);
  const [dialog, setDialog] = useState<"profile" | "search" | null>(null);
  const unread = unreadNotifications(data.feeds.notifications);
  const initials = data.context.user.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase("es");
  const employee = data.employee.status === "ready" ? data.employee.data : null;
  const createActions = data.actions.filter((action) => action.create);
  return (
    <div className="dashboard-header-actions" ref={controls}>
      <ThemeToggle />
      <button
        className="button-secondary dashboard-search-trigger"
        type="button"
        aria-label="Buscar en HERO CONTROL"
        onClick={() => setDialog("search")}
      >
        <Icon name="search" size={17} />
        <span>Buscar</span>
      </button>
      <details className="dashboard-popover">
        <summary className="button-secondary">+ Crear</summary>
        <div className="dashboard-popover-content">
          {createActions.length ? (
            createActions.map((action) => (
              <a key={action.id} href={action.href}>
                {action.label}
              </a>
            ))
          ) : (
            <>
              <strong>Integración pendiente</strong>
              <p>Las acciones de creación aún no están disponibles en Mi panel.</p>
              <MissingInformation>
                Acciones autorizadas para tu cuenta y sus formularios de destino.
              </MissingInformation>
            </>
          )}
        </div>
      </details>
      <a
        className="notification-link"
        href="#dashboard-notifications"
        aria-label={unread ? `Notificaciones, ${unread} sin leer` : "Notificaciones"}
      >
        <Icon name="bell" />
        {unread ? <span className="dashboard-notification-count">{unread}</span> : null}
      </a>
      <details className="dashboard-popover">
        <summary className="topbar-avatar" aria-label="Abrir menú personal">
          {initials || <Icon name="users" size={18} />}
        </summary>
        <div className="dashboard-popover-content">
          <strong>{data.context.user.displayName}</strong>
          <button type="button" className="text-button" onClick={() => setDialog("profile")}>
            Mi perfil
          </button>
          <form action={logout}>
            <button type="submit" className="text-button">
              Cerrar sesión
            </button>
          </form>
        </div>
      </details>
      {dialog === "search" ? (
        <Dialog title="Buscar en HERO CONTROL" close={() => setDialog(null)}>
          <label className="field">
            <span>Búsqueda global</span>
            <input
              type="search"
              disabled
              placeholder="Personas, proyectos, solicitudes…"
              aria-describedby="dashboard-search-status"
            />
          </label>
          <p id="dashboard-search-status">
            Integración pendiente. Todavía no hay una búsqueda global conectada.
          </p>
          <MissingInformation>
            Fuentes autorizadas, alcance de búsqueda y destinos disponibles.
          </MissingInformation>
        </Dialog>
      ) : null}
      {dialog === "profile" ? (
        <Dialog title="Mi perfil" close={() => setDialog(null)}>
          <dl className="detail-grid">
            <div>
              <dt>Nombre de la cuenta</dt>
              <dd>{data.context.user.displayName}</dd>
            </div>
            <div>
              <dt>Correo de acceso</dt>
              <dd>{data.context.user.email}</dd>
            </div>
            <div>
              <dt>Organización</dt>
              <dd>{data.context.organization.name}</dd>
            </div>
            <div>
              <dt>Rol del sistema</dt>
              <dd>{roleLabels[data.context.role]}</dd>
            </div>
            {employee ? (
              <>
                <div>
                  <dt>Nombre en el directorio</dt>
                  <dd>{employee.fullName}</dd>
                </div>
                <div>
                  <dt>Cargo registrado</dt>
                  <dd>{employee.jobTitle}</dd>
                </div>
              </>
            ) : null}
          </dl>
          {employee ? (
            <p className="subtle">
              Información laboral encontrada por coincidencia de correo en esta organización. No
              modifica tus permisos.
            </p>
          ) : (
            <MissingInformation>Asociación de tu cuenta con un empleado activo.</MissingInformation>
          )}
          <MissingInformation>
            Área oficial y fotografía corporativa, si corresponde.
          </MissingInformation>
        </Dialog>
      ) : null}
    </div>
  );
}
