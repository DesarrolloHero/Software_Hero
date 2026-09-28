"use client";

import Link from "next/link";
import { useState } from "react";
import {
  href,
  labels,
  safeUrl,
  ticketTransitions,
  type Database,
  type Resource,
  type Ticket,
  type WorkspaceData,
  resourceSchema,
  databaseSchema,
  resourceModule,
} from "@/lib/workspace/model";
import { Badge, date, Field } from "./ui";

export function ResourceDetail({
  resource,
  data,
  report,
  request,
  save,
  failure,
}: {
  resource: Resource | Database;
  data: WorkspaceData;
  report?: () => void;
  request?: () => void;
  save?: (resource: Resource | Database) => boolean;
  failure?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const database = "type" in resource;
  const related =
    data.resources.find((r) => r.id === resource.relatedId) ??
    data.databases.find((r) => r.id === resource.relatedId);
  const url = safeUrl(resource.url);
  if (editing && save)
    return (
      <form
        className="entry-form"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const get = (name: string) => String(fields.get(name) ?? "").trim();
          if (get("url") && !safeUrl(get("url"))) {
            setError("Usa una URL http o https sin credenciales.");
            return;
          }
          const updated = {
            ...resource,
            ...("type" in resource && resource.type === "internal"
              ? { businessUnit: get("businessUnit") }
              : {}),
            name: get("name"),
            owner: get("owner"),
            provider: get("provider"),
            description: get("description"),
            url: get("url"),
            renewalAt: get("renewal") ? `${get("renewal")}T12:00:00Z` : null,
          };
          const parsed =
            "type" in resource
              ? databaseSchema.safeParse(updated)
              : resourceSchema.safeParse(updated);
          if (!parsed.success) {
            setError("Completa el nombre y el responsable del recurso.");
            return;
          }
          if (save(parsed.data)) {
            setEditing(false);
            setError("");
          }
        }}
      >
        <p className="form-notice">
          Editas información de demostración. Esto no modifica el recurso ni comprueba su estado
          real.
        </p>
        <Field label="Nombre *">
          <input name="name" defaultValue={resource.name} required maxLength={120} autoFocus />
        </Field>
        {"type" in resource && resource.type === "internal" ? (
          <Field label="Empresa *">
            <select name="businessUnit" defaultValue={resource.businessUnit} required>
              <option value="hero">Hero</option>
              <option value="nimbo">Nimbo Producciones</option>
            </select>
          </Field>
        ) : null}
        <Field label="Responsable *">
          <input name="owner" defaultValue={resource.owner} required maxLength={120} />
        </Field>
        <Field label="Proveedor">
          <input name="provider" defaultValue={resource.provider} maxLength={120} />
        </Field>
        <Field label="Descripción">
          <textarea
            name="description"
            defaultValue={resource.description}
            maxLength={3000}
            rows={3}
          />
        </Field>
        <Field label="URL sin credenciales">
          <input name="url" type="url" defaultValue={resource.url} maxLength={2000} />
        </Field>
        <Field label="Próxima renovación">
          <input name="renewal" type="date" defaultValue={resource.renewalAt?.slice(0, 10) ?? ""} />
        </Field>
        {error || failure ? (
          <p className="form-error" role="alert">
            {error || failure}
          </p>
        ) : null}
        <div className="form-actions">
          <button type="button" className="button-secondary" onClick={() => setEditing(false)}>
            Cancelar edición
          </button>
          <button type="submit">Guardar cambios demo</button>
        </div>
      </form>
    );
  return (
    <div className="resource-detail">
      <div className="badge-row">
        <Badge value={resource.status} />
        <Badge value={resource.environment} />
        {database ? <Badge value={resource.classification} /> : null}
      </div>
      <p>{resource.description || "Sin descripción registrada."}</p>
      <dl className="detail-grid">
        <div>
          <dt>Responsable</dt>
          <dd>{resource.owner}</dd>
        </div>
        <div>
          <dt>Proveedor</dt>
          <dd>{resource.provider || "Sin registrar"}</dd>
        </div>
        <div>
          <dt>Última verificación</dt>
          <dd>{date(resource.checkedAt)}</dd>
        </div>
        <div>
          <dt>Renovación</dt>
          <dd>{date(resource.renewalAt)}</dd>
        </div>
      </dl>
      {database ? (
        <>
          <h3>{resource.type === "internal" ? "Administración interna" : "Fuente externa"}</h3>
          <dl className="detail-grid">
            {resource.type === "internal" ? (
              <>
                <div>
                  <dt>Empresa</dt>
                  <dd>{resource.businessUnit === "nimbo" ? "Nimbo Producciones" : "Hero"}</dd>
                </div>
                <div>
                  <dt>Motor</dt>
                  <dd>{resource.engine}</dd>
                </div>
                <div>
                  <dt>Estado del respaldo</dt>
                  <dd>
                    <Badge value={resource.backupStatus} />
                  </dd>
                </div>
                <div>
                  <dt>Restauración verificada</dt>
                  <dd>{date(resource.restoredAt)}</dd>
                </div>
              </>
            ) : (
              <>
                <div>
                  <dt>Organización propietaria</dt>
                  <dd>{resource.organization}</dd>
                </div>
                <div>
                  <dt>Acceso declarado</dt>
                  <dd>{labels[resource.access]}</dd>
                </div>
                <div>
                  <dt>Dirección de datos</dt>
                  <dd>{labels[resource.direction]}</dd>
                </div>
                <div>
                  <dt>Última sincronización</dt>
                  <dd>{date(resource.lastSyncAt)}</dd>
                </div>
                <div>
                  <dt>Vencimiento de autorización</dt>
                  <dd>{date(resource.authorizationExpiresAt)}</dd>
                </div>
              </>
            )}
          </dl>
        </>
      ) : null}
      {Object.keys(resource.details).length ? (
        <dl className="detail-grid">
          {Object.entries(resource.details)
            .filter(
              ([key]) =>
                !(
                  "type" in resource &&
                  resource.type === "internal" &&
                  key === "Propietario institucional"
                ),
            )
            .map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{labels[value] ?? value}</dd>
              </div>
            ))}
        </dl>
      ) : null}
      {related ? (
        <p>
          Recurso relacionado: <strong>{related.name}</strong>
        </p>
      ) : null}
      <div className="form-actions">
        {save ? (
          <button className="button-secondary" onClick={() => setEditing(true)}>
            Editar información
          </button>
        ) : null}
        {url ? (
          <a className="button-secondary" href={url} target="_blank" rel="noopener noreferrer">
            Abrir sitio ↗
          </a>
        ) : null}
        {request ? (
          <button className="button-secondary" onClick={request}>
            Solicitar acceso
          </button>
        ) : null}
        {report ? <button onClick={report}>Reportar problema</button> : null}
      </div>
      {"kind" in resource && resource.kind === "application" ? (
        <>
          <h3>Infraestructura relacionada</h3>
          {[...data.resources, ...data.databases]
            .filter((r) => r.relatedId === resource.id)
            .map((r) => (
              <p key={r.id}>
                <Link
                  className="text-link"
                  href={`${href(resourceModule(r))}?id=${encodeURIComponent(r.id)}`}
                >
                  {r.name} →
                </Link>
              </p>
            ))}
          <p className="subtle">Solo se muestran relaciones registradas en esta demostración.</p>
        </>
      ) : null}
    </div>
  );
}

