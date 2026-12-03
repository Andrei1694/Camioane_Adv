BEGIN;

ALTER TABLE "UploadedFile"
    ADD COLUMN "campaignUpload" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "campaignPublishedAt" TIMESTAMPTZ(3);

-- Historical submissions retain their original file. Unlinked uploads have no recorded origin.
UPDATE "UploadedFile" AS file
SET "campaignUpload" = true, "campaignPublishedAt" = campaign."publishedAt"
FROM (
    SELECT "fileId", MAX("updatedAt") FILTER (WHERE status = 'APPROVED') AS "publishedAt"
    FROM "CampaignSubmission"
    GROUP BY "fileId"
) AS campaign
WHERE file.id = campaign."fileId";

CREATE INDEX "UploadedFile_campaignPublishedAt_id_idx" ON "UploadedFile" ("campaignPublishedAt", "id");

COMMIT;
