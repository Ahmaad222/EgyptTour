-- Optional private-car add-on for a guide booking.
ALTER TABLE "Booking"
  ADD COLUMN "transportOfferingId" TEXT,
  ADD COLUMN "vehicleId" TEXT,
  ADD COLUMN "transportPrice" DECIMAL(10,2) NOT NULL DEFAULT 0;

CREATE INDEX "Booking_transportOfferingId_idx" ON "Booking"("transportOfferingId");
CREATE INDEX "Booking_vehicleId_idx" ON "Booking"("vehicleId");

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_transportOfferingId_agencyId_fkey"
  FOREIGN KEY ("transportOfferingId", "agencyId")
  REFERENCES "TransportOffering"("id", "agencyId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_vehicleId_agencyId_fkey"
  FOREIGN KEY ("vehicleId", "agencyId")
  REFERENCES "Vehicle"("id", "agencyId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_car_addon_pair_check"
  CHECK (("transportOfferingId" IS NULL AND "vehicleId" IS NULL AND "transportPrice" = 0) OR
         ("transportOfferingId" IS NOT NULL AND "vehicleId" IS NOT NULL AND "transportPrice" >= 0));
