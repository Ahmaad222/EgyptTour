-- Expiring, single-use invitations for agency-linked guide accounts.
CREATE TABLE "GuideInvitation" (
  "id" TEXT NOT NULL,
  "guideId" TEXT NOT NULL,
  "agencyId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedAt" TIMESTAMP(3),
  "acceptedByUserId" TEXT,
  "createdByUserId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GuideInvitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GuideInvitation_tokenHash_key" ON "GuideInvitation"("tokenHash");
CREATE INDEX "GuideInvitation_email_expiresAt_idx" ON "GuideInvitation"("email", "expiresAt");
CREATE INDEX "GuideInvitation_guideId_acceptedAt_idx" ON "GuideInvitation"("guideId", "acceptedAt");

ALTER TABLE "GuideInvitation"
ADD CONSTRAINT "GuideInvitation_guideId_fkey"
FOREIGN KEY ("guideId") REFERENCES "GuideProfile"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GuideInvitation"
ADD CONSTRAINT "GuideInvitation_agencyId_fkey"
FOREIGN KEY ("agencyId") REFERENCES "Agency"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GuideInvitation"
ADD CONSTRAINT "GuideInvitation_acceptedByUserId_fkey"
FOREIGN KEY ("acceptedByUserId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "GuideInvitation"
ADD CONSTRAINT "GuideInvitation_createdByUserId_fkey"
FOREIGN KEY ("createdByUserId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
