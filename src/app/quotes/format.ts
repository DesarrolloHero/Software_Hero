const money = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});
export const formatMoney = (value: number) => money.format(value);
export const formatPct = (value: number | null) =>
  value === null ? "—" : `${(value * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`;
export const qualityTone = (quality: string) =>
  quality === "Revisar - crítico" ? "critical" : quality === "Revisar" ? "review" : "ok";
export const alertTone = (severity: string) =>
  severity === "critical" ? "critical" : severity === "warning" ? "review" : "info";
