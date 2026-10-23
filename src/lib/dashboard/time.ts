export const dashboardTimeZone = "America/Bogota";
const localDay = (value: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: dashboardTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
export function personalGreeting(now: string) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: dashboardTimeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date(now)),
  );
  return hour < 12 ? "Buenos días" : hour < 18 ? "Buenas tardes" : "Buenas noches";
}
export function dashboardDate(value: string, time = false) {
  if (!Number.isFinite(Date.parse(value))) return "Fecha por confirmar";
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: dashboardTimeZone,
    ...(time
      ? ({ dateStyle: "medium", timeStyle: "short" } as const)
      : ({ weekday: "long", day: "numeric", month: "long" } as const)),
  }).format(new Date(value));
}
export function upcomingGroup(value: string, now: string) {
  const date = new Date(value),
    today = new Date(now);
  if (!Number.isFinite(date.getTime())) return "Fecha por confirmar";
  if (localDay(date) === localDay(today)) return "Hoy";
  const tomorrow = new Date(today.getTime() + 86400000);
  if (localDay(date) === localDay(tomorrow)) return "Mañana";
  return dashboardDate(value);
}
export function pendingAge(value: string, now: string) {
  const elapsed = Date.parse(now) - Date.parse(value);
  if (!Number.isFinite(elapsed) || elapsed < 0) return "";
  const days = Math.floor(elapsed / 86400000);
  return days ? `${days} ${days === 1 ? "día" : "días"} pendiente` : "Pendiente desde hoy";
}
