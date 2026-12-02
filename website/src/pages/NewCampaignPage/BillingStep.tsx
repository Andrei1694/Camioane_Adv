import type { SubmissionContext } from '../../lib/submissions'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../../lib/api'
import { useSession } from '../../auth/session'
import { billingProfilesKey } from '../../lib/billing'
import type { BillingProfiles } from '../../lib/billing'
import { productText } from './campaign'
import type { CampaignProduct } from './campaign'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLanguage } from '../../i18n/context'
import { billingCopy } from './billingCopy'
import { validateBilling } from './billing'
import type { BillingDraft, BillingErrors, BillingFields, CustomerType } from './billing'
import './BillingStep.css'
import { useCampaignFlow } from './campaignFlowState'

export default function BillingStep({ draft, onChange, onBack, product }: { draft: BillingDraft, onChange: (draft: BillingDraft) => void, onBack: () => void, budget: number, product: CampaignProduct, submission: SubmissionContext }) {
  const { language } = useLanguage()
  const { complete, setState } = useCampaignFlow()
  const t = billingCopy[language]
  const revision = useSession((state) => state.revision)
  const queryClient = useQueryClient()
  const account = useQuery({ queryKey: ['campaign-account', revision], queryFn: ({ signal }) => api.me(signal), retry: false })
  const userId = account.data?.id ?? ''
  const profiles = useQuery({ queryKey: billingProfilesKey(revision, userId), queryFn: ({ signal }) => api.billingProfiles(userId, signal), enabled: Boolean(userId), retry: false, gcTime: 0 })
  const [conflict, setConflict] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const save = useMutation({
    mutationFn: ({ type, fields }: { type: CustomerType, fields: BillingFields }) => api.saveBillingProfile(userId, type, fields),
    onSuccess: (saved, { type }) => {
      queryClient.setQueryData<BillingProfiles>(billingProfilesKey(revision, userId), (previous) => [...(previous ?? []).filter((profile) => profile.id !== saved.id), saved])
      onChange({ ...draft, [type]: saved })
      complete(5)
    },
    onError: (cause) => { setSaveError(true); setConflict(cause instanceof ApiError && cause.status === 409) },
    onSettled: () => setState((previous) => ({ ...previous, busy: false })),
  })
  const [errors, setErrors] = useState<BillingErrors>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const fields = draft.type ? draft[draft.type] : null
  const title = draft.type === 'individual' ? t.individual : draft.type === 'company' ? t.company : t.title

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    document.title = title + ' · BUCUREȘTI / ADS'
  }, [title])

  function selectType(type: CustomerType, fresh = false) {
    setErrors({})
    const local = fresh ? { name: '', address: '', cui: '', phone: '', email: account.data?.email ?? '' } : draft[type]
    onChange({ ...draft, type, [type]: local })
    setSaveError(false)
    setConflict(false)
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
    if (save.isPending || !userId) return
    setSaveError(false)
    setConflict(false)
    setState((previous) => ({ ...previous, busy: true }))
    save.mutate({ type: draft.type, fields })
  }
  function field(key: keyof BillingFields, label: string, placeholder: string, autoComplete: string, maxLength: number, type = 'text') {
    return <label className="campaign-field">{label}<input name={key} type={type} autoComplete={autoComplete} inputMode={key === 'phone' ? 'tel' : undefined} required maxLength={maxLength} value={fields?.[key] ?? ''} placeholder={placeholder} onChange={(event) => update(key, event.target.value)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `billing-${key}-error` : undefined} />{errors[key] && <span id={`billing-${key}-error`} className="billing-field-error" role="alert">{t[errors[key]]}</span>}</label>
  }
  function back() { onBack() }

  if (account.isError || profiles.isError || account.isPending || profiles.isPending) return <div className="wf-page campaign-page account-step"><div className="campaign-header"><button className="account-step-back" onClick={onBack}>‹ {t.back}</button></div><main id="main" className="campaign-main"><h1>{t.title}</h1>{account.isError || profiles.isError ? <><p role="alert">{t.loadError}</p><button className="wf-button" onClick={() => { if (userId) void profiles.refetch(); else void account.refetch() }}>{t.retry}</button></> : <p role="status">{t.loading}</p>}</main></div>


  return <div className="wf-page campaign-page account-step billing-step">
    <div className="campaign-header"><button className="account-step-back" disabled={save.isPending} onClick={back}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <p className="campaign-subtitle">{draft.type ? productText(t.detailSubtitle, product) : t.subtitle}</p>
      {!draft.type ? <>
        <div className="account-step-panel billing-panel"><aside className="campaign-notice"><h2>{t.question}</h2><p>{t.explanation}</p></aside><div className="billing-type-choices">{profiles.data?.map((profile) => <button className="wf-button" key={profile.id} onClick={() => { onChange({ ...draft, type: profile.type, [profile.type]: { ...profile } }); setErrors({}); setSaveError(false); setConflict(false) }}>{t.useSaved}: {t[profile.type]} · {profile.name} · {profile.address}</button>)}<button className="wf-button" onClick={() => selectType('individual', true)}><span aria-hidden="true">○</span> {t.addNew}: {t.individual}</button><button className="wf-button" onClick={() => selectType('company', true)}><span aria-hidden="true">○</span> {t.addNew}: {t.company}</button></div></div>
        <div className="campaign-submit"><button className="wf-button wf-dark" onClick={onBack}>{t.checkoutBack}</button></div>
      </> : <form ref={form} onSubmit={submit} noValidate aria-busy={save.isPending}>
        <fieldset disabled={save.isPending} className="account-step-panel billing-panel billing-fields">
          <button type="button" className="wf-button" onClick={() => selectType(draft.type === 'individual' ? 'company' : 'individual')}>{draft.type === 'individual' ? t.changeToCompany : t.changeToIndividual}</button>
          {field('name', draft.type === 'individual' ? t.name : t.companyName, draft.type === 'individual' ? t.namePlaceholder : t.companyPlaceholder, draft.type === 'individual' ? 'name' : 'organization', 200)}
          {draft.type === 'company' && <>{field('cui', t.cui, t.cuiPlaceholder, 'off', 20)}<p className="billing-help">{t.lookup}</p></>}
          {field('address', t.address, t.addressPlaceholder, 'street-address', 500)}
          {field('email', t.email, t.emailPlaceholder, 'email', 254, 'email')}
          {draft.type === 'individual' && field('phone', t.phone, t.phonePlaceholder, 'tel', 30, 'tel')}
          <p className="billing-help">{t.future}</p>{fields?.id && <button type="button" className="wf-button" onClick={() => { if (!draft.type || !fields) return; onChange({ ...draft, [draft.type]: { ...fields, id: undefined, version: undefined } }) }}>{t.saveAsNew}</button>}{saveError && <p className="account-step-error" role="alert">{conflict ? t.conflict : t.saveError}</p>}
        {conflict && fields?.id && <button type="button" className="wf-button" onClick={async () => { const result = await profiles.refetch(); const saved = result.data?.find((profile) => profile.id === fields.id); if (saved) { onChange({ ...draft, type: saved.type, [saved.type]: { ...saved } }); setConflict(false); setSaveError(false) } }}>{t.reload}</button>}
        </fieldset>
        <div className="campaign-submit"><button type="submit" disabled={save.isPending} className="wf-button wf-dark">{save.isPending ? t.saving : t.save}</button></div>
      </form>}
    </main>
  </div>
}
