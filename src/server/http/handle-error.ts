import { ZodError } from "zod";
import { AuthApiError } from "@/server/auth/errors";
import { fail } from "./api";

export function handleApiError(error: unknown, requestId: string) {
  if (error instanceof AuthApiError) {
    return fail(error.code, error.message, error.status, requestId);
  }
  if (error instanceof ZodError) {
    return fail("VALIDATION_ERROR", "La solicitud no es válida.", 400, requestId, error.flatten());
  }

  console.error("Unhandled API error", { requestId, error });
  return fail("INTERNAL_ERROR", "Ocurrió un error interno.", 500, requestId);
}
