import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <p className="eyebrow">403 / ACCESO DENEGADO</p>
        <h1>Este rol no tiene ese permiso</h1>
        <p className="lede">
          La decisión se tomó en servidor, aunque la ruta se haya escrito manualmente.
        </p>
        <Link className="button-primary" href="/phase-one-check">
          Volver a verificar
        </Link>
      </section>
    </main>
  );
}
