import { useEffect, useRef } from 'react'
import { useLanguage } from '../../i18n/context'
import { campaignStatusCopy } from './campaignStatusCopy'
import './CampaignStatusStep.css'

export default function CampaignStatusStep({ onBack, product = 'Start' }: { onBack: () => void, product?: 'Start' | 'Plus' }) {
  const { language } = useLanguage()
  const t = campaignStatusCopy[language]
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
    document.title = t.title + ' · BUCUREȘTI / ADS'
  }, [t.title])

  return <div className="wf-page campaign-page account-step campaign-status-step">
    <div className="campaign-header"><button className="account-step-back" onClick={onBack}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{t.title}</h1><p className="campaign-subtitle">{product} · {t.subtitle}</p>
      <div className="account-step-panel campaign-status-panel">
        <section className="campaign-notice"><h2>{t.purchase}</h2><p>{t.submitted}</p></section>
        <section className="campaign-notice"><h2>{t.review}</h2><ol>{t.checks.map((text) => <li key={text}>{text}</li>)}</ol></section>
        <dl className="material-summary campaign-status-summary"><div><dt>{t.campaign}</dt><dd>{t.reviewing}</dd></div><div><dt>{t.payment}</dt><dd>{t.confirmed}</dd></div></dl>
        <p className="campaign-status-refund">{t.refund}</p><p className="campaign-disclaimer">{t.demo}</p>
      </div>
      <div className="campaign-submit"><a className="wf-button wf-dark" href="/account" aria-describedby="status-account-note">{t.view}</a><p className="campaign-disclaimer" id="status-account-note">{t.accountNote}</p></div>
    </main>
  </div>
}
