"use server";
import { revalidatePath } from "next/cache";
import { commandSchema, type CommandResult } from "@/lib/requests/model";
import { requestContext } from "@/server/requests/service";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { z } from "zod";

export async function executeRequest(input: unknown): Promise<CommandResult> {
  const context = await requestContext();
  if (context.demo)
    return { ok: false, message: "Se necesita una sesión real para guardar solicitudes." };
  const parsed = commandSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: "Revisa los campos indicados.",
      fields: z.flattenError(parsed.error).fieldErrors,
    };
  const { key, ...payload } = parsed.data;
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("execute_request_command", {
      org: context.effective.organizationId,
      command_key: key,
      payload,
    });
    if (error) {
      const message =
        error.code === "40001"
          ? "La solicitud cambió. Actualiza el detalle antes de intentarlo de nuevo."
          : error.code === "42501"
            ? "No tienes autorización para esta acción en el estado actual."
            : error.message.includes("CATEGORY")
              ? "La categoría o subtipo ya no está disponible."
              : error.message.includes("ROUTING") || error.message.includes("ASSIGNEE")
                ? "El responsable no está habilitado para esta categoría."
                : error.message.includes("KEY_REUSED")
                  ? "Este intento ya se procesó con otros datos. Actualiza el detalle."
                  : ["PGRST202", "42P01", "42883"].includes(error.code)
                    ? "Integración pendiente: falta desplegar el servicio de solicitudes."
                    : "No pudimos guardar. Revisa los datos o reintenta; no se confirmó ningún cambio.";
      return { ok: false, message };
    }
    const result = z.object({ id: z.uuid(), version: z.number() }).parse(data);
    revalidatePath("/workspace/requests");
    revalidatePath("/dashboard");
    return { ok: true, ...result };
  } catch {
    return {
      ok: false,
      message: "No pudimos confirmar el guardado. Reintenta el mismo envío para evitar duplicados.",
    };
  }
}
