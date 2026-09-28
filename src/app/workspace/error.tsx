"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <h1>No pudimos cargar esta sección</h1>
        <p>Revisa tu conexión e inténtalo de nuevo. Si tu sesión terminó, vuelve a ingresar.</p>
        <button onClick={reset}>Reintentar</button>
        <Link className="button-secondary" href="/">
          Volver al acceso
        </Link>
      </section>
    </main>
  );
}
