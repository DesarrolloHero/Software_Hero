import { Suspense } from "react";
import { getDashboardContext, getDashboardData } from "@/server/dashboard/data";
import type { DashboardContext } from "@/lib/dashboard/model";
import { DashboardScreen } from "@/components/dashboard/screen";
import { DashboardSkeleton } from "@/components/dashboard/states";
import "./dashboard.css";

async function DashboardContent({ context }: { context: DashboardContext }) {
  const data = await getDashboardData(context);
  return <DashboardScreen key={context.scopeKey} data={data} />;
}
export default async function Page() {
  const context = await getDashboardContext();
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent context={context} />
    </Suspense>
  );
}
