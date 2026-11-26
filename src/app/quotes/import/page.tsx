import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/shell";
import { Icon } from "@/components/workspace/ui";
import { roleLabels } from "@/lib/auth/roles";
import { requireQuoteContext } from "@/server/quotes/service";
import { QuoteImportForm } from "./quote-import-form";
import "../quotes.css";

export default async function QuoteImportPage() {
  const ctx = await requireQuoteContext();
  if (!ctx.effective.permissions.includes("manage_quotes")) redirect("/forbidden");

  return (
    <WorkspaceShell
      module="pricing"
      name={ctx.identity.user.displayName}
      roleLabel={roleLabels[ctx.effective.role]}
      permissions={ctx.effective.permissions}
      organizationName={ctx.organizationName}
    >
      <main className="quotes-page quote-import-page">
        <header className="quotes-header">
          <div className="quotes-title-block">
            <span className="quotes-title-icon">
              <Icon name="file" size={28} />
            </span>
            <div>
              <p className="quotes-eyebrow">OPERACIÓN / COTIZACIONES / IMPORTAR</p>
              <h1>Importar cotizaciones</h1>
              <p>Agrega desde Excel nuevas cotizaciones y sus líneas a {ctx.organizationName}.</p>
            </div>
          </div>
          <Link className="quotes-btn quotes-btn-secondary" href="/quotes">
            ← Volver a cotizaciones
          </Link>
        </header>
        <QuoteImportForm />
      </main>
    </WorkspaceShell>
  );
}
