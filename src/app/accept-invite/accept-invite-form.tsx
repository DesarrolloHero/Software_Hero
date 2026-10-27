"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { invitePasswordSchema } from "@/contracts/identity";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type State = "checking" | "ready" | "saving" | "invalid" | "complete";

export function AcceptInviteForm() {
  const client = useMemo(() => createSupabaseBrowserClient(), []);
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function prepareSession() {
      const currentUrl = new URL(window.location.href);
      const code = currentUrl.searchParams.get("code");
      const hash = new URLSearchParams(currentUrl.hash.slice(1));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");

      if (accessToken && refreshToken) {
        const { error: setSessionError } = await client.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (setSessionError) {
          if (!active) return;
          setError("La invitación no es válida o ya expiró. Solicita una invitación nueva.");
          setState("invalid");
          return;
        }
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      if (code) {
        const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          if (!active) return;
          setError("La invitación no es válida o ya expiró. Solicita una invitación nueva.");
          setState("invalid");
          return;
        }
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      const { data, error: sessionError } = await client.auth.getSession();
      if (!active) return;
      if (sessionError || !data.session) {
        setError("La invitación no es válida o ya expiró. Solicita una invitación nueva.");
        setState("invalid");
        return;
      }
      setState("ready");
    }

    void prepareSession();
    return () => {
      active = false;
    };
  }, [client]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const result = invitePasswordSchema.safeParse({ password, confirmation });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "La contraseña no cumple los requisitos.");
      return;
    }

    setState("saving");
    const { error: updateError } = await client.auth.updateUser({ password: result.data.password });
    if (updateError) {
      setError("No fue posible guardar la contraseña. Solicita una invitación nueva.");
      setState("ready");
      return;
    }

    const { data: membership, error: membershipError } = await client
      .from("memberships")
      .select("role,status")
      .eq("status", "active")
      .limit(1)
      .maybeSingle();
    if (membershipError || !membership) {
      await client.auth.signOut({ scope: "local" });
      setError("La cuenta no tiene una membresía activa. Contacta al administrador.");
      setState("invalid");
      return;
    }

    setState("complete");
    const { error: signOutError } = await client.auth.signOut({ scope: "global" });
    if (signOutError) {
      setError("La contraseña cambió, pero no fue posible cerrar la sesión de recuperación.");
      setState("invalid");
      return;
    }
    window.location.replace("/");
  }

  if (state === "checking") return <p className="dev-note">Validando invitación…</p>;

  if (state === "invalid") {
    return (
      <div className="mfa-flow">
        <p className="form-error" role="alert">
          {error}
        </p>
        <Link className="button-secondary" href="/">
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <form className="login-form" onSubmit={submit}>
      <label htmlFor="new-password">Nueva contraseña</label>
      <div className="password-field">
        <input
          id="new-password"
          name="password"
          type={passwordVisible ? "text" : "password"}
          autoComplete="new-password"
          minLength={12}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={state !== "ready"}
          required
        />
        <button
          className="password-toggle"
          type="button"
          aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={passwordVisible}
          onClick={() => setPasswordVisible((visible) => !visible)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
            <path
              d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="12" r="2.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
            {!passwordVisible ? (
              <path d="m4 4 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" />
            ) : null}
          </svg>
        </button>
      </div>
      <p className="password-hint">
        Mínimo 12 caracteres, con mayúscula, minúscula, número y símbolo.
      </p>
      <label htmlFor="confirm-password">Confirma la contraseña</label>
      <input
        id="confirm-password"
        name="confirmation"
        type={passwordVisible ? "text" : "password"}
        autoComplete="new-password"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        disabled={state !== "ready"}
        required
      />
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={state !== "ready"}>
        {state === "saving"
          ? "Guardando…"
          : state === "complete"
            ? "Continuando…"
            : "Activar cuenta"}
      </button>
    </form>
  );
}
