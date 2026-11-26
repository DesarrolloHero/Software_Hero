import { revalidatePath } from "next/cache";
import { requireQuoteContext } from "@/server/quotes/service";
import { parseQuoteWorkbook } from "@/server/quotes/import-xlsx";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 8 * 1024 * 1024;

function jsonError(message: string, status: number) {
  return Response.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  const ctx = await requireQuoteContext();
  if (!ctx.effective.permissions.includes("manage_quotes")) {
    return jsonError("No tienes permiso para importar cotizaciones.", 403);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_FILE_BYTES + 64 * 1024) {
    return jsonError("El archivo supera el límite de 8 MB.", 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("No fue posible leer el archivo enviado.", 400);
  }

  const file = form.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return jsonError("Selecciona un archivo Excel .xlsx.", 400);
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return jsonError("Por ahora se acepta el formato .xlsx.", 415);
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    return jsonError("El archivo debe pesar entre 1 byte y 8 MB.", 413);
  }

  const mode = form.get("mode");
  if (mode !== "preview" && mode !== "commit") {
    return jsonError("La solicitud de importación no es válida.", 400);
  }

  let preview;
  try {
    preview = parseQuoteWorkbook(
      new Uint8Array(await file.arrayBuffer()),
      file.name,
      ctx.catalogs,
      ctx.quotes.map((quote) => quote.codigo),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "No fue posible procesar el Excel.";
    return jsonError(message, 422);
  }

  if (mode === "preview") {
    const { quotes: _quotes, catalogs: _catalogs, ...summary } = preview;
    void _quotes;
    void _catalogs;
    return Response.json({ ok: true, preview: summary });
  }

  if (form.get("acknowledged") !== "true") {
    return jsonError("Confirma que revisaste la vista previa y las advertencias.", 400);
  }
  if (preview.quotesReady === 0) {
    return jsonError("No hay cotizaciones nuevas y válidas para importar.", 422);
  }

  const { data, error } = await ctx.client.rpc("quote_import_manual", {
    payload: {
      organization_id: ctx.organizationId,
      file_name: preview.fileName,
      file_hash: preview.fileHash,
      skipped_existing: preview.skippedExisting,
      rejected_count: preview.rejectedTotal,
      catalogs: preview.catalogs,
      quotes: preview.quotes,
    },
  });
  if (error) {
    if (error.code === "42501")
      return jsonError("No tienes permiso para importar cotizaciones en esta organización.", 403);
    if (error.code === "22023")
      return jsonError("El Excel supera los límites permitidos o contiene datos no válidos.", 422);
    return jsonError(
      "La base de datos no pudo guardar la importación. No se confirmó ningún cambio.",
      500,
    );
  }

  revalidatePath("/quotes");
  return Response.json({ ok: true, result: data });
}
