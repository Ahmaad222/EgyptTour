-- Configurable commission policies and immutable booking-level commission snapshots.
CREATE TYPE "CommissionServiceType" AS ENUM ('TOUR', 'TRANSPORT');
CREATE TYPE "CommissionCalculationBase" AS ENUM ('FINAL_PRICE');
CREATE TYPE "CommissionEarningTrigger" AS ENUM ('ON_CONFIRMATION', 'ON_COMPLETION');
CREATE TYPE "CommissionEntryStatus" AS ENUM ('PENDING', 'EARNED', 'VOID', 'REVERSAL_REQUIRED', 'REVERSED');

CREATE TABLE "CommissionRule" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "serviceType" "CommissionServiceType" NOT NULL,
  "providerType" "ProviderType",
  "rateBps" INTEGER NOT NULL,
  "calculationBase" "CommissionCalculationBase" NOT NULL DEFAULT 'FINAL_PRICE',
  "earningTrigger" "CommissionEarningTrigger" NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommissionRule_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommissionRule_rateBps_check" CHECK ("rateBps" BETWEEN 1 AND 10000)
);

CREATE INDEX "CommissionRule_serviceType_providerType_isActive_idx"
  ON "CommissionRule"("serviceType", "providerType", "isActive");
CREATE UNIQUE INDEX "CommissionRule_active_provider_scope_key"
  ON "CommissionRule"("serviceType", "providerType")
  WHERE "isActive" = TRUE AND "providerType" IS NOT NULL;
CREATE UNIQUE INDEX "CommissionRule_active_default_scope_key"
  ON "CommissionRule"("serviceType")
  WHERE "isActive" = TRUE AND "providerType" IS NULL;

CREATE TABLE "CommissionEntry" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT,
  "transportBookingId" TEXT,
  "agencyId" TEXT NOT NULL,
  "ruleId" TEXT,
  "providerType" "ProviderType" NOT NULL,
  "serviceType" "CommissionServiceType" NOT NULL,
  "ruleNameSnapshot" TEXT NOT NULL,
  "calculationBase" "CommissionCalculationBase" NOT NULL,
  "earningTrigger" "CommissionEarningTrigger" NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "grossAmount" DECIMAL(12,2) NOT NULL,
  "commissionRateBps" INTEGER NOT NULL,
  "commissionAmount" DECIMAL(12,2) NOT NULL,
  "providerNetAmount" DECIMAL(12,2) NOT NULL,
  "status" "CommissionEntryStatus" NOT NULL DEFAULT 'PENDING',
  "earnedAt" TIMESTAMP(3),
  "reversalRequiredAt" TIMESTAMP(3),
  "reversedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommissionEntry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommissionEntry_exactly_one_booking_check" CHECK (
    ("bookingId" IS NOT NULL AND "transportBookingId" IS NULL)
    OR ("bookingId" IS NULL AND "transportBookingId" IS NOT NULL)
  ),
  CONSTRAINT "CommissionEntry_amounts_check" CHECK (
    "grossAmount" >= 0
    AND "commissionAmount" >= 0
    AND "providerNetAmount" >= 0
    AND "commissionAmount" + "providerNetAmount" = "grossAmount"
  ),
  CONSTRAINT "CommissionEntry_rateBps_check" CHECK ("commissionRateBps" BETWEEN 1 AND 10000)
);

CREATE UNIQUE INDEX "CommissionEntry_bookingId_key" ON "CommissionEntry"("bookingId");
CREATE UNIQUE INDEX "CommissionEntry_transportBookingId_key" ON "CommissionEntry"("transportBookingId");
CREATE INDEX "CommissionEntry_agencyId_status_createdAt_idx" ON "CommissionEntry"("agencyId", "status", "createdAt");
CREATE INDEX "CommissionEntry_status_createdAt_idx" ON "CommissionEntry"("status", "createdAt");

ALTER TABLE "CommissionEntry"
  ADD CONSTRAINT "CommissionEntry_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommissionEntry"
  ADD CONSTRAINT "CommissionEntry_transportBookingId_fkey"
  FOREIGN KEY ("transportBookingId") REFERENCES "TransportBooking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommissionEntry"
  ADD CONSTRAINT "CommissionEntry_agencyId_fkey"
  FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommissionEntry"
  ADD CONSTRAINT "CommissionEntry_ruleId_fkey"
  FOREIGN KEY ("ruleId") REFERENCES "CommissionRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
