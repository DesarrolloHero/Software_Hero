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
import { createSupabaseAdminClient } from "@/server/supabase/admin";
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

type EmployeeInviteResult = { message: string; warning?: boolean };

async function inviteEmployee(email: string): Promise<EmployeeInviteResult> {
  const redirectTo = process.env.EMPLOYEE_INVITE_REDIRECT_URL;
  const admin = createSupabaseAdminClient();
  if (!admin || !redirectTo) {
    return {
      warning: true,
      message:
        "El empleado se guardó, pero falta configurar el envío de invitaciones en el servidor.",
    };
  }

  try {
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
    if (!inviteError) {
      return {
        message: `Invitación enviada a ${email}. La persona podrá definir su contraseña y activar su acceso.`,
      };
    }

    const { data: users, error: usersError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (usersError) {
      return {
        warning: true,
        message:
          "El empleado se guardó, pero no pudimos confirmar si ya tenía una cuenta. Revisa Auth > Users antes de reenviar.",
      };
    }

    const existingUser = users.users.find((user) => user.email?.trim().toLowerCase() === email);
    if (existingUser?.email_confirmed_at) {
      const { error: linkError } = await admin.rpc("link_personnel_identity", {
        target_user_id: existingUser.id,
        target_email: email,
      });
      if (!linkError) {
        return {
          message: `La cuenta existente de ${email} quedó vinculada al directorio y a esta organización.`,
        };
      }
      return {
        warning: true,
        message:
          "El empleado se guardó, pero no pudimos vincular la cuenta existente. Revisa sus permisos de acceso antes de continuar.",
      };
    }

    return {
      warning: true,
      message: existingUser
        ? "El empleado se guardó, pero ese correo ya tiene una cuenta pendiente. Revisa Auth > Users para reenviar la invitación."
        : "El empleado se guardó, pero Supabase no pudo enviar la invitación. Revisa el SMTP y las URLs permitidas de Auth.",
    };
  } catch {
    return {
      warning: true,
      message:
        "El empleado se guardó, pero no pudimos confirmar el envío del correo. Revisa Auth > Users y el SMTP antes de reenviar.",
    };
  }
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
  if (value.employmentStatus !== "active") {
    return {
      ok: true,
      message: "El registro se guardó como inactivo; no se envió una invitación de acceso.",
    };
  }

  const invitation = await inviteEmployee(value.workEmail.trim().toLowerCase());
  if (!invitation.warning) {
    await audit("personnel.invitation_sent", value.organizationId, String(data.id));
  }
  return { ok: true, ...invitation };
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
