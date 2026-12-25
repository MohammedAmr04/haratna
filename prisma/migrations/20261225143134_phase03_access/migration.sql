-- CreateEnum
CREATE TYPE "DecorationType" AS ENUM ('lantern', 'crescent', 'star', 'bunting', 'heart', 'drum');

-- CreateEnum
CREATE TYPE "DecorationColor" AS ENUM ('gold', 'terracotta', 'emerald', 'cream', 'blue');

-- CreateEnum
CREATE TYPE "EmailTokenPurpose" AS ENUM ('verify', 'recover');

-- CreateTable
CREATE TABLE "Street" (
    "id" UUID NOT NULL,
    "publicSlug" VARCHAR(36) NOT NULL,
    "ownerName" VARCHAR(40) NOT NULL,
    "layoutVersion" VARCHAR(16) NOT NULL DEFAULT 'v1',
    "theme" VARCHAR(32) NOT NULL DEFAULT 'default',
    "accessCodeDigest" CHAR(64) NOT NULL,
    "email" VARCHAR(320),
    "emailVerifiedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Street_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decoration" (
    "id" UUID NOT NULL,
    "streetId" UUID NOT NULL,
    "slotId" VARCHAR(32) NOT NULL,
    "type" "DecorationType" NOT NULL,
    "color" "DecorationColor" NOT NULL,
    "senderName" VARCHAR(40),
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "message" TEXT NOT NULL,
    "openedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decoration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "streetId" UUID NOT NULL,
    "tokenDigest" CHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailToken" (
    "id" UUID NOT NULL,
    "streetId" UUID NOT NULL,
    "purpose" "EmailTokenPurpose" NOT NULL,
    "targetEmail" VARCHAR(320) NOT NULL,
    "tokenDigest" CHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdempotencyRecord" (
    "scope" VARCHAR(64) NOT NULL,
    "requestKey" VARCHAR(128) NOT NULL,
    "requestDigest" CHAR(64) NOT NULL,
    "resourceId" UUID,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdempotencyRecord_pkey" PRIMARY KEY ("scope","requestKey")
);

-- CreateTable
CREATE TABLE "ProductConfig" (
    "id" VARCHAR(64) NOT NULL DEFAULT 'ramadan-default',
    "unlockAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ProductConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimitBucket" (
    "keyDigest" CHAR(64) NOT NULL,
    "purpose" VARCHAR(48) NOT NULL,
    "windowStart" TIMESTAMPTZ(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("keyDigest","purpose","windowStart")
);

-- CreateIndex
CREATE UNIQUE INDEX "Street_publicSlug_key" ON "Street"("publicSlug");

-- CreateIndex
CREATE UNIQUE INDEX "Street_accessCodeDigest_key" ON "Street"("accessCodeDigest");

-- CreateIndex
CREATE INDEX "Street_email_emailVerifiedAt_idx" ON "Street"("email", "emailVerifiedAt");

-- CreateIndex
CREATE INDEX "Decoration_streetId_createdAt_idx" ON "Decoration"("streetId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Decoration_streetId_slotId_key" ON "Decoration"("streetId", "slotId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenDigest_key" ON "Session"("tokenDigest");

-- CreateIndex
CREATE INDEX "Session_streetId_expiresAt_idx" ON "Session"("streetId", "expiresAt");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "EmailToken_tokenDigest_key" ON "EmailToken"("tokenDigest");

-- CreateIndex
CREATE INDEX "EmailToken_streetId_purpose_expiresAt_idx" ON "EmailToken"("streetId", "purpose", "expiresAt");

-- CreateIndex
CREATE INDEX "EmailToken_expiresAt_idx" ON "EmailToken"("expiresAt");

-- CreateIndex
CREATE INDEX "IdempotencyRecord_expiresAt_idx" ON "IdempotencyRecord"("expiresAt");

-- CreateIndex
CREATE INDEX "RateLimitBucket_expiresAt_idx" ON "RateLimitBucket"("expiresAt");

-- AddForeignKey
ALTER TABLE "Decoration" ADD CONSTRAINT "Decoration_streetId_fkey" FOREIGN KEY ("streetId") REFERENCES "Street"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_streetId_fkey" FOREIGN KEY ("streetId") REFERENCES "Street"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailToken" ADD CONSTRAINT "EmailToken_streetId_fkey" FOREIGN KEY ("streetId") REFERENCES "Street"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Check constraints keep invalid private data out even when a caller bypasses the app.
ALTER TABLE "Street" ADD CONSTRAINT "Street_ownerName_not_blank" CHECK (char_length(btrim("ownerName")) BETWEEN 1 AND 40);
ALTER TABLE "Decoration" ADD CONSTRAINT "Decoration_message_length" CHECK (char_length("message") BETWEEN 1 AND 500);
ALTER TABLE "Decoration" ADD CONSTRAINT "Decoration_anonymous_has_no_sender" CHECK (NOT "isAnonymous" OR "senderName" IS NULL);
ALTER TABLE "RateLimitBucket" ADD CONSTRAINT "RateLimitBucket_count_nonnegative" CHECK ("count" >= 0);
