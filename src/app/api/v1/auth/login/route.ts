import { loginRequestSchema } from "@/contracts/identity";
import { currentIdentity, signIn } from "@/server/auth/current";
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
    if (!(await signIn(credentials.email, credentials.password))) {
      return fail("INVALID_CREDENTIALS", "Correo o contraseña incorrectos.", 401, id);
    }
    const identity = await currentIdentity();
    if (!identity) {
      return fail("SESSION_INVALID", "No fue posible validar la sesión.", 401, id);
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
