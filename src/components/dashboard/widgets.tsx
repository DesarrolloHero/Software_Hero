"use client";

import Link from "next/link";
import { Icon } from "@/components/workspace/ui";
import type { DashboardFeed, DashboardItem } from "@/lib/dashboard/model";

export function MetricCard({
  label,
  value,
  icon,
  tone = "blue",
  href,
}: {
  label: string;
  value: number | null;
  icon: string;
  tone?: "blue" | "orange" | "teal" | "red";
  href?: string;
}) {
  const content = (
    <>
      <span className={`dashboard-metric-icon is-${tone}`}>
        <Icon name={icon} size={18} />
      </span>
      <strong>{value === null ? "—" : value}</strong>
      <span>{label}</span>
      {value === null ? <small>Integración pendiente</small> : null}
    </>
  );
  return href ? (
    <Link className="dashboard-metric" href={href}>
      {content}
    </Link>
  ) : (
    <article className="dashboard-metric">{content}</article>
  );
}

function valuesForFeed(feed: DashboardFeed): DashboardItem[] {
  return feed.status === "ready" ? feed.data : [];
}

export function LineChartCard({ feed }: { feed: DashboardFeed }) {
  const rows = valuesForFeed(feed).slice(0, 7);
  const datedRows = rows.filter((row) => row.occurredAt);
  const newValues = datedRows.map(() => 1);
  const closedValues = datedRows.map((row) =>
    /cerrad|resolved|complet/i.test(row.state ?? "") ? 1 : 0,
  );
  const maximum = Math.max(...newValues, ...closedValues, 1);
  const toPoints = (values: number[]) =>
    values.map((value, index) => `${index * 48 + 8},${76 - (value / maximum) * 56}`).join(" ");
  const hasData = datedRows.length > 0;
  const points = toPoints(newValues);
  const closed = toPoints(closedValues);
  return (
    <section
      className="dashboard-card dashboard-chart-card"
      aria-labelledby="dashboard-chart-title"
    >
      <div className="dashboard-card-heading">
        <div>
          <p className="dashboard-kicker">ACTIVIDAD</p>
          <h2 id="dashboard-chart-title">Solicitudes</h2>
        </div>
        <select aria-label="Periodo de la gráfica" defaultValue="7">
          <option value="7">Últimos 7 días</option>
        </select>
      </div>
      {hasData ? (
        <div className="dashboard-line-chart-wrap">
          <svg
            className="dashboard-line-chart"
            viewBox="0 0 344 90"
            role="img"
            aria-label="Solicitudes nuevas y cerradas de los últimos siete días"
          >
            <path className="chart-grid" d="M0 20H344M0 45H344M0 70H344" />
            <polyline className="chart-line chart-line-new" points={points} />
            <polyline className="chart-line chart-line-closed" points={closed} />
            {datedRows.map((row, index) => (
              <circle
                key={row.id}
                cx={index * 48 + 8}
                cy={76 - (newValues[index] / maximum) * 56}
                r="3"
              >
                <title>{row.title}</title>
              </circle>
            ))}
          </svg>
          <div className="dashboard-chart-legend">
            <span>
              <i className="legend-new" />
              Nuevas
            </span>
            <span>
              <i className="legend-closed" />
              Cerradas
            </span>
          </div>
        </div>
      ) : (
        <EmptyCard
          text={
            feed.status === "unavailable"
              ? "La gráfica aún no tiene una fuente conectada."
              : "No hay solicitudes para mostrar."
          }
        />
      )}
    </section>
  );
}

