import "server-only";

import type { createSupabaseServerClient } from "@/server/supabase/server";
import type { Quote, QuoteLine, QuoteStatus } from "@/lib/quotes/model";

type Client = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type Catalog = { id: string; name: string };
export type QuoteCatalogs = {
  clients: (Catalog & { isInternal: boolean })[];
  executives: Catalog[];
  suppliers: (Catalog & { nit: string | null })[];
  categories: Catalog[];
};

export type AuditEntry = {
  field: string;
  oldValue: unknown;
  newValue: unknown;
  occurredAt: string;
  lineId: string | null;
};

const PAGE = 1000;

/** PostgREST devuelve como máximo 1000 filas por consulta: se pagina hasta agotar. */
async function fetchAll<T>(
  build: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
  label: string,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(`No fue posible consultar ${label}: ${error.message}`);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

type QuoteRowDb = {
  code: string;
  client_id: string;
  executive_id: string;
  event_name: string;
  quote_date: string | null;
  execution_date: string | null;
  status: QuoteStatus;
  invoice_number: string | null;
  client_is_internal: boolean;
  notes: string | null;
  source_row: number | null;
  review: boolean;
  review_reason: string | null;
};

type LineRowDb = {
  id: string;
  quote_code: string;
  category_id: string | null;
  supplier_id: string | null;
  description: string;
  days: string | number;
  quantity: string | number;
  unit_value: string | number;
  unit_cost: string | number;
  is_courtesy: boolean;
  courtesy_reason: string | null;
  approved_by: string | null;
  source_row: number | null;
};

export async function loadQuoteData(client: Client, organizationId: string) {
  const [quoteRows, lineRows, clients, executives, suppliers, categories] = await Promise.all([
    fetchAll<QuoteRowDb>(
      (from, to) =>
        client
          .from("quotes")
          .select(
            "code,client_id,executive_id,event_name,quote_date,execution_date,status,invoice_number,client_is_internal,notes,source_row,review,review_reason",
          )
          .eq("organization_id", organizationId)
          .order("code")
          .range(from, to),
      "cotizaciones",
    ),
    fetchAll<LineRowDb>(
      (from, to) =>
        client
          .from("quote_lines")
          .select(
            "id,quote_code,category_id,supplier_id,description,days,quantity,unit_value,unit_cost,is_courtesy,courtesy_reason,approved_by,source_row",
          )
          .eq("organization_id", organizationId)
          .order("id")
          .range(from, to),
      "líneas de cotización",
    ),
    fetchAll<{ id: string; name: string; is_internal: boolean }>(
      (from, to) =>
        client
          .from("quote_clients")
          .select("id,name,is_internal")
          .eq("organization_id", organizationId)
          .range(from, to),
      "clientes",
    ),
    fetchAll<{ id: string; name: string }>(
      (from, to) =>
        client
          .from("quote_executives")
          .select("id,name")
          .eq("organization_id", organizationId)
          .range(from, to),
      "ejecutivos",
    ),
    fetchAll<{ id: string; name: string; nit: string | null }>(
      (from, to) =>
        client
          .from("quote_suppliers")
          .select("id,name,nit")
          .eq("organization_id", organizationId)
          .range(from, to),
      "proveedores",
    ),
    fetchAll<{ id: string; name: string }>(
      (from, to) =>
        client
          .from("quote_categories")
          .select("id,name")
          .eq("organization_id", organizationId)
          .range(from, to),
      "categorías",
    ),
  ]);

  const linesByQuote = new Map<string, QuoteLine[]>();
  for (const l of lineRows) {
    const line: QuoteLine = {
      id: l.id,
      descripcion: l.description,
      categoriaId: l.category_id,
      proveedorId: l.supplier_id,
      dias: num(l.days),
      cantidad: num(l.quantity),
      valorUnitario: num(l.unit_value),
      costoUnitario: num(l.unit_cost),
      esCortesia: l.is_courtesy,
      motivoCortesia: l.courtesy_reason ?? undefined,
      aprobadoPor: l.approved_by ?? undefined,
      filaOrigen: l.source_row ?? undefined,
    };
    const list = linesByQuote.get(l.quote_code) ?? [];
    list.push(line);
    linesByQuote.set(l.quote_code, list);
  }

  const quotes: Quote[] = quoteRows.map((q) => ({
    codigo: q.code,
    clienteId: q.client_id,
    clienteInterno: q.client_is_internal,
    ejecutivoId: q.executive_id,
    nombreEvento: q.event_name,
    fechaCotizacion: q.quote_date,
    fechaEjecucion: q.execution_date,
    enRevision: q.review,
    motivoRevision: q.review_reason,
    estado: q.status,
    numeroFactura: q.invoice_number ?? undefined,
    observaciones: q.notes ?? undefined,
    filaOrigen: q.source_row ?? undefined,
    lines: linesByQuote.get(q.code) ?? [],
  }));

  const catalogs: QuoteCatalogs = {
    clients: clients.map((c) => ({ id: c.id, name: c.name, isInternal: c.is_internal })),
    executives,
    suppliers: suppliers.map((s) => ({ id: s.id, name: s.name, nit: s.nit })),
    categories,
  };
  return { quotes, catalogs };
}

/** Bitácora de una cotización, más reciente primero. Solo lectura. */
export async function loadQuoteAudit(
  client: Client,
  organizationId: string,
  code: string,
): Promise<AuditEntry[]> {
  const rows = await fetchAll<{
    field: string;
    old_value: unknown;
    new_value: unknown;
    occurred_at: string;
    line_id: string | null;
  }>(
    (from, to) =>
      client
        .from("quote_audit")
        .select("field,old_value,new_value,occurred_at,line_id")
        .eq("organization_id", organizationId)
        .eq("quote_code", code)
        .order("occurred_at", { ascending: false })
        .range(from, to),
    "bitácora",
  );
  return rows.map((r) => ({
    field: r.field,
    oldValue: r.old_value,
    newValue: r.new_value,
    occurredAt: r.occurred_at,
    lineId: r.line_id,
  }));
}
