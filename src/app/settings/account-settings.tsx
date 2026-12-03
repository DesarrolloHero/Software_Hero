"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import {
  requestAccountEmailChangeAction,
  updateAccountNameAction,
  updateAccountPasswordAction,
  type AccountActionResult,
} from "./actions";

type AccountAction = (formData: FormData) => Promise<AccountActionResult>;

function AccountForm({
  title,
  description,
  action,
  children,
  submitLabel,
  onResult,
  disabled = false,
}: {
  title: string;
  description: string;
  action: AccountAction;
  children: ReactNode;
  submitLabel: string;
  onResult: (result: AccountActionResult) => void;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const result = await action(formData);
      onResult(result);
      if (result.ok) form.reset();
    });
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <div className="account-form-heading">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {children}
      <button type="submit" disabled={pending || disabled}>
        {pending ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}

export function AccountSettings({
  displayName,
  email,
  connected,
}: {
  displayName: string;
  email: string;
  connected: boolean;
}) {
  const router = useRouter();
  const [results, setResults] = useState<Record<string, AccountActionResult | null>>({});

  function save(key: string, result: AccountActionResult) {
    setResults((current) => ({ ...current, [key]: result }));
    if (result.ok) router.refresh();
  }

  return (
    <section className="account-settings" aria-labelledby="account-settings-title">
      <div className="account-settings-heading">
        <div>
          <span className="section-kicker">TU CUENTA</span>
          <h2 id="account-settings-title">Datos de acceso</h2>
          <p>Administra tu nombre, el correo de acceso y la contraseña de tu propia cuenta.</p>
        </div>
      </div>
      {!connected ? (
        <p className="account-settings-notice">
          Estos cambios estarán disponibles al iniciar sesión con una cuenta conectada a Supabase.
        </p>
      ) : null}
      <div className="account-settings-grid">
        <AccountForm
          title="Nombre de la cuenta"
          description="Este nombre aparece en tu perfil y en el panel."
          action={updateAccountNameAction}
          submitLabel="Guardar nombre"
          disabled={!connected}
          onResult={(result) => save("name", result)}
        >
          <label>
            Nombre completo
            <input
              name="displayName"
              required
              minLength={2}
              maxLength={120}
              defaultValue={displayName}
              disabled={!connected}
            />
          </label>
          {results.name ? (
            <p
              className={`account-feedback ${results.name.ok ? "is-success" : "is-error"}`}
              role={results.name.ok ? "status" : "alert"}
            >
              {results.name.ok ? results.name.message : results.name.error}
            </p>
          ) : null}
        </AccountForm>

        <AccountForm
          title="Correo de acceso"
          description="Supabase enviará un correo para confirmar el cambio."
          action={requestAccountEmailChangeAction}
          submitLabel="Solicitar cambio"
          disabled={!connected}
          onResult={(result) => save("email", result)}
        >
          <label>
            Correo actual
            <input value={email} readOnly />
          </label>
          <label>
            Nuevo correo
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              disabled={!connected}
            />
          </label>
          {results.email ? (
            <p
              className={`account-feedback ${results.email.ok ? "is-success" : "is-error"}`}
              role={results.email.ok ? "status" : "alert"}
            >
              {results.email.ok ? results.email.message : results.email.error}
            </p>
          ) : null}
        </AccountForm>

        <AccountForm
          title="Contraseña"
          description="Usa al menos 12 caracteres, con mayúscula, minúscula, número y símbolo."
          action={updateAccountPasswordAction}
          submitLabel="Actualizar contraseña"
          disabled={!connected}
          onResult={(result) => save("password", result)}
        >
          <label>
            Nueva contraseña
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              disabled={!connected}
            />
          </label>
          <label>
            Confirmar contraseña
            <input
              name="confirmation"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              disabled={!connected}
            />
          </label>
          {results.password ? (
            <p
              className={`account-feedback ${results.password.ok ? "is-success" : "is-error"}`}
              role={results.password.ok ? "status" : "alert"}
            >
              {results.password.ok ? results.password.message : results.password.error}
            </p>
          ) : null}
        </AccountForm>
      </div>
    </section>
  );
}
