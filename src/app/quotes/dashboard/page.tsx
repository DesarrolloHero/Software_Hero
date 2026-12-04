import Link from "next/link";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/workspace/shell";
import { roleLabels } from "@/lib/auth/roles";
import { lineTotals, type Quote } from "@/lib/quotes/model";
import { aggregateBy, concentration, totalsOf, type QuoteRow } from "@/lib/quotes/query";
import { requireQuoteContext } from "@/server/quotes/service";
import { formatMoney, formatPct } from "../format";
import "../quotes.css";

export default async function QuotesDashboardPage() {
  const ctx = await requireQuoteContext();
  const rows = ctx.rows;
  const totals = totalsOf(rows);
  const clientName = new Map(ctx.catalogs.clients.map((c) => [c.id, c.name]));
  const execName = new Map(ctx.catalogs.executives.map((e) => [e.id, e.name]));
  const categoryName = new Map(ctx.catalogs.categories.map((c) => [c.id, c.name]));
  const supplierName = new Map(ctx.catalogs.suppliers.map((s) => [s.id, s.name]));

  const byMonth = aggregateBy(rows, (r) =>
    r.fechaEjecucion ? r.fechaEjecucion.slice(0, 7) : "Sin fecha",
  ).sort((a, b) => a.key.localeCompare(b.key));
  const byClient = aggregateBy(rows, (r) => r.clienteId).slice(0, 10);
  const byExec = aggregateBy(rows, (r) => r.ejecutivoId ?? "Pendiente");
  const byCategory = lineAggregate(
    ctx.quotes,
    (l) => l.categoriaId ?? "sin-categoria",
    categoryName,
  );
  const bySupplier = lineAggregate(
    ctx.quotes,
    (l) => l.proveedorId ?? "sin-proveedor",
    supplierName,
    true,
  );
  const share = concentration(rows, 10);

  const qualityCount = (["OK", "Revisar", "Revisar - crítico"] as const).map((q) => ({
    label: q,
    count: rows.filter((r) => r.calidad === q).length,
  }));
  const pendingInvoice = rows
    .filter((r) => r.estado === "Ejecutada")
    .sort((a, b) => (a.fechaEjecucion ?? "").localeCompare(b.fechaEjecucion ?? ""));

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
          <Link href="/quotes">Cotizaciones</Link> / Tablero
        </nav>
        <header className="quotes-header">
          <div>
            <p className="quotes-eyebrow">COMERCIAL / TABLERO</p>
            <h1>Tablero de cotizaciones</h1>
            <p>
              {ctx.organizationName} · {totals.count} cotizaciones
            </p>
          </div>
        </header>

        <section className="quotes-totals" aria-label="Totales">
          <Stat label="Venta" value={formatMoney(totals.venta)} />
          <Stat label="Costo" value={formatMoney(totals.costo)} />
          <Stat label="Utilidad" value={formatMoney(totals.utilidad)} />
          <Stat label="Margen" value={formatPct(totals.margen)} />
          <Stat label="Concentración top 10 clientes" value={formatPct(share)} />
        </section>

        <Section title="Por mes de ejecución">
          <Table
            head={["Mes", "Cotizaciones", "Venta", "Costo", "Utilidad", "Margen"]}
            rows={byMonth.map((g) => [g.key, g.count, g.venta, g.costo, g.utilidad, g.margen])}
          />
        </Section>

        <Section title="Top 10 clientes">
          <Table
            head={["Cliente", "Cotizaciones", "Venta", "Utilidad", "Margen"]}
            rows={byClient.map((g) => [
              clientName.get(g.key) ?? g.key,
              g.count,
              g.venta,
              g.utilidad,
              g.margen,
            ])}
          />
        </Section>

        <Section title="Por ejecutivo">
          <Table
            head={["Ejecutivo", "Cotizaciones", "Venta", "Utilidad", "Margen"]}
            rows={byExec.map((g) => [
              execName.get(g.key) ?? g.key,
              g.count,
              g.venta,
              g.utilidad,
              g.margen,
            ])}
          />
        </Section>

        <Section title="Por categoría (líneas)">
          <Table
            head={["Categoría", "Líneas", "Venta", "Costo", "Utilidad", "Margen"]}
            rows={byCategory.map((g) => [g.label, g.count, g.venta, g.costo, g.utilidad, g.margen])}
          />
        </Section>

        <Section title="Top proveedores por costo">
          <Table
            head={["Proveedor", "Líneas", "Costo"]}
            rows={bySupplier.slice(0, 10).map((g) => [g.label, g.count, g.costo])}
          />
        </Section>

        <Section title="Cotizaciones por estado de calidad">
          <Table
            head={["Estado de calidad", "Cotizaciones"]}
            rows={qualityCount.map((q) => [q.label, q.count])}
          />
        </Section>

        <Section title={`Ejecutadas pendientes de facturar (${pendingInvoice.length})`}>
          <PendingTable rows={pendingInvoice} />
        </Section>
      </div>
    </WorkspaceShell>
  );
}

type Agg = {
  label: string;
  count: number;
  venta: number;
  costo: number;
  utilidad: number;
  margen: number | null;
};

/** Agrega venta y costo por línea. Con `byCost`, ordena por costo en vez de por venta. */
function lineAggregate(
  quotes: Quote[],
  keyOf: (l: Quote["lines"][number]) => string,
  names: Map<string, string>,
  byCost = false,
): Agg[] {
  const groups = new Map<string, Agg>();
  for (const q of quotes) {
    for (const l of q.lines) {
      const key = keyOf(l);
      const t = lineTotals(l);
      const g = groups.get(key) ?? {
        label: names.get(key) ?? key,
        count: 0,
        venta: 0,
        costo: 0,
        utilidad: 0,
        margen: null,
      };
      g.count += 1;
      g.venta += t.valor;
      g.costo += t.costo;
      groups.set(key, g);
    }
  }
  const out = [...groups.values()].map((g) => {
    const utilidad = g.venta - g.costo;
    return { ...g, utilidad, margen: g.venta > 0 ? utilidad / g.venta : null };
  });
  return out.sort((a, b) => (byCost ? b.costo - a.costo : b.venta - a.venta));
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="quotes-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

type Cell = string | number | null;

function fmt(cell: Cell, head: string): string {
  if (cell === null) return "—";
  if (typeof cell === "string") return cell;
  if (head === "Margen") return formatPct(cell);
  if (/Venta|Costo|Utilidad/.test(head)) return formatMoney(cell);
  return String(cell);
}

function Table({ head, rows }: { head: string[]; rows: Cell[][] }) {
  if (rows.length === 0) return <p className="quotes-muted">Sin datos.</p>;
  return (
    <div className="quotes-table-wrap">
      <table className="quotes-table">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className={typeof cell === "number" ? "num" : undefined}>
                  {fmt(cell, head[j])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PendingTable({ rows }: { rows: QuoteRow[] }) {
  if (rows.length === 0)
    return <p className="quotes-muted">No hay cotizaciones ejecutadas pendientes de facturar.</p>;
  return (
    <div className="quotes-table-wrap">
      <table className="quotes-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Ejecución</th>
            <th>Venta</th>
            <th>Alertas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.codigo}>
              <td>
                <Link href={`/quotes/${r.codigo}`}>{r.codigo}</Link>
              </td>
              <td>{r.fechaEjecucion ?? "Pendiente"}</td>
              <td className="num">{formatMoney(r.venta)}</td>
              <td className="num">{r.alerts.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
