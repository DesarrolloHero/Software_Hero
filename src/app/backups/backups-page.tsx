import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import "./backups.css";

export async function BackupsPage() {
  const { identity, effective } = await requireEffectivePermission("view_deployments");
  const membership = identity.memberships.find((item) => item.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const memberships = identity.memberships.filter((item) => item.status === "active");
  const scopedMemberships = effective.role === "owner" ? memberships : [membership];
  const organizationIds = scopedMemberships.map((item) => item.organization.id);
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("deployment_backups")
    .select(
      "id,file_name,status,size_bytes,expires_at,created_at,object_path,web_deployments(name,domain)",
    )
    .in("organization_id", organizationIds)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("Backups unavailable");
  const backups = await Promise.all(
    (data ?? []).map(async (backup) => {
      if (backup.status !== "ready" || !backup.object_path) return { ...backup, downloadUrl: null };
      const signed = await client.storage
        .from("deployment-backups")
        .createSignedUrl(backup.object_path, 600);
      return { ...backup, downloadUrl: signed.data?.signedUrl ?? null };
    }),
  );
  return (
    <WorkspaceShell
      module="backups"
      name={identity.user.displayName}
      roleLabel={roleLabels[effective.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <div className="backups-shell">
        <header className="backups-header">
          <div>
            <Link href="/dashboard">← Volver al panel</Link>
            <p className="eyebrow">INFRAESTRUCTURA / RESPALDOS</p>
            <h1>Respaldos temporales</h1>
            <p>Los archivos se conservan durante 24 horas y luego se eliminan.</p>
          </div>
          <Link className="backups-action" href="/workspace/deployments">
            Crear respaldo desde Despliegues
          </Link>
        </header>
        <section className="backups-card">
          {backups.length ? (
            <div className="backups-list">
              {backups.map((backup) => {
                const site = Array.isArray(backup.web_deployments)
                  ? backup.web_deployments[0]
                  : backup.web_deployments;
                return (
                  <article key={backup.id}>
                    <div>
                      <strong>{backup.file_name}</strong>
                      <span>
                        {site?.name ?? site?.domain ?? "Sitio web"} ·{" "}
                        {new Date(backup.created_at).toLocaleString("es-CO")}
                      </span>
                    </div>
                    <div>
                      <b className={`backup-status backup-${backup.status}`}>
                        {backup.status === "ready"
                          ? "Listo"
                          : backup.status === "processing"
                            ? "Procesando"
                            : backup.status === "expired"
                              ? "Expirado"
                              : "Fallido"}
                      </b>
                      {backup.downloadUrl ? <a href={backup.downloadUrl}>Descargar</a> : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="backups-empty">
              <h2>Aún no hay respaldos</h2>
              <p>Cuando conectemos Hostinger, cada descarga generará primero un respaldo aquí.</p>
            </div>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
