BEGIN;

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('UNDER_REVIEW', 'AWAITING_PAYMENT');

-- CreateEnum
CREATE TYPE "SubmissionPaymentStatus" AS ENUM ('CREDIT_COVERED', 'PENDING');

-- AlterTable
ALTER TABLE "UploadedFile" ADD COLUMN     "deleting" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "durationSeconds" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "CampaignPromotion" (
    "userId" UUID NOT NULL,
    "grantMinor" INTEGER NOT NULL DEFAULT 5000,
    "usedMinor" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignPromotion_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "CampaignSubmission" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ownerId" UUID,
    "fileId" UUID NOT NULL,
    "requestKey" UUID NOT NULL,
    "requestHash" VARCHAR(64) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "product" VARCHAR(8) NOT NULL,
    "route" INTEGER NOT NULL,
    "targeting" VARCHAR(16),
    "startLocal" VARCHAR(16) NOT NULL,
    "timeZone" VARCHAR(32) NOT NULL DEFAULT 'Europe/Bucharest',
    "timeFrom" VARCHAR(5) NOT NULL,
    "timeTo" VARCHAR(5) NOT NULL,
    "operatingDays" INTEGER NOT NULL,
    "endLocal" VARCHAR(10) NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "unitPriceMinor" INTEGER NOT NULL,
    "budgetMinor" INTEGER NOT NULL,
    "playbacks" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'RON',
    "creditAppliedMinor" INTEGER NOT NULL,
    "dueMinor" INTEGER NOT NULL,
    "billingSnapshot" JSONB NOT NULL,
    "status" "SubmissionStatus" NOT NULL,
    "paymentStatus" "SubmissionPaymentStatus" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CampaignSubmission_ownerId_createdAt_id_idx" ON "CampaignSubmission"("ownerId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "CampaignSubmission_createdAt_id_idx" ON "CampaignSubmission"("createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignSubmission_ownerId_requestKey_key" ON "CampaignSubmission"("ownerId", "requestKey");

-- AddForeignKey
ALTER TABLE "CampaignPromotion" ADD CONSTRAINT "CampaignPromotion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignSubmission" ADD CONSTRAINT "CampaignSubmission_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignSubmission" ADD CONSTRAINT "CampaignSubmission_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "UploadedFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CampaignPromotion" ADD CONSTRAINT "CampaignPromotion_balance_check"
CHECK ("grantMinor" = 5000 AND "usedMinor" >= 0 AND "usedMinor" <= "grantMinor");
ALTER TABLE "CampaignSubmission" ADD CONSTRAINT "CampaignSubmission_totals_check"
CHECK ("budgetMinor" > 0 AND "creditAppliedMinor" >= 0 AND "dueMinor" >= 0
AND "creditAppliedMinor" + "dueMinor" = "budgetMinor"
AND "durationSeconds" > 0 AND "unitPriceMinor" > 0 AND "playbacks" > 0 AND "operatingDays" BETWEEN 1 AND 365);
ALTER TABLE "CampaignSubmission" ADD CONSTRAINT "CampaignSubmission_product_check"
CHECK ("product" IN ('Start', 'Plus') AND "route" IN (0, 1) AND "currency" = 'RON');
ALTER TABLE "CampaignSubmission" ADD CONSTRAINT "CampaignSubmission_payment_check"
CHECK (("dueMinor" = 0 AND "paymentStatus" = 'CREDIT_COVERED' AND "status" = 'UNDER_REVIEW')
OR ("dueMinor" > 0 AND "paymentStatus" = 'PENDING' AND "status" = 'AWAITING_PAYMENT'));


COMMIT;
