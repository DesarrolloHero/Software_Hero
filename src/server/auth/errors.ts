import type { ApiErrorCode } from "@/contracts/identity";

export class AuthApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
