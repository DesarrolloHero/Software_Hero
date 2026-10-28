"use server";

import { revalidatePath } from "next/cache";
import { deploymentCreateSchema, type DeploymentActionResult } from "@/contracts/deployment";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

export async function createDeploymentAction(input: unknown): Promise<DeploymentActionResult> {
  const normalized = input instanceof FormData ? Object.fromEntries(input.entries()) : input;
  const parsed = deploymentCreateSchema.safeParse(normalized);
  if (!parsed.success)
    return { ok: false, error: "Revisa el nombre, dominio y enlaces del sitio." };
  const value = parsed.data;
  await requireOrganizationPermission(value.organizationId, "manage_deployments");
  const client = await createSupabaseServerClient();
  const { error } = await client.from("web_deployments").insert({
    organization_id: value.organizationId,
    name: value.name,
    domain: value.domain,
    hosting_provider: value.hostingProvider,
    environment: value.environment,
    hosting_url: value.hostingUrl || null,
    repository_url: value.repositoryUrl || null,
    domain_expires_at: value.domainExpiresAt || null,
  });
  if (error)
    return {
      ok: false,
      error:
        error.code === "23505"
          ? "Ese dominio ya está registrado en esta organización."
          : "No fue posible registrar el sitio.",
    };
  revalidatePath("/deployments");
  revalidatePath("/workspace/deployments");
  return { ok: true };
}

export async function createDeploymentFormAction(formData: FormData): Promise<void> {
  await createDeploymentAction(formData);
}
