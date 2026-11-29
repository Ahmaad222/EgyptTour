function cairoDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export function cairoDateKeysInRange(startAt: Date, endAt: Date) {
  if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt < startAt) return [];
  const cursor = new Date(`${cairoDateKey(startAt)}T00:00:00.000Z`);
  const last = new Date(`${cairoDateKey(endAt)}T00:00:00.000Z`);
  const keys: string[] = [];
  while (cursor <= last) { keys.push(cursor.toISOString().slice(0, 10)); cursor.setUTCDate(cursor.getUTCDate() + 1); }
  return keys;
}
export function transportAvailabilityFailure(workingDays: number[], blockedDates: string[], startAt: Date, endAt: Date, providerLabel: string) {
  const dates = cairoDateKeysInRange(startAt, endAt);
  if (!dates.length) return "Choose a valid transport date and time range.";
  const working = new Set(workingDays), blocked = new Set(blockedDates);
  for (const date of dates) {
    const weekday = new Date(`${date}T12:00:00.000Z`).getUTCDay();
    if (!working.has(weekday)) return `The selected ${providerLabel} does not work on every requested day.`;
    if (blocked.has(date)) return `The selected ${providerLabel} has blocked availability during this period.`;
  }
  return null;
}
export function vehicleAvailabilityFailure(blockedDates: string[], startAt: Date, endAt: Date) {
  const dates = cairoDateKeysInRange(startAt, endAt);
  if (!dates.length) return "Choose a valid transport date and time range.";
  return dates.some((date) => blockedDates.includes(date)) ? "The selected vehicle is unavailable on one or more requested dates." : null;
}
