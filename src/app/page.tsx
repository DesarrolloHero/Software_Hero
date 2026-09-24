import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { currentIdentity } from "@/server/auth/current";

export default async function Home() {
  if (await currentIdentity()) {
    redirect("/dashboard");
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <p className="eyebrow">HERO CONTROL / FASE 1</p>
        <h1>Acceso al control de infraestructura</h1>
        <p className="lede">Entorno local de verificación del contrato de identidad y permisos.</p>
        <LoginForm />
        <p className="dev-note">
          Modo demo local: no utiliza usuarios, contraseñas ni infraestructura de producción.
        </p>
      </section>
    </main>
  );
}
