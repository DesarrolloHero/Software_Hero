import { getMe } from "@/server/auth/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { handleApiError } from "@/server/http/handle-error";
import { ok, requestId } from "@/server/http/api";

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    return ok(await getMe(await createSupabaseServerClient()), id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
