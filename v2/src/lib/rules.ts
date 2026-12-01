import { Prisma, BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const reservingBookingStatuses: BookingStatus[] = ["PENDING_AGENCY", "CONFIRMED"];

export function dayCount(start: Date, end: Date) {
  const a = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const b = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.floor((b - a) / 86400000) + 1;
}

export function dateList(start: Date, end: Date) {
  const days: Date[] = [];
  for (let i = 0; i < dayCount(start, end); i++) days.push(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i)));
  return days;
}

export function availabilityFailure(weekdays: number[], blockedDates: string[], start: Date, end: Date) {
  const working = new Set(weekdays);
  const blocked = new Set(blockedDates);
  for (const day of dateList(start, end)) {
    if (!working.has(day.getUTCDay())) return "The guide does not work on every requested day.";
    if (blocked.has(day.toISOString().slice(0, 10))) return "The guide has a blocked date in this period.";
  }
  return null;
}

export function calculatePrices(pricePerDay: Prisma.Decimal | number | string, tourPrice: Prisma.Decimal | number | string, days: number) {
  const guideRate = new Prisma.Decimal(pricePerDay);
  const tourAmount = new Prisma.Decimal(tourPrice);
  if (guideRate.isNegative() || tourAmount.isNegative() || days < 1) throw new Error("Invalid booking price inputs.");
  const guide = guideRate.mul(days).toDecimalPlaces(2);
  const tour = tourAmount.toDecimalPlaces(2);
  return { guidePrice: guide, tourPrice: tour, estimatedPrice: guide.plus(tour) };
}

export async function assertGuideAvailable(guideId: string, start: Date, end: Date, excludeBookingId?: string) {
  const guide = await prisma.guideProfile.findUnique({ where: { id: guideId }, include: { workingDays: true, blockedDates: true } });
  if (!guide) throw new Error("Guide not found");
  const failure = availabilityFailure(guide.workingDays.map((day) => day.weekday), guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), start, end);
  if (failure) throw new Error(failure);
  const overlap = await prisma.booking.findFirst({ where: { guideId, status: { in: reservingBookingStatuses }, id: excludeBookingId ? { not: excludeBookingId } : undefined, startDate: { lte: end }, endDate: { gte: start } }, select: { id: true } });
  if (overlap) throw new Error("Conflict: The guide has a pending or confirmed booking during these dates.");
  const endExclusive = new Date(end.getTime() + 24 * 60 * 60_000);
  const transportOverlap = await prisma.transportBooking.findFirst({
    where: {
      guideId, status: { in: reservingBookingStatuses },
      startAt: { lt: endExclusive }, endAt: { gt: start },
      ...(excludeBookingId ? { OR: [{ parentBookingId: null }, { parentBookingId: { not: excludeBookingId } }] } : {}),
    },
    select: { id: true },
  });
  if (transportOverlap) throw new Error("Conflict: The guide is already assigned to a transport service during these dates.");
}

export function decimal(value: number) { return new Prisma.Decimal(value.toFixed(2)); }
