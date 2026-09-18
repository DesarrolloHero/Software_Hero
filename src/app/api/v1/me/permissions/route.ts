import { z } from "zod";
import { getEffectivePermissions } from "@/server/auth/identity";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { handleApiError } from "@/server/http/handle-error";
import { ok, requestId } from "@/server/http/api";

export async function GET(request: Request) {
  const id = requestId(request);
  try {
    const organizationId = z
      .string()
      .uuid()
      .parse(new URL(request.url).searchParams.get("organizationId"));
    const client = await createSupabaseServerClient();
    return ok(await getEffectivePermissions(client, organizationId), id);
  } catch (error) {
    return handleApiError(error, id);
  }
}
