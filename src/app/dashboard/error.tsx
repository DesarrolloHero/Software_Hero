"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <h1>No pudimos abrir Mi panel</h1>
        <p>Vuelve a intentarlo. Si tu sesión terminó, ingresa de nuevo.</p>
        <button type="button" onClick={reset}>
          Reintentar
        </button>{" "}
        <Link className="button-secondary" href="/">
          Volver al acceso
        </Link>
      </section>
    </main>
  );
}
