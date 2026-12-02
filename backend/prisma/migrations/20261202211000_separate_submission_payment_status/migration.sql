BEGIN;
ALTER TABLE "CampaignSubmission" DROP CONSTRAINT "CampaignSubmission_payment_check";
ALTER TABLE "CampaignSubmission" ADD CONSTRAINT "CampaignSubmission_payment_check"
CHECK (
  (("dueMinor" = 0 AND "paymentStatus" = 'CREDIT_COVERED')
    OR ("dueMinor" > 0 AND "paymentStatus" = 'PENDING'))
  AND ("status" <> 'UNDER_REVIEW' OR "dueMinor" = 0)
  AND ("status" <> 'AWAITING_PAYMENT' OR "dueMinor" > 0)
);
COMMIT;
