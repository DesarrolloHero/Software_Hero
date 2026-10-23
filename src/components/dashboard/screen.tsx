"use client";
import { useState } from "react";
import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { Badge, Icon } from "@/components/workspace/ui";
import { roleLabels } from "@/lib/auth/roles";
import {
  feedCopy,
  type DashboardData,
  type DashboardFeed,
  type DashboardItem,
  type FeedKey,
} from "@/lib/dashboard/model";
import { dashboardDate, pendingAge, upcomingGroup } from "@/lib/dashboard/time";
import { DashboardHeaderActions, PersonalHeader } from "./header";
import { MissingInformation, RetryBlock, WidgetBoundary } from "./states";

function Item({ item, feedKey, now }: { item: DashboardItem; feedKey: FeedKey; now: string }) {
  const cta =
    item.cta ??
    (
      {
        attention: "Revisar",
        projects: "Abrir proyecto",
        requests: "Consultar solicitud",
        approvals: "Revisar",
        incidents: "Ver incidencia",
        alerts: "Ver alerta",
        notifications: "Abrir origen",
        upcoming: "Consultar fecha",
      } as Partial<Record<FeedKey, string>>
    )[feedKey] ??
    "Consultar detalle";
  return (
    <li className="dashboard-item">
      <div className="dashboard-item-top">
        {item.kind ? <span className="section-kicker">{item.kind}</span> : null}
        {item.priority ? <Badge value={item.priority} /> : null}
        {item.state ? <span className="pill">{item.state}</span> : null}
        {feedKey === "notifications" && item.read === false ? (
          <span className="pill">Sin leer</span>
        ) : null}
      </div>
      {feedKey === "upcoming" && item.dueAt ? (
        <p className="dashboard-day">{upcomingGroup(item.dueAt, now)}</p>
      ) : null}
      <h3>{item.title}</h3>
      {feedKey === "requests" ? <small>Referencia: {item.id}</small> : null}
      {item.description ? <p>{item.description}</p> : null}
      {item.entity ? <p className="subtle">{item.entity}</p> : null}
      {item.userFunction ? <p>Tu función: {item.userFunction}</p> : null}
      {item.responsible ? <p className="subtle">Responsable: {item.responsible}</p> : null}
      {item.actor ? <p className="subtle">{item.actor}</p> : null}
      {item.dueAt ? (
        <p className="subtle">
          {Date.parse(item.dueAt) < Date.parse(now) ? "Fecha vencida" : "Fecha límite"}:{" "}
          <time dateTime={item.dueAt}>{dashboardDate(item.dueAt, true)}</time>
        </p>
      ) : null}
      {item.pendingSince ? <p className="subtle">{pendingAge(item.pendingSince, now)}</p> : null}
      {item.occurredAt ? (
        <time className="subtle" dateTime={item.occurredAt}>
          {dashboardDate(item.occurredAt, true)}
        </time>
      ) : null}
      {item.href ? (
        <Link className="text-link" href={item.href}>
          {cta} <Icon name="arrow" size={16} />
        </Link>
      ) : null}
    </li>
  );
}

