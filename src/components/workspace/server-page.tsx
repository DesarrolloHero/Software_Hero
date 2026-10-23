import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireSessionContext } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";
import { roleLabels } from "@/lib/auth/roles";
import { canView, type Module } from "@/lib/workspace/model";
import { Workspace } from "./workspace";

export async function WorkspacePage({ module }: { module: Module }) {
  const { identity, effective, membership } = await requireSessionContext();
  if (!canView(module, effective.permissions)) redirect("/forbidden");
  return (
    <Suspense fallback={<main className="loading-state">Preparando tu espacio…</main>}>
      <Workspace
        key={`${membership.id}:${module}`}
        module={module}
        name={identity.user.displayName}
        organizationName={membership.organization.name}
        roleLabel={roleLabels[membership.role]}
        permissions={effective.permissions}
        demo={usesDemoAuth()}
        scope={`${membership.organization.id}:${identity.user.id}`}
      />
    </Suspense>
  );
}
