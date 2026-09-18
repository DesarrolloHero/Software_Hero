import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";
import { getDemoUsers } from "@/lib/auth/session";
import { roleLabels } from "@/lib/auth/roles";

export default async function UsersPage() {
  await requirePermission("manage_users");
  const users = getDemoUsers();

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <Link className="back-link" href="/dashboard">
            ← Volver al panel
          </Link>
          <p className="eyebrow">OPERACIÓN / ACCESOS</p>
          <h1>Usuarios internos</h1>
          <p className="lede">
            Identidades locales de prueba. La gestión real se habilitará con el proveedor aprobado.
          </p>
        </div>
        <span className="demo-badge">DATOS DEMO</span>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <strong>{user.name}</strong>
                  <small>{user.id}</small>
                </td>
                <td>{user.email}</td>
                <td>{roleLabels[user.role]}</td>
                <td>
                  <span className="asset-status operativo">Activo para pruebas</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
