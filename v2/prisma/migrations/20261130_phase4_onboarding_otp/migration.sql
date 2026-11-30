ALTER TABLE "AuthToken"
ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "UserProfile"
ADD COLUMN "ageYears" SMALLINT;

ALTER TABLE "AuthToken"
ADD CONSTRAINT "AuthToken_attempts_range_check"
CHECK ("attempts" BETWEEN 0 AND 5);

ALTER TABLE "UserProfile"
ADD CONSTRAINT "UserProfile_ageYears_range_check"
CHECK ("ageYears" IS NULL OR "ageYears" BETWEEN 13 AND 120);
