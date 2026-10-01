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
      <label htmlFor="email">Correo</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={isDemo ? "owner@agenciahero.test" : undefined}
        required
      />
      <label htmlFor="password">Contraseña</label>
      <div className="password-field">
        <input
          id="password"
          name="password"
          type={passwordVisible ? "text" : "password"}
          autoComplete="current-password"
          defaultValue={isDemo ? "Owner123!" : undefined}
          required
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
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending}>
        {pending ? "Validando..." : "Iniciar sesión"}
      </button>
    </form>
  );
}
