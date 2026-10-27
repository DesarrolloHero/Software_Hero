import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { InviteRedirect } from "./invite-redirect";
import { currentIdentity } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";

export default async function Home() {
  const identity = await currentIdentity();
  if (identity) {
    redirect(identity.session.currentAal === "aal2" ? "/dashboard" : "/mfa");
  }

  const isDemo = usesDemoAuth();

  return (
    <main className="auth-shell">
      <InviteRedirect />
      <section className="auth-panel">
        <p className="eyebrow">AGENCIA HERO · HERO CONTROL</p>
        <h1>Tu equipo, en un solo lugar.</h1>
        <p className="lede">
          Ingresa para encontrar tus herramientas, reportar problemas y consultar tus solicitudes.
        </p>
        <LoginForm isDemo={isDemo} />
        <p className="dev-note">
          {isDemo
            ? "Modo demo local: no utiliza usuarios, contraseñas ni infraestructura de producción."
            : "Usa tu cuenta autorizada. Al ingresar, verificaremos tu identidad con un segundo factor."}
        </p>
      </section>
    </main>
  );
}
