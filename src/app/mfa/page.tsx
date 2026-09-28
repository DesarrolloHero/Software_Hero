import { redirect } from "next/navigation";
import { MfaForm } from "./mfa-form";
import { requireIdentity } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";

export default async function MfaPage() {
  const identity = await requireIdentity();
  if (identity.session.currentAal === "aal2") redirect("/dashboard");

  const client = await createSupabaseServerClient();
  const { data, error } = await client.auth.mfa.listFactors();
  if (error) throw error;

  const verifiedFactor = data.totp.find((factor) => factor.status === "verified");

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <p className="eyebrow">HERO CONTROL / SEGURIDAD</p>
        <h1>Autenticación multifactor</h1>
        <p className="lede">
          Protege la cuenta de {identity.user.email} con un código temporal de tu aplicación
          autenticadora.
        </p>
        <MfaForm existingFactorId={verifiedFactor?.id ?? null} />
      </section>
    </main>
  );
}
