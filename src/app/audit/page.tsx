import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";
import { demoAuditEvents } from "@/lib/operations/data";

export default async function AuditPage() {
  const user = await requirePermission("view_audit");

  return (
    <main className="app-shell narrow-shell">
      <Link className="back-link" href="/phase-one-check">
        ← Volver a la prueba
      </Link>
      <p className="eyebrow">RUTA PROTEGIDA</p>
      <h1>Auditoría</h1>
      <p>Acceso concedido a {user.email}. La consulta de auditoría está autorizada.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Acción</th>
              <th>Responsable</th>
              <th>Objetivo</th>
              <th>Fecha</th>
              <th>Severidad</th>
            </tr>
          </thead>
          <tbody>
            {demoAuditEvents.map((event) => (
              <tr key={event.id}>
                <td>
                  <strong>{event.action}</strong>
                  <small>{event.id}</small>
                </td>
                <td>{event.actor}</td>
                <td>{event.target}</td>
                <td>{event.date}</td>
                <td>{event.severity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
