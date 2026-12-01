import { publicTourFields } from "./public-catalog";
import type { Prisma } from "@prisma/client";

export type BookingCreationSource = "DIRECT" | "GUIDE_SUGGESTION";

type BookingCreationAudit = {
  actorUserId: string;
  agencyId: string;
  guideId: string;
  tourId?: string | null;
  startDate: string;
  endDate: string;
  currency: string;
  estimatedPrice: Prisma.Decimal | number | string;
  source: BookingCreationSource;
  notifications?: Array<{ userId: string; title: string; body: string }>;
};

export async function createBookingWithAudit(
  tx: Prisma.TransactionClient,
  data: Prisma.BookingUncheckedCreateInput,
  audit: BookingCreationAudit,
) {
  const booking = await tx.booking.create({
    data,
    include: { guide: true, tour: { select: publicTourFields }, agency: true },
  });

  if (audit.notifications?.length) {
    await tx.notification.createMany({ data: audit.notifications });
  }

  await tx.auditLog.create({
    data: {
      actorUserId: audit.actorUserId,
      action: "BOOKING_CREATED",
      entityType: "Booking",
      entityId: booking.id,
      agencyId: audit.agencyId,
      metadata: {
        guideId: audit.guideId,
        ...(audit.tourId ? { tourId: audit.tourId } : {}),
        startDate: audit.startDate,
        endDate: audit.endDate,
        currency: audit.currency,
        estimatedPrice: audit.estimatedPrice.toString(),
        source: audit.source,
      },
    },
  });

  return booking;
}
