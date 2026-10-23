import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getDashboardContext, getDashboardData } from "@/server/dashboard/data";
import type { DashboardContext } from "@/lib/dashboard/model";
import { DashboardScreen } from "@/components/dashboard/screen";
import { DashboardSkeleton } from "@/components/dashboard/states";
import "./dashboard.css";

async function DashboardContent({ context }: { context: DashboardContext }) {
  const data = await getDashboardData(context);
  return (
    <>
      <div className="owner-work-link">
        <Link href="/admin/work">Administrar tareas y calendario</Link>
      </div>
      <DashboardScreen key={context.scopeKey} data={data} />
    </>
  );
}
export default async function Page() {
  const context = await getDashboardContext();
  if (context.role !== "owner") redirect("/my-work");
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent context={context} />
    </Suspense>
  );
}
