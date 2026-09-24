import { createSupabaseServerClient } from "@/server/supabase/server";
import { currentIdentity } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;

  try {
    if (usesDemoAuth()) {
      const identity = await currentIdentity();
      if (!identity) return fail("SESSION_MISSING", "No existe una sesión.", 401, id);
      return ok({ status: "authenticated" as const, session: identity.session }, id);
    }
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.refreshSession();
    if (error || !data.session) {
      return fail("SESSION_REFRESH_FAILED", "No fue posible renovar la sesión.", 401, id);
    }
    const identity = await currentIdentity();
    if (!identity)
      return fail("SESSION_REFRESH_FAILED", "No fue posible renovar la sesión.", 401, id);
    return ok({ status: "authenticated" as const, session: identity.session }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
