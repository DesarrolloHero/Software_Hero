"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Permission, Role } from "@/contracts/identity";
import { roleLabels } from "@/lib/auth/roles";
import { WorkspaceShell } from "@/components/workspace/shell";
import { Dialog, Icon } from "@/components/workspace/ui";
import { executeRequest } from "@/app/actions/requests";
import {
  commandSchema,
  statusLabels,
  priorityLabels,
  tabLabels,
  operationLabels,
  colombiaToday,
  isOverdue,
  type RequestsData,
  type Category,
  type Command,
  type RequestRow,
  type RequestDetail,
  type Operation,
} from "@/lib/requests/model";

const root = "/workspace/requests";
type Params = Record<string, string | undefined>;
export function requestLink(params: Params, patch: Params) {
  const query = new URLSearchParams();
  Object.entries({ ...params, ...patch }).forEach(([k, v]) => {
    if (v) query.set(k, v);
  });
  return `${root}?${query}${query.has("id") ? "#request-detail-title" : ""}`;
}
function Missing({ children }: { children: React.ReactNode }) {
  return (
    <p className="requests-missing">
      <strong>INFORMACIÓN NECESARIA</strong>
      <span>{children}</span>
    </p>
  );
}
function date(value?: string | null) {
  if (!value) return "Sin definir";
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "medium",
    ...(value.length > 10 ? { timeStyle: "short" as const } : {}),
  }).format(new Date(value.length === 10 ? `${value}T12:00:00-05:00` : value));
}
function Status({ row }: { row: RequestRow }) {
  return <span className={`pill request-status-${row.status}`}>{statusLabels[row.status]}</span>;
}
function Feedback({ text }: { text: string }) {
  return text ? (
    <p role="status" className="requests-feedback">
      {text}
    </p>
  ) : null;
}

