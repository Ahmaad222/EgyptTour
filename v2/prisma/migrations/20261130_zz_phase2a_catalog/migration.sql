BEGIN;
-- CreateEnum
CREATE TYPE "CatalogStatus" AS ENUM ('DRAFT', 'NEEDS_ADMIN_REVIEW', 'READY_TO_PUBLISH', 'PUBLISHED');

-- AlterTable
ALTER TABLE "Destination" ADD COLUMN     "regionId" TEXT;

-- AlterTable
ALTER TABLE "Tour" ADD COLUMN     "availabilityReviewed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "destinationId" TEXT,
ADD COLUMN     "guideLanguages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "imagePath" TEXT,
ADD COLUMN     "imageRights" TEXT,
ADD COLUMN     "pickupInfo" TEXT,
ADD COLUMN     "priceApproved" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reviewStatus" "CatalogStatus" NOT NULL DEFAULT 'DRAFT';

-- CreateTable
CREATE TABLE "CatalogRegion" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "CatalogRegion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attraction" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "arabicName" TEXT,
    "description" TEXT,
    "arabicDescription" TEXT,
    "destinationId" TEXT,
    "reviewStatus" "CatalogStatus" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "Attraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "TourCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogNavigationEntry" (
    "id" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "CatalogNavigationEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourVariant" (
    "id" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL,
    "price" DECIMAL(10,2),
    "currency" TEXT,
    "priceBasis" "TourPricingModel",

    CONSTRAINT "TourVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompetitorBenchmark" (
    "id" TEXT NOT NULL,
    "tourId" TEXT,
    "source" TEXT NOT NULL,
    "sampleType" TEXT NOT NULL,
    "workingTitle" TEXT NOT NULL,
    "destinationName" TEXT,
    "possibleDuplicate" BOOLEAN NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "activityUrl" TEXT,
    "capturedOn" DATE NOT NULL,
    "amount" DECIMAL(10,2),
    "originalAmount" DECIMAL(10,2),
    "currency" TEXT,
    "priceBasis" TEXT,
    "observedDuration" TEXT,

    CONSTRAINT "CompetitorBenchmark_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CatalogRegion_name_key" ON "CatalogRegion"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Attraction_slug_key" ON "Attraction"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "TourCategory_name_key" ON "TourCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogNavigationEntry_group_position_key" ON "CatalogNavigationEntry"("group", "position");

-- CreateIndex
CREATE INDEX "CompetitorBenchmark_tourId_idx" ON "CompetitorBenchmark"("tourId");

-- AddForeignKey
ALTER TABLE "Destination" ADD CONSTRAINT "Destination_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "CatalogRegion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tour" ADD CONSTRAINT "Tour_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tour" ADD CONSTRAINT "Tour_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "TourCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attraction" ADD CONSTRAINT "Attraction_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourVariant" ADD CONSTRAINT "TourVariant_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitorBenchmark" ADD CONSTRAINT "CompetitorBenchmark_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Capture the pre-catalog discovery predicate while introducing the status column.
UPDATE "Tour" AS t SET "reviewStatus" = 'PUBLISHED', "priceApproved" = true
FROM "Agency" AS a
WHERE t."agencyId" = a.id AND t."isActive" AND a.status = 'APPROVED';

ALTER TABLE "Tour" DROP CONSTRAINT tour_currency_usd,
  ALTER COLUMN "agencyId" DROP NOT NULL, ALTER COLUMN city DROP NOT NULL,
  ALTER COLUMN kind DROP NOT NULL, ALTER COLUMN price DROP NOT NULL,
  ALTER COLUMN currency DROP NOT NULL, ALTER COLUMN duration DROP NOT NULL,
  ALTER COLUMN "durationDays" DROP NOT NULL, ALTER COLUMN category DROP NOT NULL,
  ALTER COLUMN "pricingModel" DROP NOT NULL, ALTER COLUMN "maxPartySize" DROP NOT NULL,
  ALTER COLUMN "isPrivate" DROP NOT NULL,
  ADD COLUMN "validFrom" DATE, ADD COLUMN "validUntil" DATE,
  ADD CONSTRAINT tour_price_date_range CHECK ("validUntil" >= "validFrom"),
  ADD CONSTRAINT tour_currency_code CHECK (currency ~ '^[A-Z]{3}$'),
  ADD CONSTRAINT tour_published_price CHECK ("reviewStatus" <> 'PUBLISHED' OR
    ("agencyId" IS NOT NULL AND "priceApproved" AND price IS NOT NULL AND currency IS NOT NULL AND "pricingModel" IS NOT NULL));
ALTER TABLE "TourVariant" ADD COLUMN "isExtra" BOOLEAN NOT NULL DEFAULT false;
COMMIT;
