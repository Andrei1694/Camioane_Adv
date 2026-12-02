import { productText } from './campaign'
import type { CampaignProduct } from './campaign'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n/context'
import type { BillingDraft } from './billing'
import { calculateCheckout } from './checkout'
import { paymentCopy } from './paymentCopy'
import './PaymentStep.css'
import CampaignStatusStep from './CampaignStatusStep'

export default function PaymentStep({ billing, budget, onEdit, product }: { billing: BillingDraft, budget: number, onEdit: () => void, product: CampaignProduct }) {
  const { language } = useLanguage()
  const t = paymentCopy[language]
  const [confirmed, setConfirmed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const fields = billing.type ? billing[billing.type] : null
  const amounts = calculateCheckout(budget)
  const number = new Intl.NumberFormat(language === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 2 })
  const total = number.format(amounts.totalMinor / 100)
  const credit = number.format(amounts.creditMinor / 100)
  const due = number.format(amounts.dueMinor / 100)
  const button = amounts.dueMinor === 0 ? t.creditButton.replace('{credit}', credit) : t.payButton.replace('{due}', due)

  useEffect(() => {
    heading.current?.focus()
    document.title = (confirmed ? t.next : t.title) + ' · BUCUREȘTI / ADS'
  }, [confirmed, t])

  if (confirmed) return <CampaignStatusStep product={product} onBack={() => setConfirmed(false)} />

  return <div className="wf-page campaign-page account-step payment-step">
    <div className="campaign-header"><button className="account-step-back" onClick={confirmed ? () => setConfirmed(false) : onEdit}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{confirmed ? t.next : t.title}</h1><p className="campaign-subtitle">{productText(t.subtitle, product)}</p>
      {confirmed ? <section className="campaign-next"><p role="status">{t.pending}</p><p className="campaign-disclaimer">{t.demo}</p><button className="wf-button" onClick={() => setConfirmed(false)}>{t.back}</button></section> : <>
        <div className="account-step-panel payment-panel">
          <section className="material-card payment-billing"><h2>{t.billing}</h2>{fields && <><p>{billing.type === 'company' ? t.company : t.individual} · {fields.name}<br />{fields.address}</p>{billing.type === 'company' && <p>{fields.cui}</p>}<p>{fields.email}{billing.type === 'individual' && <> · {fields.phone}</>}</p></>}<button className="wf-button" onClick={onEdit}>{t.edit}</button></section>
          <section className="campaign-notice payment-summary"><h2>{productText(t.product, product)}</h2><dl className="material-summary"><div><dt>{t.total}</dt><dd>{total} lei</dd></div><div><dt>{t.credit}</dt><dd>−{credit} lei</dd></div><div><dt>{t.due}</dt><dd>{due} lei</dd></div></dl></section>
          <section className="material-card"><h2>{t.method}</h2>{amounts.dueMinor === 0 ? <p>{t.covered}</p> : <><p>{t.stripePending}</p><fieldset disabled className="payment-stripe-placeholder"><legend className="sr-only">Stripe</legend><label>{t.card}<input placeholder="•••• •••• •••• ••••" autoComplete="off" /></label><div><label>{t.expiry}<input placeholder="MM / YY" autoComplete="off" /></label><label>{t.security}<input placeholder="•••" autoComplete="off" /></label></div></fieldset></>}</section>
          <p className="payment-review">{t.review}</p><p className="payment-consent">{t.consent}</p><p className="campaign-disclaimer">{t.demo}</p>
        </div>
        <div className="campaign-submit"><button className="wf-button wf-dark" onClick={() => setConfirmed(true)}>{button}</button></div>
      </>}
    </main>
  </div>
}
