import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { WorkspaceShell } from "./shell";
import { ConnectedHome } from "./connected-home";

vi.mock("@/app/actions/auth", () => ({ logout: async () => {} }));

// Support the JSX transform used by the existing Vitest configuration.
beforeAll(() => vi.stubGlobal("React", React));
afterAll(() => vi.unstubAllGlobals());

describe("shared workspace navigation", () => {
  it("keeps protected destinations out of navigation without effective permissions", () => {
    const html = renderToStaticMarkup(
      <WorkspaceShell
        module="dashboard"
        name="Usuario de prueba"
        roleLabel="Solo lectura"
        organizationName="Organización de prueba"
        permissions={["view_dashboard"]}
      >
        <h1>Contenido de prueba</h1>
      </WorkspaceShell>,
    );
    expect(html).toContain("Organización de prueba");
    expect(html).toContain("Contenido de prueba");
    expect(html).not.toContain('href="/personnel"');
    expect(html).not.toContain('href="/workspace/users"');
    expect(html).not.toContain("0 sin leer");
  });

  it("makes the directory available only when personnel access is granted", () => {
    const allowed = renderToStaticMarkup(
      createElement(ConnectedHome, {
        permissions: ["view_dashboard", "view_personnel"],
      }),
    );
    const denied = renderToStaticMarkup(
      createElement(ConnectedHome, {
        permissions: ["view_dashboard"],
      }),
    );
    expect(allowed).toContain('href="/personnel"');
    expect(denied).not.toContain('href="/personnel"');
    expect(denied).toContain('href="/workspace/documents"');
    expect(allowed).toContain("no podemos confirmar cuántos tienes");
  });
});
