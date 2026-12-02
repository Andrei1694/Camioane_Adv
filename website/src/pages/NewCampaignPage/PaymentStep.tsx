import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '../../i18n/context'
import { api, ApiError, errorMessage } from '../../lib/api'
import { quoteInput } from '../../lib/submissions'
import type { SubmissionContext } from '../../lib/submissions'
import { useSession } from '../../auth/session'
import type { BillingDraft } from './billing'
import { useCampaignFlow } from './campaignFlowState'
import './PaymentStep.css'

export default function PaymentStep({ billing, onEdit, submission }: { billing: BillingDraft, budget: number, onEdit: () => void, product: 'Start' | 'Plus', submission: SubmissionContext }) {
  const { language } = useLanguage()
  const ro = language === 'ro'
  const revision = useSession((state) => state.revision)
  const input = quoteInput(submission)
  const quote = useQuery({ queryKey: ['campaign-quote', revision, input], queryFn: ({ signal }) => api.campaignQuote(input, signal), retry: false, staleTime: 0 })
  const { state, setState } = useCampaignFlow()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  const fields = billing.type ? billing[billing.type] : null
  const title = ro ? 'Facturare și plată' : 'Billing and payment'
  const number = new Intl.NumberFormat(ro ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 2 })
  function money(minor: number) { return number.format(minor / 100) + ' lei' }
  useEffect(() => { document.title = title + ' · BUCUREȘTI / ADS' }, [title])
  useEffect(() => () => request.current?.abort(), [])
  async function submit() {
    if (pending || !quote.data || !fields?.id || !fields.version) return
    const controller = new AbortController(); request.current = controller
    setPending(true); setError('')
    setState((previous) => ({ ...previous, busy: true }))
    try {
      // Keep uncertain network retries identical even if a background quote changes.
      const payload = state.retryPayload ?? { ...input, name: submission.name, billingProfileId: fields.id, billingVersion: fields.version, requestKey: crypto.randomUUID(),
        expectedCreditMinor: quote.data.creditAppliedMinor, expectedDueMinor: quote.data.dueMinor }
      setState((previous) => ({ ...previous, retryPayload: payload }))
      const saved = await api.submitCampaign(payload, controller.signal)
      if (!controller.signal.aborted) setState((previous) => ({ ...previous, campaign: saved, completed: [1, 2, 3, 4, 5, 6, 7], step: 7, busy: false, retryPayload: null }))
    } catch (cause) {
      if (!controller.signal.aborted) {
        if (cause instanceof ApiError && cause.status >= 400 && cause.status < 500) setState((previous) => ({ ...previous, retryPayload: null }))
        setError(errorMessage(cause))
      }
    }
    finally { if (!controller.signal.aborted) { setPending(false); setState((previous) => ({ ...previous, busy: false })) } }
  }
  return <div className="wf-page campaign-page account-step payment-step"><div className="campaign-header"><button className="account-step-back" disabled={pending || Boolean(state.retryPayload)} onClick={onEdit}>‹ {ro ? 'Înapoi' : 'Back'}</button></div><main id="main" className="campaign-main"><h1>{title}</h1><p className="campaign-subtitle">{submission.draft.product} · {ro ? 'Confirmarea cererii' : 'Request confirmation'}</p>
    <div className="account-step-panel payment-panel">
      <section className="material-card"><h2>{ro ? 'Date de facturare' : 'Billing details'}</h2><p>{fields?.name}<br />{fields?.address}<br />{fields?.email}</p><button className="wf-button" disabled={pending || Boolean(state.retryPayload)} onClick={onEdit}>{ro ? 'Modifică datele' : 'Edit details'}</button></section>
      {quote.isPending ? <p role="status">{ro ? 'Se verifică sumele…' : 'Checking totals…'}</p> : quote.isError ? <p role="alert">{errorMessage(quote.error)}</p> : <>
        <section className="campaign-notice"><h2>{submission.draft.product} · {ro ? 'Preview confirmat' : 'Preview confirmed'}</h2><dl className="material-summary"><div><dt>{ro ? 'Total campanie' : 'Campaign total'}</dt><dd>{money(quote.data.budgetMinor)}</dd></div><div><dt>{ro ? 'Credit promoțional aplicat' : 'Promotional credit applied'}</dt><dd>−{money(quote.data.creditAppliedMinor)}</dd></div><div><dt>{ro ? 'Rămâne de plată' : 'Remaining amount due'}</dt><dd>{money(quote.data.dueMinor)}</dd></div></dl></section>
        <section className="material-card"><h2>{ro ? 'Modalitate de plată' : 'Payment method'}</h2><p>{quote.data.dueMinor === 0 ? (ro ? 'Campania este acoperită din creditul promoțional. Nu se solicită cardul.' : 'The campaign is covered by promotional credit. No card is required.') : (ro ? 'Stripe nu este conectat încă. Cererea se salvează cu plata în așteptare; nu se încasează bani. Creditul afișat este alocat acestei cereri.' : 'Stripe is not connected yet. The request is saved with payment pending; no money is charged. The displayed credit is allocated to this request.')}</p></section>
        <p className="payment-review">{ro ? 'Cererea și materialul sunt salvate pentru verificare. Disponibilitatea traseului și programul final necesită confirmarea echipei.' : 'The request and creative are saved for review. Route availability and final schedule require team confirmation.'}</p>
        <p className="payment-consent">{ro ? 'Prin confirmare accept configurația și condițiile campaniei.' : 'By confirming, I accept the configuration and campaign terms.'}</p>
      </>}
      {error && <p role="alert" className="account-step-error">{error}{state.retryPayload && (ro ? ' Reîncearcă confirmarea pentru a verifica rezultatul înainte să modifici datele.' : ' Retry confirmation to check the result before changing any details.')}</p>}
      {(error || quote.isError) && <button className="wf-button" disabled={pending} onClick={() => void quote.refetch()}>{ro ? 'Reverifică sumele' : 'Recheck totals'}</button>}
    </div>
    <div className="campaign-submit"><button className="wf-button wf-dark" disabled={pending || !quote.data || quote.isError || quote.isFetching || !fields?.id} onClick={() => void submit()}>{pending ? (ro ? 'Se salvează…' : 'Saving…') : quote.data?.dueMinor === 0 ? (ro ? `Confirmă cu ${money(quote.data.creditAppliedMinor)} credit` : `Confirm with ${money(quote.data.creditAppliedMinor)} credit`) : (ro ? 'Salvează cererea · plata în așteptare' : 'Save request · payment pending')}</button></div>
  </main></div>
}
