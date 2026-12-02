import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { quoteInput } from '../../lib/submissions'
import { useSession } from '../../auth/session'
import { productText } from './campaign'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLanguage } from '../../i18n/context'
import type { CampaignDraft } from './MaterialStep'
import { estimateDraft } from './calculator'
import { confirmationCopy } from './confirmationCopy'
import './ConfirmationStep.css'
import { useCampaignFlow } from './campaignFlowState'

interface Props {
  fileId: string
  accountEmail: string
  draft: CampaignDraft
  seconds: number
  name: string
  onNameChange: (value: string) => void
  onBack: () => void
}

export default function ConfirmationStep({ draft, seconds, name, onNameChange, onBack, fileId }: Props) {
  const { language } = useLanguage()
  const t = confirmationCopy[language]
  const { complete } = useCampaignFlow()
  const [error, setError] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const revision = useSession((state) => state.revision)
  const input = quoteInput({ draft, fileId, name })
  const quote = useQuery({ queryKey: ['campaign-quote', revision, input], queryFn: ({ signal }) => api.campaignQuote(input, signal), retry: false })
  const estimate = estimateDraft(draft, seconds)
  const locale = language === 'ro' ? 'ro-RO' : 'en-GB'
  const money = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const date = new Date(draft.start)
  const end = new Date(date)
  end.setDate(end.getDate() + estimate.days - 1)
  const rangeFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
  const startFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const creditMinor = quote.data?.creditAppliedMinor ?? 0
  const dueMinor = quote.data?.dueMinor ?? Math.round(draft.budget * 100)
  const rows = [
    [t.material, `${seconds} ${t.seconds}`],
    [t.route, `${t.routeValue} ${draft.route + 1} ${draft.product === 'Plus' && draft.targeting === 'segment' ? (language === 'ro' ? '– Segment central' : '– Central segment') : t.whole}`],
    ...(draft.product === 'Plus' ? [[language === 'ro' ? 'Interval de difuzare' : 'Playback window', `${draft.timeFrom}–${draft.timeTo}`], [language === 'ro' ? 'Perioadă de difuzare' : 'Playback period', `${estimate.days} ${language === 'ro' ? (estimate.days === 1 ? 'zi' : 'zile') : (estimate.days === 1 ? 'day' : 'days')}`]] : []),
    [t.budget, `${money.format(draft.budget)} lei / ${estimate.total} ${t.plays}`],
    [t.start, startFormat.format(date)],
    [t.end, rangeFormat.formatRange(date, end)],
    [t.credit, `${money.format(creditMinor / 100)} lei / ${money.format(dueMinor / 100)} lei`],
  ]

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    document.title = t.title + ' · BUCUREȘTI / ADS'
  }, [t])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) { setError(true); return }
    if (quote.data && !quote.isError && !quote.isFetching) complete(4)
  }


  return <div className="wf-page campaign-page account-step confirmation-step">
    <div className="campaign-header"><button className="account-step-back" onClick={onBack}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{t.title}</h1>
      <p className="campaign-subtitle">{productText(t.subtitle, draft.product)}</p>
      <form onSubmit={submit} noValidate>
        <div className="account-step-panel confirmation-panel">
          <label className="campaign-field">{t.name}<input type="text" required maxLength={200} value={name} placeholder={t.placeholder} onChange={(event) => { onNameChange(event.target.value); setError(false) }} aria-invalid={error} aria-describedby={error ? 'campaign-name-error' : undefined} /></label>
          {error && <p id="campaign-name-error" role="alert" className="account-step-error">{t.invalidName}</p>}
          <section className="material-card"><h2>{t.configuration}</h2><p>{t.preview}</p><dl className="material-summary">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
          <aside className="campaign-notice"><h2>{t.review}</h2><p>{t.reviewText}</p></aside>
          <p className="confirmation-note">{t.paymentNote}</p>
          {quote.isError && <p role="alert">{errorMessage(quote.error)}</p>}
          {quote.isError && <button type="button" className="wf-button" onClick={() => void quote.refetch()}>{language === 'ro' ? 'Reîncearcă' : 'Retry'}</button>}
          {quote.isPending && <p role="status">{language === 'ro' ? 'Se verifică sumele…' : 'Checking totals…'}</p>}
        </div>
        <div className="campaign-submit"><button type="submit" disabled={!quote.data || quote.isError || quote.isFetching} className="wf-button wf-dark">{t.continue}</button></div>
      </form>
    </main>
  </div>
}
