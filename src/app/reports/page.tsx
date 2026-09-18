import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";
import { getAssetSummary } from "@/lib/assets/data";

export default async function ReportsPage() {
  const user = await requirePermission("view_audit");
  const summary = getAssetSummary();

  return (
    <main className="app-shell narrow-shell">
      <Link className="back-link" href="/dashboard">
        ← Volver al panel
      </Link>
      <p className="eyebrow">OPERACIÓN / REPORTES</p>
      <h1>Reporte de inventario</h1>
      <p className="lede">
        Resumen demo generado para {user.email}. La exportación aún está deshabilitada.
      </p>
      <section className="panel report-summary">
        <span className="muted-label">Resumen actual</span>
        <div className="metric-row">
          <div>
            <strong>{summary.total}</strong>
            <span>Total</span>
          </div>
          <div>
            <strong>{summary.operational}</strong>
            <span>Operativos</span>
          </div>
          <div>
            <strong>{summary.pending}</strong>
            <span>Pendientes</span>
          </div>
        </div>
      </section>
    </main>
  );
}
