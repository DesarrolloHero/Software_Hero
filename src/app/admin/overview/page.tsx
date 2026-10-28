import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import "./overview.css";

type CountKey =
  | "requestsOpen"
  | "requestsPending"
  | "requestsApproved"
  | "requestsResolved"
  | "requestsClosed"
  | "tasksPending"
  | "tasksInProgress"
  | "tasksCompleted"
  | "tasksBlocked"
  | "activePeople"
  | "activeClients"
  | "activeProviders";
type RecentRequest = { code: string | null; title: string; status: string; priority: string };
type Workload = { name: string; count: number };

async function countRows(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  table: string,
  organizationId: string,
  filters: Record<string, string>,
) {
  let query = client
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId);
  for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
  const { count, error } = await query;
  if (error) throw new Error(`Overview ${table} unavailable`);
  return count ?? 0;
}

export default async function OwnerOverviewPage() {
  const { identity, effective } = await requireEffectivePermission("manage_work");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const organizationId = membership.organization.id;
  const client = await createSupabaseServerClient();

  const countEntries: [CountKey, Promise<number>][] = [
    ["requestsOpen", countRows(client, "internal_requests", organizationId, { status: "open" })],
    [
      "requestsPending",
      countRows(client, "internal_requests", organizationId, { status: "pending" }),
    ],
    [
      "requestsApproved",
      countRows(client, "internal_requests", organizationId, { status: "approved" }),
    ],
    [
      "requestsResolved",
      countRows(client, "internal_requests", organizationId, { status: "resolved" }),
    ],
    [
      "requestsClosed",
      countRows(client, "internal_requests", organizationId, { status: "closed" }),
    ],
    ["tasksPending", countRows(client, "work_tasks", organizationId, { status: "pending" })],
    ["tasksInProgress", countRows(client, "work_tasks", organizationId, { status: "in_progress" })],
    ["tasksCompleted", countRows(client, "work_tasks", organizationId, { status: "completed" })],
    ["tasksBlocked", countRows(client, "work_tasks", organizationId, { status: "blocked" })],
    [
      "activePeople",
      countRows(client, "personnel_employees", organizationId, { employment_status: "active" }),
    ],
    ["activeClients", countRows(client, "clients", organizationId, { status: "active" })],
    ["activeProviders", countRows(client, "providers", organizationId, { status: "active" })],
  ];
  const countValues = await Promise.all(countEntries.map(([, value]) => value));
  const counts = Object.fromEntries(
    countEntries.map(([key], index) => [key, countValues[index]]),
  ) as Record<CountKey, number>;

  const [recentResult, peopleResult, assignmentsResult] = await Promise.all([
    client
      .from("internal_requests")
      .select("code,title,status,priority")
      .eq("organization_id", organizationId)
      .neq("status", "draft")
      .order("updated_at", { ascending: false })
      .limit(6),
    client.rpc("work_people", { org: organizationId }),
    client
      .from("work_task_assignees")
      .select("user_id,task_id")
      .eq("organization_id", organizationId),
  ]);
  if (recentResult.error || peopleResult.error || assignmentsResult.error)
    throw new Error("Overview activity unavailable");

  const people = new Map<string, string>(
    (peopleResult.data ?? []).map((person: { user_id: string; full_name: string }) => [
      person.user_id,
      person.full_name,
    ]),
  );
  const workloadMap = new Map<string, number>();
  for (const assignment of assignmentsResult.data ?? [])
    workloadMap.set(assignment.user_id, (workloadMap.get(assignment.user_id) ?? 0) + 1);
  const workload: Workload[] = [...workloadMap.entries()]
    .map(([userId, count]) => ({ name: people.get(userId) ?? "Usuario activo", count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const requestTotal =
    counts.requestsOpen +
    counts.requestsPending +
    counts.requestsApproved +
    counts.requestsResolved +
    counts.requestsClosed;
  const taskTotal =
    counts.tasksPending + counts.tasksInProgress + counts.tasksCompleted + counts.tasksBlocked;
  const statusLabel: Record<string, string> = {
    open: "Abierta",
    pending: "Pendiente",
    approved: "Aprobada",
    resolved: "Resuelta",
    closed: "Cerrada",
  };

  return (
    <WorkspaceShell
      module="dashboard"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <div className="overview-shell">
        <header className="overview-header">
          <div>
            <p className="eyebrow">OWNER / RESULTADOS</p>
            <h1>Vista general de la empresa</h1>
            <p>{membership.organization.name} · actividad y resultados operativos</p>
          </div>
          <nav className="overview-actions" aria-label="Navegación administrativa">
            <Link href="/dashboard">Volver al panel</Link>
            <Link href="/admin/work">Tareas y calendario</Link>
          </nav>
        </header>

        <section className="overview-kpis" aria-label="Indicadores principales">
          <article>
            <span>Solicitudes activas</span>
            <strong>
              {counts.requestsOpen + counts.requestsPending + counts.requestsApproved}
            </strong>
            <small>de {requestTotal} registradas</small>
          </article>
          <article>
            <span>Tareas abiertas</span>
            <strong>{counts.tasksPending + counts.tasksInProgress + counts.tasksBlocked}</strong>
            <small>de {taskTotal} registradas</small>
          </article>
          <article>
            <span>Personal activo</span>
            <strong>{counts.activePeople}</strong>
            <small>personas vinculadas</small>
          </article>
          <article>
            <span>Clientes activos</span>
            <strong>{counts.activeClients}</strong>
            <small>relaciones comerciales</small>
          </article>
          <article>
            <span>Proveedores activos</span>
            <strong>{counts.activeProviders}</strong>
            <small>servicios registrados</small>
          </article>
        </section>

        <div className="overview-grid">
          <section className="overview-card">
            <div className="overview-card-heading">
              <div>
                <p className="eyebrow">FLUJO OPERATIVO</p>
                <h2>Solicitudes</h2>
              </div>
              <strong>{requestTotal}</strong>
            </div>
            <div className="overview-bars">
              {(["open", "pending", "approved", "resolved", "closed"] as const).map((status) => {
                const value =
                  counts[`requests${status[0].toUpperCase()}${status.slice(1)}` as CountKey];
                const width = requestTotal
                  ? Math.max((value / requestTotal) * 100, value ? 7 : 0)
                  : 0;
                return (
                  <div className="overview-bar-row" key={status}>
                    <span>{statusLabel[status]}</span>
                    <div>
                      <i style={{ width: `${width}%` }} />
                    </div>
                    <b>{value}</b>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="overview-card">
            <div className="overview-card-heading">
              <div>
                <p className="eyebrow">EJECUCIÓN</p>
                <h2>Tareas</h2>
              </div>
              <strong>{taskTotal}</strong>
            </div>
            <div className="overview-bars">
              {(["pending", "in_progress", "blocked", "completed"] as const).map((status) => {
                const key =
                  `tasks${status === "in_progress" ? "InProgress" : status[0].toUpperCase() + status.slice(1)}` as CountKey;
                const value = counts[key];
                const width = taskTotal ? Math.max((value / taskTotal) * 100, value ? 7 : 0) : 0;
                return (
                  <div className="overview-bar-row" key={status}>
                    <span>
                      {
                        {
                          pending: "Pendientes",
                          in_progress: "En progreso",
                          blocked: "Bloqueadas",
                          completed: "Completadas",
                        }[status]
                      }
                    </span>
                    <div>
                      <i style={{ width: `${width}%` }} />
                    </div>
                    <b>{value}</b>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="overview-card">
            <div className="overview-card-heading">
              <div>
                <p className="eyebrow">DISTRIBUCIÓN</p>
                <h2>Carga por persona</h2>
              </div>
            </div>
            {workload.length ? (
              <div className="overview-workload">
                {workload.map((item) => (
                  <div key={item.name}>
                    <span>{item.name}</span>
                    <b>
                      {item.count} {item.count === 1 ? "tarea" : "tareas"}
                    </b>
                  </div>
                ))}
              </div>
            ) : (
              <p className="overview-empty">Todavía no hay tareas asignadas.</p>
            )}
          </section>
          <section className="overview-card overview-recent">
            <div className="overview-card-heading">
              <div>
                <p className="eyebrow">ÚLTIMA ACTIVIDAD</p>
                <h2>Solicitudes recientes</h2>
              </div>
              <Link href="/workspace/requests">Ver todas</Link>
            </div>
            {recentResult.data?.length ? (
              <div className="overview-request-list">
                {(recentResult.data as RecentRequest[]).map((request) => (
                  <div key={request.code ?? request.title}>
                    <span>{request.code ?? "Sin código"}</span>
                    <strong>{request.title}</strong>
                    <em>
                      {statusLabel[request.status] ?? request.status} · {request.priority}
                    </em>
                  </div>
                ))}
              </div>
            ) : (
              <p className="overview-empty">No hay solicitudes enviadas todavía.</p>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
