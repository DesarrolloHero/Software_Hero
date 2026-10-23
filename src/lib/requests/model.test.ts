import { describe, it, expect } from "vitest";
import { commandSchema, filterSchema, isOverdue } from "./model";
describe("request form and filter contracts", () => {
  it("requires submission details but accepts an incomplete draft", () => {
    const key = crypto.randomUUID();
    expect(commandSchema.safeParse({ key, operation: "save" }).success).toBe(true);
    expect(commandSchema.safeParse({ key, operation: "submit" }).success).toBe(false);
  });
  it("rejects critical priority, invalid dates, arbitrary actions and stale missing versions", () => {
    const key = crypto.randomUUID();
    for (const input of [
      { operation: "save", priority: "critical" },
      { operation: "save", requested_due_date: "2026-02-31" },
      { operation: "approve" },
      { operation: "save", id: crypto.randomUUID() },
    ])
      expect(commandSchema.safeParse({ key, ...input }).success).toBe(false);
  });
  it("requires a meaningful completion/cancellation/information message", () => {
    for (const operation of ["complete", "cancel", "ask_info", "respond", "reopen"]) {
      expect(
        commandSchema.safeParse({ key: crypto.randomUUID(), operation, message: "" }).success,
      ).toBe(false);
    }
  });
  it("bounds filters and uses supported defaults", () => {
    expect(filterSchema.parse({ tab: "foreign", page: -1, status: "anything" })).toMatchObject({
      tab: "created",
      page: 1,
      status: "",
    });
  });
  it("does not call a requested date an operational breach", () => {
    expect(isOverdue({ status: "open", committed_due_date: null }, "2026-10-02")).toBe(false);
    expect(isOverdue({ status: "open", committed_due_date: "2026-10-01" }, "2026-10-02")).toBe(
      true,
    );
    expect(isOverdue({ status: "resolved", committed_due_date: "2026-10-01" }, "2026-10-02")).toBe(
      false,
    );
  });
});
