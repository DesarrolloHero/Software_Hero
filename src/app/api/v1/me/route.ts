import { currentIdentity } from "@/server/auth/current";
import { handleApiError } from "@/server/http/handle-error";
import { fail, ok, requestId } from "@/server/http/api";

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    const identity = await currentIdentity();
    return identity ? ok(identity, id) : fail("SESSION_MISSING", "No existe una sesión.", 401, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
