import type { CampaignDraft, CampaignProduct } from './campaign'
// Demonstration only: eight working hours, with 30% reserved, not real fleet capacity.
// Keep this estimate aligned with backend submission.service.ts.
const demonstrationOperatingDays = 3
const dailyPlaybackSeconds = 8 * 60 * 60 * 0.7
export function estimateCampaign(budget: number, seconds: number, product: CampaignProduct = 'Start', requestedDays?: number) {
  const unitPrice = seconds * (product === 'Plus' ? 0.1 : 0.05)
  const total = Math.floor(budget / unitPrice + 1e-8)
  const maximumDailyPlaybacks = Math.floor(dailyPlaybackSeconds / seconds)
  const minimumDays = product === 'Plus' && requestedDays ? requestedDays : demonstrationOperatingDays
  const capacityDays = maximumDailyPlaybacks > 0 ? Math.ceil(total / maximumDailyPlaybacks) : 0
  const days = Math.max(minimumDays, capacityDays)
  return { total, days, average: maximumDailyPlaybacks > 0 ? Math.ceil(total / days) : 0, unitPrice }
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
