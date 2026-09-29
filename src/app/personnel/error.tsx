"use client";

import { useEffect } from "react";

export default function PersonnelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[personnel] No fue posible cargar el directorio", error);
  }, [error]);

  return (
    <main className="app-shell">
      <section className="panel">
        <p className="eyebrow">CONEXIÓN TEMPORALMENTE INTERRUMPIDA</p>
        <h1>No pudimos cargar el personal</h1>
        <p>Supabase no respondió a tiempo. Tus datos no fueron modificados; vuelve a intentarlo.</p>
        <button className="button-primary" type="button" onClick={reset}>
          Reintentar conexión
        </button>
      </section>
    </main>
  );
}
