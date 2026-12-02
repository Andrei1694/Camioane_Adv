import { createContext, useContext } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { SavedCampaign, SubmissionInput } from '../../lib/submissions'
import type { BillingDraft } from './billing'

export interface SelectedVideo { file: File, url: string, seconds: number, fileId: string }
export interface FlowState {
  step: number
  completed: number[]
  ownerId: string | null
  email: string
  video: SelectedVideo | null
  name: string
  billing: BillingDraft
  campaign: SavedCampaign | null
  retryPayload: SubmissionInput | null
  busy: boolean
}
interface FlowContext {
  state: FlowState
  setState: Dispatch<SetStateAction<FlowState>>
  navigate: (step: number) => void
  complete: (step: number) => void
  invalidate: (steps: number[]) => void
}
export const Context = createContext<FlowContext | null>(null)

export function canVisit(state: FlowState, step: number) {
  return !state.busy && !state.retryPayload && step >= 1 && step <= 7 && (Boolean(state.campaign) || (step < 7 && Array.from({ length: step - 1 }, (_, index) => index + 1).every((item) => state.completed.includes(item))))
}
export function useCampaignFlow() {
  const value = useContext(Context)
  if (!value) throw new Error('Campaign flow provider is missing')
  return value
}

export const campaignStageLabels = {
  ro: ['Calculator', 'Cont', 'Material', 'Rezumat', 'Facturare', 'Plată', 'Confirmare'],
  en: ['Calculator', 'Account', 'Creative', 'Summary', 'Billing', 'Payment', 'Confirmation'],
}
