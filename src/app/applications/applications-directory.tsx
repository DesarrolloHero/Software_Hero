"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Dialog, Icon } from "@/components/workspace/ui";
import { safeUrl } from "@/lib/workspace/model";
import {
  deleteApplicationAction,
  createApplicationAction,
  updateApplicationAction,
  type ApplicationActionResult,
} from "./actions";

export type ApplicationRecord = {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  application_type: "web" | "saas" | "mobile" | "internal_tool" | "other";
  url: string | null;
  status: "healthy" | "degraded" | "offline" | "maintenance" | "unknown";
  status_note: string;
  status_checked_at: string | null;
  environment: "development" | "staging" | "production" | "unknown";
  owner: string;
  repository_url: string | null;
  hosting_provider: string;
  server_name: string;
  domains: string[];
  database_refs: string[];
  integration_refs: string[];
  last_deployed_at: string | null;
  documentation_url: string | null;
  last_reviewed_at: string | null;
};

type FormValue = {
  id?: string;
  organizationId: string;
  name: string;
  description: string;
  applicationType: ApplicationRecord["application_type"];
  url: string;
  status: ApplicationRecord["status"];
  statusNote: string;
  environment: ApplicationRecord["environment"];
  owner: string;
  repositoryUrl: string;
  hostingProvider: string;
  serverName: string;
  domains: string[];
  databaseRefs: string[];
  integrationRefs: string[];
  lastDeployedAt: string;
  documentationUrl: string;
  lastReviewedAt: string;
};

const statuses = ["unknown", "healthy", "degraded", "offline", "maintenance"] as const;
const statusLabels: Record<(typeof statuses)[number], string> = {
  unknown: "Sin verificar",
  healthy: "Operativa (registrado)",
  degraded: "Requiere revisión",
  offline: "No disponible",
  maintenance: "En mantenimiento",
};
const typeLabels: Record<ApplicationRecord["application_type"], string> = {
  web: "Sitio web",
  saas: "Servicio en la nube",
  mobile: "Aplicación móvil",
  internal_tool: "Herramienta interna",
  other: "Otro",
};
const environmentLabels: Record<ApplicationRecord["environment"], string> = {
  development: "Desarrollo",
  staging: "Pruebas",
  production: "Producción",
  unknown: "Sin definir",
};
const suggestions = [
  {
    name: "Supabase",
    description: "Plataforma de base de datos y servicios backend usada por el equipo.",
    applicationType: "saas",
    url: "https://supabase.com/dashboard",
    documentationUrl: "https://supabase.com/docs",
    hostingProvider: "Supabase",
  },
  {
    name: "Hostinger",
    description: "Servicio de hosting y administración de sitios web.",
    applicationType: "saas",
    url: "https://hpanel.hostinger.com/",
    documentationUrl: "https://www.hostinger.com/tutorials",
    hostingProvider: "Hostinger",
  },
  {
    name: "Slack",
    description:
      "Herramienta de comunicación del equipo. La conexión con HERO Control no está configurada.",
    applicationType: "saas",
    url: "https://slack.com/signin",
    documentationUrl: "https://slack.com/help",
    hostingProvider: "Slack",
  },
] as const;

function blank(organizationId: string): FormValue {
  return {
    organizationId,
    name: "",
    description: "",
    applicationType: "other",
    url: "",
    status: "unknown",
    statusNote: "",
    environment: "unknown",
    owner: "Sin asignar",
    repositoryUrl: "",
    hostingProvider: "",
    serverName: "",
    domains: [],
    databaseRefs: [],
    integrationRefs: [],
    lastDeployedAt: "",
    documentationUrl: "",
    lastReviewedAt: "",
  };
}

function fromRecord(row: ApplicationRecord): FormValue {
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    description: row.description,
    applicationType: row.application_type,
    url: row.url ?? "",
    status: row.status,
    statusNote: row.status_note,
    environment: row.environment,
    owner: row.owner,
    repositoryUrl: row.repository_url ?? "",
    hostingProvider: row.hosting_provider,
    serverName: row.server_name,
    domains: row.domains,
    databaseRefs: row.database_refs,
    integrationRefs: row.integration_refs,
    lastDeployedAt: row.last_deployed_at ?? "",
    documentationUrl: row.documentation_url ?? "",
    lastReviewedAt: row.last_reviewed_at ?? "",
  };
}

const dateLabel = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "UTC" }).format(
        new Date(`${value.slice(0, 10)}T12:00:00Z`),
      )
    : "Sin registrar";

