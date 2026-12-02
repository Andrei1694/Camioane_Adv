import { useEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { useLanguage } from '../../i18n/context'
import type { SavedCampaign } from '../../lib/submissions'
import { campaignStatusLabels } from '../../lib/submissions'
import './CampaignStatusStep.css'

export default function CampaignStatusStep({ campaign }: { campaign: SavedCampaign }) {
  const { language } = useLanguage()
  const ro = language === 'ro'
  const heading = useRef<HTMLHeadingElement>(null)
  const waiting = campaign.status === 'AWAITING_PAYMENT'
  const statusLabel = campaignStatusLabels[language][campaign.status]
  const title = waiting ? (ro ? 'Campanie salvată · plata în așteptare' : 'Campaign saved · payment pending') : campaign.status === 'UNDER_REVIEW' ? (ro ? 'Campanie în analiză' : 'Campaign under review') : (ro ? 'Campanie · ' : 'Campaign · ') + statusLabel
  useEffect(() => { heading.current?.focus({ preventScroll: true }); document.title = title + ' · BUCUREȘTI / ADS' }, [title])
  return <div className="wf-page campaign-page account-step campaign-status-step"><div className="campaign-header"><Link to="/account">‹ {ro ? 'Contul meu' : 'My account'}</Link></div><main id="main" className="campaign-main"><h1 ref={heading} tabIndex={-1}>{title}</h1><p className="campaign-subtitle">{campaign.product} · {campaign.name}</p><div className="account-step-panel campaign-status-panel">
    <section className="campaign-notice"><h2>{ro ? 'Cerere înregistrată' : 'Request registered'}</h2><p>{ro ? 'Campania și videoclipul au fost salvate. Poți reveni la ele din cont.' : 'The campaign and video have been saved. You can return to them from your account.'}</p><p>ID: {campaign.id}</p></section>
    <section className="campaign-notice"><h2>{ro ? 'Ce verificăm' : 'What we review'}</h2><ol><li>{ro ? 'Materialele și încadrarea reclamei.' : 'The creative and ad framing.'}</li><li>{ro ? 'Alocarea difuzărilor în intervalul solicitat.' : 'Playback allocation within the requested window.'}</li></ol></section>
    <dl className="material-summary campaign-status-summary"><div><dt>{ro ? 'Stare campanie' : 'Campaign status'}</dt><dd>{statusLabel}</dd></div><div><dt>{ro ? 'Stare plată' : 'Payment status'}</dt><dd>{campaign.paymentStatus === 'CREDIT_COVERED' ? (ro ? 'Acoperită din credit' : 'Covered by credit') : (ro ? 'În așteptare' : 'Pending')}</dd></div></dl>
    <p className="campaign-status-refund">{ro ? 'Programul și disponibilitatea vor fi confirmate de echipă. Nu s-a efectuat nicio încasare pe card.' : 'Schedule and availability will be confirmed by the team. No card payment has been made.'}</p>
  </div><div className="campaign-submit"><Link className="wf-button wf-dark" to="/account" hash="campaigns">{ro ? 'Vezi campaniile' : 'View campaigns'}</Link></div></main></div>
}
