import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { lineTotals, summarizeQuote, type Alert, type QuoteLine } from "@/lib/quotes/model";
import { requireQuoteContext } from "@/server/quotes/service";
import { isEditable } from "@/lib/quotes/model";
import { CancelQuote } from "../cancel-quote";
import { ReviewQuote } from "../review-quote";
import { loadQuoteAudit } from "@/server/quotes/data";
import { alertTone, formatMoney, formatPct, qualityTone } from "../format";
import "../quotes.css";

export default async function QuoteDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ctx = await requireQuoteContext();
  const quote = ctx.quotes.find((q) => q.codigo === code);
  if (!quote) notFound();

  const summary = summarizeQuote(quote, { asOf: ctx.asOf });
  const audit = await loadQuoteAudit(ctx.client, ctx.organizationId, quote.codigo);
  const clientName =
    ctx.catalogs.clients.find((c) => c.id === quote.clienteId)?.name ?? quote.clienteId;
  const execName =
    ctx.catalogs.executives.find((e) => e.id === quote.ejecutivoId)?.name ?? quote.ejecutivoId;
  const categoryName = new Map(ctx.catalogs.categories.map((c) => [c.id, c.name]));
  const supplierName = new Map(ctx.catalogs.suppliers.map((s) => [s.id, s.name]));

  const alertsByLine = new Map<string, Alert[]>();
  for (const a of summary.alerts) {
    if (!a.lineId) continue;
    alertsByLine.set(a.lineId, [...(alertsByLine.get(a.lineId) ?? []), a]);
  }

  // Subtotales por categoría, en el orden en que aparecen las líneas.
  const groups = new Map<
    string,
    { label: string; lines: typeof quote.lines; venta: number; costo: number }
  >();
  for (const line of quote.lines) {
    const key = line.categoriaId ?? "sin-categoria";
    const label = line.categoriaId
      ? (categoryName.get(line.categoriaId) ?? line.categoriaId)
      : "Sin categoría";
    const g = groups.get(key) ?? { label, lines: [], venta: 0, costo: 0 };
    const t = lineTotals(line);
    g.lines.push(line);
    g.venta += t.valor;
    g.costo += t.costo;
    groups.set(key, g);
  }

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
          <Link href="/quotes">Cotizaciones</Link> / {quote.codigo}
        </nav>

        <header className="quotes-header">
          <div>
            <p className="quotes-eyebrow">COTIZACIÓN {quote.codigo}</p>
            <h1>{quote.nombreEvento}</h1>
            <p>
              {clientName}
              {quote.clienteInterno ? " · Cliente interno HERO" : ""} · Ejecutivo: {execName}
            </p>
          </div>
          <div className="quotes-actions">
            <span className={`quotes-badge ${qualityTone(summary.calidad)}`}>
              {summary.calidad}
            </span>
            {ctx.effective.permissions.includes("manage_quotes") && isEditable(quote) ? (
              <>
                <Link href={`/quotes/${quote.codigo}/edit`}>Editar</Link>
                <CancelQuote code={quote.codigo} />
                <ReviewQuote
                  code={quote.codigo}
                  enRevision={quote.enRevision ?? false}
                  motivo={quote.motivoRevision ?? null}
                />
              </>
            ) : null}
          </div>
        </header>

        <dl className="quotes-facts">
          <div>
            <dt>Estado</dt>
            <dd>{quote.estado}</dd>
          </div>
          <div>
            <dt>Cotizada</dt>
            <dd>{quote.fechaCotizacion ?? "Sin registrar"}</dd>
          </div>
          <div>
            <dt>Ejecución</dt>
            <dd>{quote.fechaEjecucion ?? "Pendiente"}</dd>
          </div>
          <div>
            <dt>Factura</dt>
            <dd>{quote.numeroFactura ?? "Sin factura"}</dd>
          </div>
        </dl>

        <section className="quotes-totals" aria-label="Totales de la cotización">
          <Stat label="Venta" value={formatMoney(summary.venta)} />
          <Stat label="Costo" value={formatMoney(summary.costo)} />
          <Stat label="Utilidad" value={formatMoney(summary.utilidad)} />
          <Stat label="Margen" value={formatPct(summary.margen)} />
          <Stat label="% venta con costo" value={formatPct(summary.pctVentaConCosto)} />
        </section>

        <h2>Alertas ({summary.alerts.length})</h2>
        {summary.alerts.length === 0 ? (
          <p className="quotes-muted">Sin alertas.</p>
        ) : (
          <ul className="quotes-alerts">
            {summary.alerts.map((a, i) => (
              <li key={`${a.type}-${a.lineId ?? "q"}-${i}`}>
                <span className={`quotes-badge ${alertTone(a.severity)}`}>
                  {a.severity === "critical"
                    ? "Crítica"
                    : a.severity === "warning"
                      ? "Revisar"
                      : "Info"}
                </span>{" "}
                {a.message}
              </li>
            ))}
          </ul>
        )}

        <h2>Líneas</h2>
        <div className="quotes-table-wrap">
          <table className="quotes-table">
            <thead>
              <tr>
                <th>Descripción</th>
                <th>Proveedor</th>
                <th>Días</th>
                <th>Cant.</th>
                <th>Valor unit.</th>
                <th>Costo unit.</th>
                <th>Valor total</th>
                <th>Costo total</th>
                <th>Utilidad</th>
                <th>Margen</th>
                <th>Alertas</th>
              </tr>
            </thead>
            <tbody>
              {[...groups.entries()].map(([key, g]) => (
                <GroupRows
                  key={key}
                  group={g}
                  alertsByLine={alertsByLine}
                  supplierName={supplierName}
                />
              ))}
            </tbody>
          </table>
        </div>

        <h2>Adjuntos</h2>
        <p className="quotes-muted">
          Orden de compra, factura de proveedor, factura de venta y evidencia de ejecución: el
          almacenamiento de documentos todavía no está configurado en el proyecto, así que no hay
          adjuntos disponibles.
        </p>

        <h2>Historial de cambios</h2>
        {audit.length === 0 ? (
          <p className="quotes-muted">Sin cambios registrados.</p>
        ) : (
          <div className="quotes-table-wrap">
            <table className="quotes-table">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Línea</th>
                  <th>Campo</th>
                  <th>Anterior</th>
                  <th>Nuevo</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((e, i) => (
                  <tr key={`${e.occurredAt}-${e.field}-${i}`}>
                    <td>{new Date(e.occurredAt).toLocaleString("es-CO")}</td>
                    <td>{e.lineId ?? "Cotización"}</td>
                    <td>{e.field}</td>
                    <td>{display(e.oldValue)}</td>
                    <td>{display(e.newValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}

function display(value: unknown) {
  if (value === null || value === undefined) return "—";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

type Group = {
  label: string;
  lines: QuoteLine[];
  venta: number;
  costo: number;
};

function GroupRows({
  group,
  alertsByLine,
  supplierName,
}: {
  group: Group;
  alertsByLine: Map<string, Alert[]>;
  supplierName: Map<string, string>;
}) {
  const utilidad = group.venta - group.costo;
  return (
    <>
      <tr className="quotes-group">
        <th colSpan={11}>{group.label}</th>
      </tr>
      {group.lines.map((l) => {
        const t = lineTotals(l);
        const alerts = alertsByLine.get(l.id) ?? [];
        const worst = alerts.some((a) => a.severity === "critical")
          ? "critical"
          : alerts.length
            ? "review"
            : "";
        return (
          <tr key={l.id} className={worst ? `quotes-line-${worst}` : undefined}>
            <td>
              {l.descripcion}
              {l.esCortesia
                ? ` · Cortesía (${l.motivoCortesia ?? "sin motivo"}, aprobó ${l.aprobadoPor ?? "—"})`
                : ""}
            </td>
            <td>{l.proveedorId ? (supplierName.get(l.proveedorId) ?? l.proveedorId) : "—"}</td>
            <td className="num">{l.dias}</td>
            <td className="num">{l.cantidad}</td>
            <td className="num">{formatMoney(l.valorUnitario)}</td>
            <td className="num">{formatMoney(l.costoUnitario)}</td>
            <td className="num">{formatMoney(t.valor)}</td>
            <td className="num">{formatMoney(t.costo)}</td>
            <td className="num">{formatMoney(t.utilidad)}</td>
            <td className="num">{formatPct(t.margen)}</td>
            <td>
              {alerts.map((a, i) => (
                <span key={i} className={`quotes-badge ${alertTone(a.severity)}`} title={a.message}>
                  {a.type.replace(/_/g, " ")}
                </span>
              ))}
            </td>
          </tr>
        );
      })}
      <tr className="quotes-subtotal">
        <td colSpan={6}>Subtotal {group.label}</td>
        <td className="num">{formatMoney(group.venta)}</td>
        <td className="num">{formatMoney(group.costo)}</td>
        <td className="num">{formatMoney(utilidad)}</td>
        <td className="num">{formatPct(group.venta > 0 ? utilidad / group.venta : null)}</td>
        <td />
      </tr>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="quotes-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
