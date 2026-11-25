"use server";

import { revalidatePath } from "next/cache";
import {
  applicationDeleteSchema,
  applicationCreateSchema,
  applicationUpdateSchema,
  type ApplicationFields,
} from "@/contracts/application";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

export type ApplicationActionResult = { ok: true } | { ok: false; error: string };

const saveError = (duplicate = false): ApplicationActionResult => ({
  ok: false,
  error: duplicate
    ? "Ya existe una aplicación con ese nombre en esta organización."
    : "No fue posible guardar la aplicación. Revisa los datos e inténtalo de nuevo.",
});

function toRow(value: ApplicationFields) {
  return {
    name: value.name,
    description: value.description,
    application_type: value.applicationType,
    url: value.url || null,
    status: value.status,
    status_note: value.statusNote,
    environment: value.environment,
    owner: value.owner,
    repository_url: value.repositoryUrl || null,
    hosting_provider: value.hostingProvider,
    server_name: value.serverName,
    domains: value.domains,
    database_refs: value.databaseRefs,
    integration_refs: value.integrationRefs,
    last_deployed_at: value.lastDeployedAt || null,
    documentation_url: value.documentationUrl || null,
    last_reviewed_at: value.lastReviewedAt || null,
    updated_at: new Date().toISOString(),
  };
}

async function audit(action: string, organizationId: string, applicationId?: string) {
  const client = await createSupabaseServerClient();
  await client.rpc("record_auth_audit_event", {
    event_name: action,
    event_request_id: crypto.randomUUID(),
    event_metadata: { organizationId, applicationId },
  });
}

export async function createApplicationAction(input: unknown): Promise<ApplicationActionResult> {
  const parsed = applicationCreateSchema.safeParse(input);
  if (!parsed.success) return saveError();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "edit_assets");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("applications")
    .insert({
      organization_id: value.organizationId,
      ...toRow(value),
      created_by: (await client.auth.getUser()).data.user?.id ?? null,
      status_checked_at: value.status === "unknown" ? null : new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) return saveError(error?.code === "23505");
  await audit("application.created", value.organizationId, data.id);
  revalidatePath("/workspace/applications");
  return { ok: true };
}

export async function updateApplicationAction(input: unknown): Promise<ApplicationActionResult> {
  const parsed = applicationUpdateSchema.safeParse(input);
  if (!parsed.success) return saveError();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "edit_assets");
  const client = await createSupabaseServerClient();
  const current = await client
    .from("applications")
    .select("status,status_note")
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .maybeSingle();
  if (current.error || !current.data) return saveError();
  const statusChanged =
    current.data.status !== value.status || current.data.status_note !== value.statusNote;
  const { data, error } = await client
    .from("applications")
    .update({
      ...toRow(value),
      ...(statusChanged
        ? { status_checked_at: value.status === "unknown" ? null : new Date().toISOString() }
        : {}),
    })
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return saveError(error?.code === "23505");
  await audit("application.updated", value.organizationId, value.id);
  revalidatePath("/workspace/applications");
  return { ok: true };
}

export async function deleteApplicationAction(input: unknown): Promise<ApplicationActionResult> {
  const parsed = applicationDeleteSchema.safeParse(input);
  if (!parsed.success) return saveError();
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "delete_assets");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("applications")
    .delete()
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return saveError();
  await audit("application.deleted", value.organizationId, value.id);
  revalidatePath("/workspace/applications");
  return { ok: true };
}
