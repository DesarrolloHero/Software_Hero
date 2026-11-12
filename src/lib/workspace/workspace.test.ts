import { describe, expect, it } from "vitest";
import {
  canView,
  databaseSchema,
  emptyData,
  href,
  resourceModule,
  routeModuleKeys,
  tariffSchema,
  quoteSchema,
  safeUrl,
  ticketTransitions,
  workspaceSchema,
  type Ticket,
} from "./model";
import { demoData } from "./fixtures";
import { createDemoService } from "./service";

const ticket: Ticket = {
  id: "INC-test",
  type: "incident",
  title: "Problema de acceso",
  description: "No abre el portal de prueba",
  resourceId: "app-demo-1",
  category: "Acceso",
  priority: "high",
  status: "open",
  reporter: "Mi usuario demo",
  assignee: "Sin asignar",
  createdAt: "2026-09-28T12:00:00Z",
  updatedAt: "2026-09-28T12:00:00Z",
  comments: [],
};
describe("Frontend workspace proposal", () => {
  it("preserves legacy Hero databases and distinguishes Nimbo from external sources", () => {
    const internal = demoData().databases.find((d) => d.type === "internal")!;
    const legacy = { ...internal };
    Reflect.deleteProperty(legacy, "businessUnit");
    expect(databaseSchema.parse(legacy)).toMatchObject({ type: "internal", businessUnit: "hero" });
    expect(databaseSchema.parse({ ...internal, businessUnit: "nimbo" })).toMatchObject({
      type: "internal",
      businessUnit: "nimbo",
    });
    expect(databaseSchema.safeParse({ ...internal, businessUnit: "other" }).success).toBe(false);
  });
  it("validates demo fixtures without pretending unknown infrastructure is healthy", () => {
    const data = workspaceSchema.parse(demoData());
    expect(data.databases.every((d) => d.status === "unknown")).toBe(true);
    expect(data.resources.some((r) => r.kind === "cost")).toBe(false);
  });
  it("requires external ownership and access metadata for external databases", () => {
    const internal = demoData().databases.find((d) => d.type === "internal")!;
    expect(databaseSchema.safeParse({ ...internal, type: "external" }).success).toBe(false);
  });
  it("uses effective permissions, including direct module navigation", () => {
    expect(canView("approvals", ["view_dashboard", "view_assets"])).toBe(false);
    expect(canView("users", ["view_assets", "edit_assets"])).toBe(false);
    expect(canView("applications", ["view_assets"])).toBe(true);
  });
  it("keeps every module routable and maps navigation to its real route", () => {
    const client = demoData().resources.find((resource) => resource.kind === "client")!;
    expect(routeModuleKeys).toContain("clients");
    expect(routeModuleKeys).toContain("databases");
    expect(href("clients")).toBe("/clients");
    expect(href("users")).toBe("/users");
    expect(href("assets")).toBe("/assets");
    expect(href("alerts")).toBe("/alerts");
    expect(href("pricing")).toBe("/workspace/pricing");
    expect(canView("pricing", ["manage_users"])).toBe(true);
    expect(canView("pricing", ["view_assets"])).toBe(false);
    expect(resourceModule(client)).toBe("clients");
  });
  it("validates tariff and quote drafts without mixing currencies", () => {
    const tariff = {
      id: "tariff-1",
      name: "Servicio definido por el usuario",
      description: "",
      unit: "hora",
      currency: "COP",
      rate: 125000,
      active: true,
      updatedAt: "2026-11-12T12:00:00.000Z",
    } as const;
    expect(tariffSchema.safeParse(tariff).success).toBe(true);
    expect(tariffSchema.safeParse({ ...tariff, rate: 0 }).success).toBe(false);
    expect(
      quoteSchema.safeParse({
        id: "COT-1",
        client: "Cliente de prueba",
        createdAt: "2026-11-12T12:00:00.000Z",
        validUntil: "2026-11-30",
        currency: "COP",
        status: "draft",
        notes: "",
        lines: [
          {
            tariffId: tariff.id,
            description: tariff.name,
            unit: tariff.unit,
            quantity: 2,
            unitPrice: tariff.rate,
          },
        ],
      }).success,
    ).toBe(true);
  });
  it("prevents incident transitions for read-only users and terminal requests", () => {
    expect(ticketTransitions(ticket, false)).toEqual([]);
    expect(ticketTransitions(ticket, true)).toEqual(["in_progress"]);
    expect(ticketTransitions({ ...ticket, status: "closed" }, true)).toEqual([]);
    expect(ticketTransitions({ ...ticket, type: "request", status: "approved" }, true)).toEqual([]);
    expect(ticketTransitions({ ...ticket, type: "request", status: "pending" }, false)).toEqual([
      "cancelled",
    ]);
  });
  it("rejects executable and credential-bearing links", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("https://user:password@example.test")).toBeNull();
    expect(safeUrl("https://example.test")).toBe("https://example.test/");
  });
  it("persists work per user scope without mixing another user demo", () => {
    const entries = new Map<string, string>();
    const storage = {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => {
        entries.set(key, value);
      },
    };
    const first = createDemoService("org:first", storage);
    first.save({ ...emptyData(), tickets: [ticket] });
    expect(first.load().tickets).toEqual([ticket]);
    expect(createDemoService("org:second", storage).load().tickets).toEqual([]);
  });
  it("loads older demo storage without tariff and quote fields", () => {
    const oldData = { ...emptyData() } as Record<string, unknown>;
    delete oldData.tariffs;
    delete oldData.quotes;
    const storage = {
      getItem: () => JSON.stringify(oldData),
      setItem: () => {},
    };
    expect(createDemoService("org:legacy", storage).load()).toMatchObject({
      tariffs: [],
      quotes: [],
    });
  });
  it("does not silently overwrite corrupt or incompatible persisted data", () => {
    const storage = {
      getItem: () => '{"version":0}',
      setItem: () => {
        throw new Error("should not write");
      },
    };
    expect(() => createDemoService("org:first", storage).load()).toThrow("no es compatible");
  });
  it("propagates failed writes so the UI cannot claim successful persistence", () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("Quota exceeded");
      },
    };
    expect(() => createDemoService("org:first", storage).save(demoData())).toThrow(
      "Quota exceeded",
    );
  });
});
