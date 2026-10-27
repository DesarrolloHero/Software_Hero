import { AcceptInviteForm } from "./accept-invite-form";

export default function AcceptInvitePage() {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <p className="eyebrow">HERO CONTROL / ACTIVACIÓN</p>
        <h1>Activa tu cuenta</h1>
        <p className="lede">
          Define una contraseña segura. Después configurarás el segundo factor para proteger tu
          acceso.
        </p>
        <AcceptInviteForm />
      </section>
    </main>
  );
}
