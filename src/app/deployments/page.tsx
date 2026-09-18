import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";
import { demoDeployments } from "@/lib/operations/data";

export default async function DeploymentsPage() {
  const user = await requirePermission("view_audit");

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <Link className="back-link" href="/dashboard">
            ← Volver al panel
          </Link>
          <p className="eyebrow">MÓDULO CORE / HISTORIAL</p>
          <h1>Despliegues registrados</h1>
          <p className="lede">Consulta para {user.email}. Esta vista no ejecuta despliegues.</p>
        </div>
        <span className="demo-badge">SOLO REGISTRO</span>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Aplicación</th>
              <th>Entorno</th>
              <th>Versión</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th>Responsable</th>
            </tr>
          </thead>
          <tbody>
            {demoDeployments.map((deployment) => (
              <tr key={deployment.id}>
                <td>
                  <strong>{deployment.application}</strong>
                  <small>{deployment.id}</small>
                </td>
                <td>{deployment.environment}</td>
                <td>{deployment.version}</td>
                <td>
                  <span
                    className={`asset-status ${deployment.status === "Fallido" ? "pendiente" : "operativo"}`}
                  >
                    {deployment.status}
                  </span>
                </td>
                <td>{deployment.date}</td>
                <td>{deployment.actor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
