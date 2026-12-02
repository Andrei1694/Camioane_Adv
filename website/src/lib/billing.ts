export type CustomerType = 'individual' | 'company'
export interface BillingFields { name: string, cui: string, address: string, email: string, phone: string, id?: string, version?: number }
export interface BillingProfile extends BillingFields { id: string, version: number, type: CustomerType }
export type BillingProfiles = BillingProfile[]
export function billingProfilesKey(revision: number, userId: string) {
  return ['billing-profiles', revision, userId] as const
}
