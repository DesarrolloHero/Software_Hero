import { notFound, redirect } from "next/navigation";
import { WorkspacePage } from "@/components/workspace/server-page";
import { RequestsPage } from "@/components/requests/page";
import { routeModuleKeys, type Module } from "@/lib/workspace/model";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { module } = await params;
  if (!routeModuleKeys.includes(module as Module)) notFound();
  if (module === "clients") redirect("/clients");
  if (module === "dashboard") redirect("/dashboard");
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
  return <WorkspacePage module={module as Module} />;
}
