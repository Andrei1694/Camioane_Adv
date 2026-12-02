import { productText } from './campaign'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLanguage } from '../../i18n/context'
import type { CampaignDraft } from './MaterialStep'
import { estimateDraft } from './calculator'
import { confirmationCopy } from './confirmationCopy'
import './ConfirmationStep.css'
import BillingStep from './BillingStep'
import { createBillingDraft } from './billing'
import { calculateCheckout } from './checkout'

interface Props {
  accountEmail: string
  draft: CampaignDraft
  seconds: number
  name: string
  onNameChange: (value: string) => void
  onBack: () => void
}

export default function ConfirmationStep({ draft, seconds, name, onNameChange, onBack, accountEmail }: Props) {
  const { language } = useLanguage()
  const t = confirmationCopy[language]
  const [billing, setBilling] = useState(false)
  const [billingDraft, setBillingDraft] = useState(() => createBillingDraft(accountEmail))
  const [error, setError] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const estimate = estimateDraft(draft, seconds)
  const locale = language === 'ro' ? 'ro-RO' : 'en-GB'
  const money = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const date = new Date(draft.start)
  const end = new Date(date)
  end.setDate(end.getDate() + estimate.days - 1)
  const rangeFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
  const startFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  // Wireframe scenario only: no verified account credit is available in this flow.
  const { creditMinor, dueMinor } = calculateCheckout(draft.budget)
  const rows = [
    [t.material, `${seconds} ${t.seconds}`],
    [t.route, `${t.routeValue} ${draft.route + 1} ${draft.product === 'Plus' && draft.targeting === 'segment' ? (language === 'ro' ? '– Segment central' : '– Central segment') : t.whole}`],
    ...(draft.product === 'Plus' ? [[language === 'ro' ? 'Interval de difuzare' : 'Playback window', `${draft.timeFrom}–${draft.timeTo}`], [language === 'ro' ? 'Perioadă de difuzare' : 'Playback period', `${draft.days} ${language === 'ro' ? (draft.days === 1 ? 'zi' : 'zile') : (draft.days === 1 ? 'day' : 'days')}`]] : []),
    [t.budget, `${money.format(draft.budget)} lei / ${estimate.total} ${t.plays}`],
    [t.start, startFormat.format(date)],
    [t.end, rangeFormat.formatRange(date, end)],
    [t.credit, `${money.format(creditMinor / 100)} lei / ${money.format(dueMinor / 100)} lei*`],
  ]

  useEffect(() => {
    heading.current?.focus()
    document.title = (billing ? t.billing : t.title) + ' · BUCUREȘTI / ADS'
  }, [billing, t])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) { setError(true); return }
    setBilling(true)
  }

  if (billing) return <BillingStep product={draft.product} budget={draft.budget} draft={billingDraft} onChange={setBillingDraft} onBack={() => setBilling(false)} />

  return <div className="wf-page campaign-page account-step confirmation-step">
    <div className="campaign-header"><button className="account-step-back" onClick={billing ? () => setBilling(false) : onBack}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{billing ? t.billing : t.title}</h1>
      <p className="campaign-subtitle">{productText(t.subtitle, draft.product)}</p>
      {billing ? <section className="campaign-next"><p>{t.billingPending}</p><button className="wf-button" onClick={() => setBilling(false)}>{t.back}</button></section> : <form onSubmit={submit} noValidate>
        <div className="account-step-panel confirmation-panel">
          <label className="campaign-field">{t.name}<input type="text" required maxLength={200} value={name} placeholder={t.placeholder} onChange={(event) => { onNameChange(event.target.value); setError(false) }} aria-invalid={error} aria-describedby={error ? 'campaign-name-error' : undefined} /></label>
          {error && <p id="campaign-name-error" role="alert" className="account-step-error">{t.invalidName}</p>}
          <section className="material-card"><h2>{t.configuration}</h2><p>{t.preview}</p><dl className="material-summary">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
          <aside className="campaign-notice"><h2>{t.review}</h2><p>{t.reviewText}</p></aside>
          <p className="confirmation-note">{t.paymentNote}</p>
          <p className="campaign-disclaimer">{t.demo}</p>
        </div>
        <div className="campaign-submit"><button type="submit" className="wf-button wf-dark">{t.continue}</button></div>
      </form>}
    </main>
  </div>
}
