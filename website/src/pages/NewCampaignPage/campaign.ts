export type CampaignProduct = 'Start' | 'Plus'
export interface CampaignDraft {
  product: CampaignProduct
  budget: number
  route: number
  start: string
  targeting?: 'segment' | 'time'
  routeDescription?: string
  timeFrom?: string
  timeTo?: string
  days?: number
}

export function productText(text: string, product: CampaignProduct) {
  return product === 'Plus' ? text.replace(/Start Quick|START QUICK/g, 'Plus') : text
}
