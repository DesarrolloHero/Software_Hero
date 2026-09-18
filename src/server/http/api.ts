import { NextResponse } from "next/server";
import type { ApiErrorCode, ApiSuccess } from "@/contracts/identity";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};

export function requestId(request: Request) {
  const supplied = request.headers.get("x-request-id");
  return supplied &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(supplied)
    ? supplied
    : crypto.randomUUID();
}

export function ok<T>(data: T, id: string, init?: ResponseInit) {
  return NextResponse.json<ApiSuccess<T>>(
    { data, meta: { requestId: id } },
    { ...init, headers: { ...privateHeaders, ...init?.headers } },
  );
}

export function fail(
  code: ApiErrorCode,
  message: string,
  status: number,
  id: string,
  details?: unknown,
) {
  return NextResponse.json(
    { error: { code, message, requestId: id, ...(details === undefined ? {} : { details }) } },
    { status, headers: privateHeaders },
  );
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
