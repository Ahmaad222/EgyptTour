-- Booking response SLA, driver/vehicle availability, compliance documents and driver account invitations.
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';
CREATE TYPE "TransportDocumentType" AS ENUM ('DRIVER_LICENSE', 'VEHICLE_REGISTRATION', 'VEHICLE_INSURANCE', 'VEHICLE_INSPECTION', 'OTHER');

ALTER TABLE "Booking" ADD COLUMN "responseDeadlineAt" TIMESTAMP(3);
UPDATE "Booking" SET "responseDeadlineAt" = "createdAt" + INTERVAL '24 hours';
ALTER TABLE "Booking" ALTER COLUMN "responseDeadlineAt" SET DEFAULT (CURRENT_TIMESTAMP + INTERVAL '24 hours');
ALTER TABLE "Booking" ALTER COLUMN "responseDeadlineAt" SET NOT NULL;
ALTER TABLE "Booking" ADD COLUMN "expiredAt" TIMESTAMP(3);

ALTER TABLE "TransportBooking" ADD COLUMN "responseDeadlineAt" TIMESTAMP(3);
UPDATE "TransportBooking" SET "responseDeadlineAt" = "createdAt" + INTERVAL '24 hours';
ALTER TABLE "TransportBooking" ALTER COLUMN "responseDeadlineAt" SET DEFAULT (CURRENT_TIMESTAMP + INTERVAL '24 hours');
ALTER TABLE "TransportBooking" ALTER COLUMN "responseDeadlineAt" SET NOT NULL;
ALTER TABLE "TransportBooking" ADD COLUMN "expiredAt" TIMESTAMP(3);

CREATE INDEX "Booking_status_responseDeadlineAt_idx" ON "Booking"("status", "responseDeadlineAt");
CREATE INDEX "TransportBooking_status_responseDeadlineAt_idx" ON "TransportBooking"("status", "responseDeadlineAt");

ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS booking_no_overlap_confirmed;
ALTER TABLE "Booking" ADD CONSTRAINT booking_no_overlap_active
  EXCLUDE USING gist ("guideId" WITH =, daterange("startDate", "endDate", '[]') WITH &&)
  WHERE ("status" IN ('PENDING_AGENCY', 'CONFIRMED'));

CREATE TABLE "DriverInvitation" (
  "id" TEXT NOT NULL, "driverId" TEXT NOT NULL, "agencyId" TEXT NOT NULL, "email" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "acceptedAt" TIMESTAMP(3),
  "acceptedByUserId" TEXT, "createdByUserId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "DriverInvitation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DriverInvitation_tokenHash_key" ON "DriverInvitation"("tokenHash");
CREATE INDEX "DriverInvitation_email_expiresAt_idx" ON "DriverInvitation"("email", "expiresAt");
CREATE INDEX "DriverInvitation_driverId_acceptedAt_idx" ON "DriverInvitation"("driverId", "acceptedAt");
ALTER TABLE "DriverInvitation" ADD CONSTRAINT "DriverInvitation_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "DriverProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DriverInvitation" ADD CONSTRAINT "DriverInvitation_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DriverInvitation" ADD CONSTRAINT "DriverInvitation_acceptedByUserId_fkey" FOREIGN KEY ("acceptedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DriverInvitation" ADD CONSTRAINT "DriverInvitation_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "DriverWorkingDay" ("id" TEXT NOT NULL, "driverId" TEXT NOT NULL, "weekday" INTEGER NOT NULL,
  CONSTRAINT "DriverWorkingDay_pkey" PRIMARY KEY ("id"), CONSTRAINT "DriverWorkingDay_weekday_check" CHECK ("weekday" BETWEEN 0 AND 6));
CREATE UNIQUE INDEX "DriverWorkingDay_driverId_weekday_key" ON "DriverWorkingDay"("driverId", "weekday");
ALTER TABLE "DriverWorkingDay" ADD CONSTRAINT "DriverWorkingDay_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "DriverProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
INSERT INTO "DriverWorkingDay" ("id", "driverId", "weekday")
SELECT md5("DriverProfile"."id" || ':' || weekday::text || ':' || random()::text), "DriverProfile"."id", weekday
FROM "DriverProfile" CROSS JOIN generate_series(0, 6) AS weekday;

CREATE TABLE "DriverBlockedDate" ("id" TEXT NOT NULL, "driverId" TEXT NOT NULL, "date" DATE NOT NULL, "reason" TEXT,
  CONSTRAINT "DriverBlockedDate_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "DriverBlockedDate_driverId_date_key" ON "DriverBlockedDate"("driverId", "date");
ALTER TABLE "DriverBlockedDate" ADD CONSTRAINT "DriverBlockedDate_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "DriverProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "VehicleBlockedDate" ("id" TEXT NOT NULL, "vehicleId" TEXT NOT NULL, "date" DATE NOT NULL, "reason" TEXT,
  CONSTRAINT "VehicleBlockedDate_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "VehicleBlockedDate_vehicleId_date_key" ON "VehicleBlockedDate"("vehicleId", "date");
ALTER TABLE "VehicleBlockedDate" ADD CONSTRAINT "VehicleBlockedDate_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TransportDocument" (
  "id" TEXT NOT NULL, "driverId" TEXT, "vehicleId" TEXT, "type" "TransportDocumentType" NOT NULL,
  "storageKey" TEXT NOT NULL, "fileName" TEXT NOT NULL, "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TransportDocument_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TransportDocument_exactly_one_owner_check" CHECK (("driverId" IS NOT NULL AND "vehicleId" IS NULL) OR ("driverId" IS NULL AND "vehicleId" IS NOT NULL)),
  CONSTRAINT "TransportDocument_size_check" CHECK ("sizeBytes" BETWEEN 1 AND 5242880)
);
CREATE INDEX "TransportDocument_driverId_idx" ON "TransportDocument"("driverId");
CREATE INDEX "TransportDocument_vehicleId_idx" ON "TransportDocument"("vehicleId");
ALTER TABLE "TransportDocument" ADD CONSTRAINT "TransportDocument_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "DriverProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportDocument" ADD CONSTRAINT "TransportDocument_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransportBooking" ADD CONSTRAINT transport_booking_vehicle_no_overlap
  EXCLUDE USING gist ("vehicleId" WITH =, tsrange("startAt", "endAt", '[)') WITH &&)
  WHERE ("status" IN ('PENDING_AGENCY', 'CONFIRMED'));
ALTER TABLE "TransportBooking" ADD CONSTRAINT transport_booking_driver_no_overlap
  EXCLUDE USING gist ("driverId" WITH =, tsrange("startAt", "endAt", '[)') WITH &&)
  WHERE ("driverId" IS NOT NULL AND "status" IN ('PENDING_AGENCY', 'CONFIRMED'));
ALTER TABLE "TransportBooking" ADD CONSTRAINT transport_booking_guide_no_overlap
  EXCLUDE USING gist ("guideId" WITH =, tsrange("startAt", "endAt", '[)') WITH &&)
  WHERE ("guideId" IS NOT NULL AND "status" IN ('PENDING_AGENCY', 'CONFIRMED'));
