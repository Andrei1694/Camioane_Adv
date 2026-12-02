BEGIN;
CREATE TYPE "FilePreviewStatus" AS ENUM ('QUEUED', 'PROCESSING', 'READY', 'FAILED');
CREATE TABLE "FilePreview" (
  "fileId" UUID NOT NULL,
  "status" "FilePreviewStatus" NOT NULL DEFAULT 'QUEUED',
  "progress" INTEGER NOT NULL DEFAULT 0,
  "profileVersion" INTEGER NOT NULL DEFAULT 1,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "runId" UUID,
  "leaseUntil" TIMESTAMPTZ(3),
  "storageProvider" TEXT,
  "storageKey" TEXT,
  "size" INTEGER,
  "durationSeconds" DOUBLE PRECISION,
  "width" INTEGER,
  "height" INTEGER,
  "errorCode" VARCHAR(40),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "FilePreview_pkey" PRIMARY KEY ("fileId"),
  CONSTRAINT "FilePreview_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "UploadedFile"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "FilePreview_progress_check" CHECK ("progress" BETWEEN 0 AND 100 AND "attempts" >= 0),
  CONSTRAINT "FilePreview_ready_check" CHECK ("status" <> 'READY' OR ("progress" = 100 AND "storageProvider" IS NOT NULL AND "storageKey" IS NOT NULL AND "size" > 0 AND "durationSeconds" > 0 AND "width" > 0 AND "height" > 0))
);
CREATE INDEX "FilePreview_status_createdAt_idx" ON "FilePreview"("status", "createdAt");
CREATE UNIQUE INDEX "FilePreview_storageProvider_storageKey_key" ON "FilePreview"("storageProvider", "storageKey");
COMMIT;
