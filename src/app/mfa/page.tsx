import { redirect } from "next/navigation";
import { MfaForm } from "./mfa-form";
import { requireIdentity } from "@/server/auth/current";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { AuthExperience } from "@/components/auth/auth-experience";

export default async function MfaPage() {
  const identity = await requireIdentity();
  if (identity.session.currentAal === "aal2") redirect("/dashboard");

  const client = await createSupabaseServerClient();
  const { data, error } = await client.auth.mfa.listFactors();
  if (error) throw error;

  const verifiedFactor = data.totp.find((factor) => factor.status === "verified");

  return (
    <AuthExperience
      title="Verificación en dos pasos."
      description={`Confirma la cuenta ${identity.user.email} con el código temporal de tu aplicación autenticadora.`}
    >
      <MfaForm existingFactorId={verifiedFactor?.id ?? null} />
    </AuthExperience>
  );
}
