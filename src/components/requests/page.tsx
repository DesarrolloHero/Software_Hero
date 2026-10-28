import { Suspense } from "react";
import { requestContext, loadRequests } from "@/server/requests/service";
import { RequestsScreen } from "./screen";
import "./requests.css";

export function RequestsLoading() {
  return (
    <div className="requests-loading" role="status" aria-busy="true">
      <h1>Mis solicitudes</h1>
      <p>Consultando tu espacio de trabajo…</p>
      <div className="surface" />
      <div className="surface" />
    </div>
  );
}
async function Content({
  params,
  view,
}: {
  params: Record<string, string | undefined>;
  view: "requests" | "approvals";
}) {
  const context = await requestContext();
  const resolvedParams =
    !params.tab && context.effective.permissions.includes("view_all_requests")
      ? { ...params, tab: "all" }
      : params;
  const data = await loadRequests(context, resolvedParams);
  return (
    <RequestsScreen
      key={`${context.identity.user.id}:${context.membership.id}`}
      data={data}
      params={resolvedParams}
      user={{
        id: context.identity.user.id,
        name: context.identity.user.displayName,
        role: context.effective.role,
        permissions: context.effective.permissions,
        organization: context.membership.organization.name,
      }}
      view={view}
    />
  );
}
export function RequestsPage({
  params,
  view = "requests",
}: {
  params: Record<string, string | undefined>;
  view?: "requests" | "approvals";
}) {
  return (
    <Suspense fallback={<RequestsLoading />}>
      <Content params={params} view={view} />
    </Suspense>
  );
}
