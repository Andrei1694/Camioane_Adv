export interface WebsiteCampaign {
  id: string, ownerId: string | null, name: string, product: string, status: string, paymentStatus: string,
  budgetMinor: number, creditAppliedMinor: number, dueMinor: number, playbacks: number,
  startLocal: string, endLocal: string, timeFrom: string, timeTo: string, route: number,
  targeting: string | null, durationSeconds: number, file: { id: string, originalName: string },
  billingSnapshot: { name: string, address: string, email: string },
}
export function isWebsiteCampaign(value: unknown): value is WebsiteCampaign {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  const f = v.file as Record<string, unknown> | null
  const b = v.billingSnapshot as Record<string, unknown> | null
  return typeof v.id === 'string' && typeof v.name === 'string' && ['Start', 'Plus'].includes(String(v.product))
    && ['UNDER_REVIEW', 'AWAITING_PAYMENT'].includes(String(v.status)) && ['CREDIT_COVERED', 'PENDING'].includes(String(v.paymentStatus))
    && ['budgetMinor', 'creditAppliedMinor', 'dueMinor', 'playbacks', 'durationSeconds', 'route'].every((key) => typeof v[key] === 'number' && Number.isSafeInteger(v[key]))
    && ['startLocal', 'endLocal', 'timeFrom', 'timeTo'].every((key) => typeof v[key] === 'string')
    && !!f && typeof f.id === 'string' && typeof f.originalName === 'string'
    && !!b && typeof b.name === 'string' && typeof b.address === 'string' && typeof b.email === 'string'
}
