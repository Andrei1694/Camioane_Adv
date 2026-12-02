import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createBillingDraft } from './billing'
import { Context, canVisit } from './campaignFlowState'
import type { FlowState } from './campaignFlowState'

export function CampaignFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FlowState>({ step: 1, completed: [], ownerId: null, email: '', video: null, name: '', billing: createBillingDraft(''), campaign: null, retryPayload: null, busy: false })
  const videoUrl = state.video?.url
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl) }, [videoUrl])
  function navigate(step: number) {
    setState((previous) => canVisit(previous, step) ? { ...previous, step } : previous)
  }
  function complete(step: number) {
    setState((previous) => ({ ...previous, completed: [...new Set([...previous.completed, step])], step: step === 1 && previous.completed.includes(2) ? 3 : Math.min(7, step + 1) }))
  }
  function invalidate(steps: number[]) {
    setState((previous) => previous.campaign ? previous : { ...previous, completed: previous.completed.filter((step) => !steps.includes(step)) })
  }
  return <Context.Provider value={{ state, setState, navigate, complete, invalidate }}>{children}</Context.Provider>
}
