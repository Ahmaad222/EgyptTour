-- The existing SLA migration adds guide/driver/vehicle exclusions for the
-- TransportBooking table and the guide exclusion for Booking. Add the matching
-- vehicle exclusion for optional guide-owned cars in the Booking table.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
  ADD CONSTRAINT booking_vehicle_no_overlap_active
  EXCLUDE USING gist (
    "vehicleId" WITH =,
    daterange("startDate", "endDate", '[]') WITH &&
  ) WHERE ("vehicleId" IS NOT NULL AND "status" IN ('PENDING_AGENCY', 'CONFIRMED'));
