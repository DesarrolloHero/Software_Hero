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
        compactSidebar={false}
      >
        <h1>Contenido de prueba</h1>
      </WorkspaceShell>,
    );
    expect(html).toContain("Organización de prueba");
    expect(html).toContain("Contenido de prueba");
    expect(html).toContain('aria-label="MI TRABAJO"');
    expect(html).toContain('id="nav-group-mi-trabajo"');
    expect(html).toContain('href="/dashboard"');
    expect(html).not.toContain('href="/personnel"');
    expect(html).not.toContain('href="/workspace/users"');
    expect(html).not.toContain('href="/admin"');
    expect(html).not.toContain('href="/mfa"');
    expect(html).not.toContain('href="/accept-invite"');
    expect(html).not.toContain("0 sin leer");
  });

  it("keeps category controls understandable in compact mode", () => {
    const html = renderToStaticMarkup(
      <WorkspaceShell
        module="dashboard"
        name="Usuario de prueba"
        roleLabel="Solo lectura"
        organizationName="Organización de prueba"
        permissions={["view_dashboard"]}
        compactSidebar
      >
        <h1>Panel</h1>
      </WorkspaceShell>,
    );
    expect(html).toContain('aria-label="MI TRABAJO"');
    expect(html).toContain('title="MI TRABAJO"');
    expect(html).toContain('data-active="true"');
    expect(html).toContain('aria-label="Cerrar sesión"');
    expect(html).not.toContain('aria-controls="compact-popover-nav-group-mi-trabajo"');
  });

  it("starts icon-only and offers a permission-filtered section search", () => {
    const html = renderToStaticMarkup(
      <WorkspaceShell
        module="dashboard"
        name="Usuario de prueba"
        roleLabel="Solo lectura"
        organizationName="Organización de prueba"
        permissions={["view_dashboard"]}
      >
        <h1>Panel</h1>
      </WorkspaceShell>,
    );
    expect(html).toContain("workspace-shell-compact");
    expect(html).not.toContain('class="sidebar-collapse-toggle desktop-only"');
    expect(html).toContain('aria-label="Buscar secciones disponibles"');
    expect(html).toContain('id="global-nav-search-results"');
    expect(html).not.toContain('href="/admin"');
  });

  it("renders every official workspace destination at its canonical route", () => {
    const html = renderToStaticMarkup(
      <WorkspaceShell
        module="dashboard"
        name="Propietaria"
        roleLabel="Owner"
        organizationName="Agencia Hero"
        permissions={[
          "view_quotes",
          "view_dashboard",
          "view_assets",
          "manage_users",
          "view_audit",
          "view_personnel",
          "view_providers",
          "view_clients",
          "view_deployments",
        ]}
        compactSidebar={false}
      >
        <h1>Panel</h1>
      </WorkspaceShell>,
    );
    for (const route of [
      "/dashboard",
      "/workspace/requests",
      "/workspace/notifications",
      "/workspace/applications",
      "/workspace/approvals",
      "/workspace/backups",
      "/workspace/deployments",
      "/clients",
      "/personnel",
      "/providers",
      "/quotes",
      "/workspace/documents",
      "/workspace/settings",
    ]) {
      expect(html).toContain(`href="${route}"`);
    }
    // Módulos ocultos del menú a propósito (navigationModuleKeys): no deben aparecer.
    for (const hidden of [
      "/workspace/incidents",
      "/alerts",
      "/assets",
      "/users",
      "/workspace/audit",
    ]) {
      expect(html).not.toContain(`href="${hidden}"`);
    }
    expect(html).toContain("Mis solicitudes");
    expect(html).toContain("Notificaciones");
    expect(html).toContain("Cotizaciones");
  });

  it("shows the administrative panel only with its existing permission", () => {
    const html = renderToStaticMarkup(
      <WorkspaceShell
        module="dashboard"
        name="Administración autorizada"
        roleLabel="Propietario"
        organizationName="Organización de prueba"
        permissions={["view_dashboard", "manage_users"]}
      >
        <h1>Panel</h1>
      </WorkspaceShell>,
    );
    expect(html).toContain('href="/admin"');
    expect(html).not.toContain('href="/phase-one-check"');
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
