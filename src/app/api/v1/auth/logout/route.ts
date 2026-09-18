import { createSupabaseServerClient } from "@/server/supabase/server";
import { handleApiError } from "@/server/http/handle-error";
import { ok, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";
import { recordAuthEvent } from "@/server/auth/audit";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;

  try {
    const client = await createSupabaseServerClient();
    await recordAuthEvent(client, "auth.logout", id);
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw error;
    return ok({ loggedOut: true }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
