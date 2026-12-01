import { getEmailError } from '../../lib/user'

export type CustomerType = 'individual' | 'company'
export interface BillingFields { name: string, cui: string, address: string, email: string, phone: string }
export interface BillingDraft { type: CustomerType | null, individual: BillingFields, company: BillingFields }
export type BillingErrors = Partial<Record<keyof BillingFields, 'required' | 'invalidEmail' | 'invalidPhone' | 'invalidCui'>>

export function createBillingDraft(email: string): BillingDraft {
  function fields(): BillingFields { return { name: '', cui: '', address: '', email, phone: '' } }
  return { type: null, individual: fields(), company: fields() }
}

export function validateBilling(fields: BillingFields, type: CustomerType): BillingErrors {
  const errors: BillingErrors = {}
  if (!fields.name.trim()) errors.name = 'required'
  if (!fields.address.trim()) errors.address = 'required'
  if (getEmailError(fields.email.trim())) errors.email = 'invalidEmail'
  if (type === 'company' && !/^(RO)?[1-9]\d{1,9}$/.test(fields.cui.replace(/\s/g, '').toUpperCase())) errors.cui = 'invalidCui'
  if (type === 'individual' && !/^\+?\d{7,15}$/.test(fields.phone.replace(/[\s()-]/g, ''))) errors.phone = 'invalidPhone'
  return errors
}
