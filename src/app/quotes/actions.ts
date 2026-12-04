"use server";

import { revalidatePath } from "next/cache";
import { isEditable, validateQuote } from "@/lib/quotes/model";
import { quoteInputSchema, toModelQuote, toRpcPayload } from "@/lib/quotes/payload";
import { requireQuoteContext } from "@/server/quotes/service";

export type SaveQuoteResult =
  { ok: true; code: string } | { ok: false; errors: string[]; needsConfirmation?: string[] };

const NO_PERMISSION = "No tienes permiso para registrar cotizaciones.";

/** Crea o edita una cotización con sus líneas. La base vuelve a aplicar las reglas dentro de quote_save. */
export async function saveQuoteAction(raw: unknown): Promise<SaveQuoteResult> {
  const parsed = quoteInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((issue) => issue.message) };
  }
  const input = parsed.data;
  const ctx = await requireQuoteContext();
  if (!ctx.effective.permissions.includes("manage_quotes")) {
    return { ok: false, errors: [NO_PERMISSION] };
  }

  if (input.code) {
    const existing = ctx.quotes.find((q) => q.codigo === input.code);
    if (!existing) return { ok: false, errors: [`La cotización ${input.code} no existe.`] };
    if (!isEditable(existing)) {
      return {
        ok: false,
        errors: ["Esta cotización está facturada o anulada y no admite cambios."],
      };
    }
  }

  const check = validateQuote(toModelQuote(input), { asOf: ctx.asOf, nextStatus: input.status });
  if (check.blocking.length > 0) return { ok: false, errors: check.blocking };
  if (check.confirmations.length > 0 && !input.confirmDuplicates) {
    return { ok: false, errors: [], needsConfirmation: check.confirmations };
  }

  const { data, error } = await ctx.client.rpc("quote_save", {
    payload: toRpcPayload(input, ctx.organizationId),
  });
  if (error) return { ok: false, errors: [error.message] };

  const code = String(data);
  revalidatePath("/quotes");
  revalidatePath(`/quotes/${code}`);
  return { ok: true, code };
}

/** Anula una cotización con motivo. Nunca borra: queda en la bitácora. */
export async function cancelQuoteAction(
  code: string,
  reason: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const trimmed = reason.trim();
  if (trimmed.length < 3) return { ok: false, error: "Escribe el motivo de la anulación." };
  const ctx = await requireQuoteContext();
  if (!ctx.effective.permissions.includes("manage_quotes"))
    return { ok: false, error: NO_PERMISSION };
  const { error } = await ctx.client.rpc("quote_cancel", {
    org: ctx.organizationId,
    code_in: code,
    reason: trimmed,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/quotes");
  revalidatePath(`/quotes/${code}`);
  return { ok: true };
}

/** Envía una cotización a revisión (con motivo) o la quita de revisión. No cambia su estado comercial. */
export async function setQuoteReviewAction(
  code: string,
  on: boolean,
  reason: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const trimmed = reason.trim();
  if (on && trimmed.length < 3) return { ok: false, error: "Escribe el motivo de la revisión." };
  const ctx = await requireQuoteContext();
  if (!ctx.effective.permissions.includes("manage_quotes"))
    return { ok: false, error: NO_PERMISSION };
  const { error } = await ctx.client.rpc("quote_set_review", {
    org: ctx.organizationId,
    code_in: code,
    on_flag: on,
    reason: on ? trimmed : null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/quotes");
  revalidatePath(`/quotes/${code}`);
  return { ok: true };
}
