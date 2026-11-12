import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { InviteRedirect } from "./invite-redirect";
import { currentIdentity } from "@/server/auth/current";
import { usesDemoAuth } from "@/server/auth/mode";
import { AuthExperience } from "@/components/auth/auth-experience";

export default async function Home() {
  const identity = await currentIdentity();
  if (identity) {
    redirect(identity.session.currentAal === "aal2" ? "/dashboard" : "/mfa");
  }

  const isDemo = usesDemoAuth();

  return (
    <AuthExperience
      title="Bienvenido de nuevo."
      description="Accede a tu espacio de trabajo y continúa donde lo dejaste."
    >
      <InviteRedirect />
      <LoginForm isDemo={isDemo} />
      <div className="auth-security-note" role="note">
        <span className="auth-security-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z M9 12l2 2 4-5" />
          </svg>
        </span>
        <span>
          <strong>Verificación en dos pasos</strong>
          <small>
            {isDemo
              ? "La demostración no valida cuentas de producción."
              : "Al ingresar, el flujo puede solicitar un segundo factor para verificar tu identidad."}
          </small>
        </span>
      </div>
    </AuthExperience>
  );
}
