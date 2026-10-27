import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { fail, requestId } from "./api";

const production = process.env.NODE_ENV === "production";

export const csrfCookieName = production ? "__Host-csrf" : "csrf";
export const csrfHeaderName = "x-csrf-token";

export function validateSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function validateCsrf(request: Request) {
  const id = requestId(request);
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(csrfCookieName)?.value;
  const headerToken = request.headers.get(csrfHeaderName);

  const cookieBuffer = Buffer.from(cookieToken ?? "");
  const headerBuffer = Buffer.from(headerToken ?? "");
  const tokensMatch =
    cookieBuffer.length > 0 &&
    cookieBuffer.length === headerBuffer.length &&
    timingSafeEqual(cookieBuffer, headerBuffer);

  if (!validateSameOrigin(request) || !tokensMatch) {
    return fail("CSRF_VALIDATION_FAILED", "La solicitud no superó la validación CSRF.", 403, id);
  }

  return null;
}

export async function issueCsrfToken() {
  const token = crypto.randomUUID();
  const cookieStore = await cookies();
  cookieStore.set(csrfCookieName, token, {
    httpOnly: false,
    sameSite: "lax",
    secure: production,
    path: "/",
  });
  return token;
}
