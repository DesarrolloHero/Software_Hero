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
import { MissingInformation, RetryBlock } from "./states";
import {
  AgendaList,
  ApprovalList,
  DonutCard,
  LineChartCard,
  MetricCard,
  RequestsTable,
} from "./widgets";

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
  const count = (term: string) => {
    if (feeds.summary.status !== "ready") return null;
    return (
      feeds.summary.data.find((item) => item.title.toLocaleLowerCase().includes(term))?.count ?? 0
    );
  };
  return (
    <WorkspaceShell
      module="dashboard"
      name={context.user.displayName}
      roleLabel={roleLabels[context.role]}
      organizationName={context.organization.name}
      permissions={context.permissions}
      headerActions={<DashboardHeaderActions data={data} />}
      compactSidebar
    >
      <div className="hero-dashboard dashboard-glass-frame">
        {context.demo ? (
          <p className="environment-notice">
            <strong>DEMO DATA · Sesión de demostración.</strong> Mi panel no carga registros
            empresariales ficticios.
          </p>
        ) : null}
        <PersonalHeader data={data} />
        {feeds.attention.status !== "ready" || feeds.attention.data.length ? (
          <section
            className="dashboard-card dashboard-attention-card"
            aria-labelledby="dashboard-attention-title"
          >
            <div className="dashboard-card-heading">
              <div>
                <p className="dashboard-kicker">PRIORIDAD</p>
                <h2 id="dashboard-attention-title">Requiere tu atención</h2>
              </div>
            </div>
            {feeds.attention.status === "error" ? (
              <RetryBlock message={feeds.attention.message} />
            ) : feeds.attention.status === "unavailable" ? (
              <MissingInformation>{feeds.attention.reason}</MissingInformation>
            ) : feeds.attention.status === "forbidden" ? (
              <p className="dashboard-widget-empty">
                Esta información no está disponible para tu cuenta.
              </p>
            ) : feeds.attention.data.length ? (
              <ul className="dashboard-attention-list">
                {feeds.attention.data.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <strong>{item.title}</strong>
                    {item.description ? <span>{item.description}</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dashboard-widget-empty">Todo al día.</p>
            )}
          </section>
        ) : null}
        <div className="dashboard-metrics" aria-label="Indicadores de solicitudes">
          <MetricCard
            label="Solicitudes enviadas"
            value={count("solicitudes enviadas")}
            icon="inbox"
            tone="blue"
            href="/workspace/requests"
          />
          <MetricCard
            label="En proceso"
            value={count("en proceso")}
            icon="clock"
            tone="teal"
            href="/workspace/requests?status=in_progress"
          />
          <MetricCard
            label="Debo responder"
            value={count("debo responder")}
            icon="message"
            tone="orange"
            href="/workspace/requests?status=needs_info"
          />
          <MetricCard
            label="Fechas vencidas"
            value={count("vencidas")}
            icon="calendar"
            tone="red"
            href="/workspace/requests?overdue=yes"
          />
        </div>
        <div className="dashboard-main-grid">
          <div className="dashboard-main-column">
            <div className="dashboard-two-up">
              <LineChartCard feed={feeds.requests} />
              <AgendaList feed={feeds.upcoming} />
            </div>
            <RequestsTable feed={feeds.requests} />
          </div>
          <div className="dashboard-side-column">
            <ApprovalList feed={feeds.approvals} />
            <DonutCard feed={feeds.requests} />
          </div>
        </div>
        <section
          className="dashboard-card dashboard-quick-card"
          aria-labelledby="dashboard-actions-title"
        >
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
        <div className="sr-only" aria-label="Estado de fuentes adicionales">
          {(["projects", "notifications", "approvals", "technology", "overview"] as FeedKey[]).map(
            (key) => {
              const feed = feeds[key];
              if (feed.status === "error") return <span key={key}>{feed.message} Reintentar</span>;
              if (feed.status === "ready" && feed.data.length === 0)
                return <span key={key}>{feedCopy[key].empty}</span>;
              if (feed.status === "unavailable")
                return <span key={key}>Integración pendiente: {feedCopy[key].missing}</span>;
              if (feed.status === "ready" && key === "approvals")
                return <span key={key}>Pendiente de tu aprobación</span>;
              if (feed.status === "ready" && key === "technology")
                return <span key={key}>Estado tecnológico</span>;
              if (feed.status === "ready" && key === "overview")
                return <span key={key}>Resumen HERO</span>;
              return null;
            },
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
