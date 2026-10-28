import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { getEmployeeWorkspace } from "@/server/work/data";
import { NotificationsScreen } from "./notifications-screen";
import "../my-work/work.css";

export default async function NotificationsPage() {
  const data = await getEmployeeWorkspace();
  return (
    <WorkspaceShell
      module="notifications"
      name={data.identity.user.displayName}
      roleLabel={roleLabels[data.membership.role]}
      permissions={data.permissions}
      organizationName={data.membership.organization.name}
      unreadCount={data.notifications.filter((notification) => !notification.read_at).length}
    >
      <div className="work-page notifications-page">
        <header className="work-header">
          <div>
            <p className="eyebrow">MI ESPACIO DE TRABAJO</p>
            <h1>Notificaciones</h1>
            <p>{data.membership.organization.name} · novedades de tu trabajo</p>
          </div>
          <Link href="/dashboard">Panel principal</Link>
        </header>
        <nav className="work-links" aria-label="Directorios">
          <Link href="/my-work">Mi trabajo</Link>
          <Link href="/workspace/requests">Mis solicitudes</Link>
        </nav>
        <NotificationsScreen notifications={data.notifications} />
      </div>
    </WorkspaceShell>
  );
}
