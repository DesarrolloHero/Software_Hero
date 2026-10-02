"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Permission } from "@/contracts/identity";
import { logout } from "@/app/actions/auth";
import {
  canView,
  emptyData,
  href,
  labels,
  moduleKeys,
  modules,
  routeModuleKeys,
  type Database,
  type Module,
  type Resource,
  type Ticket,
  type WorkspaceData,
} from "@/lib/workspace/model";
import { createDemoService } from "@/lib/workspace/service";
import { demoData } from "@/lib/workspace/fixtures";
import { Badge, date, Dialog, EmptyState, Icon } from "./ui";
import { EntryForm, type FormKind } from "./forms";
import { ResourceDetail, TicketDetail } from "./details";
import { Catalog } from "./catalog";

const resourceKinds: Partial<Record<Module, Resource["kind"][]>> = {
  applications: ["application"],
  assets: ["domain", "hosting", "server", "certificate"],
  backups: ["backup"],
  deployments: ["deployment"],
  users: ["user"],
  providers: ["provider"],
  costs: ["cost"],
  integrations: ["integration"],
  clients: ["client"],
};
const createKinds: Partial<Record<Module, FormKind>> = {
  applications: "application",
  assets: "domain",
  databases: "internal",
  providers: "provider",
  costs: "cost",
  integrations: "integration",
  clients: "client",
  incidents: "incident",
  requests: "request",
};
const createLabels: Partial<Record<Module, string>> = {
  applications: "Registrar aplicación",
  assets: "Registrar activo",
  databases: "Registrar base de datos",
  providers: "Registrar proveedor",
  costs: "Registrar servicio",
  integrations: "Registrar integración",
  clients: "Registrar cliente",
  incidents: "Reportar problema",
  requests: "Solicitar acceso",
};
const guides = [
  {
    title: "Cómo reportar un problema",
    text: "Abre la aplicación afectada y selecciona Reportar problema. Explica qué intentabas hacer, qué ocurrió y cuánto afecta tu trabajo. Guarda el identificador para consultar el avance en Incidencias.",
  },
  {
    title: "Cómo solicitar acceso",
    text: "Desde Aplicaciones, abre la ficha y selecciona Solicitar acceso. Indica el nivel y el motivo. Consulta el resultado en Mis solicitudes. En esta demostración, una aprobación no habilita acceso real.",
  },
  {
    title: "Cómo interpretar los estados",
    text: "Sin verificar significa que falta una comprobación; no equivale a operativo. Requiere revisión indica un problema registrado. Consulta siempre la fecha de verificación y el responsable.",
  },
  {
    title: "Bases internas y externas",
    text: "Internas: Hero controla su administración. Externas: otra organización controla la fuente. Que una base esté alojada en un proveedor no determina quién la administra. No registres contraseñas ni cadenas de conexión.",
  },
  {
    title: "Respaldos y recuperación",
    text: "Comprueba por separado la fecha del respaldo, su resultado y la última restauración verificada. Este frontend no ejecuta respaldos ni restauraciones. Coordina la recuperación con el responsable del recurso.",
  },
];

