import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { getEmployeeWorkspace } from "@/server/work/data";
import { MyWorkScreen } from "./screen";
import "./work.css";

export default async function MyWorkPage() {
  const data = await getEmployeeWorkspace();
  return (
    <WorkspaceShell
      module="dashboard"
      name={data.identity.user.displayName}
      roleLabel={roleLabels[data.membership.role]}
      permissions={data.permissions}
      organizationName={data.membership.organization.name}
      unreadCount={data.notifications.filter((notification) => !notification.read_at).length}
    >
      <div className="work-page">
        <header className="work-header">
          <div>
            <p className="eyebrow">MI ESPACIO DE TRABAJO</p>
            <h1>Hola, {data.identity.user.displayName}</h1>
            <p>{data.membership.organization.name}</p>
          </div>
        </header>
        <MyWorkScreen
          userName={data.identity.user.displayName}
          tasks={data.tasks}
          events={data.events}
          notifications={data.notifications}
          requests={data.requests}
        />
      </div>
    </WorkspaceShell>
  );
}
