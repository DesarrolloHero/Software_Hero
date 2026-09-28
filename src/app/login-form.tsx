"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions/auth";

type LoginFormProps = {
  isDemo: boolean;
};

export function LoginForm({ isDemo }: LoginFormProps) {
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
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        defaultValue={isDemo ? "Owner123!" : undefined}
        required
      />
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
