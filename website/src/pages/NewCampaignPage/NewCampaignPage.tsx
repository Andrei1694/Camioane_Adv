import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n/context'
import RouteDiagram from '../../components/RouteDiagram'
import { calculatorCopy } from './copy'
import AccountStep from './AccountStep'
import { estimateCampaign, initialStart, localDateTime, isFutureStart } from './calculator'
import '../../LandingWireframe.css'
import './NewCampaignPage.css'

function CampaignCalculator() {
  const { language, copy } = useLanguage()
  const t = calculatorCopy[language]
  const [duration, setDuration] = useState('10')
  const [custom, setCustom] = useState(21)
  const [budgetInput, setBudgetInput] = useState('50')
  const [route, setRoute] = useState(0)
  const [start, setStart] = useState(initialStart)
  const [minimumStart] = useState(() => localDateTime(new Date()))
  const [step, setStep] = useState(1)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const budget = Number(budgetInput)
  const budgetValid = budgetInput.trim() !== '' && Number.isFinite(budget) && budget >= 50 && budget <= 10000
  const date = new Date(start)
  const validDate = !Number.isNaN(date.getTime())
  const seconds = duration === 'custom' ? custom : Number(duration)
  const estimate = estimateCampaign(budgetValid ? budget : 0, seconds)
  const locale = language === 'ro' ? 'ro-RO' : 'en-GB'
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const end = new Date(date)
  end.setDate(end.getDate() + estimate.days - 1)
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
  const fullDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

  useEffect(() => { document.title = t.title + ' · BUCUREȘTI / ADS' }, [t.title])
  useEffect(() => { heading.current?.focus() }, [step])

  function continueCampaign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (budgetValid && validDate && isFutureStart(start)) setStep(2)
  }

  if (step === 2) return <AccountStep draft={{ product: 'Start', budget, route, start }} onBack={() => setStep(1)} />

  return <div className="wf-page campaign-page">
    <div className="campaign-header"><a href="/">‹ {t.back}</a></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{step === 1 ? t.title : t.next}</h1>
      <p className="campaign-subtitle">{t.step} {step} / 7 · {t.subtitle}</p>
      {step === 1 ? <form onSubmit={continueCampaign}>
        <div className="campaign-calculator">
          <div className="campaign-metrics" aria-live="polite"><div><span>{t.totals}</span><strong>{budgetValid ? number.format(estimate.total) : '—'}</strong></div><div><span>{t.average}</span><strong>{budgetValid ? '≈' + number.format(estimate.average) : '—'}</strong></div></div>
          <p className="campaign-estimate" aria-live="polite">{budgetValid && validDate ? `${dateFormat.format(date)} – ${dateFormat.format(end)} · ${t.about} ${estimate.days} ${t.days}` : '—'}</p>
          <fieldset className="campaign-choices"><legend className="sr-only">{t.duration}</legend>{['10', '20', 'custom'].map((value) => <button type="button" key={value} aria-pressed={duration === value} onClick={() => setDuration(value)}>{value === 'custom' ? t.custom : value + ' sec'}</button>)}</fieldset>
          {duration === 'custom' && <label className="campaign-field">{t.duration}: {custom} sec<input type="range" min="21" max="180" value={custom} onChange={(event) => setCustom(Number(event.target.value))} /></label>}
          <label className="campaign-field">{t.budget}<div className="campaign-money"><input type="number" min="50" max="10000" step="0.01" required value={budgetInput} onChange={(event) => setBudgetInput(event.target.value)} aria-describedby="budget-hint" /><span>lei</span></div></label>
          <input className="campaign-budget-range" aria-label={t.budget} type="range" min="51" max="10000" value={Math.max(51, Math.min(10000, budgetValid ? budget : 51))} onChange={(event) => setBudgetInput(event.target.value)} />
          <p id="budget-hint" className="sr-only">{t.rangeHint}</p>
          <fieldset className="campaign-choices"><legend className="sr-only">{copy.nav[0]}</legend>{[0, 1].map((value) => <button type="button" key={value} aria-pressed={route === value} onClick={() => setRoute(value)}>{t.route} {value + 1}</button>)}</fieldset>
          <p className="campaign-stops">{copy.stops[route].map((stop, index) => `${String(index + 1).padStart(2, '0')} ${stop}`).join(' → ')}</p>
          <button type="button" className="campaign-map-link" onClick={() => dialog.current?.showModal()}>{t.fullRoute}</button>
          <label className="campaign-field">{t.start}<input type="datetime-local" lang={language} required min={minimumStart} value={start} onChange={(event) => setStart(event.target.value)} aria-describedby="campaign-date" /></label>
          <p id="campaign-date" className="campaign-date">{validDate ? fullDate.format(date) : t.validDate}</p>
          <aside className="campaign-notice"><h2>{t.finish}</h2><p>{t.explanation}<br />{t.revalidate}</p></aside>
          <p className="campaign-disclaimer">{t.demo}</p>
        </div>
        <div className="campaign-submit">{!budgetValid && <p role="alert">{t.invalid}</p>}<button type="submit" className="wf-button wf-dark">{t.continue}</button></div>
      </form> : <div className="campaign-next"><p>{t.pending}</p><button className="wf-button" onClick={() => setStep(1)}>{t.edit}</button></div>}
      <dialog ref={dialog} className="campaign-dialog" aria-labelledby="route-dialog-title"><div><h2 id="route-dialog-title">{t.route} {route + 1}</h2><button className="wf-button" type="button" onClick={() => dialog.current?.close()}>{t.close}</button></div><RouteDiagram route={route} /><p>{copy.routeNote}</p></dialog>
    </main>
  </div>
}

export default function NewCampaignPage() {
  return <CampaignCalculator />
}
