import { z } from "zod";
import { currentIdentity, currentPermissions } from "@/server/auth/current";
import { AuthApiError } from "@/server/auth/errors";
import { handleApiError } from "@/server/http/handle-error";
import { ok, requestId } from "@/server/http/api";

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    const organizationId = z
      .string()
      .uuid()
      .parse(new URL(request.url).searchParams.get("organizationId"));
    const identity = await currentIdentity();
    if (!identity) throw new AuthApiError("SESSION_MISSING", 401, "No existe una sesión.");
    const membership = identity.memberships.find(
      (item) => item.organization.id === organizationId && item.status === "active",
    );
    if (!membership) {
      throw new AuthApiError("MEMBERSHIP_NOT_FOUND", 404, "No se encontró una membresía.");
    }
    const effective = await currentPermissions(identity);
    if (!effective || effective.organizationId !== organizationId) {
      throw new AuthApiError("PERMISSION_DENIED", 403, "El acceso fue denegado.");
    }
    return ok(effective, id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
