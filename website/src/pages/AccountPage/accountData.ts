import { api } from '../../lib/api'
import type { SavedCampaign } from '../../lib/submissions'

export const sections = ['home', 'campaigns', 'billing', 'support', 'settings'] as const
export type AccountSection = typeof sections[number]
export interface AccountSearch { section?: AccountSection, view?: 'billing-details' | 'payment-methods' | 'conversations', campaign?: string }
export function accountSearch(value: Record<string, unknown>): AccountSearch {
  return {
    ...(sections.includes(value.section as AccountSection) ? { section: value.section as AccountSection } : {}),
    ...(['billing-details', 'payment-methods', 'conversations'].includes(String(value.view)) ? { view: value.view as AccountSearch['view'] } : {}),
    ...(typeof value.campaign === 'string' && /^[a-f\d-]{36}$/i.test(value.campaign) ? { campaign: value.campaign } : {}),
  }
}
export const stateFilters = [
  ['ALL', 'Toate', 'All'], ['DRAFT', 'Ciorne', 'Drafts'], ['AWAITING_PAYMENT', 'În așteptarea plății', 'Awaiting payment'],
  ['UNDER_REVIEW', 'În analiză', 'Under review'], ['CHANGES_REQUIRED', 'Necesită modificări', 'Changes required'],
  ['SCHEDULED', 'Programate', 'Scheduled'], ['ACTIVE', 'Active', 'Active'], ['COMPLETED', 'Încheiate', 'Completed'],
  ['CANCELLED', 'Anulate', 'Cancelled'], ['APPROVED', 'Aprobate', 'Approved'], ['REJECTED', 'Respinse', 'Rejected'], ['DELETED', 'Șterse', 'Deleted'],
] as const
export async function allCampaigns(signal: AbortSignal) {
  const found = new Map<string, SavedCampaign>()
  let offset = 0
  while (true) {
    signal.throwIfAborted()
    const page = await api.campaigns(offset, signal)
    for (const campaign of page.campaigns) found.set(campaign.id, campaign)
    offset += page.campaigns.length
    if (!page.campaigns.length || offset >= page.total) break
  }
  return [...found.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
}
export function inPeriod(campaign: SavedCampaign, days: number, now = new Date()) {
  if (!days) return true
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bucharest' }).format(now)
  const first = new Date(today + 'T12:00:00Z')
  first.setUTCDate(first.getUTCDate() - days + 1)
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bucharest' }).format(new Date(campaign.createdAt))
  return date >= first.toISOString().slice(0, 10) && date <= today
}