export function AgendaList({ feed }: { feed: DashboardFeed }) {
  const rows = valuesForFeed(feed).slice(0, 4);
  return (
    <section className="dashboard-card dashboard-agenda" aria-labelledby="dashboard-agenda-title">
      <div className="dashboard-card-heading">
        <div>
          <p className="dashboard-kicker">CALENDARIO</p>
          <h2 id="dashboard-agenda-title">Agenda de hoy</h2>
        </div>
        <Link href="/my-work">Ver agenda</Link>
      </div>
      {rows.length ? (
        <ul>
          {rows.map((row, index) => (
            <li className={index === 0 ? "is-current" : ""} key={row.id}>
              <span className="dashboard-agenda-avatar">
                {(row.actor ?? row.title).charAt(0).toUpperCase()}
              </span>
              <div>
                <strong>{row.title}</strong>
                <small>{row.kind ?? "Evento"}</small>
              </div>
              <time>
                {row.dueAt
                  ? new Date(row.dueAt).toLocaleTimeString("es-CO", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Hoy"}
              </time>
              {index === 0 ? <b>En curso</b> : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyCard
          text={
            feed.status === "unavailable"
              ? "La agenda aún no está conectada."
              : "Todo al día, no tienes eventos para hoy."
          }
        />
      )}
    </section>
  );
}

export function ApprovalList({ feed }: { feed: DashboardFeed }) {
  const rows = valuesForFeed(feed).slice(0, 4);
  return (
    <section
      className="dashboard-card dashboard-approvals"
      aria-labelledby="dashboard-approvals-title"
    >
      <div className="dashboard-card-heading">
        <div>
          <p className="dashboard-kicker">DECISIONES</p>
          <h2 id="dashboard-approvals-title">Por aprobar</h2>
        </div>
        <Link href="/workspace/approvals">Ver todo</Link>
      </div>
      {rows.length ? (
        <ul>
          {rows.map((row) => (
            <li key={row.id}>
              <span className="dashboard-approval-avatar">{row.title.charAt(0)}</span>
              <div>
                <strong>{row.title}</strong>
                <small>{row.entity ?? row.kind ?? "Solicitud interna"}</small>
              </div>
              <span
                className={`dashboard-status status-${row.state?.toLowerCase().replaceAll(" ", "-") ?? "pending"}`}
              >
                {row.state ?? "Pendiente"}
              </span>
              {!row.state || /pendiente|open/i.test(row.state) ? (
                <span className="dashboard-approval-actions">
                  <button
                    type="button"
                    disabled
                    aria-label={`Aprobar ${row.title}`}
                    title="Aprobación pendiente de conexión"
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    disabled
                    aria-label={`Rechazar ${row.title}`}
                    title="Rechazo pendiente de conexión"
                  >
                    ×
                  </button>
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyCard
          text={
            feed.status === "unavailable"
              ? "Las aprobaciones aún no están conectadas."
              : "No tienes aprobaciones pendientes."
          }
        />
      )}
    </section>
  );
}

export function RequestsTable({ feed }: { feed: DashboardFeed }) {
  const rows = valuesForFeed(feed).slice(0, 5);
  const requestStatus = (state?: string) => {
    if (/aprob|approved/i.test(state ?? "")) {
      return { className: "status-approved", label: "Aprobada" };
    }
    if (/rechaz|reject|cancel/i.test(state ?? "")) {
      return { className: "status-rejected", label: "Rechazada" };
    }
    return { className: "status-progress", label: "En proceso" };
  };
  return (
    <section className="dashboard-card dashboard-recent" aria-labelledby="dashboard-recent-title">
      <div className="dashboard-card-heading">
        <div>
          <p className="dashboard-kicker">SEGUIMIENTO</p>
          <h2 id="dashboard-recent-title">Solicitudes recientes</h2>
        </div>
        <Link href="/workspace/requests">Ver todas</Link>
      </div>
      {rows.length ? (
        <div className="dashboard-table-wrap">
          <table>
            <caption className="sr-only">Solicitudes recientes</caption>
            <thead>
              <tr>
                <th>Solicitante</th>
                <th>ID</th>
                <th>Fecha</th>
                <th>Área</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.actor ?? "Tu equipo"}</td>
                  <td>{row.id}</td>
                  <td>
                    {row.occurredAt ? new Date(row.occurredAt).toLocaleDateString("es-CO") : "—"}
                  </td>
                  <td>{row.entity ?? "Operación"}</td>
                  <td>
                    {(() => {
                      const status = requestStatus(row.state);
                      return (
                        <span className={`dashboard-status ${status.className}`}>
                          {status.label}
                        </span>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyCard
          text={
            feed.status === "unavailable"
              ? "Las solicitudes aún no están conectadas."
              : "No tienes solicitudes recientes."
          }
        />
      )}
    </section>
  );
}

export function DonutCard({ feed }: { feed: DashboardFeed }) {
  const rows = valuesForFeed(feed);
  const approved = rows.filter((row) =>
    /aprob|approved|resolved|complet/i.test(row.state ?? ""),
  ).length;
  const rejected = rows.filter((row) => /rechaz|reject|cancel/i.test(row.state ?? "")).length;
  const progress = Math.max(rows.length - approved - rejected, 0);
  const total = approved + progress + rejected;
  const approvedPct = total ? Math.round((approved / total) * 100) : 0;
  const progressPct = total ? Math.round((progress / total) * 100) : 0;
  const rejectedPct = Math.max(100 - approvedPct - progressPct, 0);
  return (
    <section
      className="dashboard-card dashboard-donut-card"
      aria-labelledby="dashboard-donut-title"
    >
      <div className="dashboard-card-heading">
        <div>
          <p className="dashboard-kicker">DISTRIBUCIÓN</p>
          <h2 id="dashboard-donut-title">Por estado</h2>
        </div>
      </div>
      {total ? (
        <div className="dashboard-donut-layout">
          <div
            className="dashboard-donut"
            role="img"
            aria-label={`Distribución de ${total} solicitudes`}
            style={{
              background: `conic-gradient(var(--dash-approved) 0 ${approvedPct}%, var(--dash-blue) ${approvedPct}% ${approvedPct + progressPct}%, var(--dash-gray) ${approvedPct + progressPct}% 100%)`,
            }}
          >
            <strong>{total}</strong>
            <span>Total</span>
          </div>
          <ul>
            <li>
              <i className="donut-approved" />
              Aprobadas <b>{approvedPct}%</b>
            </li>
            <li>
              <i className="donut-progress" />
              En proceso <b>{progressPct}%</b>
            </li>
            <li>
              <i className="donut-rejected" />
              Rechazadas <b>{rejectedPct}%</b>
            </li>
          </ul>
        </div>
      ) : (
        <EmptyCard
          text={
            feed.status === "unavailable"
              ? "No hay fuente de estados conectada."
              : "Aún no hay estados para mostrar."
          }
        />
      )}
    </section>
  );
}

export function EmptyCard({ text }: { text: string }) {
  return <p className="dashboard-widget-empty">{text}</p>;
}
