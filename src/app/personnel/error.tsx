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
        <p className="eyebrow">DIRECTORIO NO DISPONIBLE</p>
        <h1>No pudimos cargar el personal</h1>
        <p>
          No pudimos consultar el directorio. Vuelve a intentarlo; si el problema continúa, consulta
          con el administrador.
        </p>
        <button className="button-primary" type="button" onClick={reset}>
          Reintentar conexión
        </button>
      </section>
    </main>
  );
}
