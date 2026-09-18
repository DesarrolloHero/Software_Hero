import Link from "next/link";
import { getRolePermissions, roleLabels, type Permission } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";

const checks: Array<{ label: string; permission: Permission; href: string }> = [
  { label: "Administrar usuarios y roles", permission: "manage_users", href: "/admin" },
  { label: "Editar activos", permission: "edit_assets", href: "/operations" },
  { label: "Consultar auditoría", permission: "view_audit", href: "/audit" },
  { label: "Consultar inventario de activos", permission: "view_assets", href: "/assets" },
];

export default async function PhaseOneCheckPage() {
  const user = await requireUser();
  const allowed = getRolePermissions(user.role);

  return (
    <main className="app-shell narrow-shell">
      <Link className="back-link" href="/dashboard">
        ← Volver al panel
      </Link>
      <p className="eyebrow">PRUEBA MANUAL</p>
      <h1>Autenticación y roles</h1>
      <p className="lede">
        Usuario actual: <strong>{user.email}</strong> · {roleLabels[user.role]}
      </p>
      <div className="check-list">
        {checks.map((check) => {
          const canAccess = allowed.includes(check.permission);
          return (
            <article className="check-row" key={check.permission}>
              <div>
                <span className={canAccess ? "check-state allowed" : "check-state denied"}>
                  {canAccess ? "PERMITIDO" : "BLOQUEADO"}
                </span>
                <h2>{check.label}</h2>
                <p>Permiso de servidor: {check.permission}</p>
              </div>
              <Link className="button-secondary" href={check.href}>
                Probar ruta
              </Link>
            </article>
          );
        })}
      </div>
    </main>
  );
}
