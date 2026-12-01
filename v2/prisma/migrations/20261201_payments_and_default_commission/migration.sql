ALTER TABLE "Booking" ADD COLUMN "startTime" TEXT;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_startTime_check"
  CHECK ("startTime" IS NULL OR "startTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- EgyptTour payment records and the owner-approved 5% platform commission.
CREATE TYPE "PaymentProvider" AS ENUM ('KASHIER', 'PAYPAL');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED');

CREATE TABLE "Payment" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "touristId" TEXT NOT NULL,
  "provider" "PaymentProvider" NOT NULL,
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "amount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "platformCommissionAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "providerNetAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "providerCheckoutId" TEXT,
  "providerOrderId" TEXT,
  "providerTransactionId" TEXT,
  "checkoutUrl" TEXT,
  "failureReason" TEXT,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Payment_amounts_check" CHECK (
    "amount" > 0 AND "platformCommissionAmount" >= 0
    AND "providerNetAmount" >= 0
    AND "platformCommissionAmount" + "providerNetAmount" = "amount"
  ),
  CONSTRAINT "Payment_currency_check" CHECK ("currency" = 'USD')
);

CREATE UNIQUE INDEX "Payment_providerCheckoutId_key" ON "Payment"("providerCheckoutId");
CREATE UNIQUE INDEX "Payment_providerOrderId_key" ON "Payment"("providerOrderId");
CREATE UNIQUE INDEX "Payment_providerTransactionId_key" ON "Payment"("providerTransactionId");
CREATE INDEX "Payment_bookingId_status_createdAt_idx" ON "Payment"("bookingId","status","createdAt");
CREATE INDEX "Payment_touristId_createdAt_idx" ON "Payment"("touristId","createdAt");
CREATE INDEX "Payment_provider_status_createdAt_idx" ON "Payment"("provider","status","createdAt");

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_touristId_fkey"
  FOREIGN KEY ("touristId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Three scoped rules cover agency tours, independent guides and transfer providers.
-- Existing active scopes are updated to the owner-approved 5% rate.
UPDATE "CommissionRule" SET "name" = 'EgyptTour platform commission · Agency tours · 5%', "rateBps" = 500, "earningTrigger" = 'ON_PAYMENT', "updatedAt" = CURRENT_TIMESTAMP
WHERE "serviceType" = 'TOUR' AND "providerType" = 'AGENCY' AND "isActive" = TRUE;
UPDATE "CommissionRule" SET "name" = 'EgyptTour platform commission · Independent guides · 5%', "rateBps" = 500, "earningTrigger" = 'ON_PAYMENT', "updatedAt" = CURRENT_TIMESTAMP
WHERE "serviceType" = 'TOUR' AND "providerType" = 'INDEPENDENT_GUIDE' AND "isActive" = TRUE;
UPDATE "CommissionRule" SET "name" = 'EgyptTour platform commission · Transport add-ons · 5%', "rateBps" = 500, "earningTrigger" = 'ON_PAYMENT', "updatedAt" = CURRENT_TIMESTAMP
WHERE "serviceType" = 'TRANSPORT' AND "providerType" = 'TRANSPORT_PROVIDER' AND "isActive" = TRUE;

INSERT INTO "CommissionRule"
  ("id","name","serviceType","providerType","rateBps","calculationBase","earningTrigger","isActive","createdAt","updatedAt")
VALUES
  ('egypttour-commission-tour-agency-5pct','EgyptTour platform commission · Agency tours · 5%','TOUR','AGENCY',500,'FINAL_PRICE','ON_PAYMENT',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('egypttour-commission-tour-independent-5pct','EgyptTour platform commission · Independent guides · 5%','TOUR','INDEPENDENT_GUIDE',500,'FINAL_PRICE','ON_PAYMENT',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('egypttour-commission-transport-5pct','EgyptTour platform commission · Transport add-ons · 5%','TRANSPORT','TRANSPORT_PROVIDER',500,'FINAL_PRICE','ON_PAYMENT',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
