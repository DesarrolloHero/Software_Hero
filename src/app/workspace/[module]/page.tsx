import { notFound, redirect } from "next/navigation";
import { WorkspacePage } from "@/components/workspace/server-page";
import { moduleKeys, type Module } from "@/lib/workspace/model";
import { RequestsPage } from "@/components/requests/page";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { module } = await params;
  if (!moduleKeys.includes(module as Module)) notFound();
  if (module === "personnel") redirect("/personnel");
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
