"use server";

import { revalidatePath } from "next/cache";
import { accountEmailSchema, accountNameSchema, accountPasswordSchema } from "@/contracts/account";
import { requireSessionContext } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";
import { createSupabaseServerClient } from "@/server/supabase/server";

export type AccountActionResult = { ok: true; message: string } | { ok: false; error: string };

function unavailable(): AccountActionResult {
  return {
    ok: false,
    error: "No fue posible guardar el cambio. Revisa los datos e inténtalo de nuevo.",
  };
}

async function writeAudit(eventName: string, fields: string[]) {
  const client = await createSupabaseServerClient();
  await client.rpc("record_auth_audit_event", {
    event_name: eventName,
    event_request_id: crypto.randomUUID(),
    event_metadata: { fields },
  });
}

function refreshAccountPages() {
  revalidatePath("/workspace/settings");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function updateAccountNameAction(formData: FormData): Promise<AccountActionResult> {
  const parsed = accountNameSchema.safeParse({ displayName: formData.get("displayName") });
  if (!parsed.success || usesDemoAuth()) return unavailable();
  const { identity } = await requireSessionContext();
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("profiles")
    .update({ display_name: parsed.data.displayName, updated_at: new Date().toISOString() })
    .eq("id", identity.user.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return unavailable();
  await writeAudit("account.display_name_updated", ["display_name"]);
  refreshAccountPages();
  return { ok: true, message: "Tu nombre se actualizó correctamente." };
}

export async function requestAccountEmailChangeAction(
  formData: FormData,
): Promise<AccountActionResult> {
  const parsed = accountEmailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success || usesDemoAuth()) return unavailable();
  const { identity } = await requireSessionContext();
  if (identity.user.email.toLowerCase() === parsed.data.email) {
    return { ok: false, error: "Ese ya es el correo de acceso de tu cuenta." };
  }
  const client = await createSupabaseServerClient();
  const { error } = await client.auth.updateUser({ email: parsed.data.email });
  if (error) return unavailable();
  await writeAudit("account.email_change_requested", ["email"]);
  refreshAccountPages();
  return {
    ok: true,
    message:
      "Enviamos la confirmación del cambio de correo. Sigue las instrucciones de Supabase para completarlo.",
  };
}

export async function updateAccountPasswordAction(
  formData: FormData,
): Promise<AccountActionResult> {
  const parsed = accountPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa la contraseña." };
  if (usesDemoAuth())
    return { ok: false, error: "Los ajustes de cuenta requieren una sesión conectada." };
  await requireSessionContext();
  const client = await createSupabaseServerClient();
  const { error } = await client.auth.updateUser({ password: parsed.data.password });
  if (error) return unavailable();
  await writeAudit("account.password_updated", ["password"]);
  refreshAccountPages();
  return { ok: true, message: "Tu contraseña se actualizó correctamente." };
}
