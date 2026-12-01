const CAIRO_TIME_ZONE = "Africa/Cairo";

export function cairoDateString(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: "year" | "month" | "day") => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function dateOnly(value: string | Date): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function isBeforeCairoDate(date: string | Date, now = new Date()): boolean {
  return dateOnly(date) < cairoDateString(now);
}

export function isAfterCairoDate(date: string | Date, now = new Date()): boolean {
  return dateOnly(date) > cairoDateString(now);
}

export function dateFromIso(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatCairoDate(value: string | Date): string {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? dateFromIso(value) : new Date(value);
  return new Intl.DateTimeFormat("en-GB", { timeZone: CAIRO_TIME_ZONE, day: "2-digit", month: "short", year: "numeric" }).format(date);
}


/** Convert a Cairo wall-clock date/time to an absolute Date, respecting Egypt DST. */
export function cairoDateTimeFromIso(date: string, time: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error("Invalid local date or time.");
  }
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(localAsUtc));
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const representedAsUtc = Date.UTC(value("year"), value("month") - 1, value("day"), value("hour"), value("minute"));
  return new Date(localAsUtc - (representedAsUtc - localAsUtc));
}
