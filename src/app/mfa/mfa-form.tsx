"use client";

import { FormEvent, useState } from "react";
import { cancelMfaAction, prepareMfa } from "./actions";
import { normalizeMfaQrCode } from "@/lib/auth/mfa-qr";

type ApiEnvelope<T> =
  | { data: T; meta: { requestId: string } }
  | { error: { code: string; message: string; requestId: string } };

type Enrollment = { factorId: string; qrCode: string; uri: string };
type Challenge = { challengeId: string; expiresAt: number };

async function post<T>(path: string, csrfToken: string, body?: unknown) {
  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "X-CSRF-Token": csrfToken,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || "error" in payload) {
    throw new Error("error" in payload ? payload.error.message : "La solicitud no fue aceptada.");
  }
  return payload.data;
}

export function MfaForm({ existingFactorId }: { existingFactorId: string | null }) {
  const [factorId, setFactorId] = useState(existingFactorId);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enroll() {
    setPending(true);
    setError(null);
    try {
      const csrfToken = await prepareMfa();
      const enrollment = await post<Enrollment>("/api/v1/auth/mfa/enroll", csrfToken);
      setFactorId(enrollment.factorId);
      setQrCode(normalizeMfaQrCode(enrollment.qrCode));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible configurar MFA.");
    } finally {
      setPending(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId || !/^\d{6}$/.test(code)) {
      setError("Ingresa el código de seis dígitos de tu aplicación autenticadora.");
      return;
    }

    setPending(true);
    setError(null);
    try {
      const csrfToken = await prepareMfa();
      const challenge = await post<Challenge>("/api/v1/auth/mfa/challenge", csrfToken, {
        factorId,
      });
      await post("/api/v1/auth/mfa/verify", csrfToken, {
        factorId,
        challengeId: challenge.challengeId,
        code,
      });
      window.location.replace("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible verificar el código.");
      setPending(false);
    }
  }

  if (!factorId) {
    return (
      <div className="mfa-flow">
        <p className="lede">
          Usa Google Authenticator, Microsoft Authenticator, 1Password u otra aplicación TOTP.
        </p>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="button" onClick={enroll} disabled={pending}>
          {pending ? "Preparando..." : "Configurar MFA"}
        </button>
        <form action={cancelMfaAction} className="mfa-cancel-form">
          <button type="submit" className="button-secondary">
            Cancelar y volver al inicio
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mfa-flow">
      {qrCode ? (
        <div className="mfa-qr">
          <p>Escanea este código una sola vez con tu aplicación autenticadora.</p>
          {/* A trusted, normalized Supabase SVG data URL cannot use next/image's optimizer. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrCode}
            alt="Código QR para configurar MFA"
            width={220}
            height={220}
            draggable={false}
          />
        </div>
      ) : (
        <p className="lede">Abre la aplicación autenticadora asociada a esta cuenta.</p>
      )}
      <form className="login-form" onSubmit={verify}>
        <label htmlFor="mfa-code">Código de seis dígitos</label>
        <input
          id="mfa-code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          required
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={pending}>
          {pending ? "Verificando..." : "Verificar y continuar"}
        </button>
      </form>
      <form action={cancelMfaAction} className="mfa-cancel-form">
        <button type="submit" className="button-secondary">
          Cancelar y volver al inicio
        </button>
      </form>
    </div>
  );
}
