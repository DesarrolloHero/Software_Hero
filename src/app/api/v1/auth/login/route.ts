import { loginRequestSchema } from "@/contracts/identity";
import { signInWithIdentity } from "@/server/auth/current";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, readJson, requestId } from "@/server/http/api";
import { issueCsrfToken, validateSameOrigin } from "@/server/http/security";

export async function POST(request: Request) {
  const id = requestId(request);
  try {
    if (!validateSameOrigin(request)) {
      return fail("CSRF_VALIDATION_FAILED", "El origen de la solicitud no es válido.", 403, id);
    }
    const credentials = loginRequestSchema.parse(await readJson(request));
    const identity = await signInWithIdentity(credentials.email, credentials.password);
    if (!identity) {
      return fail("INVALID_CREDENTIALS", "Correo o contraseña incorrectos.", 401, id);
    }
    const csrfToken = await issueCsrfToken();
    return ok(
      {
        status: identity.session.status,
        user: identity.user,
        memberships: identity.memberships,
        session: identity.session,
      },
      id,
      { headers: { "X-CSRF-Token": csrfToken } },
    );
  } catch (error) {
    return handleApiError(error, id);
  }
}
