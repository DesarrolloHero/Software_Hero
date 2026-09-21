import { mfaVerifyRequestSchema } from "@/contracts/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireSupabaseUser } from "@/server/auth/identity";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, readJson, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";
import { recordAuthEvent } from "@/server/auth/audit";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;
  try {
    const input = mfaVerifyRequestSchema.parse(await readJson(request));
    const client = await createSupabaseServerClient();
    await requireSupabaseUser(client);
    const { error } = await client.auth.mfa.verify(input);
    if (error) return fail("MFA_CHALLENGE_INVALID", "El desafío MFA no es válido.", 400, id);
    await recordAuthEvent(client, "auth.mfa.verified", id);
    return ok({ verified: true, currentAal: "aal2" as const }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
