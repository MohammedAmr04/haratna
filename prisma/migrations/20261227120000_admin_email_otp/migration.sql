CREATE TYPE "AdminOtpPurpose" AS ENUM ('activation', 'reset');

CREATE TABLE "AdminAccount" (
  "id" VARCHAR(16) NOT NULL DEFAULT 'primary',
  "passwordDigest" VARCHAR(160) NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "AdminAccount_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminOtp" (
  "purpose" "AdminOtpPurpose" NOT NULL,
  "codeDigest" CHAR(64) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "consumedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminOtp_pkey" PRIMARY KEY ("purpose")
);

CREATE INDEX "AdminOtp_expiresAt_idx" ON "AdminOtp"("expiresAt");
