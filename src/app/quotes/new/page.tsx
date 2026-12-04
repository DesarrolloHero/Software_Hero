import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { requireQuoteContext } from "@/server/quotes/service";
import { QuoteForm, type FormInitial, type FormLine } from "../quote-form";
import "../quotes.css";

export default async function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const params = await searchParams;
  const ctx = await requireQuoteContext();
  const canManage = ctx.effective.permissions.includes("manage_quotes");
  const today = ctx.asOf;
  const fromCode = Array.isArray(params.from) ? params.from[0] : params.from;
  const source = fromCode ? ctx.quotes.find((q) => q.codigo === fromCode) : undefined;
  // Duplicar: copia de encabezado y líneas, sin códigos ni ids: la base asigna un código nuevo.
  const initial: FormInitial = source
    ? {
        code: null,
        clientId: source.clienteId,
        executiveId: source.ejecutivoId ?? "",
        eventName: `${source.nombreEvento} (copia)`,
        quoteDate: today,
        executionDate: today,
        status: "Borrador",
        invoiceNumber: "",
        notes: source.observaciones ?? "",
        lines: source.lines.map((l): FormLine => ({
          id: null,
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
      }
    : {
        code: null,
        clientId: "",
        executiveId: "",
        eventName: "",
        quoteDate: today,
        executionDate: today,
        status: "Borrador",
        invoiceNumber: "",
        notes: "",
        lines: [],
      };
  return (
    <WorkspaceShell
      module="pricing"
      name={ctx.identity.user.displayName}
      roleLabel={roleLabels[ctx.effective.role]}
      permissions={ctx.effective.permissions}
      organizationName={ctx.organizationName}
    >
      <div className="quotes-page">
        <header className="quotes-header">
          <div>
            <p className="quotes-eyebrow">COMERCIAL / NUEVA COTIZACIÓN</p>
            <h1>Nueva cotización</h1>
            <p>El código se asigna al guardar: consecutivo del año en curso.</p>
          </div>
        </header>
        {canManage ? (
          <QuoteForm catalogs={ctx.catalogs} initial={initial} />
        ) : (
          <p className="quotes-muted">Tu rol no puede registrar cotizaciones.</p>
        )}
      </div>
    </WorkspaceShell>
  );
}
