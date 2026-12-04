import "server-only";

import { requireEffectivePermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { toRow, type QuoteRow } from "@/lib/quotes/query";
import { loadQuoteData, type QuoteCatalogs } from "./data";
import type { Quote } from "@/lib/quotes/model";

export type QuoteContext = {
  identity: Awaited<ReturnType<typeof requireEffectivePermission>>["identity"];
  effective: Awaited<ReturnType<typeof requireEffectivePermission>>["effective"];
  organizationName: string;
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  organizationId: string;
  asOf: string;
  quotes: Quote[];
  catalogs: QuoteCatalogs;
  rows: (QuoteRow & { clienteNombre: string; ejecutivoNombre: string })[];
};

/** Sesión, permiso view_quotes y datos de la organización activa para las pantallas de cotizaciones. */
export async function requireQuoteContext(): Promise<QuoteContext> {
  const { identity, effective } = await requireEffectivePermission("view_quotes");
  const membership = identity.memberships.find((m) => m.id === effective.membershipId);
  if (!membership) throw new Error("Active membership not found");
  const client = await createSupabaseServerClient();
  const organizationId = membership.organization.id;
  const { quotes, catalogs } = await loadQuoteData(client, organizationId);
  const asOf = new Date().toISOString().slice(0, 10);
  const clientName = new Map(catalogs.clients.map((c) => [c.id, c.name]));
  const execName = new Map(catalogs.executives.map((e) => [e.id, e.name]));
  const rows = quotes.map((q) => ({
    ...toRow(q, { asOf }),
    clienteNombre: clientName.get(q.clienteId) ?? q.clienteId,
    ejecutivoNombre: q.ejecutivoId ? (execName.get(q.ejecutivoId) ?? q.ejecutivoId) : "Pendiente",
  }));
  return {
    identity,
    effective,
    organizationName: membership.organization.name,
    client,
    organizationId,
    asOf,
    quotes,
    catalogs,
    rows,
  };
}
