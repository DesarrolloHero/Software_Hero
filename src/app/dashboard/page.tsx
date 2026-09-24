import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { roleLabels } from "@/lib/auth/roles";
import { requireSessionContext } from "@/server/auth/current";
import { getAssetSummary } from "@/lib/assets/data";

export default async function DashboardPage() {
  const { identity, effective, membership } = await requireSessionContext();
  const summary = getAssetSummary();

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">HERO CONTROL</p>
          <h1>Panel de fundaciones</h1>
        </div>
        <form action={logout}>
          <button className="button-secondary" type="submit">
            Cerrar sesión
          </button>
        </form>
      </header>
      <section className="profile-strip">
        <div>
          <span className="muted-label">Sesión activa</span>
          <strong>{identity.user.displayName}</strong>
          <span>{identity.user.email}</span>
        </div>
        <div>
          <span className="muted-label">Rol</span>
          <strong>{roleLabels[membership.role]}</strong>
          <span>{membership.organization.name}</span>
        </div>
      </section>
      <section className="content-grid">
        <article className="panel">
          <span className="status-dot">●</span>
          <span className="muted-label">Fase 1</span>
          <h2>Fundaciones protegidas</h2>
          <p>La sesión y las decisiones de autorización se comprueban en servidor.</p>
          <Link className="text-link" href="/phase-one-check">
            Abrir verificación manual →
          </Link>
        </article>
        <article className="panel">
          <span className="muted-label">Operación</span>
          <h2>Control interno</h2>
          <p>Accesos, alertas, reportes y continuidad permanecen en modo preliminar.</p>
          <div className="link-stack">
            <Link className="text-link" href="/users">
              Usuarios →
            </Link>
            <Link className="text-link" href="/alerts">
              Alertas →
            </Link>
            <Link className="text-link" href="/reports">
              Reportes →
            </Link>
            <Link className="text-link" href="/backups">
              Respaldos →
            </Link>
          </div>
        </article>
        <article className="panel">
          <span className="muted-label">Inventario demo</span>
          <div className="metric-row">
            <div>
              <strong>{summary.total}</strong>
              <span>Activos</span>
            </div>
            <div>
              <strong>{summary.operational}</strong>
              <span>Operativos</span>
            </div>
            <div>
              <strong>{summary.needsReview + summary.pending}</strong>
              <span>Por revisar</span>
            </div>
          </div>
          <Link className="text-link" href="/assets">
            Abrir inventario →
          </Link>
        </article>
        <article className="panel">
          <span className="muted-label">Operación controlada</span>
          <h2>Historial y auditoría</h2>
          <p>Los despliegues solo se registran; las acciones reales siguen deshabilitadas.</p>
          <div className="link-stack">
            <Link className="text-link" href="/deployments">
              Ver despliegues →
            </Link>
            <Link className="text-link" href="/audit">
              Ver auditoría →
            </Link>
          </div>
        </article>
        <article className="panel">
          <span className="muted-label">Permisos de esta sesión</span>
          <ul className="permission-list">
            {effective.permissions.map((permission) => (
              <li key={permission}>{permission}</li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}
