"use client";

import { useEffect } from "react";

export default function ProvidersError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error("[providers] No fue posible cargar el directorio", error), [error]);
  return (
    <main className="app-shell">
      <section className="panel">
        <p className="eyebrow">CONEXIÓN TEMPORALMENTE INTERRUMPIDA</p>
        <h1>No pudimos cargar los proveedores</h1>
        <p>Tus datos no fueron modificados. Vuelve a intentar la conexión.</p>
        <button className="button-primary" type="button" onClick={reset}>
          Reintentar conexión
        </button>
      </section>
    </main>
  );
}
