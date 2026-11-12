"use server";

import { revalidatePath } from "next/cache";
import {
  clientCreateSchema,
  clientArchiveSchema,
  clientUpdateSchema,
  type ClientActionResult,
  type ClientCreateInput,
} from "@/contracts/client";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

const failure = (): ClientActionResult => ({
  ok: false,
  error: "No fue posible guardar el cliente. Revisa los datos e inténtalo nuevamente.",
});

async function audit(event: string, organizationId: string, clientId?: string) {
  const client = await createSupabaseServerClient();
  await client.rpc("record_auth_audit_event", {
    event_name: event,
    event_request_id: crypto.randomUUID(),
    event_metadata: { organizationId, clientId },
  });
}

function fields(value: ClientCreateInput) {
  return {
    classification_one: value.classificationOne || null,
    classification_two: value.classificationTwo || null,
    name: value.name,
    identification: value.identification || null,
    address: value.address || null,
    phones: value.phones || null,
    city: value.city || null,
    status: value.status,
  };
}

export async function createClientAction(input: ClientCreateInput): Promise<ClientActionResult> {
  const parsed = clientCreateSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_clients");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("clients")
    .insert({ organization_id: value.organizationId, ...fields(value), source_row: null })
    .select("id")
    .single();
  if (error || !data) return failure();
  await audit("client.created", value.organizationId, String(data.id));
  revalidatePath("/clients");
  return { ok: true };
}

export async function updateClientAction(input: unknown): Promise<ClientActionResult> {
  const parsed = clientUpdateSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_clients");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("clients")
    .update({ ...fields(value), updated_at: new Date().toISOString() })
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return failure();
  await audit("client.updated", value.organizationId, value.id);
  revalidatePath("/clients");
  return { ok: true };
}

export async function archiveClientAction(input: unknown): Promise<ClientActionResult> {
  const parsed = clientArchiveSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_clients");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("clients")
    .update({ status: "inactive", updated_at: new Date().toISOString() })
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return failure();
  await audit("client.archived", value.organizationId, value.id);
  revalidatePath("/clients");
  return { ok: true };
}
