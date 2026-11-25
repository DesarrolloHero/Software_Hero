import { notFound, redirect } from "next/navigation";
import { WorkspacePage } from "@/components/workspace/server-page";
import { RequestsPage } from "@/components/requests/page";
import NotificationsPage from "@/app/notifications/page";
import AlertsPage from "@/app/alerts/page";
import { DeploymentsPage } from "@/app/deployments/deployments-page";
import { BackupsPage } from "@/app/backups/backups-page";
import SettingsPage from "@/app/settings/page";
import { ApplicationsPage } from "@/components/applications/server-page";
import { usesDemoAuth } from "@/server/auth/mode";
import { modulePaths, routeModuleKeys, type Module } from "@/lib/workspace/model";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { module } = await params;
  if (!routeModuleKeys.includes(module as Module)) notFound();
  if (modulePaths[module as Module] !== `/workspace/${module}`) {
    redirect(modulePaths[module as Module]);
  }
  if (module === "requests") {
    const query = await searchParams;
    return (
      <RequestsPage
        params={Object.fromEntries(
          Object.entries(query).map(([key, value]) => [
            key,
            Array.isArray(value) ? value[0] : value,
          ]),
        )}
      />
    );
  }
  if (module === "notifications") return <NotificationsPage />;
  if (module === "alerts") return <AlertsPage />;
  if (module === "deployments") return <DeploymentsPage />;
  if (module === "backups") return <BackupsPage />;
  if (module === "settings") return <SettingsPage />;
  if (module === "applications" && !usesDemoAuth()) return <ApplicationsPage />;
  if (module === "approvals") {
    return <RequestsPage params={{ tab: "all", status: "pending" }} view="approvals" />;
  }
  return <WorkspacePage module={module as Module} />;
}
