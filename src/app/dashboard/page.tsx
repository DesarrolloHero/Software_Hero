import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getRolePermissions, roleLabels } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getAssetSummary } from "@/lib/assets/data";

export default async function DashboardPage() {
  const user = await requireUser();
  const summary = getAssetSummary();

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">HERO CONTROL</p>
          <h1>Panel de fundaciones</h1>
        </div>
        <form action={logout}>
          <button className="button-secondary" type="submit">Cerrar sesión</button>
        </form>
      </header>
      <section className="profile-strip">
        <div>
          <span className="muted-label">Sesión activa</span>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
        <div>
          <span className="muted-label">Rol</span>
          <strong>{roleLabels[user.role]}</strong>
        </div>
      </section>
      <section className="content-grid">
        <article className="panel">
          <span className="status-dot">●</span>
          <span className="muted-label">Fase 1</span>
          <h2>Fundaciones protegidas</h2>
          <p>La sesión y las decisiones de autorización se comprueban en servidor.</p>
          <Link className="text-link" href="/phase-one-check">Abrir verificación manual →</Link>
        </article>
        <article className="panel">
          <span className="muted-label">Inventario demo</span>
          <div className="metric-row">
            <div><strong>{summary.total}</strong><span>Activos</span></div>
            <div><strong>{summary.operational}</strong><span>Operativos</span></div>
            <div><strong>{summary.needsReview + summary.pending}</strong><span>Por revisar</span></div>
          </div>
          <Link className="text-link" href="/assets">Abrir inventario →</Link>
        </article>
        <article className="panel">
          <span className="muted-label">Permisos de esta sesión</span>
          <ul className="permission-list">
            {getRolePermissions(user.role).map((permission) => (
              <li key={permission}>{permission}</li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}