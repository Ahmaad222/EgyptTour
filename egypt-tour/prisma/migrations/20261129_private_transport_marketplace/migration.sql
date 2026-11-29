-- Private driver, vehicle and transport marketplace.
ALTER TYPE "ProviderType" ADD VALUE 'TRANSPORT_PROVIDER';

CREATE TYPE "VehicleType" AS ENUM ('SEDAN', 'SUV', 'VAN', 'MINIBUS', 'BUS', 'LUXURY');
CREATE TYPE "TransportMode" AS ENUM ('DRIVER_ONLY', 'DRIVER_AND_GUIDE', 'GUIDE_AS_DRIVER');
CREATE TYPE "TransportServiceType" AS ENUM ('AIRPORT_TRANSFER', 'HOTEL_TRANSFER', 'CITY_TRANSFER', 'INTERCITY_TRANSFER', 'GUIDED_DAY');
CREATE TYPE "TransportPricingModel" AS ENUM ('PER_TRIP', 'PER_HOUR', 'PER_DAY');

CREATE TABLE "DriverProfile" (
  "id" TEXT NOT NULL,
  "agencyId" TEXT NOT NULL,
  "userId" TEXT,
  "name" TEXT NOT NULL,
  "bio" TEXT NOT NULL,
  "yearsExperience" INTEGER NOT NULL DEFAULT 0,
  "licenseNumber" TEXT NOT NULL,
  "languages" TEXT[] NOT NULL,
  "cities" TEXT[] NOT NULL,
  "status" "GuideStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DriverProfile_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DriverProfile_id_agencyId_key" ON "DriverProfile"("id", "agencyId");
CREATE INDEX "DriverProfile_agencyId_status_idx" ON "DriverProfile"("agencyId", "status");
CREATE INDEX "DriverProfile_userId_idx" ON "DriverProfile"("userId");
ALTER TABLE "DriverProfile" ADD CONSTRAINT "DriverProfile_agencyId_fkey"
  FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DriverProfile" ADD CONSTRAINT "DriverProfile_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Vehicle" (
  "id" TEXT NOT NULL,
  "agencyId" TEXT NOT NULL,
  "driverId" TEXT,
  "guideId" TEXT,
  "type" "VehicleType" NOT NULL,
  "make" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "year" INTEGER,
  "color" TEXT,
  "passengerCapacity" INTEGER NOT NULL,
  "luggageCapacity" INTEGER NOT NULL,
  "amenities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "description" TEXT,
  "photoKey" TEXT,
  "status" "GuideStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Vehicle_exactly_one_owner_check" CHECK (
    (CASE WHEN "driverId" IS NULL THEN 0 ELSE 1 END) +
    (CASE WHEN "guideId" IS NULL THEN 0 ELSE 1 END) = 1
  ),
  CONSTRAINT "Vehicle_capacity_check" CHECK ("passengerCapacity" BETWEEN 1 AND 100 AND "luggageCapacity" BETWEEN 0 AND 100)
);
CREATE UNIQUE INDEX "Vehicle_id_agencyId_key" ON "Vehicle"("id", "agencyId");
CREATE INDEX "Vehicle_agencyId_status_idx" ON "Vehicle"("agencyId", "status");
CREATE INDEX "Vehicle_driverId_idx" ON "Vehicle"("driverId");
CREATE INDEX "Vehicle_guideId_idx" ON "Vehicle"("guideId");
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_agencyId_fkey"
  FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_driverId_agencyId_fkey"
  FOREIGN KEY ("driverId", "agencyId") REFERENCES "DriverProfile"("id", "agencyId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_guideId_agencyId_fkey"
  FOREIGN KEY ("guideId", "agencyId") REFERENCES "GuideProfile"("id", "agencyId") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TransportOffering" (
  "id" TEXT NOT NULL,
  "agencyId" TEXT NOT NULL,
  "driverId" TEXT,
  "guideId" TEXT,
  "vehicleId" TEXT NOT NULL,
  "mode" "TransportMode" NOT NULL,
  "serviceType" "TransportServiceType" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "destinations" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "pricingModel" "TransportPricingModel" NOT NULL DEFAULT 'PER_TRIP',
  "price" DECIMAL(10,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "maxPassengers" INTEGER NOT NULL,
  "maxLuggage" INTEGER NOT NULL DEFAULT 2,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "status" "GuideStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TransportOffering_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TransportOffering_mode_owner_check" CHECK (
    ("mode" = 'DRIVER_ONLY' AND "driverId" IS NOT NULL AND "guideId" IS NULL) OR
    ("mode" = 'DRIVER_AND_GUIDE' AND "driverId" IS NOT NULL AND "guideId" IS NOT NULL) OR
    ("mode" = 'GUIDE_AS_DRIVER' AND "driverId" IS NULL AND "guideId" IS NOT NULL)
  ),
  CONSTRAINT "TransportOffering_price_capacity_check" CHECK ("price" > 0 AND "maxPassengers" BETWEEN 1 AND 100 AND "maxLuggage" BETWEEN 0 AND 100)
);
CREATE UNIQUE INDEX "TransportOffering_id_agencyId_key" ON "TransportOffering"("id", "agencyId");
CREATE INDEX "TransportOffering_city_serviceType_mode_isActive_status_idx"
  ON "TransportOffering"("city", "serviceType", "mode", "isActive", "status");
CREATE INDEX "TransportOffering_agencyId_status_idx" ON "TransportOffering"("agencyId", "status");
CREATE INDEX "TransportOffering_driverId_idx" ON "TransportOffering"("driverId");
CREATE INDEX "TransportOffering_guideId_idx" ON "TransportOffering"("guideId");
ALTER TABLE "TransportOffering" ADD CONSTRAINT "TransportOffering_agencyId_fkey"
  FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportOffering" ADD CONSTRAINT "TransportOffering_driverId_agencyId_fkey"
  FOREIGN KEY ("driverId", "agencyId") REFERENCES "DriverProfile"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportOffering" ADD CONSTRAINT "TransportOffering_guideId_agencyId_fkey"
  FOREIGN KEY ("guideId", "agencyId") REFERENCES "GuideProfile"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportOffering" ADD CONSTRAINT "TransportOffering_vehicleId_agencyId_fkey"
  FOREIGN KEY ("vehicleId", "agencyId") REFERENCES "Vehicle"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "TransportBooking" (
  "id" TEXT NOT NULL,
  "touristId" TEXT NOT NULL,
  "agencyId" TEXT NOT NULL,
  "offeringId" TEXT NOT NULL,
  "driverId" TEXT,
  "guideId" TEXT,
  "vehicleId" TEXT NOT NULL,
  "mode" "TransportMode" NOT NULL,
  "serviceType" "TransportServiceType" NOT NULL,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "pickupAddress" TEXT NOT NULL,
  "dropoffAddress" TEXT NOT NULL,
  "flightNumber" TEXT,
  "flightArrivalAt" TIMESTAMP(3),
  "passengerCount" INTEGER NOT NULL,
  "luggageCount" INTEGER NOT NULL DEFAULT 0,
  "note" TEXT,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "basePrice" DECIMAL(10,2) NOT NULL,
  "guidePrice" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "transportPrice" DECIMAL(10,2) NOT NULL,
  "estimatedPrice" DECIMAL(10,2) NOT NULL,
  "finalPrice" DECIMAL(10,2),
  "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_AGENCY',
  "respondedAt" TIMESTAMP(3),
  "respondedByUserId" TEXT,
  "rejectionReason" TEXT,
  "cancelledAt" TIMESTAMP(3),
  "cancelledByUserId" TEXT,
  "cancellationReason" TEXT,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TransportBooking_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TransportBooking_time_check" CHECK ("endAt" > "startAt"),
  CONSTRAINT "TransportBooking_capacity_check" CHECK ("passengerCount" BETWEEN 1 AND 100 AND "luggageCount" BETWEEN 0 AND 100),
  CONSTRAINT "TransportBooking_mode_owner_check" CHECK (
    ("mode" = 'DRIVER_ONLY' AND "driverId" IS NOT NULL AND "guideId" IS NULL) OR
    ("mode" = 'DRIVER_AND_GUIDE' AND "driverId" IS NOT NULL AND "guideId" IS NOT NULL) OR
    ("mode" = 'GUIDE_AS_DRIVER' AND "driverId" IS NULL AND "guideId" IS NOT NULL)
  )
);
CREATE INDEX "TransportBooking_touristId_createdAt_idx" ON "TransportBooking"("touristId", "createdAt");
CREATE INDEX "TransportBooking_agencyId_status_idx" ON "TransportBooking"("agencyId", "status");
CREATE INDEX "TransportBooking_driverId_startAt_endAt_idx" ON "TransportBooking"("driverId", "startAt", "endAt");
CREATE INDEX "TransportBooking_guideId_startAt_endAt_idx" ON "TransportBooking"("guideId", "startAt", "endAt");
CREATE INDEX "TransportBooking_vehicleId_startAt_endAt_idx" ON "TransportBooking"("vehicleId", "startAt", "endAt");
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_touristId_fkey"
  FOREIGN KEY ("touristId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_agencyId_fkey"
  FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_offeringId_agencyId_fkey"
  FOREIGN KEY ("offeringId", "agencyId") REFERENCES "TransportOffering"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_driverId_agencyId_fkey"
  FOREIGN KEY ("driverId", "agencyId") REFERENCES "DriverProfile"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_guideId_agencyId_fkey"
  FOREIGN KEY ("guideId", "agencyId") REFERENCES "GuideProfile"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_vehicleId_agencyId_fkey"
  FOREIGN KEY ("vehicleId", "agencyId") REFERENCES "Vehicle"("id", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_respondedByUserId_fkey"
  FOREIGN KEY ("respondedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_cancelledByUserId_fkey"
  FOREIGN KEY ("cancelledByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
