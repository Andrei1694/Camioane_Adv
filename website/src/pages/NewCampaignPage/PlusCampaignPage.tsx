import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { useLanguage } from '../../i18n/context'
import CampaignFlow from './CampaignWizard'
import { useCampaignFlow } from './campaignFlowState'
import { CampaignFlowProvider } from './CampaignFlowProvider'
import { estimateCampaign, initialStart, isFutureStart } from './calculator'
import { plusCopy } from './plusCopy'
import './NewCampaignPage.css'
import './PlusCampaignPage.css'

function PlusCalculator() {
  const { language } = useLanguage()
  const t = plusCopy[language]
  const [targeting, setTargeting] = useState<'segment' | 'time'>('segment')
  const [route, setRoute] = useState(0)
  const [from, setFrom] = useState('17:00')
  const [to, setTo] = useState('20:00')
  const [duration, setDuration] = useState('10')
  const [custom, setCustom] = useState(21)
  const [budgetInput, setBudgetInput] = useState('300')
  const [day, setDay] = useState(() => initialStart().slice(0, 10))
  const [minimumDay] = useState(() => initialStart().slice(0, 10))
  const [days, setDays] = useState(3)
  const { complete } = useCampaignFlow()
  const [invalid, setInvalid] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const budget = Number(budgetInput)
  const validBudget = budgetInput.trim() !== '' && Number.isFinite(budget) && budget >= 51 && budget <= 10000
  const seconds = duration === 'custom' ? custom : Number(duration)
  const estimate = estimateCampaign(validBudget ? budget : 0, seconds, 'Plus', days)
  const number = new Intl.NumberFormat(language === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 2 })
  const timeFrom = targeting === 'time' ? from : '08:00'
  const timeTo = targeting === 'time' ? to : '22:00'
  const start = `${day}T${timeFrom}`

  useEffect(() => {
    document.title = t.title + ' · BUCUREȘTI / ADS'; heading.current?.focus()
  }, [t.title])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!validBudget || !day || !isFutureStart(start) || !timeFrom || !timeTo || timeFrom < '08:00' || timeTo > '22:00' || timeFrom >= timeTo) { setInvalid(true); return }
    setInvalid(false)
    complete(1)
  }

  const calculator = <div className="wf-page campaign-page account-step plus-page">
    <div className="campaign-header"><Link to="/" hash="packages">‹ {t.back}</Link></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{t.title}</h1><p className="campaign-subtitle">{targeting === 'segment' ? t.segmentSubtitle : t.timeSubtitle}</p>
      <form onSubmit={submit}>
        <div className="campaign-calculator">
          <div className="campaign-metrics" aria-live="polite"><div><span>{t.total}</span><strong>{validBudget ? number.format(estimate.total) : '—'}</strong></div><div><span>{t.average}</span><strong>{validBudget ? number.format(estimate.average) : '—'}</strong></div></div>
          <fieldset className="campaign-choices plus-targeting"><legend className="sr-only">{t.segment} / {t.time}</legend>{(['segment', 'time'] as const).map((value) => <button type="button" aria-pressed={targeting === value} key={value} onClick={() => setTargeting(value)}>{t[value]}</button>)}</fieldset>
          <label className="campaign-field">{t.route}<select value={route} onChange={(event) => setRoute(Number(event.target.value))}>{[0, 1].map((value) => <option value={value} key={value}>{(targeting === 'segment' ? t.routePlaceholder : t.fullRoutePlaceholder).replace('1', String(value + 1))}</option>)}</select></label>
          {targeting === 'segment' ? <label className="campaign-field">{t.window}<input readOnly value={t.fullProgram} /></label> : <fieldset className="plus-time"><legend>{t.window}</legend><label>{t.from}<input type="time" min="08:00" max="22:00" required value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>{t.to}<input type="time" min="08:00" max="22:00" required value={to} onChange={(event) => setTo(event.target.value)} /></label></fieldset>}
          <fieldset className="campaign-choices plus-duration"><legend>{t.duration}</legend>{['10', '20', 'custom'].map((value) => <button type="button" key={value} aria-pressed={duration === value} onClick={() => setDuration(value)}>{value === 'custom' ? t.custom : value + ' sec'}</button>)}</fieldset>
          {duration === 'custom' && <label className="campaign-field">{t.duration}: {custom} sec<input type="range" min="21" max="180" value={custom} onChange={(event) => setCustom(Number(event.target.value))} /></label>}
          <label className="campaign-field">{t.budget}<div className="campaign-money"><input type="number" min="51" max="10000" step="0.01" required value={budgetInput} onChange={(event) => setBudgetInput(event.target.value)} /><span>lei</span></div></label>
          <input className="campaign-budget-range" type="range" min="51" max="10000" aria-label={t.budget} value={validBudget ? budget : 51} onChange={(event) => setBudgetInput(event.target.value)} />
          <label className="campaign-field">{t.start}<input type="date" required lang={language} min={minimumDay} value={day} onChange={(event) => setDay(event.target.value)} /></label>
          <label className="campaign-field" htmlFor="plus-days">{t.period}</label><div className="plus-days"><button type="button" aria-label={t.less} disabled={days <= 1} onClick={() => setDays(Math.max(1, days - 1))}>−</button><input id="plus-days" type="number" min="1" max="365" value={days} onChange={(event) => setDays(Math.max(1, Math.min(365, Math.floor(Number(event.target.value) || 1))))} /><span aria-live="polite">{days === 1 ? t.day : t.days}</span><button type="button" aria-label={t.more} disabled={days >= 365} onClick={() => setDays(Math.min(365, days + 1))}>+</button></div>
          {validBudget && estimate.days > days && <p className="campaign-disclaimer" role="status">{t.extended.replace('{days}', String(estimate.days))}</p>}
          <p className="campaign-disclaimer">{t.demo}</p>
        </div>
        <div className="campaign-submit"><dl className="plus-total"><dt>{t.budget}</dt><dd>{validBudget ? number.format(budget) : '—'} lei</dd></dl>{invalid && <p role="alert" className="account-step-error">{t.invalid}</p>}<button type="submit" className="wf-button wf-dark">{t.continue}</button></div>
      </form>
    </main>
  </div>
  return <CampaignFlow draft={{ product: 'Plus', budget, route, start, targeting, timeFrom, timeTo, days }} calculator={calculator} />
}

export default function PlusCampaignPage() {
  return <CampaignFlowProvider><PlusCalculator /></CampaignFlowProvider>
}
