BEGIN;

-- CreateEnum
CREATE TYPE "BillingCustomerType" AS ENUM ('INDIVIDUAL', 'COMPANY');

-- CreateTable
CREATE TABLE "BillingProfile" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "customerType" "BillingCustomerType" NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "cui" VARCHAR(12),
    "phone" VARCHAR(16),
    "address" VARCHAR(500) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "legacyKey" VARCHAR(16),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BillingProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BillingProfile_userId_createdAt_id_idx" ON "BillingProfile"("userId", "createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "BillingProfile_userId_legacyKey_key" ON "BillingProfile"("userId", "legacyKey");

-- AddForeignKey
ALTER TABLE "BillingProfile" ADD CONSTRAINT "BillingProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve company profiles already maintained through the administrator editor.
INSERT INTO "BillingProfile" ("userId", "customerType", "name", "cui", "address", "email", "legacyKey", "createdAt", "updatedAt")
SELECT "userId", 'COMPANY', "companyName", "cui", "address", "email", 'company', "updatedAt", "updatedAt"
FROM "UserBilling";

ALTER TABLE "BillingProfile" ADD CONSTRAINT "BillingProfile_kind_check" CHECK (
  ("customerType" = 'COMPANY' AND "cui" IS NOT NULL AND "phone" IS NULL)
  OR ("customerType" = 'INDIVIDUAL' AND "phone" IS NOT NULL AND "cui" IS NULL)
);
ALTER TABLE "BillingProfile" ADD CONSTRAINT "BillingProfile_legacy_check" CHECK (
  "legacyKey" IS NULL OR ("legacyKey" = 'company' AND "customerType" = 'COMPANY')
);
ALTER TABLE "BillingProfile" ADD CONSTRAINT "BillingProfile_version_check" CHECK ("version" > 0);

COMMIT;
