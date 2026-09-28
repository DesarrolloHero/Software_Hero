"use server";

import { redirect } from "next/navigation";
import { loginRequestSchema } from "@/contracts/identity";
import { signInWithIdentity, signOut } from "@/server/auth/current";
import { AuthApiError } from "@/server/auth/errors";

export type LoginState = {
  error?: string;
};

export async function login(
  _state: LoginState | undefined,
  formData: FormData,
): Promise<LoginState> {
  const credentials = loginRequestSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!credentials.success) {
    return { error: "Correo o contraseña incorrectos." };
  }

  let identity;
  try {
    identity = await signInWithIdentity(credentials.data.email, credentials.data.password);
  } catch (error) {
    if (error instanceof AuthApiError) return { error: error.message };
    console.error("Unable to complete login identity lookup", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { error: "No fue posible validar la sesión." };
  }

  if (!identity) return { error: "Correo o contraseña incorrectos." };
  if (identity.session.currentAal !== "aal2") redirect("/mfa");

  redirect("/dashboard");
}

export async function logout() {
  await signOut();
  redirect("/");
}
