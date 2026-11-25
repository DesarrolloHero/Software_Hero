"use server";

import { redirect } from "next/navigation";
import { requireIdentity, signOut } from "@/server/auth/current";
import { issueCsrfToken } from "@/server/http/security";

export async function prepareMfa() {
  const identity = await requireIdentity();
  if (identity.session.currentAal === "aal2") redirect("/dashboard");
  return issueCsrfToken();
}

export async function cancelMfaAction() {
  await signOut();
  redirect("/");
}
