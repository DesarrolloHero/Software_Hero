import { describe, expect, it } from "vitest";
import { normalizeMfaQrCode } from "./mfa-qr";

describe("normalizeMfaQrCode", () => {
  it("encodes the raw SVG data returned by Supabase", () => {
    const result = normalizeMfaQrCode(
      'data:image/svg+xml;utf-8,<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><rect /></svg>',
    );

    expect(result).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3C%3Fxml/);
    expect(decodeURIComponent(result.split(",")[1])).toContain("<svg");
  });

  it("rejects remote and unexpected image sources", () => {
    expect(() => normalizeMfaQrCode("https://attacker.example/qr.svg")).toThrow(
      "formato de código QR no permitido",
    );
    expect(() => normalizeMfaQrCode("data:image/png;base64,AAAA")).toThrow(
      "formato de código QR no permitido",
    );
  });
});
