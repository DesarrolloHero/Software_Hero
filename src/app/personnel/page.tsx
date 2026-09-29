import Link from "next/link";
import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

type PersonnelDirectoryRow = {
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
      const { data, error } = await client
        .from("personnel_employees")
        .select(
          "id,organization_id,employee_number,full_name,clothing_size,job_title,contract_type,hire_date,work_email,employment_status",
        )
        .eq("organization_id", membership.organization.id)
        .order("full_name");
      if (error) throw error;
      return {
        organization: membership.organization,
        personnel: (data ?? []) as PersonnelDirectoryRow[],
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

      <section className="content-grid">
        {organizations.map(({ organization, personnel }) => (
          <article className="panel" key={organization.id}>
            <span className="muted-label">Organización</span>
            <h2>{organization.name}</h2>
            <p>{personnel.length} registros activos visibles</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>N.º</th>
                    <th>Nombre</th>
                    <th>Cargo</th>
                    <th>Contrato</th>
                    <th>Correo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {personnel.map((person) => (
                    <tr key={person.id}>
                      <td>{person.employee_number}</td>
                      <td>
                        <strong>{person.full_name}</strong>
                      </td>
                      <td>{person.job_title}</td>
                      <td>{person.contract_type}</td>
                      <td>{person.work_email}</td>
                      <td>
                        <span className="asset-status operativo">
                          {person.employment_status === "active" ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {personnel.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        Todavía no hay registros importados para esta organización.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
