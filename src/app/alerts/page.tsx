import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";

const alerts = [
  {
    title: "Activo sin verificar",
    target: "ejemplo-agencia.test",
    severity: "Revisión requerida",
    date: "Pendiente",
  },
  {
    title: "Proveedor de hosting pendiente",
    target: "Hosting de demostración",
    severity: "Información",
    date: "Pendiente",
  },
];

export default async function AlertsPage() {
  const user = await requirePermission("view_audit");

  return (
    <main className="app-shell narrow-shell">
      <Link className="back-link" href="/dashboard">
        ← Volver al panel
      </Link>
      <p className="eyebrow">OPERACIÓN / ALERTAS</p>
      <h1>Alertas y notificaciones</h1>
      <p className="lede">
        Vista preliminar para {user.email}. No se envían notificaciones todavía.
      </p>
      <div className="check-list">
        {alerts.map((alert) => (
          <article className="check-row" key={alert.title}>
            <div>
              <span className="check-state denied">{alert.severity}</span>
              <h2>{alert.title}</h2>
              <p>
                {alert.target} · {alert.date}
              </p>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
