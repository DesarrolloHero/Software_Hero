"use server";

import { revalidatePath } from "next/cache";
import {
  personnelCreateSchema,
  personnelDeleteSchema,
  personnelUpdateSchema,
  type PersonnelActionResult,
  type PersonnelCreateInput,
  type PersonnelUpdateInput,
} from "@/contracts/personnel";
import { requireOrganizationPermission } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

function failure(): PersonnelActionResult {
  return {
    ok: false,
    error: "No fue posible guardar el cambio. Revisa los datos e inténtalo nuevamente.",
  };
}

async function audit(event: string, organizationId: string, employeeId?: string) {
  const client = await createSupabaseServerClient();
  await client.rpc("record_auth_audit_event", {
    event_name: event,
    event_request_id: crypto.randomUUID(),
    event_metadata: { organizationId, employeeId },
  });
}

export async function createPersonnelAction(
  input: PersonnelCreateInput,
): Promise<PersonnelActionResult> {
  const parsed = personnelCreateSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;

  await requireOrganizationPermission(value.organizationId, "manage_personnel");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("personnel_employees")
    .insert({
      organization_id: value.organizationId,
      source_row: 1,
      employee_number: value.employeeNumber,
      full_name: value.fullName,
      document_number: value.documentNumber,
      blood_type: value.bloodType || null,
      clothing_size: value.clothingSize || null,
      job_title: value.jobTitle,
      base_salary: value.baseSalary,
      transport_allowance: value.transportAllowance,
      total_compensation: value.baseSalary + value.transportAllowance,
      contract_type: value.contractType,
      hire_date: value.hireDate,
      birth_date: value.birthDate || null,
      home_address: value.homeAddress,
      phone: value.phone,
      work_email: value.workEmail.toLowerCase(),
      health_provider: value.healthProvider,
      occupational_risk_provider: value.occupationalRiskProvider,
      compensation_fund: value.compensationFund,
      pension_fund: value.pensionFund,
      severance_fund: value.severanceFund,
      termination_date: value.terminationDate || null,
      employment_status: value.employmentStatus,
    })
    .select("id")
    .single();
  if (error || !data) return failure();

  await audit("personnel.created", value.organizationId, String(data.id));
  revalidatePath("/personnel");
  return { ok: true };
}

export async function updatePersonnelAction(
  input: PersonnelUpdateInput,
): Promise<PersonnelActionResult> {
  const parsed = personnelUpdateSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;

  await requireOrganizationPermission(value.organizationId, "manage_personnel");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("personnel_employees")
    .update({
      employee_number: value.employeeNumber,
      full_name: value.fullName,
      clothing_size: value.clothingSize || null,
      job_title: value.jobTitle,
      contract_type: value.contractType,
      hire_date: value.hireDate,
      work_email: value.workEmail.toLowerCase(),
      employment_status: value.employmentStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return failure();

  await audit("personnel.updated", value.organizationId, value.id);
  revalidatePath("/personnel");
  return { ok: true };
}

export async function deletePersonnelAction(input: {
  id: string;
  organizationId: string;
}): Promise<PersonnelActionResult> {
  const parsed = personnelDeleteSchema.safeParse(input);
  if (!parsed.success) return failure();
  const value = parsed.data;

  await requireOrganizationPermission(value.organizationId, "manage_personnel");
  const client = await createSupabaseServerClient();
  const { data, error } = await client
    .from("personnel_employees")
    .delete()
    .eq("id", value.id)
    .eq("organization_id", value.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) return failure();

  await audit("personnel.deleted", value.organizationId, value.id);
  revalidatePath("/personnel");
  return { ok: true };
}
