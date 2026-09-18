import { describe, expect, it } from "vitest";
import { validateSameOrigin } from "./security";

describe("same-origin protection", () => {
  it("accepts the application origin", () => {
    const request = new Request("https://control.example/api/v1/auth/login", {
      headers: { origin: "https://control.example", host: "control.example" },
    });
    expect(validateSameOrigin(request)).toBe(true);
  });

  it("rejects foreign and missing origins", () => {
    const foreign = new Request("https://control.example/api/v1/auth/login", {
      headers: { origin: "https://attacker.example", host: "control.example" },
    });
    expect(validateSameOrigin(foreign)).toBe(false);
    expect(validateSameOrigin(new Request("https://control.example/api/v1/auth/login"))).toBe(
      false,
    );
  });
});
