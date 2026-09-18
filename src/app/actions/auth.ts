"use server";

import { redirect } from "next/navigation";
import { authenticate, clearSession, setSession } from "@/lib/auth/session";

export type LoginState = {
  error?: string;
};

export async function login(
  _state: LoginState | undefined,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = authenticate(email, password);

  if (!user) {
    return { error: "Correo o contraseña incorrectos." };
  }

  await setSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await clearSession();
  redirect("/");
}
