import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { getCurrentUser } from "@/lib/auth/session";

export default async function Home() {
  if (await getCurrentUser()) {
    redirect("/dashboard");
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <p className="eyebrow">HERO CONTROL / FASE 1</p>
        <h1>Acceso al control de infraestructura</h1>
        <p className="lede">
          Entorno local de verificación para autenticación y permisos por rol.
        </p>
        <LoginForm />
        <p className="dev-note">
          Solo desarrollo: usa las identidades de prueba documentadas en la guía
          manual.
        </p>
      </section>
    </main>
  );
}
