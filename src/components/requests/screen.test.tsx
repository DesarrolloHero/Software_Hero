import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { RequestsScreen } from "./screen";
import { requestsFixture, requestTestUser } from "@/test/requests-fixture";
vi.mock("@/app/actions/auth", () => ({ logout: async () => {} }));
vi.mock("@/app/actions/requests", () => ({ executeRequest: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
beforeAll(() => vi.stubGlobal("React", React));
afterAll(() => vi.unstubAllGlobals());
const render = (scenario: string) =>
  renderToStaticMarkup(
    <RequestsScreen data={requestsFixture(scenario)} params={{}} user={requestTestUser} />,
  );
describe("request presentation", () => {
  it("renders useful list details without unauthorized tabs", () => {
    const html = render("list");
    expect(html).toContain("SOL-PRUEBA");
    expect(html).toContain("Por asignar");
    expect(html).not.toContain("?tab=team");
    expect(html).not.toContain("?tab=all");
  });
  it("distinguishes unavailable source from an empty successful result", () => {
    expect(render("unavailable")).toContain("Integración pendiente");
    expect(render("unavailable")).not.toContain("Aún no tienes solicitudes");
    expect(render("empty")).toContain("Aún no tienes solicitudes");
  });
  it("shows team/global tabs only when the server authorizes them", () => {
    expect(render("leader")).toContain("?tab=team");
    expect(render("global")).toContain("?tab=all");
  });
  it("shows detail, separate conversation/history, and integration limits", () => {
    const html = render("detail");
    expect(html).toContain("Comentarios");
    expect(html).toContain("Historial");
    expect(html).toContain("almacenamiento privado");
    expect(html).not.toContain("Eliminar borrador");
  });
  it("allows editing/deleting drafts instead of treating them as submitted", () => {
    const html = render("draft");
    expect(html).toContain("Continuar editando");
    expect(html).toContain("Eliminar borrador");
  });
});
