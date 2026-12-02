import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '../../i18n/context'
import { useSession } from '../../auth/session'
import { api, errorMessage } from '../../lib/api'
import { createBillingDraft } from './billing'
import { useCampaignFlow, canVisit, campaignStageLabels } from './campaignFlowState'
import type { CampaignDraft } from './campaign'
import AccountStep from './AccountStep'
import MaterialStep from './MaterialStep'
import ConfirmationStep from './ConfirmationStep'
import BillingStep from './BillingStep'
import PaymentStep from './PaymentStep'
import CampaignStatusStep from './CampaignStatusStep'
import CampaignProgress from './CampaignProgress'
import './CampaignFlow.css'

function SubmittedReview() {
  const { state, navigate } = useCampaignFlow()
  const { language } = useLanguage()
  const ro = language === 'ro'
  const campaign = state.campaign!
  const money = new Intl.NumberFormat(ro ? 'ro-RO' : 'en-GB', { style: 'currency', currency: 'RON' })
  const rows = state.step === 1 ? [[ro ? 'Produs / traseu' : 'Product / route', campaign.product + ' / ' + (campaign.route + 1)], [ro ? 'Perioadă' : 'Period', campaign.startLocal.replace('T', ' ') + ' – ' + campaign.endLocal], [ro ? 'Buget' : 'Budget', money.format(campaign.budgetMinor / 100)]]
    : state.step === 2 ? [[ro ? 'Cont' : 'Account', state.email]]
    : state.step === 3 ? [[ro ? 'Material' : 'Creative', campaign.file.originalName], [ro ? 'Durată' : 'Duration', campaign.durationSeconds + ' sec']]
    : state.step === 4 ? [[ro ? 'Campanie' : 'Campaign', campaign.name], [ro ? 'Difuzări estimate' : 'Estimated playbacks', String(campaign.playbacks)], ['ID', campaign.id]]
    : state.step === 5 ? [[ro ? 'Facturare' : 'Billing', campaign.billingSnapshot.name], [ro ? 'Adresă' : 'Address', campaign.billingSnapshot.address], ['Email', campaign.billingSnapshot.email], ['CUI', campaign.billingSnapshot.cui ?? '—'], [ro ? 'Telefon' : 'Phone', campaign.billingSnapshot.phone ?? '—']]
    : [[ro ? 'Total' : 'Total', money.format(campaign.budgetMinor / 100)], [ro ? 'Credit aplicat' : 'Credit applied', money.format(campaign.creditAppliedMinor / 100)], [ro ? 'De plată' : 'Amount due', money.format(campaign.dueMinor / 100)], [ro ? 'Stare plată' : 'Payment status', campaign.paymentStatus === 'CREDIT_COVERED' ? (ro ? 'Acoperită din credit' : 'Covered by credit') : (ro ? 'În așteptare' : 'Pending')]]
  return <div className="wf-page campaign-page account-step campaign-flow-review"><main id="main" className="campaign-main"><h1>{campaignStageLabels[language][state.step - 1]}</h1><p className="campaign-subtitle">{campaign.name} · {campaign.product}</p><div className="account-step-panel"><p>{ro ? 'Campania a fost deja trimisă. Consulți configurația salvată, fără o nouă trimitere sau utilizare a creditului.' : 'This campaign has already been submitted. You are reviewing its saved configuration without resubmitting or using credit again.'}</p><dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{state.step === 3 && state.video && <video src={state.video.url} controls playsInline />}</div><div className="campaign-submit"><button type="button" className="wf-button wf-dark" onClick={() => navigate(state.step + 1)}>{ro ? 'Pasul următor' : 'Next step'}</button></div></main></div>
}

