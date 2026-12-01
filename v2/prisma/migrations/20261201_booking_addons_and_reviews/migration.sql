-- Connect optional airport/hotel transfers to a tour booking while retaining
-- TransportBooking as the single resource-reservation record (driver/vehicle
-- exclusion constraints continue to protect availability).
ALTER TABLE "TransportBooking"
  ADD COLUMN "parentBookingId" TEXT,
  ADD COLUMN "pickupSelection" TEXT NOT NULL DEFAULT 'CUSTOM',
  ADD COLUMN "dropoffSelection" TEXT NOT NULL DEFAULT 'CUSTOM';
CREATE INDEX "TransportBooking_parentBookingId_idx" ON "TransportBooking"("parentBookingId");
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_parentBookingId_fkey"
  FOREIGN KEY ("parentBookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "transport_booking_pickup_selection_check"
  CHECK ("pickupSelection" IN ('AIRPORT','HOTEL','CUSTOM','EGYPTTOUR_SELECTS'));
ALTER TABLE "TransportBooking" ADD CONSTRAINT "transport_booking_dropoff_selection_check"
  CHECK ("dropoffSelection" IN ('AIRPORT','HOTEL','CUSTOM','EGYPTTOUR_SELECTS'));

-- Verified reviews can only be submitted against a completed booking by its
-- tourist; publication is controlled by Super Admin moderation.
CREATE TABLE "GuideReview" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "touristId" TEXT NOT NULL,
  "guideId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "title" TEXT,
  "comment" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GuideReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "guide_review_rating_check" CHECK ("rating" BETWEEN 1 AND 5),
  CONSTRAINT "guide_review_status_check" CHECK ("status" IN ('PENDING','APPROVED','HIDDEN'))
);
CREATE UNIQUE INDEX "GuideReview_bookingId_key" ON "GuideReview"("bookingId");
CREATE INDEX "GuideReview_guideId_status_createdAt_idx" ON "GuideReview"("guideId","status","createdAt");
CREATE INDEX "GuideReview_touristId_createdAt_idx" ON "GuideReview"("touristId","createdAt");
ALTER TABLE "GuideReview" ADD CONSTRAINT "GuideReview_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GuideReview" ADD CONSTRAINT "GuideReview_touristId_fkey"
  FOREIGN KEY ("touristId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GuideReview" ADD CONSTRAINT "GuideReview_guideId_fkey"
  FOREIGN KEY ("guideId") REFERENCES "GuideProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
