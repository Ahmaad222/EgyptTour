-- Applied once at the end of the initial migration. PostgreSQL-specific integrity rules.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
  ADD CONSTRAINT booking_no_overlap_confirmed
  EXCLUDE USING gist (
    "guideId" WITH =,
    daterange("startDate", "endDate", '[]') WITH &&
  ) WHERE ("status" = 'CONFIRMED');

ALTER TABLE "Booking" ADD CONSTRAINT booking_dates_valid
  CHECK ("endDate" >= "startDate");
ALTER TABLE "Booking" ADD CONSTRAINT booking_group_size_positive
  CHECK ("groupSize" >= 1);
ALTER TABLE "GuideWorkingDay" ADD CONSTRAINT guide_weekday_range
  CHECK ("weekday" BETWEEN 0 AND 6);
ALTER TABLE "Booking" ADD CONSTRAINT booking_prices_non_negative
  CHECK ("tourPrice" >= 0 AND "guidePrice" >= 0 AND "estimatedPrice" >= 0 AND ("finalPrice" IS NULL OR "finalPrice" >= 0));
ALTER TABLE "Booking" ADD CONSTRAINT booking_final_price_when_confirmed
  CHECK ("status" NOT IN ('CONFIRMED', 'COMPLETED') OR "finalPrice" IS NOT NULL);
ALTER TABLE "GuideProfile" ADD CONSTRAINT guide_price_non_negative CHECK ("pricePerDay" >= 0);
ALTER TABLE "GuideProfile" ADD CONSTRAINT guide_currency_usd CHECK ("currency" = 'USD');
ALTER TABLE "Tour" ADD CONSTRAINT tour_price_non_negative CHECK ("price" >= 0);
ALTER TABLE "Tour" ADD CONSTRAINT tour_currency_usd CHECK ("currency" = 'USD');
ALTER TABLE "Booking" ADD CONSTRAINT booking_currency_usd CHECK ("currency" = 'USD');
ALTER TABLE "GuideProfile" ADD CONSTRAINT guide_experience_non_negative CHECK ("yearsExperience" >= 0);
