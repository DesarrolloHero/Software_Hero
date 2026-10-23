// Test harness only: no authentication or production routes are bypassed.
import type { AnchorHTMLAttributes } from "react";
export default function Link(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} />;
}
export const useRouter = () => ({ refresh: () => window.location.reload() });
export async function logout() {
  window.alert("Vista aislada de prueba: no hay una sesión real que cerrar.");
}
