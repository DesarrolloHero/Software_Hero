import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { isEditable } from "@/lib/quotes/model";
import { requireQuoteContext } from "@/server/quotes/service";
import { QuoteForm, type FormLine } from "../../quote-form";
import "../../quotes.css";

export default async function EditQuotePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ctx = await requireQuoteContext();
  const quote = ctx.quotes.find((q) => q.codigo === code);
  if (!quote) notFound();
  const canManage = ctx.effective.permissions.includes("manage_quotes");
  const editable = isEditable(quote);

  return (
    <WorkspaceShell
      module="pricing"
      name={ctx.identity.user.displayName}
      roleLabel={roleLabels[ctx.effective.role]}
      permissions={ctx.effective.permissions}
      organizationName={ctx.organizationName}
    >
      <div className="quotes-page">
        <nav className="quotes-breadcrumb">
          <Link href="/quotes">Cotizaciones</Link> /{" "}
          <Link href={`/quotes/${quote.codigo}`}>{quote.codigo}</Link> / Editar
        </nav>
        <header className="quotes-header">
          <div>
            <p className="quotes-eyebrow">COTIZACIÓN {quote.codigo}</p>
            <h1>Editar cotización</h1>
          </div>
        </header>
        {!canManage ? (
          <p className="quotes-muted">Tu rol no puede editar cotizaciones.</p>
        ) : !editable ? (
          <p className="quotes-errors" role="status">
            La cotización está {quote.estado} y no admite cambios.
          </p>
        ) : (
          <QuoteForm
            catalogs={ctx.catalogs}
            initial={{
              code: quote.codigo,
              clientId: quote.clienteId,
              executiveId: quote.ejecutivoId ?? "",
              eventName: quote.nombreEvento,
              quoteDate: quote.fechaCotizacion ?? "",
              executionDate: quote.fechaEjecucion ?? "",
              status: quote.estado,
              invoiceNumber: quote.numeroFactura ?? "",
              notes: quote.observaciones ?? "",
              lines: quote.lines.map((l): FormLine => ({
                id: l.id,
                categoryId: l.categoriaId ?? "",
                supplierId: l.proveedorId ?? "",
                description: l.descripcion,
                days: String(l.dias),
                quantity: String(l.cantidad),
                unitValue: String(l.valorUnitario),
                unitCost: String(l.costoUnitario),
                isCourtesy: l.esCortesia,
                courtesyReason: l.motivoCortesia ?? "",
                approvedBy: l.aprobadoPor ?? "",
              })),
            }}
          />
        )}
      </div>
    </WorkspaceShell>
  );
}
