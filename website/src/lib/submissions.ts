import type { CampaignDraft } from '../pages/NewCampaignPage/campaign'
// Keep aligned with the backend upload default (2 decimal GB).
export const maxVideoUploadBytes = 2_000_000_000
export interface UploadedVideo { id: string, originalName: string, size: number, durationSeconds: number }
export interface QuoteInput { fileId: string, product: 'Start' | 'Plus', route: number, budgetMinor: number, start: string, targeting?: 'segment' | 'time', timeFrom?: string, timeTo?: string, days?: number }
export interface CampaignQuote { durationSeconds: number, unitPriceMinor: number, playbacks: number, operatingDays: number, endLocal: string, budgetMinor: number, creditAppliedMinor: number, dueMinor: number, currency: 'RON', capacityConfirmed: false }
export interface SubmissionInput extends QuoteInput { name: string, billingProfileId: string, billingVersion: number, requestKey: string, expectedCreditMinor: number, expectedDueMinor: number }
export interface CampaignFile { id: string, originalName: string, downloadUrl: string, mimeType?: string, size?: number, durationSeconds?: number | null, preview?: { status: string, size: number | null } | null }
export interface SavedCampaign extends CampaignQuote { id: string, name: string, product: 'Start' | 'Plus', status: 'UNDER_REVIEW' | 'AWAITING_PAYMENT' | 'APPROVED' | 'REJECTED' | 'DELETED', paymentStatus: 'CREDIT_COVERED' | 'PENDING', createdAt: string, startLocal: string, route: number, timeFrom: string, timeTo: string, targeting: string | null, file: CampaignFile, billingSnapshot: { name: string, address: string, email: string, cui: string | null, phone: string | null } }
export interface SubmissionContext { draft: CampaignDraft, fileId: string, name: string }
export function quoteInput(context: SubmissionContext): QuoteInput {
  const { draft, fileId } = context
  return { fileId, product: draft.product, route: draft.route, budgetMinor: Math.round(draft.budget * 100), start: draft.start,
    ...(draft.product === 'Plus' ? { targeting: draft.targeting, timeFrom: draft.timeFrom, timeTo: draft.timeTo, days: draft.days } : {}) }
}

export const campaignStatusLabels = {
  ro: { UNDER_REVIEW: 'În analiză', AWAITING_PAYMENT: 'Așteaptă plata', APPROVED: 'Aprobată', REJECTED: 'Respinsă', DELETED: 'Ștearsă' },
  en: { UNDER_REVIEW: 'Under review', AWAITING_PAYMENT: 'Awaiting payment', APPROVED: 'Approved', REJECTED: 'Rejected', DELETED: 'Deleted' },
}