export function DashboardSection({
  feedKey,
  feed,
  now,
}: {
  feedKey: FeedKey;
  feed: DashboardFeed;
  now: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const copy = feedCopy[feedKey];
  return (
    <section
      className={`surface dashboard-section dashboard-${feedKey}`}
      id={`dashboard-${feedKey}`}
      aria-labelledby={`dashboard-${feedKey}-title`}
    >
      <div className="surface-heading">
        <h2 id={`dashboard-${feedKey}-title`}>{copy.title}</h2>
        {feed.status === "unavailable" ? (
          <span className="dashboard-source-label">Integración pendiente</span>
        ) : null}
      </div>
      {feed.status === "error" ? (
        <RetryBlock message={feed.message} />
      ) : feed.status === "forbidden" ? (
        <div className="dashboard-state">
          <p>Esta información no está disponible para tu cuenta.</p>
        </div>
      ) : feed.status === "unavailable" ? (
        <div className="dashboard-state">
          <p>La fuente de este bloque aún no está conectada.</p>
          <MissingInformation>{feed.reason}</MissingInformation>
        </div>
      ) : feed.data.length === 0 ? (
        <div className="dashboard-state dashboard-empty">
          <Icon name="check" />
          <p>{copy.empty}</p>
        </div>
      ) : (
        <>
          {feedKey === "summary" ? (
            <div className="dashboard-summary-grid">
              {feed.data.slice(0, 4).map((item) => (
                <Link key={item.id} href={item.href!} className="dashboard-summary-card">
                  <span>{item.title}</span>
                  <strong>{item.count}</strong>
                  <span className="text-link">Consultar pendientes →</span>
                </Link>
              ))}
            </div>
          ) : (
            <ul className="dashboard-items">
              {feed.data.slice(0, expanded ? undefined : 5).map((item) => (
                <Item key={item.id} item={item} feedKey={feedKey} now={now} />
              ))}
            </ul>
          )}
          {feedKey !== "summary" && feedKey !== "attention" && feed.data.length > 5 ? (
            <button
              className="text-button"
              type="button"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
            >
              {expanded ? "Mostrar menos" : "Mostrar más en Mi panel"}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

export function DashboardScreen({ data }: { data: DashboardData }) {
  const { context, feeds } = data;
  const section = (key: FeedKey) => (
    <WidgetBoundary key={`${context.scopeKey}:${key}`} title={feedCopy[key].title}>
      <DashboardSection feedKey={key} feed={feeds[key]} now={context.now} />
    </WidgetBoundary>
  );
  const relevant = (key: FeedKey) =>
    feeds[key].status === "error" || (feeds[key].status === "ready" && feeds[key].data.length > 0);
  return (
    <WorkspaceShell
      module="dashboard"
      name={context.user.displayName}
      roleLabel={roleLabels[context.role]}
      organizationName={context.organization.name}
      permissions={context.permissions}
      headerActions={<DashboardHeaderActions data={data} />}
    >
      <div className="hero-dashboard">
        {context.demo ? (
          <p className="environment-notice">
            <strong>DEMO DATA · Sesión de demostración.</strong> Mi panel no carga registros
            empresariales ficticios.
          </p>
        ) : null}
        <PersonalHeader data={data} />
        {section("attention")}
        {feeds.summary.status === "ready" || feeds.summary.status === "error" ? (
          section("summary")
        ) : (
          <section className="surface dashboard-section" aria-label="Resumen personal">
            <h2>Resumen personal</h2>
            <div className="dashboard-summary-grid">
              {[
                "Mis proyectos",
                "Mis solicitudes",
                "Próximas fechas",
                context.capabilities.approve
                  ? "Mis aprobaciones"
                  : context.capabilities.technical
                    ? "Mis alertas técnicas"
                    : "Mis pendientes",
              ].map((title) => (
                <div className="dashboard-summary-card" key={title}>
                  <span>{title}</span>
                  <span className="dashboard-source-label">Integración pendiente</span>
                </div>
              ))}
            </div>
            <MissingInformation>{feedCopy.summary.missing}</MissingInformation>
          </section>
        )}
        <div className="dashboard-grid">
          {section("projects")}
          {section("upcoming")}
        </div>
        <div
          className={`dashboard-grid ${!context.capabilities.approve || !relevant("approvals") ? "dashboard-single" : ""}`}
        >
          {section("requests")}
          {context.capabilities.approve && relevant("approvals") ? section("approvals") : null}
        </div>
        {relevant("incidents") || relevant("alerts") ? (
          <div className="dashboard-grid">
            {relevant("incidents") ? section("incidents") : null}
            {context.capabilities.technical && relevant("alerts") ? section("alerts") : null}
          </div>
        ) : null}
        <div className="dashboard-grid">
          {section("notifications")}
          {section("activity")}
        </div>
        <section className="surface dashboard-section" aria-labelledby="dashboard-actions-title">
          <h2 id="dashboard-actions-title">Acciones rápidas</h2>
          <div className="dashboard-quick-actions">
            {data.actions.map((action) => (
              <Link className="button-secondary" href={action.href} key={action.id}>
                <Icon name={action.icon} size={18} />
                {action.label}
              </Link>
            ))}
          </div>
        </section>
        {context.capabilities.globalOverview ? section("overview") : null}
        {context.capabilities.technical ? section("technology") : null}
      </div>
    </WorkspaceShell>
  );
}
