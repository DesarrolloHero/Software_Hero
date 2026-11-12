"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions/auth";

type LoginFormProps = {
  isDemo: boolean;
};

export function LoginForm({ isDemo }: LoginFormProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [state, action, pending] = useActionState<LoginState | undefined, FormData>(
    login,
    undefined,
  );

  return (
    <form action={action} className="login-form">
      <label htmlFor="email">Correo electrónico</label>
      <div className="login-input-shell">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nombre@empresa.com"
          required
          aria-describedby={state?.error ? "login-error" : undefined}
        />
      </div>
      <label htmlFor="password">Contraseña</label>
      <div className="password-field">
        <svg className="login-input-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 1 1 8 0v3" />
        </svg>
        <input
          id="password"
          name="password"
          type={passwordVisible ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Ingresa tu contraseña"
          required
          aria-describedby={state?.error ? "login-error" : undefined}
        />
        <button
          className="password-toggle"
          type="button"
          aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={passwordVisible}
          title={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setPasswordVisible((visible) => !visible)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
            <path
              d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="2.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
            {!passwordVisible ? (
              <path
                d="m4 4 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            ) : null}
          </svg>
        </button>
      </div>
      {state?.error ? (
        <p className="form-error" id="login-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="login-submit" type="submit" disabled={pending} aria-live="polite">
        <span>{pending ? "Validando acceso…" : "Iniciar sesión"}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {pending ? <circle cx="12" cy="12" r="8" /> : <path d="M4 12h15m-6-6 6 6-6 6" />}
        </svg>
      </button>
      {isDemo ? (
        <p className="login-demo-note">
          Modo de demostración local. No usa usuarios de producción.
        </p>
      ) : null}
    </form>
  );
}
