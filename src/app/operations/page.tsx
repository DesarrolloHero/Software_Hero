import { WorkspacePage } from "@/components/workspace/server-page";
import { requireEffectivePermission } from "@/server/auth/current";

export default async function Page() {
  await requireEffectivePermission("edit_assets");
  return <WorkspacePage module="assets" />;
}
