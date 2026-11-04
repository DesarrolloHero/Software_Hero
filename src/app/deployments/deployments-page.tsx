import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { unstable_cache } from "next/cache";
import { createDeploymentFormAction } from "./actions";
import { DeploymentRefresh } from "./deployment-refresh";
import "./deployments.css";
import "./deployments-form.css";

type DeploymentRow = {
  id: string;
  organization_id: string;
  name: string;
  domain: string;
  hosting_provider: string;
  environment: string;
  repository_url: string | null;
  hosting_url: string | null;
};
type Health = {
  status: "online" | "offline" | "degraded";
  httpStatus: number | null;
  responseMs: number;
};

async function checkSite(domain: string): Promise<Health> {
  const started = Date.now();
  try {
    const response = await fetch(`https://${domain}`, {
      method: "HEAD",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const responseMs = Date.now() - started;
    return {
      status:
        response.status >= 200 && response.status < 400
          ? "online"
          : response.status >= 500
            ? "offline"
            : "degraded",
      httpStatus: response.status,
      responseMs,
    };
  } catch {
    return { status: "offline", httpStatus: null, responseMs: Date.now() - started };
  }
}
const checkSiteCached = (domain: string) =>
  unstable_cache(() => checkSite(domain), ["deployment-health", domain], {
    revalidate: 60,
  })();
export async function DeploymentsPage() {
  const { identity, effective } = await requireEffectivePermission("view_deployments");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const memberships = identity.memberships.filter((item) => item.status === "active");
  const scopedMemberships = effective.role === "owner" ? memberships : [membership];
  const organizationIds = scopedMemberships.map((item) => item.organization.id);
  const organizationNames = new Map(
    scopedMemberships.map((item) => [item.organization.id, item.organization.name]),
  );
  const client = await createSupabaseServerClient();
  const result = await client
    .from("web_deployments")
    .select(
      "id,organization_id,name,domain,hosting_provider,environment,repository_url,hosting_url",
    )
    .in("organization_id", organizationIds)
    .order("name");
  if (result.error) throw new Error("Websites inventory unavailable");
  const rows = (result.data ?? []) as DeploymentRow[];
  const health = await Promise.all(rows.map((row) => checkSiteCached(row.domain)));
  const canManage = effective.permissions.includes("manage_deployments");
  return (
    <WorkspaceShell
      module="deployments"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <div className="deployments-shell">
        <DeploymentRefresh />
        <header className="deployments-header">
          <div>
            <Link className="deployments-back" href="/dashboard">
              ← Volver al panel
            </Link>
            <p className="eyebrow">INFRAESTRUCTURA / DESPLIEGUES</p>
            <h1>Mis sitios web</h1>
            <p>Disponibilidad y accesos de {membership.organization.name}.</p>
          </div>
          <span className="deployments-badge">{rows.length} sitios registrados</span>
        </header>
        <section className="deployments-card">
          <div className="deployments-card-heading">
            <div>
              <p className="eyebrow">MONITOREO</p>
              <h2>Estado de tus páginas</h2>
            </div>
            <span>Comprobado ahora</span>
          </div>
          {rows.length ? (
            <div className="deployments-table-wrap">
              <table className="deployments-table">
                <thead>
                  <tr>
                    <th>Sitio</th>
                    <th>Organización</th>
                    <th>Estado</th>
                    <th>Respuesta</th>
                    <th>Hosting</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const current = health[index];
                    return (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.name}</strong>
                          <span>{row.domain}</span>
                        </td>
                        <td>{organizationNames.get(row.organization_id) ?? "Organización"}</td>
                        <td>
                          <span className={`deployment-status deployment-${current.status}`}>
                            <i />
                            {current.status === "online"
                              ? "Disponible"
                              : current.status === "offline"
                                ? "No disponible"
                                : "Revisar"}
                          </span>
                          {current.httpStatus ? <small>HTTP {current.httpStatus}</small> : null}
                        </td>
                        <td>{current.responseMs} ms</td>
                        <td>{row.hosting_provider}</td>
                        <td className="deployment-actions">
                          {row.hosting_url ? (
                            <a href={row.hosting_url} target="_blank" rel="noreferrer">
                              Hostinger
                            </a>
                          ) : null}
                          {row.repository_url ? (
                            <a href={row.repository_url} target="_blank" rel="noreferrer">
                              Repositorio
                            </a>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="deployments-empty">
              <h2>No hay sitios registrados</h2>
              <p>Agrega un dominio para empezar a monitorear su disponibilidad.</p>
            </div>
          )}
        </section>
        {canManage ? (
          <section className="deployments-card deployments-create-card">
            <div className="deployments-card-heading">
              <div>
                <p className="eyebrow">ADMINISTRACIÓN</p>
                <h2>Agregar sitio al monitoreo</h2>
              </div>
            </div>
            <form className="deployments-form" action={createDeploymentFormAction}>
              {scopedMemberships.length === 1 ? (
                <input
                  type="hidden"
                  name="organizationId"
                  value={scopedMemberships[0].organization.id}
                />
              ) : (
                <label>
                  Organización
                  <select name="organizationId" defaultValue={membership.organization.id}>
                    {scopedMemberships.map((item) => (
                      <option key={item.organization.id} value={item.organization.id}>
                        {item.organization.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Nombre
                <input name="name" required maxLength={160} placeholder="Mi sitio web" />
              </label>
              <label>
                Dominio
                <input name="domain" required maxLength={253} placeholder="ejemplo.com" />
              </label>
              <label>
                Proveedor
                <select name="hostingProvider" defaultValue="Hostinger">
                  <option>Hostinger</option>
                  <option>Vercel</option>
                  <option>Otro</option>
                </select>
              </label>
              <label>
                Entorno
                <select name="environment" defaultValue="production">
                  <option value="production">Producción</option>
                  <option value="staging">Pruebas</option>
                  <option value="development">Desarrollo</option>
                </select>
              </label>
              <label>
                Panel de hosting (opcional)
                <input name="hostingUrl" type="url" placeholder="https://hpanel.hostinger.com/" />
              </label>
              <label>
                Repositorio (opcional)
                <input
                  name="repositoryUrl"
                  type="url"
                  placeholder="https://github.com/organizacion/proyecto"
                />
              </label>
              <button type="submit">Agregar al monitoreo</button>
            </form>
          </section>
        ) : null}
        <p className="deployments-note">
          La comprobación verifica la disponibilidad pública del dominio. Las claves de Hostinger,
          SFTP y Git deben permanecer únicamente en el servidor.
        </p>
      </div>
    </WorkspaceShell>
  );
}
