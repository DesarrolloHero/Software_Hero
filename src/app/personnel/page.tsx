import Link from "next/link";
import { requireEffectivePermission } from "@/server/auth/current";
import { getEffectivePermissions } from "@/server/auth/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { PersonnelDirectory } from "./personnel-directory";

export type PersonnelDirectoryRow = {
  id: string;
  organization_id: string;
  employee_number: string;
  full_name: string;
  clothing_size: string | null;
  job_title: string;
  contract_type: string;
  hire_date: string;
  work_email: string;
  employment_status: "active" | "inactive";
};

export default async function PersonnelPage() {
  const { identity } = await requireEffectivePermission("view_personnel");
  const client = await createSupabaseServerClient();
  const memberships = identity.memberships.filter((membership) => membership.status === "active");

  const organizations = await Promise.all(
    memberships.map(async (membership) => {
      const [effective, personnelResult] = await Promise.all([
        getEffectivePermissions(client, membership.organization.id),
        client
          .from("personnel_employees")
          .select(
            "id,organization_id,employee_number,full_name,clothing_size,job_title,contract_type,hire_date,work_email,employment_status",
          )
          .eq("organization_id", membership.organization.id)
          .order("full_name"),
      ]);
      const { data, error } = personnelResult;
      if (error) throw error;
      return {
        organization: membership.organization,
        personnel: (data ?? []) as PersonnelDirectoryRow[],
        canManage: effective.permissions.includes("manage_personnel"),
      };
    }),
  );

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <Link className="back-link" href="/dashboard">
            ← Volver al panel
          </Link>
          <p className="eyebrow">PERSONAL / MULTIEMPRESA</p>
          <h1>Personal activo</h1>
          <p className="lede">
            HERO y Nimbo permanecen separados por organización y políticas RLS.
          </p>
        </div>
        <span className="demo-badge">DATOS SUPABASE</span>
      </header>

      <PersonnelDirectory organizations={organizations} />
    </main>
  );
}
