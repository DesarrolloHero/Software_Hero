const svgDataUrlPrefix = "data:image/svg+xml";

export function normalizeMfaQrCode(value: string) {
  if (!value.startsWith(svgDataUrlPrefix)) {
    throw new Error("Supabase devolvió un formato de código QR no permitido.");
  }

  const separator = value.indexOf(",");
  if (separator < 0 || value.slice(0, separator).includes(";base64")) {
    throw new Error("Supabase devolvió un código QR que no se puede validar.");
  }

  const payload = value.slice(separator + 1);
  let svg: string;
  try {
    svg = decodeURIComponent(payload);
  } catch {
    svg = payload;
  }

  const normalized = svg.trimStart();
  if (!normalized.startsWith("<svg") && !normalized.startsWith("<?xml")) {
    throw new Error("Supabase devolvió un código QR inválido.");
  }

  return `${svgDataUrlPrefix};charset=utf-8,${encodeURIComponent(svg)}`;
}
