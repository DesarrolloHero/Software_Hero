import { signOut } from "@/server/auth/current";
import { handleApiError } from "@/server/http/handle-error";
import { requestId } from "@/server/http/api";
import { validateCsrf } from "@/server/http/security";

export async function POST(request: Request) {
  const id = requestId(request);
  const csrfError = await validateCsrf(request);
  if (csrfError) return csrfError;

  try {
    await signOut();
    return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return handleApiError(error, id);
  }
}
