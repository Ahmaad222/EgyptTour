import { prisma } from "@/lib/prisma";

export const BOOKING_RESPONSE_WINDOW_MS = 24 * 60 * 60 * 1000;
export function responseDeadlineFrom(createdAt: Date) { return new Date(createdAt.getTime() + BOOKING_RESPONSE_WINDOW_MS); }
export function isResponseDeadlinePassed(deadline: Date, now: Date = new Date()) { return deadline.getTime() <= now.getTime(); }

export async function expirePendingBookings(now: Date = new Date()) {
  return prisma.$transaction(async (tx) => {
    const [bookings, transportBookings] = await Promise.all([
      tx.booking.findMany({ where: { status: "PENDING_AGENCY", responseDeadlineAt: { lte: now } }, select: { id: true, touristId: true, agencyId: true, tourLabel: true } }),
      tx.transportBooking.findMany({ where: { status: "PENDING_AGENCY", responseDeadlineAt: { lte: now } }, select: { id: true, touristId: true, agencyId: true, offering: { select: { title: true } } } }),
    ]);
    const agencyIds = [...new Set([...bookings, ...transportBookings].map((booking) => booking.agencyId))];
    const members = agencyIds.length ? await tx.agencyMember.findMany({ where: { agencyId: { in: agencyIds } }, select: { agencyId: true, userId: true } }) : [];
    const membersByAgency = new Map<string, string[]>();
    for (const member of members) membersByAgency.set(member.agencyId, [...(membersByAgency.get(member.agencyId) || []), member.userId]);
    const notifications: Array<{ userId: string; title: string; body: string }> = [];
    let expiredBookings = 0;
    let expiredTransportBookings = 0;
    for (const booking of bookings) {
      const changed = await tx.booking.updateMany({ where: { id: booking.id, status: "PENDING_AGENCY", responseDeadlineAt: { lte: now } }, data: { status: "EXPIRED", expiredAt: now } });
      if (changed.count !== 1) continue;
      expiredBookings += 1;
      for (const userId of new Set([booking.touristId, ...(membersByAgency.get(booking.agencyId) || [])])) notifications.push({ userId, title: "Booking request expired", body: `${booking.tourLabel}: the provider response window of 24 hours has ended. This request is now closed.` });
    }
    for (const booking of transportBookings) {
      const changed = await tx.transportBooking.updateMany({ where: { id: booking.id, status: "PENDING_AGENCY", responseDeadlineAt: { lte: now } }, data: { status: "EXPIRED", expiredAt: now } });
      if (changed.count !== 1) continue;
      expiredTransportBookings += 1;
      for (const userId of new Set([booking.touristId, ...(membersByAgency.get(booking.agencyId) || [])])) notifications.push({ userId, title: "Transport request expired", body: `${booking.offering.title}: the provider response window of 24 hours has ended. This request is now closed.` });
    }
    if (notifications.length) await tx.notification.createMany({ data: notifications });
    return { expiredBookings, expiredTransportBookings };
  }, { isolationLevel: "Serializable" });
}
