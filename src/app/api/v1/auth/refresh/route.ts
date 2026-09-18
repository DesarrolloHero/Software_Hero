import { createSupabaseServerClient } from "@/server/supabase/server";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.refreshSession();
    if (error || !data.session) {
      return fail("SESSION_REFRESH_FAILED", "No fue posible renovar la sesión.", 401, id);
    }
    return ok({ expiresAt: new Date(data.session.expires_at! * 1000).toISOString() }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
