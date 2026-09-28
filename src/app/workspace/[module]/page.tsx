import { notFound } from "next/navigation";
import { WorkspacePage } from "@/components/workspace/server-page";
import { moduleKeys, type Module } from "@/lib/workspace/model";

export default async function Page({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!moduleKeys.includes(module as Module)) notFound();
  return <WorkspacePage module={module as Module} />;
}
