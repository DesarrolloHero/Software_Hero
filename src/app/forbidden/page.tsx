import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <p className="eyebrow">403 / ACCESO DENEGADO</p>
        <h1>No tienes acceso a esta sección</h1>
        <p className="lede">
          Tu cuenta no tiene el permiso necesario. Si lo necesitas para tu trabajo, consulta con el
          administrador.
        </p>
        <Link className="button-primary" href="/dashboard">
          Volver a mi panel
        </Link>
      </section>
    </main>
  );
}
