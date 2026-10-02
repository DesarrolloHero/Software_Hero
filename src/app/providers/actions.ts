"use server";

import { revalidatePath } from "next/cache";
import {
  providerCreateSchema,
  providerDeleteSchema,
  providerUpdateSchema,
  type ProviderActionResult,
  type ProviderCreateInput,
  type ProviderUpdateInput,
} from "@/contracts/provider";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

const failure = (): ProviderActionResult => ({
  ok: false,
  error: "No fue posible guardar el proveedor. Revisa los datos e inténtalo nuevamente.",
});

async function audit(event: string, organizationId: string, providerId?: string) {
  const client = await createSupabaseServerClient();
  await client.rpc("record_auth_audit_event", {
    event_name: event,
    event_request_id: crypto.randomUUID(),
    event_metadata: { organizationId, providerId },
  });
}

function mutation(value: ProviderCreateInput) {
  return {
    organization_id: value.organizationId,
    name: value.name,
    contact: value.contact || null,
    is_formal: value.isFormal,
    service: value.service,
    account_manager: value.accountManager || null,
    notes: value.notes || null,
    status: value.status,
  };
}

function editableFields(value: ProviderCreateInput) {
  return {
    name: value.name,
    contact: value.contact || null,
    is_formal: value.isFormal,
    service: value.service,
    account_manager: value.accountManager || null,
    notes: value.notes || null,
    status: value.status,
  };
}

export async function createProviderAction(
  input: ProviderCreateInput,
): Promise<ProviderActionResult> {
  const parsed = providerCreateSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_providers");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("providers")
    .insert({ ...mutation(value), source_row: null })
    .select("id")
    .single();
  if (error || !data) return failure();
  await audit("provider.created", value.organizationId, String(data.id));
  revalidatePath("/providers");
  return { ok: true };
}

export async function updateProviderAction(
  input: ProviderUpdateInput,
): Promise<ProviderActionResult> {
  const parsed = providerUpdateSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_providers");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("providers")
    .update({ ...editableFields(value), updated_at: new Date().toISOString() })
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return failure();
  await audit("provider.updated", value.organizationId, value.id);
  revalidatePath("/providers");
  return { ok: true };
}

export async function deleteProviderAction(input: {
  id: string;
  organizationId: string;
}): Promise<ProviderActionResult> {
  const parsed = providerDeleteSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_providers");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("providers")
    .delete()
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return failure();
  await audit("provider.deleted", value.organizationId, value.id);
  revalidatePath("/providers");
  return { ok: true };
}
