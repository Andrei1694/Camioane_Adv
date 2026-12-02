import type { CampaignDraft, CampaignProduct } from './campaign'
// Demonstration capacity only; replace when operator availability is available.
const dailyPlaybackSeconds = 340
export function estimateCampaign(budget: number, seconds: number, product: CampaignProduct = 'Start', requestedDays?: number) {
  const unitPrice = seconds * (product === 'Plus' ? 0.1 : 0.05)
  const total = Math.floor(budget / unitPrice + 1e-8)
  const days = product === 'Plus' && requestedDays ? requestedDays : Math.max(1, Math.ceil(total * seconds / dailyPlaybackSeconds))
  return { total, days, average: Math.ceil(total / days), unitPrice }
}

export function initialStart() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(8, 0, 0, 0)
  return localDateTime(date)
}

export function localDateTime(date: Date) {
  function pad(value: number) { return String(value).padStart(2, '0') }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function isFutureStart(value: string) {
  const time = new Date(value).getTime()
  return Number.isFinite(time) && time > Date.now()
}

export function estimateDraft(draft: CampaignDraft, seconds: number) {
  return estimateCampaign(draft.budget, seconds, draft.product, draft.days)
}
