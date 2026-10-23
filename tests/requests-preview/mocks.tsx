// Isolated visual test harness. SQL persistence is tested in database.test.ts.
import type { AnchorHTMLAttributes } from "react";
import { commandSchema, type CommandResult } from "../../src/lib/requests/model";
export default function Link(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} />;
}
export const useRouter = () => ({
  refresh: () => location.reload(),
  push: (url: string) => location.assign(url),
});
export async function logout() {
  window.alert("Prueba aislada: no hay sesión real.");
}
export async function executeRequest(input: unknown): Promise<CommandResult> {
  const parsed = commandSchema.safeParse(input);
  return {
    ok: false,
    message: parsed.success
      ? "Fallo controlado de prueba: no se guardó. Los campos deben conservarse."
      : "Revisa los campos requeridos.",
  };
}