export function RequestsScreen({
  data,
  params,
  user,
  view = "requests",
}: {
  data: RequestsData;
  params: Params;
  user: { id: string; name: string; role: Role; permissions: Permission[]; organization: string };
  view?: "requests" | "approvals";
}) {
  const router = useRouter();
  const [wizard, setWizard] = useState<RequestRow | "new" | null>(
    params.new === "1" && data.canCreate ? "new" : null,
  );
  const [feedback, setFeedback] = useState("");
  const [refreshing, refresh] = useTransition();
  const create = () => setWizard("new");
  const finish = (id?: string) => {
    setWizard(null);
    setFeedback("Cambios guardados.");
    router.push(requestLink(params, { id, cp: undefined, hp: undefined, new: undefined }));
    router.refresh();
  };
  return (
    <WorkspaceShell
      module="requests"
      name={user.name}
      roleLabel={roleLabels[user.role]}
      permissions={user.permissions}
      organizationName={user.organization}
    >
      <div className="requests-screen">
        <header className="requests-heading">
          <div>
            <p className="section-kicker">{view === "approvals" ? "OPERACIÓN" : "MI TRABAJO"}</p>
            <h1>
              {view === "approvals" ? "Aprobaciones" : "Mis solicitudes"}
              <span className="heading-dot">.</span>
            </h1>
            <p>
              {view === "approvals"
                ? "Revisa las solicitudes pendientes antes de autorizar su avance."
                : "Crea, consulta y realiza seguimiento a tus solicitudes internas."}
            </p>
          </div>
          {data.canCreate ? (
            <button className="button-primary" onClick={create}>
              + Nueva solicitud
            </button>
          ) : null}
        </header>
        <Feedback text={feedback} />
        {data.status !== "ready" ? (
          <section className="surface requests-state">
            <h2>
              {data.status === "unavailable"
                ? "Integración pendiente"
                : data.status === "forbidden"
                  ? "Vista no autorizada"
                  : "No pudimos cargar tus solicitudes"}
            </h2>
            <p>{data.message}</p>
            {data.status === "unavailable" ? (
              <Missing>
                Catálogo oficial, permisos de solicitudes y despliegue de la migración en Supabase.
              </Missing>
            ) : null}
            <button
              className="button-secondary"
              disabled={refreshing}
              onClick={() => refresh(() => router.refresh())}
            >
              {refreshing ? "Consultando…" : "Reintentar"}
            </button>
            <Link href={root}>Volver a mis solicitudes</Link>
          </section>
        ) : (
          <>
            <nav className="requests-tabs" aria-label="Vistas de solicitudes">
              {data.tabs.map((tab) => (
                <Link
                  key={tab}
                  href={requestLink(params, { tab, page: undefined, id: undefined })}
                  aria-current={data.filters.tab === tab ? "page" : undefined}
                >
                  {tabLabels[tab]}
                </Link>
              ))}
            </nav>
            {data.counts ? (
              <div className="requests-summary">
                {[
                  ["Enviadas", data.counts.pending, "open"],
                  ["En proceso", data.counts.progress, "in_progress"],
                  ["Requieren información", data.counts.information, "needs_info"],
                  ["Fecha comprometida vencida", data.counts.overdue, ""],
                ].map(([label, count, status]) => (
                  <Link
                    key={label}
                    className="surface"
                    href={requestLink(params, {
                      status: status as string,
                      overdue: status ? undefined : "yes",
                      page: undefined,
                      id: undefined,
                    })}
                  >
                    <span>{label}</span>
                    <strong>{count}</strong>
                  </Link>
                ))}
              </div>
            ) : (
              <Missing>No se pudieron consultar los contadores de esta vista.</Missing>
            )}
            <p className="subtle">
              Los contadores corresponden a la vista seleccionada. “Vencida” usa únicamente la fecha
              comprometida; la fecha solicitada no demuestra incumplimiento.
            </p>
            <form className="surface requests-filters" action={root}>
              <input type="hidden" name="tab" value={data.filters.tab} />
              <label className="field requests-search">
                <span>Buscar solicitudes</span>
                <input
                  name="q"
                  defaultValue={data.filters.q}
                  placeholder="Código o título"
                  maxLength={100}
                />
              </label>
              <label className="field">
                <span>Estado</span>
                <select name="status" defaultValue={data.filters.status}>
                  <option value="">Todos</option>
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Categoría</span>
                <select name="category" defaultValue={data.filters.category}>
                  <option value="">Todas</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Prioridad</span>
                <select name="priority" defaultValue={data.filters.priority}>
                  <option value="">Todas</option>
                  {Object.entries(priorityLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {data.assignees && data.assignees.length > 0 ? (
                <label className="field">
                  <span>Responsable</span>
                  <select name="assignee" defaultValue={data.filters.assignee}>
                    <option value="">Todos los responsables visibles</option>
                    {data.assignees.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.display_name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className="field">
                <span>Creada desde</span>
                <input name="from" type="date" defaultValue={data.filters.from} />
              </label>
              <label className="field">
                <span>Creada hasta</span>
                <input name="to" type="date" defaultValue={data.filters.to} />
              </label>
              <label className="field">
                <span>Orden</span>
                <select name="sort" defaultValue={data.filters.sort}>
                  {Object.entries({
                    updated: "Última actualización",
                    newest: "Más recientes",
                    oldest: "Más antiguas",
                    priority: "Prioridad",
                    requested: "Fecha requerida",
                    committed: "Fecha comprometida",
                  }).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="requests-checkbox">
                <input
                  type="checkbox"
                  name="overdue"
                  value="yes"
                  defaultChecked={!!data.filters.overdue}
                />
                Fecha comprometida vencida
              </label>
              <div className="requests-toolbar">
                <button className="button-primary" type="submit">
                  Aplicar filtros
                </button>
                <Link className="button-secondary" href={`${root}?tab=${data.filters.tab}`}>
                  Limpiar filtros
                </Link>
              </div>
            </form>
            {data.categories.filter((c) => c.active).length === 0 ? (
              <Missing>
                Categorías y subtipos oficiales. Se deben configurar antes de enviar solicitudes.
              </Missing>
            ) : null}
            <section className="surface requests-list" aria-label="Listado de solicitudes">
              {data.rows.length ? (
                <>
                  <div className="requests-table-heading">
                    <span>Solicitud / categoría</span>
                    <span>Estado / prioridad</span>
                    <span>Responsable</span>
                    <span>Actualizada</span>
                  </div>
                  {data.rows.map((row) => (
                    <article className="request-list-row" key={row.id}>
                      <div>
                        <Link
                          className="text-link"
                          href={requestLink(params, { id: row.id, cp: undefined, hp: undefined })}
                        >
                          {row.code ?? "Borrador"} · {row.title || "Sin título"}
                        </Link>
                        <small>
                          {data.categories.find((c) => c.id === row.category_id)?.name ??
                            "Categoría por definir"}
                        </small>
                      </div>
                      <div>
                        <Status row={row} />
                        <small>
                          {priorityLabels[row.priority]}
                          {isOverdue(row, colombiaToday()) ? " · Fecha comprometida vencida" : ""}
                        </small>
                      </div>
                      <div>
                        {row.assignee_id === user.id
                          ? "Tú"
                          : row.assignee_id
                            ? "Asignada · ver detalle"
                            : "Por asignar"}
                      </div>
                      <time dateTime={row.updated_at}>{date(row.updated_at)}</time>
                    </article>
                  ))}
                </>
              ) : (
                <div className="requests-empty">
                  <Icon name="inbox" />
                  <h2>
                    {data.filters.q ||
                    data.filters.status ||
                    data.filters.category ||
                    data.filters.priority ||
                    data.filters.overdue ||
                    data.filters.from ||
                    data.filters.to
                      ? "No hay solicitudes para los filtros seleccionados."
                      : data.filters.tab === "drafts"
                        ? "No tienes borradores."
                        : data.filters.tab === "assigned"
                          ? "No tienes solicitudes asignadas actualmente."
                          : "Aún no tienes solicitudes."}
                  </h2>
                  {data.canCreate ? (
                    <button className="button-primary" onClick={create}>
                      + Nueva solicitud
                    </button>
                  ) : null}
                </div>
              )}
            </section>
            <nav className="requests-toolbar" aria-label="Paginación">
              <span>
                {data.total} solicitudes · Página {data.filters.page}
              </span>
              {data.filters.page > 1 ? (
                <Link
                  href={requestLink(params, { page: String(data.filters.page - 1), id: undefined })}
                >
                  Anterior
                </Link>
              ) : null}
              {data.filters.page * 20 < data.total ? (
                <Link
                  href={requestLink(params, { page: String(data.filters.page + 1), id: undefined })}
                >
                  Siguiente
                </Link>
              ) : null}
            </nav>
            {data.detail === null ? (
              <section className="surface requests-state" role="alert">
                La solicitud no existe o no está disponible para tu cuenta.{" "}
                <Link href={requestLink(params, { id: undefined })}>Cerrar detalle</Link>
              </section>
            ) : data.detail ? (
              <Detail
                key={`${data.detail.row.id}:${data.detail.row.version}`}
                detail={data.detail}
                categories={data.categories}
                params={params}
                edit={() => setWizard(data.detail!.row)}
                changed={finish}
              />
            ) : null}
          </>
        )}
      </div>
      {wizard ? (
        <Wizard
          row={wizard === "new" ? undefined : wizard}
          categories={data.categories}
          close={() => setWizard(null)}
          saved={finish}
        />
      ) : null}
    </WorkspaceShell>
  );
}

function Wizard({
  row,
  categories,
  close,
  saved,
}: {
  row?: RequestRow;
  categories: Category[];
  close: () => void;
  saved: (id: string) => void;
}) {
  const [category, setCategory] = useState(row?.category_id ?? "");
  const [step, setStep] = useState(row ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = useRef(false),
    attempt = useRef<{ body: string; key: string } | null>(null),
    working = useRef(false);
  const selected = categories.find((c) => c.id === category);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const cancel = () => {
    if (
      !busy &&
      (!dirty.current || window.confirm("Tienes cambios sin guardar. ¿Salir del formulario?"))
    )
      close();
  };
  async function submit(form: HTMLFormElement, operation: "save" | "submit") {
    if (working.current) return;
    const values = Object.fromEntries(new FormData(form));
    const body = {
      ...values,
      category_id: category,
      operation,
      ...(row ? { id: row.id, version: row.version } : {}),
    };
    const serialized = JSON.stringify(body);
    if (attempt.current?.body !== serialized)
      attempt.current = { body: serialized, key: crypto.randomUUID() };
    const input = { ...body, key: attempt.current.key };
    const parsed = commandSchema.safeParse(input);
    if (!parsed.success) {
      const fields: Record<string, string[]> = {};
      parsed.error.issues.forEach((i) => {
        fields[String(i.path[0])] = [i.message];
      });
      setErrors(fields);
      setMessage("Revisa los campos indicados.");
      return;
    }
    working.current = true;
    setBusy(true);
    setErrors({});
    try {
      const result = await executeRequest(parsed.data);
      if (result.ok) {
        dirty.current = false;
        saved(result.id);
      } else {
        setMessage(result.message);
        setErrors(result.fields ?? {});
      }
    } catch {
      setMessage("No pudimos confirmar el guardado. Reintenta el mismo envío.");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  const error = (field: string) =>
    errors[field] ? (
      <small id={`request-error-${field}`} role="alert">
        {errors[field].join(" ")}
      </small>
    ) : null;
  return (
    <Dialog
      title={step === 0 ? "¿Qué necesitas?" : row ? "Continuar borrador" : "Nueva solicitud"}
      close={cancel}
    >
      {step === 0 ? (
        <>
          <p>Primero selecciona el tipo de ayuda que necesitas. La solicitud llegará al owner.</p>
          <div className="requests-categories">
            {categories
              .filter((c) => c.active)
              .map((c) => (
                <button
                  key={c.id}
                  className="button-secondary"
                  onClick={() => {
                    setCategory(c.id);
                    setStep(1);
                  }}
                >
                  <strong>{c.name}</strong>
                  <span>{c.description}</span>
                </button>
              ))}
          </div>
          {!categories.some((c) => c.active) ? (
            <Missing>
              No hay categorías activas. El owner debe instalar el catálogo de solicitudes antes de
              que puedas enviar una.
            </Missing>
          ) : null}
          {categories.some((c) => c.active) ? (
            <button className="text-button" onClick={() => setStep(1)}>
              Guardar un borrador para terminar después
            </button>
          ) : null}
        </>
      ) : (
        <form
          onChange={() => {
            dirty.current = true;
          }}
          onSubmit={(e) => {
            e.preventDefault();
            void submit(e.currentTarget, "submit");
          }}
          className="requests-form"
        >
          <p className="requests-form-intro">
            Completa los campos obligatorios. Al enviarla podrás seguir su estado en “Creadas por
            mí”.
          </p>
          <label className="field">
            <span>Categoría obligatoria</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-invalid={!!errors.category_id}
              aria-describedby="request-error-category_id"
            >
              <option value="">Selecciona una categoría</option>
              {categories
                .filter((c) => c.active)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            {error("category_id")}
          </label>
          {selected?.subtypes.length ? (
            <label className="field">
              <span>Subtipo</span>
              <select key={category} name="subtype" defaultValue={row?.subtype ?? ""}>
                <option value="">Sin subtipo</option>
                {selected.subtypes.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="field">
            <span>Título</span>
            <input
              name="title"
              placeholder="Describe brevemente qué necesitas."
              maxLength={160}
              defaultValue={row?.title ?? ""}
              aria-invalid={!!errors.title}
              aria-describedby="request-error-title"
            />
            {error("title")}
          </label>
          <label className="field">
            <span>Descripción</span>
            <textarea
              name="description"
              rows={5}
              maxLength={10000}
              defaultValue={row?.description ?? ""}
              aria-invalid={!!errors.description}
              aria-describedby="request-description-help request-error-description"
            />
            <small id="request-description-help">
              Explica qué necesitas, para qué lo necesitas y cualquier información que ayude a
              resolverlo. No incluyas contraseñas, claves ni tokens.
            </small>
            {error("description")}
          </label>
          <div className="requests-form-pair">
            <label className="field">
              <span>Prioridad</span>
              <select name="priority" defaultValue={row?.priority ?? "medium"}>
                {Object.entries(priorityLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Fecha requerida</span>
              <input
                type="date"
                name="requested_due_date"
                defaultValue={row?.requested_due_date ?? ""}
              />
            </label>
          </div>
          <p className="subtle">
            Solicitante y fecha se registran automáticamente. La fecha requerida expresa tu
            necesidad; el responsable acordará la fecha comprometida.
          </p>
          {selected?.responsible_area ? (
            <p>Área receptora: {selected.responsible_area}</p>
          ) : (
            <Missing>Área receptora y responsables para la categoría.</Missing>
          )}
          <details>
            <summary>Relaciones y archivos</summary>
            <Missing>
              Cliente, proyecto y evento: integrar sus fuentes reales antes de seleccionarlos.
            </Missing>
            <Missing>
              Archivos: almacenamiento privado oficial, límites y tipos permitidos. Integración
              pendiente; no se subirán archivos temporalmente.
            </Missing>
            <Missing>
              Personas relacionadas y campos específicos: confirmar alcance y requisitos por
              categoría.
            </Missing>
          </details>
          <Feedback text={message} />
          <div className="requests-toolbar">
            <button
              type="button"
              disabled={busy}
              className="button-secondary"
              onClick={(e) => {
                const form = e.currentTarget.form;
                if (form) void submit(form, "save");
              }}
            >
              Guardar borrador
            </button>
            <button type="button" disabled={busy} className="text-button" onClick={cancel}>
              Cancelar
            </button>
            <button className="button-primary" disabled={busy || !selected?.active} type="submit">
              {busy ? "Guardando…" : "Enviar solicitud"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function Detail({
  detail,
  categories,
  params,
  edit,
  changed,
}: {
  detail: RequestDetail;
  categories: Category[];
  params: Params;
  edit: () => void;
  changed: (id?: string) => void;
}) {
  const { row } = detail;
  const category = categories.find((c) => c.id === row.category_id);
  const [action, setAction] = useState<Operation | null>(null),
    [feedback, setFeedback] = useState("");
  const person = (id?: string | null) =>
    !id
      ? "Por asignar"
      : (detail.people.find((p) => p.id === id)?.display_name ?? "Usuario registrado");
  const main = detail.actions.filter((a) =>
    ["take", "review", "ask_info", "respond", "start", "complete", "request_approval"].includes(a),
  );
  const secondary = detail.actions.filter(
    (a) =>
      ![
        "take",
        "review",
        "ask_info",
        "respond",
        "start",
        "complete",
        "request_approval",
        "save",
        "submit",
        "comment",
      ].includes(a),
  );
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Copiado.");
    } catch {
      setFeedback("No se pudo copiar. Puedes seleccionar el código o la dirección del navegador.");
    }
  };
  return (
    <section className="surface request-detail" aria-labelledby="request-detail-title">
      <div className="requests-heading">
        <div>
          <p className="section-kicker">{row.code ?? "BORRADOR"}</p>
          <h2 id="request-detail-title">{row.title || "Borrador sin título"}</h2>
          <Status row={row} /> <span className="pill">{priorityLabels[row.priority]}</span>{" "}
          <span className="pill">{category?.name ?? "Sin categoría"}</span>
        </div>
        <Link
          className="text-link"
          href={requestLink(params, { id: undefined, cp: undefined, hp: undefined })}
        >
          Cerrar detalle
        </Link>
      </div>
      <div className="requests-toolbar">
        {detail.actions.includes("save") ? (
          <button className="button-primary" onClick={edit}>
            Continuar editando
          </button>
        ) : null}
        {main.map((op) => (
          <button key={op} className="button-secondary" onClick={() => setAction(op)}>
            {operationLabels[op]}
          </button>
        ))}
        <details className="requests-more">
          <summary>Más acciones</summary>
          <button className="text-button" onClick={() => void copy(row.code ?? row.id)}>
            Copiar ID
          </button>
          <button
            className="text-button"
            onClick={() => void copy(`${location.origin}${root}?id=${row.id}`)}
          >
            Copiar enlace
          </button>
          <a href="#request-history">Ver historial</a>
          {secondary.map((op) => (
            <button key={op} className="text-button" onClick={() => setAction(op)}>
              {operationLabels[op]}
            </button>
          ))}
        </details>
      </div>
      <Feedback text={feedback} />
      <dl className="requests-details-grid">
        {Object.entries({
          "Solicitado por": person(row.requester_id),
          Responsable: person(row.assignee_id),
          "Área responsable": category?.responsible_area ?? "INFORMACIÓN NECESARIA",
          "Fecha de creación": date(row.created_at),
          "Fecha requerida": date(row.requested_due_date),
          "Fecha comprometida": date(row.committed_due_date),
          Subtipo: row.subtype ?? "Sin subtipo",
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h3>Descripción</h3>
      <p className="requests-prose">{row.description || "Sin descripción todavía."}</p>
      {row.completion_summary ? (
        <div>
          <h3>Última resolución registrada</h3>
          <p className="requests-prose">{row.completion_summary}</p>
          <p>
            {date(row.completed_at)} · {person(row.completed_by)}
          </p>
        </div>
      ) : null}
      {row.cancel_reason ? (
        <div>
          <h3>Motivo de cancelación</h3>
          <p className="requests-prose">{row.cancel_reason}</p>
        </div>
      ) : null}
      <details>
        <summary>Contexto, archivos e integraciones</summary>
        <Missing>Cliente, proyecto y evento: fuentes reales pendientes.</Missing>
        <Missing>
          Archivos: contrato de almacenamiento privado pendiente. No hay adjuntos guardados por este
          módulo.
        </Missing>
        <Missing>
          Aprobaciones y notificaciones: integración pendiente. Las acciones quedan en historial,
          pero todavía no envían avisos.
        </Missing>
        {category?.approval_required == null ? (
          <Missing>
            Confirmar si esta categor?a requiere aprobaci?n antes de iniciar trabajo.
          </Missing>
        ) : null}
        {category?.reopen_days == null ? (
          <Missing>Ventana autorizada de reapertura para esta categoría.</Missing>
        ) : null}
        {!category?.cancellation_allowed ? (
          <Missing>Regla de cancelación de esta categoría: actualmente no habilitada.</Missing>
        ) : null}
      </details>
      <section aria-label="Comentarios">
        <div className="requests-heading">
          <h3>Comentarios</h3>
          {detail.actions.includes("comment") ? (
            <button className="button-secondary" onClick={() => setAction("comment")}>
              Agregar comentario
            </button>
          ) : null}
        </div>
        {detail.comments.length ? (
          detail.comments.map((c) => (
            <article className="request-comment" key={c.id}>
              <strong>{person(c.author_id)}</strong>{" "}
              <time dateTime={c.created_at}>{date(c.created_at)}</time>
              <p className="requests-prose">{c.body}</p>
            </article>
          ))
        ) : (
          <p>No hay comentarios en esta página.</p>
        )}
        <FeedPages params={params} field="cp" more={detail.moreComments} />
      </section>
      <section id="request-history" aria-label="Historial">
        <h3>Historial</h3>
        <ol className="request-history">
          {detail.history.map((h) => (
            <li key={h.id}>
              <strong>{operationLabels[h.action as Operation] ?? h.action}</strong> ·{" "}
              {person(h.actor_id)}
              <time dateTime={h.created_at}>{date(h.created_at)}</time>
              <p>
                {h.old_value.status !== h.new_value.status
                  ? `${statusLabels[h.old_value.status as RequestRow["status"]]} → ${statusLabels[h.new_value.status as RequestRow["status"]]}`
                  : "Cambio registrado"}
              </p>
              {["assignee_id", "priority", "committed_due_date", "requested_due_date"]
                .filter((k) => h.old_value[k] !== h.new_value[k])
                .map((k) => (
                  <p key={k}>
                    {
                      {
                        assignee_id: "Responsable",
                        priority: "Prioridad",
                        committed_due_date: "Fecha comprometida",
                        requested_due_date: "Fecha requerida",
                      }[k]
                    }
                    :{" "}
                    {k === "assignee_id"
                      ? person(h.old_value[k] as string)
                      : String(h.old_value[k] ?? "Sin definir")}{" "}
                    →{" "}
                    {k === "assignee_id"
                      ? person(h.new_value[k] as string)
                      : String(h.new_value[k] ?? "Sin definir")}
                  </p>
                ))}
            </li>
          ))}
        </ol>
        <FeedPages params={params} field="hp" more={detail.moreHistory} />
      </section>
      {action ? (
        <ActionDialog
          operation={action}
          detail={detail}
          close={() => setAction(null)}
          saved={(id) => {
            setAction(null);
            changed(action === "delete" ? undefined : id);
          }}
        />
      ) : null}
    </section>
  );
}
function FeedPages({ params, field, more }: { params: Params; field: "cp" | "hp"; more: boolean }) {
  const page = Math.max(1, Number(params[field]) || 1);
  return (
    <nav
      className="requests-toolbar"
      aria-label={field === "cp" ? "Páginas de comentarios" : "Páginas de historial"}
    >
      {page > 1 ? (
        <Link href={requestLink(params, { [field]: String(page - 1) })}>Anterior</Link>
      ) : null}
      {more ? (
        <Link href={requestLink(params, { [field]: String(page + 1) })}>Siguiente</Link>
      ) : null}
    </nav>
  );
}
function ActionDialog({
  operation,
  detail,
  close,
  saved,
}: {
  operation: Operation;
  detail: RequestDetail;
  close: () => void;
  saved: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const lock = useRef(false),
    attempt = useRef<{ body: string; key: string } | null>(null);
  const requiresMessage = [
    "ask_info",
    "respond",
    "complete",
    "complete_and_delete",
    "cancel",
    "reopen",
    "comment",
    "request_approval",
  ].includes(operation);
  async function submit(form: FormData) {
    if (lock.current) return;
    const body = {
      ...Object.fromEntries(form),
      operation,
      id: detail.row.id,
      version: detail.row.version,
    };
    const serialized = JSON.stringify(body);
    if (attempt.current?.body !== serialized)
      attempt.current = { body: serialized, key: crypto.randomUUID() };
    lock.current = true;
    setBusy(true);
    try {
      const result = await executeRequest({ ...body, key: attempt.current.key } satisfies Command);
      if (result.ok) saved(result.id);
      else setMessage(result.message);
    } catch {
      setMessage("No pudimos confirmar el cambio. Reintenta el mismo envío.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={operationLabels[operation]}
      close={() => {
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit(new FormData(e.currentTarget));
        }}
        className="requests-form"
      >
        <p>
          {operation === "delete"
            ? "Se eliminará este borrador. Esta acción no se permite para solicitudes enviadas."
            : operation === "delete_completed"
              ? "Se eliminará esta solicitud completada con sus comentarios e historial. El registro de auditoría se conserva. Esta acción no se puede deshacer."
              : operation === "complete_and_delete"
                ? "Se completará y se eliminará la solicitud con sus comentarios e historial. El registro de auditoría se conserva. Esta acción no se puede deshacer."
                : operation === "complete"
                  ? "Confirma qué se realizó. La resolución quedará en el historial."
                  : operation === "cancel"
                    ? "La solicitud se conservará con el motivo y la fecha de cancelación."
                    : "El cambio quedará registrado con tu usuario y fecha."}
        </p>
        {requiresMessage ? (
          <label className="field">
            <span>
              {operation === "complete"
                ? "Describe qué se realizó"
                : operation === "cancel"
                  ? "Motivo de cancelación"
                  : "Mensaje"}
            </span>
            <textarea name="message" rows={4} required minLength={3} maxLength={5000} />
          </label>
        ) : null}
        {operation === "assign" ? (
          <label className="field">
            <span>Responsable habilitado</span>
            <select name="assignee_id" required defaultValue="">
              <option value="" disabled>
                Selecciona una persona
              </option>
              {detail.people
                .filter((p) => p.eligible)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name}
                  </option>
                ))}
            </select>
          </label>
        ) : null}
        {operation === "priority" ? (
          <label className="field">
            <span>Prioridad</span>
            <select name="priority" defaultValue={detail.row.priority}>
              {Object.entries(priorityLabels).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {operation === "commit_date" ? (
          <label className="field">
            <span>Fecha comprometida</span>
            <input
              name="committed_due_date"
              type="date"
              defaultValue={detail.row.committed_due_date ?? ""}
            />
          </label>
        ) : null}
        <Feedback text={message} />
        <div className="requests-toolbar">
          <button className="button-secondary" type="button" disabled={busy} onClick={close}>
            Volver
          </button>
          <button className="button-primary" disabled={busy}>
            {busy ? "Guardando…" : operation === "comment" ? "Publicar comentario" : "Confirmar"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
