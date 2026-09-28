import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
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
      <section className="auth-panel">
        <p className="eyebrow">HERO CONTROL / FASE 1</p>
        <h1>Acceso al control de infraestructura</h1>
        <p className="lede">Entorno local de verificación del contrato de identidad y permisos.</p>
        <LoginForm isDemo={isDemo} />
        <p className="dev-note">
          {isDemo
            ? "Modo demo local: no utiliza usuarios, contraseñas ni infraestructura de producción."
            : "Conectado al entorno Supabase autorizado para pruebas de Fase 1."}
        </p>
      </section>
    </main>
  );
}
