import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { dashboardFixture } from "@/test/dashboard-fixture";
import { DashboardScreen } from "./screen";
vi.mock("@/app/actions/auth", () => ({ logout: async () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
beforeAll(() => vi.stubGlobal("React", React));
afterAll(() => vi.unstubAllGlobals());
const render = async (scenario: string) =>
  renderToStaticMarkup(<DashboardScreen data={await dashboardFixture(scenario)} />);
describe("Mi panel presentation", () => {
  it("shows information needed in place without confusing unavailable with empty", async () => {
    const html = await render("pending");
    expect(html).toContain("INFORMACIÓN NECESARIA");
    expect(html).toContain("Área oficial");
    expect(html).toContain("Integración pendiente");
    expect(html).not.toContain("Buscar en HERO CONTROL");
    expect(html).not.toContain(">+ Crear</summary>");
    expect(html).toContain('href="/notifications"');
    expect(html).not.toContain('href="#dashboard-notifications"');
    expect(html).not.toContain("Todo al día");
    expect(html).not.toContain("dashboard-notification-count");
    expect(html).not.toContain("Pendiente de tu aprobación");
  });
  it("shows honest empty states and no badges for a successful empty source", async () => {
    const html = await render("empty");
    expect(html).toContain("Todo al día");
    expect(html).toContain("No tienes proyectos asignados actualmente");
    expect(html).toContain("No tienes notificaciones nuevas");
    expect(html).not.toContain("dashboard-notification-count");
  });
  it("renders assigned approvals, technical and global views only in authorized contexts", async () => {
    expect(await render("approver")).toContain("Pendiente de tu aprobación");
    expect(await render("technical")).toContain("Estado tecnológico");
    expect(await render("global")).toContain("Resumen HERO");
    expect(await render("empty")).not.toContain("Resumen HERO");
    expect(await render("approver")).toContain('class="dashboard-notification-count"');
  });
  it("keeps other blocks visible when projects fail", async () => {
    const html = await render("error");
    expect(html).toContain("No pudimos cargar mis proyectos");
    expect(html).toContain("Reintentar");
    expect(html).toContain("No tienes solicitudes recientes");
  });
  it("does not carry the first user's records into the second user's render", async () => {
    expect(await render("approver")).toContain("Pendiente sintético para revisar");
    const second = await render("other-user");
    expect(second).not.toContain("Pendiente sintético para revisar");
    expect(second).not.toContain("Notificación de prueba");
    expect(second).toContain("Segunda persona de prueba");
  });
});
