import { describe, expect, it } from "vitest";
import { updateOwnTaskSchema } from "./work";

describe("employee work contract", () => {
  it("accepts bounded progress", () => {
    expect(
      updateOwnTaskSchema.safeParse({
        taskId: crypto.randomUUID(),
        status: "in_progress",
        progress: 50,
      }).success,
    ).toBe(true);
  });
  it("rejects administrative and invalid changes", () => {
    expect(
      updateOwnTaskSchema.safeParse({
        taskId: crypto.randomUUID(),
        status: "cancelled",
        progress: 101,
      }).success,
    ).toBe(false);
  });
});