export function TicketDetail({
  ticket,
  data,
  manage,
  change,
  comment,
  assign,
}: {
  ticket: Ticket;
  data: WorkspaceData;
  manage: boolean;
  change: (status: Ticket["status"], reason: string) => void;
  comment: (body: string) => void;
  assign: () => void;
}) {
  const [reason, setReason] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const resource = [...data.resources, ...data.databases].find((r) => r.id === ticket.resourceId);
  const transitions = ticketTransitions(ticket, manage);
  return (
    <div className="ticket-detail">
      <div className="badge-row">
        <span className="record-id">{ticket.id}</span>
        <Badge value={ticket.status} />
        <Badge value={ticket.priority} />
      </div>
      <p className="preserve-lines">{ticket.description}</p>
      <dl className="detail-grid">
        <div>
          <dt>Recurso</dt>
          <dd>{resource?.name ?? "Consulta general"}</dd>
        </div>
        <div>
          <dt>Categoría / acceso</dt>
          <dd>{ticket.category}</dd>
        </div>
        <div>
          <dt>Responsable</dt>
          <dd>{ticket.assignee}</dd>
        </div>
        <div>
          <dt>Solicitante</dt>
          <dd>{ticket.reporter}</dd>
        </div>
        <div>
          <dt>Creada</dt>
          <dd>{date(ticket.createdAt)}</dd>
        </div>
        <div>
          <dt>Actualizada</dt>
          <dd>{date(ticket.updatedAt)}</dd>
        </div>
      </dl>
      {manage && ticket.type === "incident" && ticket.assignee === "Sin asignar" ? (
        <button className="button-secondary" onClick={assign}>
          Asignarme esta incidencia demo
        </button>
      ) : null}
      {transitions.length ? (
        <section className="decision-box">
          <h3>
            {ticket.type === "request" && manage ? "Decisión de prueba" : "Actualizar estado"}
          </h3>
          {ticket.type === "request" && manage ? (
            <p>Esta decisión no otorga permisos ni acceso a ningún sistema.</p>
          ) : null}
          <Field label="Motivo de la actualización *">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={2}
            />
          </Field>
          <div className="form-actions">
            {transitions.map((status) => (
              <button
                className="button-secondary"
                key={status}
                onClick={() => {
                  if (reason.trim().length < 5) {
                    setError("Escribe un motivo de al menos 5 caracteres.");
                    return;
                  }
                  change(status, reason.trim());
                  setReason("");
                  setError("");
                }}
              >
                {
                  (
                    {
                      in_progress: "Iniciar atención",
                      resolved: "Marcar resuelta",
                      closed: "Cerrar incidencia",
                      approved: "Aprobar demo",
                      rejected: "Rechazar",
                      cancelled: "Cancelar solicitud",
                      needs_info: "Pedir información",
                    } as Record<string, string>
                  )[status]
                }
              </button>
            ))}
          </div>
        </section>
      ) : null}
      <h3>Historial y comentarios</h3>
      <ol className="timeline">
        <li>
          <strong>Registro creado</strong>
          <span>
            {date(ticket.createdAt)} · {ticket.reporter}
          </span>
        </li>
        {ticket.comments.map((item) => (
          <li key={item.id}>
            <strong className="preserve-lines">{item.body}</strong>
            <span>
              {date(item.at)} · {item.actor}
            </span>
          </li>
        ))}
      </ol>
      {!["closed", "cancelled"].includes(ticket.status) ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim().length < 3) {
              setError("Escribe un comentario de al menos 3 caracteres.");
              return;
            }
            comment(body.trim());
            setBody("");
            setError("");
          }}
        >
          <Field label="Agregar comentario">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={500}
              rows={2}
              required
            />
          </Field>
          <button type="submit" className="button-secondary">
            Guardar comentario demo
          </button>
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
