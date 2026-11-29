-- Phase 5 marketplace catalogue: additive changes only; preserve all existing destinations and tours.
CREATE TYPE "TourPricingModel" AS ENUM ('PER_PERSON', 'PER_GROUP');

ALTER TABLE "Destination"
  ADD COLUMN "region" TEXT NOT NULL DEFAULT 'Egypt',
  ADD COLUMN "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Destination_region_isActive_sortOrder_idx"
  ON "Destination"("region", "isActive", "sortOrder");
CREATE INDEX "Destination_city_isActive_idx"
  ON "Destination"("city", "isActive");

CREATE TABLE "DestinationTranslation" (
  "id" TEXT NOT NULL,
  "destinationId" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "tagline" TEXT,
  "description" TEXT NOT NULL,
  "highlights" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "bestTimeToVisit" TEXT,
  "suggestedStay" TEXT,
  "visitTips" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DestinationTranslation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DestinationTranslation_destinationId_fkey"
    FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "DestinationTranslation_destinationId_locale_key"
  ON "DestinationTranslation"("destinationId", "locale");
CREATE INDEX "DestinationTranslation_locale_idx" ON "DestinationTranslation"("locale");

ALTER TABLE "Tour"
  ADD COLUMN "category" TEXT NOT NULL DEFAULT 'Culture & History',
  ADD COLUMN "pricingModel" "TourPricingModel" NOT NULL DEFAULT 'PER_GROUP',
  ADD COLUMN "maxPartySize" INTEGER NOT NULL DEFAULT 8,
  ADD COLUMN "meetingPoint" TEXT,
  ADD COLUMN "included" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "excluded" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "cancellationPolicy" TEXT,
  ADD COLUMN "isPrivate" BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX "Tour_city_isActive_isPrivate_idx"
  ON "Tour"("city", "isActive", "isPrivate");
CREATE INDEX "Tour_category_isActive_idx"
  ON "Tour"("category", "isActive");

CREATE TABLE "TourTranslation" (
  "id" TEXT NOT NULL,
  "tourId" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TourTranslation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TourTranslation_tourId_fkey"
    FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "TourTranslation_tourId_locale_key" ON "TourTranslation"("tourId", "locale");

CREATE TABLE "TourItineraryStop" (
  "id" TEXT NOT NULL,
  "tourId" TEXT NOT NULL,
  "dayNumber" INTEGER NOT NULL DEFAULT 1,
  "position" INTEGER NOT NULL DEFAULT 0,
  "startTime" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  CONSTRAINT "TourItineraryStop_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TourItineraryStop_tourId_fkey"
    FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "TourItineraryStop_tourId_dayNumber_position_key"
  ON "TourItineraryStop"("tourId", "dayNumber", "position");
CREATE INDEX "TourItineraryStop_tourId_dayNumber_position_idx"
  ON "TourItineraryStop"("tourId", "dayNumber", "position");