function VerifiedSteps({ draft }: { draft: CampaignDraft }) {
  const { state, setState, navigate } = useCampaignFlow()
  const { language } = useLanguage()
  const revision = useSession((value) => value.revision)
  const account = useQuery({ queryKey: ['campaign-flow-account', revision], queryFn: ({ signal }) => api.me(signal), retry: false, gcTime: 0, staleTime: 0 })
  useEffect(() => {
    if (!account.data) return
    const user = account.data
    setState((previous) => {
      if (previous.ownerId === user.id && previous.completed.includes(2)) return previous
      const same = previous.ownerId === null || previous.ownerId === user.id
      return { ...previous, ownerId: user.id, email: user.email, video: same ? previous.video : null, name: same ? previous.name : '', billing: same && previous.ownerId ? previous.billing : createBillingDraft(user.email), campaign: same ? previous.campaign : null, retryPayload: same ? previous.retryPayload : null, busy: false,
        completed: same ? [...new Set([...previous.completed, 2])] : [...previous.completed.filter((step) => step === 1), 2], step: same && previous.completed.includes(2) ? previous.step : 3 }
    })
  }, [account.data, setState])
  if (!account.isSuccess || !account.isFetchedAfterMount || state.ownerId !== account.data.id || !state.completed.includes(2)) return <div className="wf-page campaign-page account-step"><main id="main" className="campaign-main"><h1>{language === 'ro' ? 'Verificăm contul' : 'Checking your account'}</h1>{account.isError ? <><p role="alert">{errorMessage(account.error)}</p><button className="wf-button" onClick={() => void account.refetch()}>{language === 'ro' ? 'Reîncearcă' : 'Retry'}</button></> : <p role="status">{language === 'ro' ? 'Se verifică sesiunea…' : 'Checking the session…'}</p>}</main></div>
  if (state.campaign) return state.step === 7 ? <CampaignStatusStep campaign={state.campaign} /> : <SubmittedReview />
  if (state.step === 2) return <div className="wf-page campaign-page account-step"><main id="main" className="campaign-main"><h1>{language === 'ro' ? 'Contul tău' : 'Your account'}</h1><div className="account-step-panel"><p>{account.data.email}</p><p>{language === 'ro' ? 'Ești autentificat. Poți continua cu materialul salvat.' : 'You are signed in. Continue with your saved creative.'}</p></div><div className="campaign-submit"><button className="wf-button wf-dark" onClick={() => navigate(3)}>{language === 'ro' ? 'Continuă' : 'Continue'}</button></div></main></div>
  if (state.step === 3) return <MaterialStep accountEmail={state.email} draft={draft} onBack={() => navigate(2)} />
  if (!state.video) return null
  if (state.step === 4) return <ConfirmationStep fileId={state.video.fileId} accountEmail={state.email} draft={draft} seconds={state.video.seconds} name={state.name} onNameChange={(name) => setState((previous) => ({ ...previous, name, completed: previous.completed.filter((step) => step !== 4 && step !== 6) }))} onBack={() => navigate(3)} />
  const submission = { draft, fileId: state.video.fileId, name: state.name }
  if (state.step === 5) return <BillingStep submission={submission} product={draft.product} budget={draft.budget} draft={state.billing} onChange={(billing) => setState((previous) => ({ ...previous, billing, completed: previous.completed.filter((step) => step !== 5 && step !== 6) }))} onBack={() => navigate(4)} />
  return <PaymentStep submission={submission} product={draft.product} budget={draft.budget} billing={state.billing} onEdit={() => navigate(5)} />
}

export default function CampaignFlow({ draft, calculator }: { draft: CampaignDraft, calculator: ReactNode }) {
  const { state, navigate, invalidate } = useCampaignFlow()
  const { language } = useLanguage()
  const draftKey = JSON.stringify(draft)
  const lastDraft = useRef(draftKey)
  useEffect(() => { if (lastDraft.current !== draftKey) { lastDraft.current = draftKey; invalidate([1, 4, 6]) } }, [draftKey, invalidate])
  const session = useSession((value) => value.session)
  const step = !session && (state.step > 1 || state.campaign) ? 2 : state.step
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); const heading = document.getElementById('main')?.querySelector('h1'); heading?.setAttribute('tabindex', '-1'); heading?.focus({ preventScroll: true }); if (heading) document.title = heading.textContent + ' · BUCUREȘTI / ADS' }, [step])
  return <div className="campaign-flow"><div className="campaign-flow-top">{step === 1 ? <Link to="/">‹ {language === 'ro' ? 'Înapoi' : 'Back'}</Link> : <button type="button" disabled={!canVisit(state, step - 1)} onClick={() => navigate(step - 1)}>‹ {language === 'ro' ? 'Înapoi' : 'Back'}</button>}<span className="campaign-flow-product">{draft.product.toUpperCase()}</span></div><div className="campaign-flow-progress"><CampaignProgress current={step} authenticated={Boolean(session)} /></div>
    {step === 1 && !state.campaign ? calculator : !session ? <AccountStep draft={draft} onBack={() => navigate(1)} /> : <VerifiedSteps draft={draft} />}
  </div>
}
