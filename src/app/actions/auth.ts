"use server";

import { redirect } from "next/navigation";
import { loginRequestSchema } from "@/contracts/identity";
import { signIn, signOut } from "@/server/auth/current";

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

  if (!credentials.success || !(await signIn(credentials.data.email, credentials.data.password))) {
    return { error: "Correo o contraseña incorrectos." };
  }

  redirect("/dashboard");
}

export async function logout() {
  await signOut();
  redirect("/");
}