export function ApplicationsDirectory({
  organizationId,
  rows,
  canManage,
  canArchive,
}: {
  organizationId: string;
  rows: ApplicationRecord[];
  canManage: boolean;
  canArchive: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [form, setForm] = useState<FormValue | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const existingNames = new Set(rows.map((row) => row.name.toLocaleLowerCase("es")));
  const availableSuggestions = suggestions.filter(
    (item) => !existingNames.has(item.name.toLocaleLowerCase("es")),
  );
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return rows.filter((row) => {
      const searchable = [
        row.name,
        row.description,
        row.owner,
        row.hosting_provider,
        row.server_name,
        ...row.domains,
      ]
        .join(" ")
        .toLocaleLowerCase("es");
      return (
        (!term || searchable.includes(term)) &&
        (!status || row.status === status) &&
        (!type || row.application_type === type)
      );
    });
  }, [query, rows, status, type]);

  function save(formData: FormData, current: FormValue) {
    const get = (key: string) => String(formData.get(key) ?? "").trim();
    const splitLines = (key: string) =>
      get(key)
        .split(/[,\n]/)
        .map((value) => value.trim())
        .filter(Boolean);
    const payload = {
      organizationId: current.organizationId,
      ...(current.id ? { id: current.id } : {}),
      name: get("name"),
      description: get("description"),
      applicationType: get("applicationType"),
      url: get("url"),
      status: get("status"),
      statusNote: get("statusNote"),
      environment: get("environment"),
      owner: get("owner"),
      repositoryUrl: get("repositoryUrl"),
      hostingProvider: get("hostingProvider"),
      serverName: get("serverName"),
      domains: splitLines("domains"),
      databaseRefs: splitLines("databaseRefs"),
      integrationRefs: splitLines("integrationRefs"),
      lastDeployedAt: get("lastDeployedAt"),
      documentationUrl: get("documentationUrl"),
      lastReviewedAt: get("lastReviewedAt"),
    };
    startTransition(async () => {
      const result = current.id
        ? await updateApplicationAction({ ...payload, id: current.id })
        : await createApplicationAction(payload);
      finish(result);
    });
  }

  function finish(result: ApplicationActionResult) {
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setForm(null);
    setError("");
    router.refresh();
  }

  function createSuggestion(item: (typeof suggestions)[number]) {
    const payload = {
      ...blank(organizationId),
      name: item.name,
      description: item.description,
      applicationType: item.applicationType,
      url: item.url,
      documentationUrl: item.documentationUrl,
      hostingProvider: item.hostingProvider,
      status: "unknown",
      environment: "unknown",
      owner: "Sin asignar",
      repositoryUrl: "",
      serverName: "",
      statusNote: "Estado operativo sin verificar desde HERO Control.",
      domains: [] as string[],
      databaseRefs: [] as string[],
      integrationRefs: [] as string[],
      lastDeployedAt: "",
      lastReviewedAt: "",
    };
    startTransition(async () => finish(await createApplicationAction(payload)));
  }

  function remove(row: ApplicationRecord) {
    if (!window.confirm(`¿Eliminar ${row.name} del catálogo? Esta acción no se puede deshacer.`))
      return;
    startTransition(async () =>
      finish(await deleteApplicationAction({ id: row.id, organizationId })),
    );
  }

  return (
    <div className="applications-directory">
      <section className="applications-summary" aria-label="Resumen de aplicaciones">
        <div>
          <span>Aplicaciones registradas</span>
          <strong>{rows.length}</strong>
        </div>
        <div>
          <span>Sin verificación</span>
          <strong>{rows.filter((row) => row.status === "unknown").length}</strong>
        </div>
        <div>
          <span>Servicios en producción</span>
          <strong>{rows.filter((row) => row.environment === "production").length}</strong>
        </div>
      </section>

      <div className="applications-controls">
        <label className="search-field">
          <Icon name="search" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por aplicación, proveedor o dominio…"
            aria-label="Buscar aplicaciones"
          />
        </label>
        <select
          aria-label="Filtrar aplicaciones por estado"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">Todos los estados</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {statusLabels[value]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar aplicaciones por tipo"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">Todos los tipos</option>
          {Object.entries(typeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {canManage ? (
          <button
            type="button"
            onClick={() => {
              setError("");
              setForm(blank(organizationId));
            }}
          >
            <Icon name="plus" size={17} /> Registrar aplicación
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="applications-error" role="alert">
          {error}
        </p>
      ) : null}
      {pending ? (
        <p className="applications-progress" role="status">
          Guardando cambios…
        </p>
      ) : null}

      {canManage && availableSuggestions.length > 0 ? (
        <section className="applications-quick-add" aria-label="Agregar aplicaciones comunes">
          <div>
            <h2>Herramientas comunes</h2>
            <p>Agrega las fichas de las aplicaciones que usa el equipo.</p>
          </div>
          <div className="applications-suggestions">
            {availableSuggestions.map((item) => (
              <button
                key={item.name}
                type="button"
                disabled={pending}
                onClick={() => createSuggestion(item)}
              >
                <span>{item.name}</span>
                <small>Agregar al catálogo</small>
                <Icon name="plus" size={16} />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {filtered.length ? (
        <div className="applications-grid">
          {filtered.map((row) => {
            const url = row.url ? safeUrl(row.url) : null;
            const repositoryUrl = row.repository_url ? safeUrl(row.repository_url) : null;
            const docsUrl = row.documentation_url ? safeUrl(row.documentation_url) : null;
            return (
              <article className="applications-card" key={row.id}>
                <header>
                  <span className="applications-mark">
                    <Icon name={row.application_type === "saas" ? "cloud" : "grid"} size={24} />
                  </span>
                  <div>
                    <span className={`applications-status applications-status-${row.status}`}>
                      {statusLabels[row.status]}
                    </span>
                    <small>{typeLabels[row.application_type]}</small>
                  </div>
                </header>
                <h2>{row.name}</h2>
                <p className="applications-description">{row.description || "Sin descripción."}</p>
                <dl>
                  <div>
                    <dt>Responsable</dt>
                    <dd>{row.owner}</dd>
                  </div>
                  <div>
                    <dt>Entorno</dt>
                    <dd>{environmentLabels[row.environment]}</dd>
                  </div>
                  <div>
                    <dt>Proveedor</dt>
                    <dd>{row.hosting_provider || "Sin registrar"}</dd>
                  </div>
                  <div>
                    <dt>Estado registrado</dt>
                    <dd>{dateLabel(row.status_checked_at)}</dd>
                  </div>
                  <div>
                    <dt>Última revisión</dt>
                    <dd>{dateLabel(row.last_reviewed_at)}</dd>
                  </div>
                </dl>
                {row.status_note ? <p className="applications-note">{row.status_note}</p> : null}
                <footer>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      <Icon name="arrow" size={15} /> Abrir
                    </a>
                  ) : (
                    <span className="applications-no-link">Sin URL registrada</span>
                  )}
                  {repositoryUrl ? (
                    <a href={repositoryUrl} target="_blank" rel="noopener noreferrer">
                      Repositorio
                    </a>
                  ) : null}
                  {docsUrl ? (
                    <a href={docsUrl} target="_blank" rel="noopener noreferrer">
                      Documentación
                    </a>
                  ) : null}
                </footer>
                {row.domains.length || row.database_refs.length || row.integration_refs.length ? (
                  <details className="applications-related">
                    <summary>Infraestructura y relaciones</summary>
                    {row.domains.length ? (
                      <p>
                        <strong>Dominios:</strong> {row.domains.join(", ")}
                      </p>
                    ) : null}
                    {row.database_refs.length ? (
                      <p>
                        <strong>Bases:</strong> {row.database_refs.join(", ")}
                      </p>
                    ) : null}
                    {row.integration_refs.length ? (
                      <p>
                        <strong>Integraciones:</strong> {row.integration_refs.join(", ")}
                      </p>
                    ) : null}
                    {row.server_name ? (
                      <p>
                        <strong>Servidor:</strong> {row.server_name}
                      </p>
                    ) : null}
                    {row.last_deployed_at ? (
                      <p>
                        <strong>Último despliegue:</strong> {dateLabel(row.last_deployed_at)}
                      </p>
                    ) : null}
                  </details>
                ) : null}
                <div className="applications-actions">
                  {canManage ? (
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => {
                        setError("");
                        setForm(fromRecord(row));
                      }}
                    >
                      Editar
                    </button>
                  ) : null}
                  {canArchive ? (
                    <button
                      type="button"
                      className="applications-archive"
                      onClick={() => remove(row)}
                    >
                      Eliminar
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : rows.length ? (
        <div className="applications-empty">
          <Icon name="search" size={28} />
          <h2>Sin coincidencias</h2>
          <p>Cambia la búsqueda o los filtros para ver otras aplicaciones.</p>
          <button
            className="button-secondary"
            onClick={() => {
              setQuery("");
              setStatus("");
              setType("");
            }}
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <section className="applications-empty applications-empty-first">
          <Icon name="grid" size={32} />
          <h2>Empieza el catálogo de aplicaciones</h2>
          <p>
            Registra herramientas del equipo. El catálogo guarda metadatos; no conecta cuentas
            externas ni verifica su estado automáticamente.
          </p>
          {canManage ? (
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setError("");
                setForm(blank(organizationId));
              }}
            >
              <Icon name="plus" size={16} /> Registrar otra aplicación
            </button>
          ) : (
            <p className="applications-muted">
              Pide a una persona con permiso de edición que registre las aplicaciones.
            </p>
          )}
        </section>
      )}

      {form ? (
        <Dialog
          title={form.id ? "Editar aplicación" : "Registrar aplicación"}
          close={() => setForm(null)}
        >
          <form
            className="applications-form"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              save(new FormData(event.currentTarget), form);
            }}
          >
            <p className="applications-form-note">
              No agregues contraseñas, tokens, claves API ni cadenas de conexión.
            </p>
            <label>
              Nombre *
              <input name="name" required maxLength={160} defaultValue={form.name} autoFocus />
            </label>
            <label>
              Descripción
              <textarea
                name="description"
                maxLength={3000}
                rows={3}
                defaultValue={form.description}
              />
            </label>
            <div className="applications-form-grid">
              <label>
                Tipo
                <select name="applicationType" defaultValue={form.applicationType}>
                  {Object.entries(typeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Estado registrado
                <select name="status" defaultValue={form.status}>
                  {statuses.map((value) => (
                    <option key={value} value={value}>
                      {statusLabels[value]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Entorno
                <select name="environment" defaultValue={form.environment}>
                  {Object.entries(environmentLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Responsable
                <input name="owner" required maxLength={160} defaultValue={form.owner} />
              </label>
            </div>
            <label>
              URL de acceso
              <input
                type="url"
                name="url"
                maxLength={1000}
                placeholder="https://"
                defaultValue={form.url ?? ""}
              />
            </label>
            <label>
              Nota de estado
              <input
                name="statusNote"
                maxLength={1000}
                defaultValue={form.statusNote}
                placeholder="Indica el origen o contexto del estado"
              />
            </label>
            <div className="applications-form-grid">
              <label>
                Proveedor de hosting
                <input name="hostingProvider" maxLength={160} defaultValue={form.hostingProvider} />
              </label>
              <label>
                Servidor
                <input name="serverName" maxLength={160} defaultValue={form.serverName} />
              </label>
              <label>
                Repositorio
                <input
                  type="url"
                  name="repositoryUrl"
                  maxLength={1000}
                  placeholder="https://"
                  defaultValue={form.repositoryUrl ?? ""}
                />
              </label>
              <label>
                Documentación
                <input
                  type="url"
                  name="documentationUrl"
                  maxLength={1000}
                  placeholder="https://"
                  defaultValue={form.documentationUrl ?? ""}
                />
              </label>
            </div>
            <div className="applications-form-grid">
              <label>
                Dominios (uno por línea)
                <textarea name="domains" rows={3} defaultValue={form.domains?.join("\n")} />
              </label>
              <label>
                Bases de datos relacionadas
                <textarea
                  name="databaseRefs"
                  rows={3}
                  defaultValue={form.databaseRefs?.join("\n")}
                />
              </label>
              <label>
                Integraciones relacionadas
                <textarea
                  name="integrationRefs"
                  rows={3}
                  defaultValue={form.integrationRefs?.join("\n")}
                />
              </label>
            </div>
            <div className="applications-form-grid">
              <label>
                Fecha del último despliegue
                <input type="date" name="lastDeployedAt" defaultValue={form.lastDeployedAt ?? ""} />
              </label>
              <label>
                Fecha de última revisión
                <input type="date" name="lastReviewedAt" defaultValue={form.lastReviewedAt ?? ""} />
              </label>
            </div>
            {error ? (
              <p className="applications-error" role="alert">
                {error}
              </p>
            ) : null}
            <footer className="applications-form-actions">
              <button type="button" className="button-secondary" onClick={() => setForm(null)}>
                Cancelar
              </button>
              <button type="submit" disabled={pending}>
                {pending ? "Guardando…" : "Guardar aplicación"}
              </button>
            </footer>
          </form>
        </Dialog>
      ) : null}
    </div>
  );
}
