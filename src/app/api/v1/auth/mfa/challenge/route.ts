import { mfaFactorRequestSchema } from "@/contracts/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireSupabaseUser } from "@/server/auth/identity";
import { handleApiError } from "@/server/http/handle-error";
import { ok, readJson, requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;
  try {
    const { factorId } = mfaFactorRequestSchema.parse(await readJson(request));
    const client = await createSupabaseServerClient();
    await requireSupabaseUser(client);
    const { data, error } = await client.auth.mfa.challenge({ factorId });
    if (error) throw error;
    return ok({ challengeId: data.id, expiresAt: data.expires_at }, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
