-- Independent guide provider accounts and explicit guide-profile ownership.
CREATE TYPE "ProviderType" AS ENUM ('AGENCY', 'INDEPENDENT_GUIDE');

ALTER TABLE "Agency"
ADD COLUMN "providerType" "ProviderType" NOT NULL DEFAULT 'AGENCY';

ALTER TABLE "GuideProfile"
ADD COLUMN "userId" TEXT;

CREATE INDEX "GuideProfile_userId_idx" ON "GuideProfile"("userId");

ALTER TABLE "GuideProfile"
ADD CONSTRAINT "GuideProfile_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
