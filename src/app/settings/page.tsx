import { requireSessionContext } from "@/server/auth/current";
import { roleLabels } from "@/lib/auth/roles";
import { canView } from "@/lib/workspace/model";
import { WorkspaceShell } from "@/components/workspace/shell";
import { ThemeSettings } from "@/components/theme/theme-settings";
import { usesDemoAuth } from "@/server/auth/mode";
import { AccountSettings } from "./account-settings";

export default async function SettingsPage() {
  const { identity, effective, membership } = await requireSessionContext();
  if (!canView("settings", effective.permissions)) return null;

  return (
    <WorkspaceShell
      module="settings"
      name={identity.user.displayName}
      roleLabel={roleLabels[membership.role]}
      permissions={effective.permissions}
      organizationName={membership.organization.name}
    >
      <section className="settings-page" aria-labelledby="settings-title">
        <div className="page-heading">
          <div>
            <span className="section-kicker">PREFERENCIAS</span>
            <h1 id="settings-title">Ajustes.</h1>
            <p>Personaliza tu experiencia en Hero Control.</p>
          </div>
        </div>
        <div className="settings-grid">
          <ThemeSettings />
          <AccountSettings
            displayName={identity.user.displayName}
            email={identity.user.email}
            connected={!usesDemoAuth()}
          />
        </div>
      </section>
    </WorkspaceShell>
  );
}
