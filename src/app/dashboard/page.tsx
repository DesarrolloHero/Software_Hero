import { Suspense } from "react";
import Link from "next/link";
import { getDashboardContext, getDashboardData } from "@/server/dashboard/data";
import type { DashboardContext } from "@/lib/dashboard/model";
import { DashboardScreen } from "@/components/dashboard/screen";
import { DashboardSkeleton } from "@/components/dashboard/states";
import { Icon } from "@/components/workspace/ui";
import "./dashboard.css";

async function DashboardContent({ context }: { context: DashboardContext }) {
  const data = await getDashboardData(context);
  return (
    <>
      <div className="owner-work-link">
        <Link
          href={context.role === "owner" ? "/admin/work" : "/my-work"}
          aria-label={
            context.role === "owner"
              ? "Administrar tareas y calendario"
              : "Ver mis tareas y calendario"
          }
          title={
            context.role === "owner"
              ? "Administrar tareas y calendario"
              : "Ver mis tareas y calendario"
          }
        >
          <Icon name="calendar" size={23} />
          <span className="sr-only">
            {context.role === "owner"
              ? "Administrar tareas y calendario"
              : "Ver mis tareas y calendario"}
          </span>
        </Link>
      </div>
      <DashboardScreen key={context.scopeKey} data={data} />
    </>
  );
}
export default async function Page() {
  const context = await getDashboardContext();
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent context={context} />
    </Suspense>
  );
}