export function Workspace({
  module,
  name,
  roleLabel,
  permissions,
  demo,
  scope,
}: {
  module: Module;
  name: string;
  roleLabel: string;
  permissions: Permission[];
  demo: boolean;
  scope: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [data, setData] = useState<WorkspaceData>(emptyData);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const [form, setForm] = useState<{ kind: FormKind; resourceId?: string } | null>(null);
  const [reset, setReset] = useState(false);
  const [dbType, setDbType] = useState<"internal" | "external">("internal");
  const [businessUnit, setBusinessUnit] = useState<"hero" | "nimbo">("hero");
  const [ticketQuery, setTicketQuery] = useState("");
  const [ticketStatus, setTicketStatus] = useState(params.get("status") ?? "");
  const [search, setSearch] = useState(params.get("q") ?? "");
  const config = modules[module];
  useEffect(() => {
    if (!menu) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const sidebar = sidebarRef.current;
    const focusable = () =>
      Array.from(sidebar?.querySelectorAll<HTMLElement>("a, button") ?? []).filter(
        (element) => element.offsetParent !== null,
      );
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth > 760) setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      previousFocus?.focus();
    };
  }, [menu]);
  const visibleModules = routeModuleKeys.filter((m) => canView(m, permissions));
  const edit = demo && permissions.includes("edit_assets");
  const admin = demo && permissions.includes("manage_users");
  const canCreate =
    demo &&
    Boolean(createKinds[module]) &&
    (["incidents", "requests"].includes(module) ||
      (["providers", "costs", "clients"].includes(module) ? admin : edit));
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        if (demo) setData(createDemoService(scope, window.sessionStorage).load());
      } catch {
        setError(
          "No pudimos leer la demostración guardada. Puedes reiniciarla o permitir el almacenamiento de esta pestaña.",
        );
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [demo, scope]);

  function commit(next: WorkspaceData, message: string): boolean {
    if (!demo) return false;
    try {
      createDemoService(scope, window.sessionStorage).save(next);
      setData(next);
      setNotice(message);
      setError("");
      return true;
    } catch {
      setError(
        "No se guardaron los cambios. El almacenamiento de esta pestaña está bloqueado o lleno. Conserva lo escrito e inténtalo de nuevo.",
      );
      return false;
    }
  }
  function withEvent(
    next: WorkspaceData,
    title: string,
    targetId: string,
    targetModule: Module,
  ): WorkspaceData {
    return {
      ...next,
      events: [
        {
          id: crypto.randomUUID(),
          title,
          targetId,
          module: targetModule,
          at: new Date().toISOString(),
          read: false,
        },
        ...next.events,
      ].slice(0, 300),
    };
  }
  const id = params.get("id");
  const moduleResources = data.resources.filter((r) => resourceKinds[module]?.includes(r.kind));
  const ticketType = module === "incidents" ? "incident" : "request";
  const tickets = data.tickets.filter((t) => t.type === ticketType);
  const selectedTicket = ["incidents", "requests", "approvals"].includes(module)
    ? tickets.find((t) => t.id === id)
    : undefined;
  const selectedResource = (module === "databases" ? data.databases : moduleResources).find(
    (r) => r.id === id,
  );
  const permittedEvents = data.events.filter((e) => canView(e.module, permissions));
  function closeDetail() {
    router.replace(href(module), { scroll: false });
  }
  function updateTicket(ticket: Ticket, changes: Partial<Ticket>, body: string) {
    const now = new Date().toISOString();
    const updated = {
      ...ticket,
      ...changes,
      updatedAt: now,
      comments: [
        ...ticket.comments,
        { id: crypto.randomUUID(), body, at: now, actor: "Mi usuario demo" },
      ],
    };
    commit(
      withEvent(
        { ...data, tickets: data.tickets.map((t) => (t.id === ticket.id ? updated : t)) },
        `${ticket.id}: ${body}`,
        ticket.id,
        ticket.type === "incident" ? "incidents" : "requests",
      ),
      "Actualización guardada en la demostración.",
    );
  }
  const report = (resourceId?: string) => setForm({ kind: "incident", resourceId });
  const request = (resourceId?: string) => setForm({ kind: "request", resourceId });
  const openTickets = data.tickets.filter(
    (t) => t.type === "incident" && ["open", "in_progress"].includes(t.status),
  );
  const pendingRequests = data.tickets.filter(
    (t) => t.type === "request" && ["pending", "needs_info"].includes(t.status),
  );
  const problems = [
    ...data.resources.filter((r) =>
      ["application", "domain", "hosting", "server", "certificate", "integration"].includes(r.kind),
    ),
    ...data.databases,
  ].filter((r) => ["degraded", "offline", "failed"].includes(r.status));
  const availableResources = [
    ...data.resources.filter((r) => visibleModules.some((m) => resourceKinds[m]?.includes(r.kind))),
  ];
  const globalResults = search.trim()
    ? availableResources.filter((r) =>
        `${r.name} ${r.owner}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : [];
  function resourceModule(resource: Resource | Database): Module {
    return "type" in resource
      ? "databases"
      : (moduleKeys.find((m) => resourceKinds[m]?.includes(resource.kind)) ?? "assets");
  }
  const headingAction = canCreate ? (
    <button
      onClick={() => setForm({ kind: module === "databases" ? dbType : createKinds[module]! })}
    >
      <Icon name="plus" size={18} />
      {createLabels[module]}
    </button>
  ) : null;

  return (
    <div className="workspace-shell">
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <aside
        ref={sidebarRef}
        className={`sidebar ${menu ? "is-open" : ""}`}
        aria-label="Barra lateral"
      >
        <Link href="/dashboard" className="brand">
          <span className="brand-symbol">
            H<span>·</span>
          </span>
          <span>
            HERO<span className="brand-subtitle">CONTROL</span>
          </span>
        </Link>
        <div className="organization">
          <span className="organization-avatar">AH</span>
          <div>
            <strong>Agencia Hero</strong>
            <small>Espacio de trabajo</small>
          </div>
          <button
            className="mobile-only icon-button"
            onClick={() => setMenu(false)}
            aria-label="Cerrar menú"
          >
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Navegación principal">
          {["MI TRABAJO", "OPERACIÓN", "INFRAESTRUCTURA", "ADMINISTRACIÓN", "AYUDA"].map(
            (group) => {
              const entries = visibleModules.filter((m) => modules[m].group === group);
              return entries.length ? (
                <div className="nav-group" key={group}>
                  <p>{group}</p>
                  {entries.map((m) => (
                    <Link
                      href={href(m)}
                      key={m}
                      className={`nav-link ${m === module ? "active" : ""}`}
                      aria-current={m === module ? "page" : undefined}
                      onClick={() => setMenu(false)}
                    >
                      <Icon name={modules[m].icon} size={19} />
                      <span>{modules[m].title}</span>
                      {m === "requests" && pendingRequests.length ? (
                        <span className="nav-count">{pendingRequests.length}</span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              ) : null;
            },
          )}
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">{name.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{name}</strong>
            <small>{roleLabel}</small>
          </div>
          <form action={logout}>
            <button
              className="icon-button"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              type="submit"
            >
              <Icon name="logout" size={18} />
            </button>
          </form>
        </div>
      </aside>
      {menu ? (
        <button
          className="menu-scrim"
          aria-label="Cerrar navegación"
          onClick={() => setMenu(false)}
        />
      ) : null}
      <div className="workspace-body" inert={menu || undefined}>
        <header className="workspace-topbar">
          <button
            className="icon-button mobile-only"
            aria-label="Abrir menú"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Icon name="menu" />
          </button>
          <span className="breadcrumb">
            Mi espacio <span>/</span> <strong>{config.title}</strong>
          </span>
          <Link
            className="notification-link"
            href={href("notifications")}
            aria-label={`Notificaciones, ${permittedEvents.filter((e) => !e.read).length} sin leer`}
          >
            <Icon name="bell" />
            {permittedEvents.some((e) => !e.read) ? <span className="notification-dot" /> : null}
          </Link>
          <span className="topbar-avatar">{name.charAt(0).toUpperCase()}</span>
        </header>
        <main id="main-content" className="workspace-main">
          <div className={`environment-notice ${demo ? "is-demo" : ""}`}>
            <span>
              <strong>{demo ? "Espacio de demostración" : "Conexión operativa pendiente"}</strong> ·{" "}
              {demo
                ? "Datos ficticios. Los cambios se conservan solo en esta pestaña y no se envían al equipo."
                : "Tu sesión está autenticada. Los módulos de operación todavía no tienen una fuente de datos conectada."}
            </span>
            {demo ? (
              <button className="text-button" onClick={() => setReset(true)}>
                Reiniciar demo
              </button>
            ) : null}
          </div>
          <div className="page-heading">
            <div>
              <p className="section-kicker">
                {module === "dashboard" ? "TU ESPACIO DE TRABAJO" : config.group}
              </p>
              <h1>
                {module === "dashboard" ? `Hola, ${name.split(" ")[0]}` : config.title}
                <span className="heading-dot">.</span>
              </h1>
              <p>{config.description}</p>
            </div>
            {headingAction}
          </div>
          {error ? (
            <div className="error-banner" role="alert">
              {error}
            </div>
          ) : null}
          {notice ? (
            <div className="success-banner" role="status">
              {notice}
              <button
                className="icon-button"
                aria-label="Cerrar aviso"
                onClick={() => setNotice("")}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          ) : null}
          {!ready ? (
            <div className="loading-state" role="status">
              Preparando tu espacio de trabajo…
            </div>
          ) : !demo && module !== "documents" ? (
            <EmptyState title="Este módulo aún no está conectado">
              No hay información operativa disponible para consultar. Cuando se conecte la fuente
              autorizada, aquí aparecerán los registros de la empresa.
            </EmptyState>
          ) : (
            <>
              {module === "dashboard" ? (
                <>
                  <section className="welcome-panel">
                    <div>
                      <span className="section-kicker">¿QUÉ NECESITAS HOY?</span>
                      <h2>
                        Menos vueltas.
                        <br />
                        Más trabajo resuelto.
                      </h2>
                      <p>
                        Encuentra una herramienta, reporta un problema
                        <br className="desktop-only" /> o consulta el avance de tus solicitudes.
                      </p>
                      <div className="quick-actions">
                        <button onClick={() => report()}>
                          <Icon name="plus" />
                          Reportar problema
                        </button>
                        <button className="button-secondary" onClick={() => request()}>
                          <Icon name="inbox" />
                          Solicitar acceso
                        </button>
                      </div>
                    </div>
                    <div className="welcome-art" aria-hidden="true">
                      <div className="art-orbit">
                        <span className="art-tile art-main">
                          <Icon name="check" size={40} />
                        </span>
                        <span className="art-tile art-small">
                          <Icon name="grid" size={25} />
                        </span>
                        <span className="art-tile art-bottom">
                          <Icon name="shield" size={26} />
                        </span>
                      </div>
                    </div>
                  </section>
                  <section className="metric-grid" aria-label="Resumen de la demostración">
                    {[
                      {
                        module: "applications" as Module,
                        value: data.resources.filter((r) => r.kind === "application").length,
                        label: "Aplicaciones",
                        note: "Herramientas del equipo",
                        icon: "grid",
                        query: "",
                      },
                      {
                        module: "incidents" as Module,
                        value: openTickets.length,
                        label: "Incidencias abiertas",
                        note: "Consulta el seguimiento",
                        icon: "flag",
                        query: "?status=active",
                      },
                      {
                        module: "requests" as Module,
                        value: pendingRequests.length,
                        label: "Solicitudes pendientes",
                        note: "Pendientes de respuesta",
                        icon: "inbox",
                        query: "?status=active",
                      },
                      {
                        module: "clients" as Module,
                        value: data.resources.filter((r) => r.kind === "client").length,
                        label: "Clientes",
                        note: "Cuentas atendidas",
                        icon: "building",
                        query: "",
                      },
                    ]
                      .filter((item) => canView(item.module, permissions))
                      .map((item) => (
                        <Link
                          className="metric-card"
                          href={`${href(item.module)}${item.query}`}
                          key={item.module}
                        >
                          <div>
                            <span className="metric-icon">
                              <Icon name={item.icon} />
                            </span>
                            <Icon name="arrow" size={17} />
                          </div>
                          <strong>{item.value}</strong>
                          <h3>{item.label}</h3>
                          <p>{item.note}</p>
                        </Link>
                      ))}
                  </section>
                  <div className="dashboard-columns">
                    <section className="surface">
                      <div className="surface-heading">
                        <div>
                          <p className="section-kicker">PRIORIDADES</p>
                          <h2>Requiere atención</h2>
                        </div>
                        <span className="pill">Demo</span>
                      </div>
                      {canView("assets", permissions) && problems.length ? (
                        problems.map((r) => (
                          <Link
                            className="attention-row"
                            key={r.id}
                            href={`${href(resourceModule(r))}?id=${r.id}`}
                          >
                            <span className="attention-icon">
                              <Icon name="flag" />
                            </span>
                            <div>
                              <strong>{r.name}</strong>
                              <small>
                                {labels[r.status]} · {r.owner}
                              </small>
                            </div>
                            <Icon name="arrow" size={18} />
                          </Link>
                        ))
                      ) : (
                        <EmptyState title="Sin pendientes registrados">
                          Aquí verás los problemas registrados en la demostración. No es una
                          comprobación de la infraestructura real.
                        </EmptyState>
                      )}
                    </section>
                    <section className="surface">
                      <div className="surface-heading">
                        <div>
                          <p className="section-kicker">SEGUIMIENTO</p>
                          <h2>Mis últimas solicitudes</h2>
                        </div>
                        <Link href={href("requests")} className="text-link">
                          Ver todas →
                        </Link>
                      </div>
                      {data.tickets
                        .filter((t) => t.type === "request")
                        .slice(0, 3)
                        .map((t) => (
                          <Link
                            className="activity-row"
                            href={`${href("requests")}?id=${t.id}`}
                            key={t.id}
                          >
                            <div>
                              <strong>{t.title}</strong>
                              <small>{t.id}</small>
                            </div>
                            <Badge value={t.status} />
                          </Link>
                        ))}
                      {!data.tickets.some((t) => t.type === "request") ? (
                        <EmptyState
                          title="Tus solicitudes, siempre a mano"
                          action={
                            <button className="text-button" onClick={() => request()}>
                              Crear solicitud demo →
                            </button>
                          }
                        >
                          Solicita acceso a una herramienta y consulta aquí su estado.
                        </EmptyState>
                      ) : null}
                    </section>
                  </div>
                  <section className="surface global-search">
                    <div className="surface-heading">
                      <div>
                        <p className="section-kicker">ENCUENTRA UN RECURSO</p>
                        <h2>¿Qué estás buscando?</h2>
                      </div>
                    </div>
                    <label className="search-field">
                      <Icon name="search" />
                      <input
                        aria-label="Buscar en todos los recursos disponibles"
                        placeholder="Nombre de una aplicación, base de datos o responsable…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                    {search.trim() ? (
                      globalResults.length ? (
                        <div className="search-results">
                          {globalResults.map((r) => (
                            <Link key={r.id} href={`${href(resourceModule(r))}?id=${r.id}`}>
                              <Icon name={modules[resourceModule(r)].icon} />
                              <span>
                                {r.name}
                                <small>{modules[resourceModule(r)].title}</small>
                              </span>
                              <Icon name="arrow" />
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="subtle">
                          No hay coincidencias entre los recursos disponibles para tu usuario.
                        </p>
                      )
                    ) : null}
                  </section>
                  {canView("costs", permissions) ? (
                    <section className="surface">
                      <div className="surface-heading">
                        <h2>Próximas renovaciones</h2>
                        <Link className="text-link" href={href("costs")}>
                          Ver servicios →
                        </Link>
                      </div>
                      {data.resources
                        .filter((r) => r.renewalAt)
                        .sort((a, b) => a.renewalAt!.localeCompare(b.renewalAt!))
                        .slice(0, 5)
                        .map((r) => (
                          <Link
                            className="activity-row"
                            href={`${href(resourceModule(r))}?id=${r.id}`}
                            key={r.id}
                          >
                            <strong>{r.name}</strong>
                            <span>{date(r.renewalAt)}</span>
                          </Link>
                        ))}
                      {!data.resources.some((r) => r.renewalAt) ? (
                        <p className="subtle">
                          No hay fechas de renovación registradas en esta demostración.
                        </p>
                      ) : null}
                    </section>
                  ) : null}
                </>
              ) : null}
              {resourceKinds[module] ? (
                <>
                  <Catalog
                    module={module}
                    rows={moduleResources}
                    initialStatus={params.get("status") ?? ""}
                    initialQuery={params.get("q") ?? ""}
                    create={canCreate ? () => setForm({ kind: createKinds[module]! }) : undefined}
                  />
                  {module === "users" ? (
                    <section className="surface">
                      <h2>Permisos de tu sesión</h2>
                      <p>Rol: {roleLabel}. La autorización se comprueba en el servidor.</p>
                      <ul className="permission-chips">
                        {permissions.map((p) => (
                          <li key={p}>
                            {
                              (
                                {
                                  view_dashboard: "Consultar panel",
                                  view_assets: "Consultar inventario",
                                  edit_assets: "Editar activos",
                                  delete_assets: "Eliminar activos",
                                  manage_users: "Administrar usuarios",
                                  view_audit: "Consultar auditoría",
                                } as Record<Permission, string>
                              )[p]
                            }
                          </li>
                        ))}
                      </ul>
                      <p className="subtle">
                        La gestión de usuarios de la organización requiere un endpoint específico;
                        esta pantalla no crea ni cambia cuentas.
                      </p>
                    </section>
                  ) : null}
                </>
              ) : null}
              {module === "databases" ? (
                <>
                  <div className="segmented-control" aria-label="Tipo de base de datos">
                    {(["internal", "external"] as const).map((t) => (
                      <button
                        className={t === dbType ? "selected" : ""}
                        key={t}
                        aria-pressed={t === dbType}
                        onClick={() => setDbType(t)}
                      >
                        <Icon name={t === "internal" ? "database" : "link"} />
                        {t === "internal" ? "Bases internas" : "Bases externas"}
                        <span>{data.databases.filter((d) => d.type === t).length}</span>
                      </button>
                    ))}
                  </div>
                  <p className="section-explanation">
                    {dbType === "internal"
                      ? "Organizadas por empresa: Hero y Nimbo Producciones. Consulta su motor, clasificación y estado de recuperación."
                      : "Administradas por otra organización. Consulta la propiedad, el acceso autorizado y la dirección de los datos."}
                  </p>
                  {dbType === "internal" ? (
                    <div
                      className="segmented-control company-tabs"
                      aria-label="Empresa de las bases internas"
                    >
                      {(["hero", "nimbo"] as const).map((company) => (
                        <button
                          key={company}
                          className={businessUnit === company ? "selected" : ""}
                          aria-pressed={businessUnit === company}
                          onClick={() => setBusinessUnit(company)}
                        >
                          <Icon name="building" />
                          {company === "hero" ? "Hero" : "Nimbo Producciones"}
                          <span>
                            {
                              data.databases.filter(
                                (d) => d.type === "internal" && d.businessUnit === company,
                              ).length
                            }
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <Catalog
                    key={`${dbType}:${businessUnit}`}
                    module={module}
                    rows={data.databases.filter(
                      (d) =>
                        d.type === dbType &&
                        (d.type !== "internal" || d.businessUnit === businessUnit),
                    )}
                    create={canCreate ? () => setForm({ kind: dbType }) : undefined}
                  />
                </>
              ) : null}
              {["incidents", "requests", "approvals"].includes(module) ? (
                <>
                  <div className="filter-bar">
                    <label className="search-field">
                      <Icon name="search" />
                      <input
                        aria-label="Buscar solicitudes"
                        placeholder="Buscar por título o identificador…"
                        value={ticketQuery}
                        onChange={(e) => setTicketQuery(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label="Filtrar solicitudes por estado"
                      value={ticketStatus}
                      onChange={(e) => setTicketStatus(e.target.value)}
                    >
                      <option value="">Todos los estados</option>
                      <option value="active">Pendientes de resolver</option>
                      {[...new Set(tickets.map((t) => t.status))].map((s) => (
                        <option value={s} key={s}>
                          {labels[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                  {module === "approvals" ? (
                    <p className="section-explanation">
                      Las decisiones de esta demostración solo actualizan el seguimiento local. No
                      conceden accesos reales.
                    </p>
                  ) : null}
                  {tickets
                    .filter(
                      (t) =>
                        `${t.title} ${t.id}`.toLowerCase().includes(ticketQuery.toLowerCase()) &&
                        (!ticketStatus ||
                          (ticketStatus === "active"
                            ? ["open", "in_progress", "pending", "needs_info"].includes(t.status)
                            : t.status === ticketStatus)),
                    )
                    .map((t) => (
                      <Link className="ticket-row" key={t.id} href={`${href(module)}?id=${t.id}`}>
                        <span className="ticket-icon">
                          <Icon name={ticketType === "incident" ? "flag" : "inbox"} />
                        </span>
                        <div>
                          <small>
                            {t.id} · {date(t.createdAt)}
                          </small>
                          <h2>{t.title}</h2>
                          <p>
                            {t.assignee} · {t.category}
                          </p>
                        </div>
                        <Badge value={t.status} />
                        <Icon name="arrow" size={18} />
                      </Link>
                    ))}
                  {!tickets.length ? (
                    <EmptyState
                      title={
                        module === "approvals"
                          ? "No hay solicitudes para revisar"
                          : "Tu seguimiento empieza aquí"
                      }
                      action={
                        canCreate ? (
                          <button onClick={() => setForm({ kind: createKinds[module]! })}>
                            {createLabels[module]}
                          </button>
                        ) : undefined
                      }
                    >
                      {module === "incidents"
                        ? "Reporta un problema para registrar sus avances y comentarios."
                        : "Las solicitudes creadas en esta pestaña aparecerán aquí."}
                    </EmptyState>
                  ) : null}
                  {tickets.length &&
                  !tickets.some(
                    (t) =>
                      `${t.title} ${t.id}`.toLowerCase().includes(ticketQuery.toLowerCase()) &&
                      (!ticketStatus ||
                        (ticketStatus === "active"
                          ? ["open", "in_progress", "pending", "needs_info"].includes(t.status)
                          : t.status === ticketStatus)),
                  ) ? (
                    <EmptyState
                      title="Sin coincidencias"
                      action={
                        <button
                          className="button-secondary"
                          onClick={() => {
                            setTicketQuery("");
                            setTicketStatus("");
                          }}
                        >
                          Limpiar filtros
                        </button>
                      }
                    >
                      Prueba otro título o estado.
                    </EmptyState>
                  ) : null}
                </>
              ) : null}
              {module === "alerts" ? (
                <section className="surface">
                  <p className="section-explanation">
                    Alertas derivadas de estados registrados en la demo. No hay monitoreo automático
                    conectado.
                  </p>
                  {problems.length ? (
                    problems.map((r) => (
                      <Link
                        className="attention-row"
                        href={`${href(resourceModule(r))}?id=${r.id}`}
                        key={r.id}
                      >
                        <span className="attention-icon">
                          <Icon name="flag" />
                        </span>
                        <div>
                          <strong>{r.name}</strong>
                          <small>{r.owner}</small>
                        </div>
                        <Badge value={r.status} />
                        <Icon name="arrow" />
                      </Link>
                    ))
                  ) : (
                    <EmptyState title="Sin alertas registradas">
                      La ausencia de alertas demo no confirma la salud de los sistemas reales.
                    </EmptyState>
                  )}
                </section>
              ) : null}
              {module === "audit" || module === "notifications" ? (
                <section className="surface">
                  {permittedEvents.length ? (
                    <>
                      {module === "notifications" ? (
                        <button
                          className="button-secondary"
                          onClick={() =>
                            commit(
                              {
                                ...data,
                                events: data.events.map((e) =>
                                  canView(e.module, permissions) ? { ...e, read: true } : e,
                                ),
                              },
                              "Notificaciones marcadas como leídas.",
                            )
                          }
                        >
                          Marcar todas como leídas
                        </button>
                      ) : (
                        <p className="subtle">
                          Historial de acciones de esta pestaña. No es la auditoría del servidor.
                        </p>
                      )}
                      {permittedEvents.map((e) => (
                        <div className="activity-row" key={e.id}>
                          <Link href={`${href(e.module)}?id=${e.targetId}`}>
                            <strong>{e.title}</strong>
                            <small>{date(e.at)} · Mi usuario demo</small>
                          </Link>
                          {module === "notifications" ? (
                            e.read ? (
                              <span className="pill">Leída</span>
                            ) : (
                              <button
                                className="text-button"
                                onClick={() =>
                                  commit(
                                    {
                                      ...data,
                                      events: data.events.map((item) =>
                                        item.id === e.id ? { ...item, read: true } : item,
                                      ),
                                    },
                                    "Notificación leída.",
                                  )
                                }
                              >
                                Marcar leída
                              </button>
                            )
                          ) : null}
                        </div>
                      ))}
                    </>
                  ) : (
                    <EmptyState title="Todavía no hay actividad">
                      Los reportes, solicitudes y cambios que registres en la demo aparecerán aquí.
                    </EmptyState>
                  )}
                </section>
              ) : null}
              {module === "documents" ? (
                <div className="guides">
                  {guides.map((g) => (
                    <details className="surface" key={g.title}>
                      <summary>
                        <Icon name="book" />
                        <h2>{g.title}</h2>
                        <Icon name="plus" size={18} />
                      </summary>
                      <p>{g.text}</p>
                    </details>
                  ))}
                </div>
              ) : null}
            </>
          )}
          <footer className="workspace-footer">
            <span>
              HERO CONTROL <span>·</span> Agencia Hero
            </span>
            <Link href={href("documents")}>¿Necesitas orientación?</Link>
          </footer>
        </main>
      </div>
      {form && demo ? (
        <Dialog
          title={
            form.kind === "incident"
              ? "Reportar un problema"
              : form.kind === "request"
                ? "Solicitar acceso"
                : "Nuevo registro demo"
          }
          close={() => setForm(null)}
        >
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          {module === "assets" &&
          ["domain", "hosting", "server", "certificate"].includes(form.kind) ? (
            <label className="field">
              <span>Tipo de activo</span>
              <select
                value={form.kind}
                onChange={(e) => setForm({ kind: e.target.value as FormKind })}
              >
                {["domain", "hosting", "server", "certificate"].map((k) => (
                  <option key={k} value={k}>
                    {labels[k]}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <EntryForm
            key={form.kind}
            kind={form.kind}
            resourceId={form.resourceId}
            businessUnit={businessUnit}
            data={{
              ...data,
              resources: data.resources.filter((r) =>
                visibleModules.some((m) => resourceKinds[m]?.includes(r.kind)),
              ),
              databases: canView("databases", permissions) ? data.databases : [],
            }}
            cancel={() => setForm(null)}
            submit={(entry) => {
              const targetModule: Module =
                entry.kind === "ticket"
                  ? entry.value.type === "incident"
                    ? "incidents"
                    : "requests"
                  : module;
              const next =
                entry.kind === "ticket"
                  ? { ...data, tickets: [entry.value, ...data.tickets] }
                  : entry.kind === "database"
                    ? { ...data, databases: [...data.databases, entry.value] }
                    : { ...data, resources: [...data.resources, entry.value] };
              if (
                commit(
                  withEvent(
                    next,
                    `Registro creado: ${"title" in entry.value ? entry.value.title : entry.value.name}`,
                    entry.value.id,
                    targetModule,
                  ),
                  `Guardado en demo: ${entry.value.id}. No se ha enviado al equipo.`,
                )
              ) {
                setForm(null);
                router.push(`${href(targetModule)}?id=${entry.value.id}`);
              }
            }}
          />
        </Dialog>
      ) : null}
      {!form && selectedResource ? (
        <Dialog title={selectedResource.name} close={closeDetail}>
          <ResourceDetail
            resource={selectedResource}
            data={{
              ...data,
              resources: data.resources.filter((r) =>
                visibleModules.some((m) => resourceKinds[m]?.includes(r.kind)),
              ),
              databases: canView("databases", permissions) ? data.databases : [],
            }}
            failure={error}
            save={
              canCreate
                ? (updated) =>
                    commit(
                      withEvent(
                        "type" in updated
                          ? {
                              ...data,
                              databases: data.databases.map((r) =>
                                r.id === updated.id ? updated : r,
                              ),
                            }
                          : {
                              ...data,
                              resources: data.resources.map((r) =>
                                r.id === updated.id ? updated : r,
                              ),
                            },
                        `Información actualizada: ${updated.name}`,
                        updated.id,
                        module,
                      ),
                      "Información actualizada en la demostración.",
                    )
                : undefined
            }
            report={
              demo && canView("incidents", permissions)
                ? () => report(selectedResource.id)
                : undefined
            }
            request={
              demo && canView("requests", permissions)
                ? () => request(selectedResource.id)
                : undefined
            }
          />
        </Dialog>
      ) : null}
      {!form && selectedTicket ? (
        <Dialog title={selectedTicket.title} close={closeDetail}>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <TicketDetail
            ticket={selectedTicket}
            data={data}
            manage={selectedTicket.type === "incident" ? edit : admin && module === "approvals"}
            assign={() =>
              updateTicket(
                selectedTicket,
                { assignee: "Mi usuario demo" },
                "Incidencia asignada a mi usuario demo.",
              )
            }
            change={(status, reason) =>
              updateTicket(selectedTicket, { status }, `${labels[status]}: ${reason}`)
            }
            comment={(body) => updateTicket(selectedTicket, {}, body)}
          />
        </Dialog>
      ) : null}
      {id && ready && !selectedTicket && !selectedResource && !form ? (
        <Dialog title="Registro no disponible" close={closeDetail}>
          <EmptyState title="No encontramos este registro">
            Puede pertenecer a otra demostración o haber sido eliminado al reiniciar. Vuelve a la
            lista para continuar.
          </EmptyState>
        </Dialog>
      ) : null}
      {reset ? (
        <Dialog title="¿Reiniciar esta demostración?" close={() => setReset(false)}>
          <p>
            Se eliminarán los registros y comentarios demo de tu usuario en esta pestaña. No afecta
            información de la empresa.
          </p>
          <div className="form-actions">
            <button className="button-secondary" onClick={() => setReset(false)}>
              Conservar mis cambios
            </button>
            <button
              onClick={() => {
                if (commit(demoData(), "Demostración reiniciada.")) {
                  setReset(false);
                  closeDetail();
                }
              }}
            >
              Reiniciar demo
            </button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
