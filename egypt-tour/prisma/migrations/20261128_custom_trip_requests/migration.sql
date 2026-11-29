CREATE TYPE "CustomTripStatus" AS ENUM ('OPEN', 'QUOTED', 'NEGOTIATION', 'ACCEPTED', 'REJECTED', 'CANCELLED');

CREATE TABLE "CustomTripRequest" (
  "id" TEXT NOT NULL,
  "touristId" TEXT NOT NULL,
  "agencyId" TEXT,
  "title" TEXT NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "groupSize" INTEGER NOT NULL DEFAULT 1,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "budget" DECIMAL(10,2),
  "itinerary" JSONB NOT NULL,
  "preferences" TEXT,
  "status" "CustomTripStatus" NOT NULL DEFAULT 'OPEN',
  "quotedPrice" DECIMAL(10,2),
  "quoteMessage" TEXT,
  "commissionRate" DECIMAL(5,2),
  "platformCommission" DECIMAL(10,2),
  "quotedAt" TIMESTAMP(3),
  "acceptedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CustomTripRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CustomTripRequest_dates_check" CHECK ("endDate" >= "startDate"),
  CONSTRAINT "CustomTripRequest_group_size_check" CHECK ("groupSize" BETWEEN 1 AND 100),
  CONSTRAINT "CustomTripRequest_money_check" CHECK (("budget" IS NULL OR "budget" >= 0) AND ("quotedPrice" IS NULL OR "quotedPrice" >= 0) AND ("platformCommission" IS NULL OR "platformCommission" >= 0)),
  CONSTRAINT "CustomTripRequest_currency_check" CHECK ("currency" = 'USD')
);

CREATE INDEX "CustomTripRequest_touristId_createdAt_idx" ON "CustomTripRequest"("touristId", "createdAt");
CREATE INDEX "CustomTripRequest_agencyId_status_createdAt_idx" ON "CustomTripRequest"("agencyId", "status", "createdAt");
CREATE INDEX "CustomTripRequest_status_startDate_idx" ON "CustomTripRequest"("status", "startDate");

ALTER TABLE "CustomTripRequest" ADD CONSTRAINT "CustomTripRequest_touristId_fkey" FOREIGN KEY ("touristId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CustomTripRequest" ADD CONSTRAINT "CustomTripRequest_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE SET NULL ON UPDATE CASCADE;
