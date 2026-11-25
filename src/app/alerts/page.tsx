import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { getEmployeeWorkspace } from "@/server/work/data";
import { NotificationsScreen } from "@/app/notifications/notifications-screen";
import "../my-work/work.css";

const alertTypes = new Set([
  "task_due",
  "deployment_down",
  "system_alert",
  "security_alert",
  "request_submitted",
  "request_needs_info",
  "request_assigned",
  "request_due",
]);

export default async function AlertsPage() {
  const data = await getEmployeeWorkspace();
  const alerts = data.notifications.filter((notification) => alertTypes.has(notification.type));
  return (
    <WorkspaceShell
      module="alerts"
      name={data.identity.user.displayName}
      roleLabel={roleLabels[data.membership.role]}
      permissions={data.permissions}
      organizationName={data.membership.organization.name}
      unreadCount={data.notifications.filter((notification) => !notification.read_at).length}
    >
      <div className="work-page notifications-page">
        <header className="work-header">
          <div>
            <p className="eyebrow">OPERACIÓN / SEGURIDAD</p>
            <h1>Alertas</h1>
            <p>{data.membership.organization.name} · situaciones que requieren atención</p>
          </div>
          <Link href="/dashboard">Panel principal</Link>
        </header>
        <nav className="work-links" aria-label="Navegación operativa">
          <Link href="/my-work">Mi trabajo</Link>
          <Link href="/workspace/notifications">Notificaciones</Link>
        </nav>
        <NotificationsScreen
          notifications={alerts}
          itemLabel="alerta"
          itemLabelPlural="alertas"
          emptyTitle="Sin alertas activas"
          emptyDescription="Las tareas y solicitudes próximas a vencer, las solicitudes que requieren atención y los incidentes operativos aparecerán aquí."
        />
      </div>
    </WorkspaceShell>
  );
}
