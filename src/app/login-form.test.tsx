import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";
import { AuthExperience } from "@/components/auth/auth-experience";

vi.mock("./actions/auth", () => ({ login: async () => ({}) }));

beforeAll(() => vi.stubGlobal("React", React));
afterAll(() => vi.unstubAllGlobals());

describe("login redesign", () => {
  it("keeps the existing server-action form without prefilled credentials", () => {
    const html = renderToStaticMarkup(<LoginForm isDemo />);
    expect(html).toContain('type="email"');
    expect(html).toContain('placeholder="nombre@empresa.com"');
    expect(html).toContain('autoComplete="current-password"');
    expect(html).toContain('placeholder="Ingresa tu contraseña"');
    expect(html).not.toContain('value="owner@agenciahero.test"');
    expect(html).not.toContain('value="Owner123!"');
    expect(html).toContain("Modo de demostración local");
    expect(html).toContain('aria-label="Mostrar contraseña"');
  });

  it("provides a split authentication layout with the shared theme selector", () => {
    const html = renderToStaticMarkup(
      <AuthExperience title="Bienvenido de nuevo." description="Acceso de prueba.">
        <p>Formulario de acceso</p>
      </AuthExperience>,
    );
    expect(html).toContain('class="auth-brand-panel"');
    expect(html).toContain('class="auth-form-panel"');
    expect(html).toContain("La tecnología que");
    expect(html).toContain("Tema automático. Cambiar tema");
  });
});
