import { productText } from './campaign'
import type { CampaignProduct } from './campaign'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLanguage } from '../../i18n/context'
import { billingCopy } from './billingCopy'
import { validateBilling } from './billing'
import type { BillingDraft, BillingErrors, BillingFields, CustomerType } from './billing'
import './BillingStep.css'
import PaymentStep from './PaymentStep'

export default function BillingStep({ draft, onChange, onBack, budget, product }: { draft: BillingDraft, onChange: (draft: BillingDraft) => void, onBack: () => void, budget: number, product: CampaignProduct }) {
  const { language } = useLanguage()
  const t = billingCopy[language]
  const [payment, setPayment] = useState(false)
  const [errors, setErrors] = useState<BillingErrors>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const fields = draft.type ? draft[draft.type] : null
  const title = payment ? t.payment : draft.type === 'individual' ? t.individual : draft.type === 'company' ? t.company : t.title

  useEffect(() => {
    heading.current?.focus()
    document.title = title + ' · BUCUREȘTI / ADS'
  }, [title])

  function selectType(type: CustomerType) {
    setErrors({})
    onChange({ ...draft, type })
  }
  function update(key: keyof BillingFields, value: string) {
    if (!draft.type || !fields) return
    onChange({ ...draft, [draft.type]: { ...fields, [key]: value } })
    setErrors((previous) => ({ ...previous, [key]: undefined }))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft.type || !fields) return
    const result = validateBilling(fields, draft.type)
    setErrors(result)
    if (Object.keys(result).length) {
      const first = Object.keys(result)[0]
      form.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return
    }
    setPayment(true)
  }
  function field(key: keyof BillingFields, label: string, placeholder: string, autoComplete: string, maxLength: number, type = 'text') {
    return <label className="campaign-field">{label}<input name={key} type={type} autoComplete={autoComplete} inputMode={key === 'phone' ? 'tel' : undefined} required maxLength={maxLength} value={fields?.[key] ?? ''} placeholder={placeholder} onChange={(event) => update(key, event.target.value)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `billing-${key}-error` : undefined} />{errors[key] && <span id={`billing-${key}-error`} className="billing-field-error" role="alert">{t[errors[key]]}</span>}</label>
  }
  function back() {
    if (payment) setPayment(false)
    else if (draft.type) { onChange({ ...draft, type: null }); setErrors({}) }
    else onBack()
  }

  if (payment) return <PaymentStep product={product} billing={draft} budget={budget} onEdit={() => setPayment(false)} />

  return <div className="wf-page campaign-page account-step billing-step">
    <div className="campaign-header"><button className="account-step-back" onClick={back}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <p className="campaign-subtitle">{draft.type ? productText(t.detailSubtitle, product) : t.subtitle}</p>
      {payment ? <section className="campaign-next"><p>{t.pending}</p><p className="campaign-disclaimer">{t.demo}</p><button className="wf-button" onClick={() => setPayment(false)}>{t.back}</button></section> : !draft.type ? <>
        <div className="account-step-panel billing-panel"><aside className="campaign-notice"><h2>{t.question}</h2><p>{t.explanation}</p></aside><div className="billing-type-choices"><button className="wf-button" onClick={() => selectType('individual')}><span aria-hidden="true">○</span> {t.individual}</button><button className="wf-button" onClick={() => selectType('company')}><span aria-hidden="true">○</span> {t.company}</button></div></div>
        <div className="campaign-submit"><button className="wf-button wf-dark" onClick={onBack}>{t.checkoutBack}</button></div>
      </> : <form ref={form} onSubmit={submit} noValidate>
        <div className="account-step-panel billing-panel">
          <button type="button" className="wf-button" onClick={() => selectType(draft.type === 'individual' ? 'company' : 'individual')}>{draft.type === 'individual' ? t.changeToCompany : t.changeToIndividual}</button>
          {field('name', draft.type === 'individual' ? t.name : t.companyName, draft.type === 'individual' ? t.namePlaceholder : t.companyPlaceholder, draft.type === 'individual' ? 'name' : 'organization', 200)}
          {draft.type === 'company' && <>{field('cui', t.cui, t.cuiPlaceholder, 'off', 20)}<p className="billing-help">{t.lookup}</p></>}
          {field('address', t.address, t.addressPlaceholder, 'street-address', 500)}
          {field('email', t.email, t.emailPlaceholder, 'email', 254, 'email')}
          {draft.type === 'individual' && field('phone', t.phone, t.phonePlaceholder, 'tel', 30, 'tel')}
          <p className="billing-help">{t.future}</p><p className="campaign-disclaimer">{t.demo}</p>
        </div>
        <div className="campaign-submit"><button type="submit" className="wf-button wf-dark">{t.save}</button></div>
      </form>}
    </main>
  </div>
}
