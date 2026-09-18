import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";

export default async function BackupsPage() {
  const user = await requirePermission("manage_users");

  return (
    <main className="app-shell narrow-shell">
      <Link className="back-link" href="/dashboard">
        ← Volver al panel
      </Link>
      <p className="eyebrow">OPERACIÓN / CONTINUIDAD</p>
      <h1>Respaldos y recuperación</h1>
      <p className="lede">
        Control preliminar para {user.email}. No hay respaldos reales conectados.
      </p>
      <article className="panel">
        <span className="muted-label">Estado</span>
        <h2>Proveedor pendiente</h2>
        <p>
          Antes de habilitar respaldos o restauraciones se deben definir RPO, RTO, retención y
          procedimiento de aprobación.
        </p>
      </article>
    </main>
  );
}
