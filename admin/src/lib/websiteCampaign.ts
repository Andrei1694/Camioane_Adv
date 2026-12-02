export const websiteCampaignStatuses = ['UNDER_REVIEW', 'AWAITING_PAYMENT', 'APPROVED', 'REJECTED', 'DELETED'] as const
export type WebsiteCampaignStatus = typeof websiteCampaignStatuses[number]
export type WebsiteCampaignAction = 'APPROVED' | 'REJECTED' | 'DELETED'
export const websiteCampaignStatusLabels: Record<WebsiteCampaignStatus, { label: string, tone: string }> = {
  UNDER_REVIEW: { label: 'În analiză', tone: 'is-review' },
  AWAITING_PAYMENT: { label: 'Așteaptă plata', tone: 'is-warning' },
  APPROVED: { label: 'Aprobată', tone: 'is-positive' },
  REJECTED: { label: 'Respinsă', tone: 'is-negative' },
  DELETED: { label: 'Ștearsă', tone: 'is-muted' },
}
export interface WebsiteCampaign {
  id: string, ownerId: string | null, name: string, product: string, status: WebsiteCampaignStatus, paymentStatus: string, version: number,
  budgetMinor: number, creditAppliedMinor: number, dueMinor: number, playbacks: number,
  startLocal: string, endLocal: string, timeFrom: string, timeTo: string, route: number,
  targeting: string | null, durationSeconds: number, file: { id: string, originalName: string, size: number, durationSeconds: number | null,
    preview: { status: 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED', size: number | null } | null },
  billingSnapshot: { name: string, address: string, email: string },
}
export function isWebsiteCampaign(value: unknown): value is WebsiteCampaign {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  const f = v.file as Record<string, unknown> | null
  const b = v.billingSnapshot as Record<string, unknown> | null
  return typeof v.id === 'string' && typeof v.name === 'string' && ['Start', 'Plus'].includes(String(v.product))
    && websiteCampaignStatuses.some(status => status === v.status) && ['CREDIT_COVERED', 'PENDING'].includes(String(v.paymentStatus))
    && typeof v.version === 'number' && Number.isSafeInteger(v.version) && v.version >= 1
    && ['budgetMinor', 'creditAppliedMinor', 'dueMinor', 'playbacks', 'durationSeconds', 'route'].every((key) => typeof v[key] === 'number' && Number.isSafeInteger(v[key]))
    && ['startLocal', 'endLocal', 'timeFrom', 'timeTo'].every((key) => typeof v[key] === 'string')
    && !!f && typeof f.id === 'string' && typeof f.originalName === 'string'
    && typeof f.size === 'number' && Number.isSafeInteger(f.size) && f.size > 0
    && (f.durationSeconds === null || (typeof f.durationSeconds === 'number' && Number.isFinite(f.durationSeconds) && f.durationSeconds > 0))
    && isPreviewMetadata(f.preview)
    && !!b && typeof b.name === 'string' && typeof b.address === 'string' && typeof b.email === 'string'
}

function isPreviewMetadata(value: unknown): boolean {
  if (value === null) return true
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const preview = value as Record<string, unknown>
  return ['QUEUED', 'PROCESSING', 'READY', 'FAILED'].includes(String(preview.status))
    && (preview.size === null || (typeof preview.size === 'number' && Number.isSafeInteger(preview.size) && preview.size > 0))
    && (preview.status !== 'READY' || preview.size !== null)
}
