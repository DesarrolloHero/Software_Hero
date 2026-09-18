import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";

export default async function AdminPage() {
  const user = await requirePermission("manage_users");

  return (
    <main className="app-shell narrow-shell">
      <Link className="back-link" href="/phase-one-check">
        ← Volver a la prueba
      </Link>
      <p className="eyebrow">RUTA PROTEGIDA</p>
      <h1>Administración de usuarios</h1>
      <p>Acceso concedido a {user.email}. Este permiso pertenece al propietario.</p>
    </main>
  );
}
