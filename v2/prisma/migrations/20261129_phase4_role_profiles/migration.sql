CREATE TYPE "AccountType" AS ENUM ('TOURIST', 'GUIDE', 'AGENCY');

ALTER TABLE "User"
ADD COLUMN "accountType" "AccountType" NOT NULL DEFAULT 'TOURIST';

UPDATE "User"
SET "accountType" = 'AGENCY'
WHERE "id" IN (SELECT DISTINCT "userId" FROM "AgencyMember");

-- GuideProfile.userId, its unique index and foreign key are created by
-- 20261129_independent_guide_accounts, which is already deployed separately.
-- This migration only makes agency membership optional and adds language detail.
ALTER TABLE "GuideProfile"
ALTER COLUMN "agencyId" DROP NOT NULL;

ALTER TABLE "GuideProfile"
ADD COLUMN "languageProficiency" JSONB;

CREATE TABLE "UserProfile" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "country" TEXT,
  "dateOfBirth" DATE,
  "gender" TEXT,
  "maritalStatus" TEXT,
  "bio" TEXT,
  "interests" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "favoritePlaces" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "avatarData" BYTEA,
  "avatarMimeType" TEXT,
  "avatarFileName" TEXT,
  "avatarUpdatedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserProfile_userId_key" ON "UserProfile"("userId");

ALTER TABLE "UserProfile"
ADD CONSTRAINT "UserProfile_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "UserLanguage" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "language" TEXT NOT NULL,
  "proficiency" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserLanguage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserLanguage_userId_language_key" ON "UserLanguage"("userId", "language");
CREATE INDEX "UserLanguage_userId_idx" ON "UserLanguage"("userId");

ALTER TABLE "UserLanguage"
ADD CONSTRAINT "UserLanguage_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
