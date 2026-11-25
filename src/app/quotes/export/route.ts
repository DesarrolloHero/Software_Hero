import { requireQuoteContext } from "@/server/quotes/service";
import { applyFilters, quotesToCsv, sortRows, linesToCsv } from "@/lib/quotes/query";
import { parseListParams, type RawParams } from "@/lib/quotes/params";

// Exporta el resultado filtrado: encabezado y detalle, con BOM para abrir bien en Excel.
export async function GET(request: Request) {
  const ctx = await requireQuoteContext();
  const raw: RawParams = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    raw[key] = [...([] as string[]).concat(raw[key] ?? []), value];
  }
  const state = parseListParams(raw);
  const rows = sortRows(applyFilters(ctx.rows, state.filters), state.sort, state.dir);
  const codes = new Set(rows.map((r) => r.codigo));
  const quotes = ctx.quotes.filter((q) => codes.has(q.codigo));
  const stamp = new Date().toISOString().slice(0, 10);
  const header = quotesToCsv(rows);
  const detail = linesToCsv(quotes);
  // Dos archivos en un solo CSV: primero el encabezado, luego el detalle.
  const body = `﻿${header}\r\nDETALLE DE LÍNEAS\r\n${detail}`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cotizaciones-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
