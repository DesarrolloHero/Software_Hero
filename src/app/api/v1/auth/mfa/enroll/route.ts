import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireSupabaseUser } from "@/server/auth/identity";
import { handleApiError } from "@/server/http/handle-error";
import { ok, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;
  try {
    const client = await createSupabaseServerClient();
    await requireSupabaseUser(client);
    const { data, error } = await client.auth.mfa.enroll({ factorType: "totp" });
    if (error) throw error;
    return ok({ factorId: data.id, qrCode: data.totp.qr_code, uri: data.totp.uri }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
