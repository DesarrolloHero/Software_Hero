import Link from "next/link";
import { requirePermission } from "@/lib/auth/authorization";
import { demoAssets } from "@/lib/assets/data";

export default async function AssetsPage() {
  const user = await requirePermission("view_assets");

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <Link className="back-link" href="/dashboard">
            ← Volver al panel
          </Link>
          <p className="eyebrow">MÓDULO CORE / INVENTARIO</p>
          <h1>Activos digitales</h1>
          <p className="lede">
            Vista de consulta para {user.email}. Los datos actuales son demostrativos.
          </p>
        </div>
        <span className="demo-badge">DATOS DEMO</span>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Activo</th>
              <th>Tipo</th>
              <th>Proveedor</th>
              <th>Entorno</th>
              <th>Estado</th>
              <th>Verificación</th>
            </tr>
          </thead>
          <tbody>
            {demoAssets.map((asset) => (
              <tr key={asset.id}>
                <td>
                  <strong>{asset.name}</strong>
                  <small>{asset.id}</small>
                </td>
                <td>{asset.type}</td>
                <td>{asset.provider}</td>
                <td>{asset.environment}</td>
                <td>
                  <span className={`asset-status ${asset.status.toLowerCase()}`}>
                    {asset.status}
                  </span>
                </td>
                <td>{asset.lastVerified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
