import { WorkspacePage } from "@/components/workspace/server-page";
import { requireEffectivePermission } from "@/server/auth/current";

export default async function Page() {
  await requireEffectivePermission("view_audit");
  return <WorkspacePage module="assets" />;
}
