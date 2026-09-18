import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireSupabaseUser } from "@/server/auth/identity";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";

export async function DELETE(request: Request, context: { params: Promise<{ factorId: string }> }) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;
  try {
    const factorId = z
      .string()
      .uuid()
      .parse((await context.params).factorId);
    const client = await createSupabaseServerClient();
    await requireSupabaseUser(client);
    const { data: aal } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") {
      return fail("MFA_REQUIRED", "Se requiere autenticación multifactor.", 403, id);
    }
    const { error } = await client.auth.mfa.unenroll({ factorId });
    if (error) throw error;
    return ok({ removed: true }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
