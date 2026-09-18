import { loginRequestSchema } from "@/contracts/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, readJson, requestId } from "@/server/http/api";
import { issueCsrfToken, validateSameOrigin } from "@/server/http/security";
import { recordAuthEvent } from "@/server/auth/audit";

export async function POST(request: Request) {
  const id = requestId(request);
  try {
    if (!validateSameOrigin(request)) {
      return fail("CSRF_VALIDATION_FAILED", "El origen de la solicitud no es válido.", 403, id);
    }
    const credentials = loginRequestSchema.parse(await readJson(request));
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.signInWithPassword(credentials);
    if (error) return fail("INVALID_CREDENTIALS", "Correo o contraseña incorrectos.", 401, id);

    const { data: aal, error: aalError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalError || !aal.currentLevel || !aal.nextLevel) {
      return fail("SESSION_INVALID", "No fue posible validar la sesión.", 401, id);
    }
    const csrfToken = await issueCsrfToken();
    const mfaRequired = aal.currentLevel === "aal1" && aal.nextLevel === "aal2";
    await recordAuthEvent(client, "auth.login.succeeded", id, { currentAal: aal.currentLevel });
    return ok(
      { status: mfaRequired ? "mfa_required" : "authenticated", currentAal: aal.currentLevel },
      id,
      { headers: { "X-CSRF-Token": csrfToken } },
    );
  } catch (error) {
    return handleApiError(error, id);
  }
}
