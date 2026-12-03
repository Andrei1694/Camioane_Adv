import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { api, errorMessage } from '../../lib/api'
import { billingProfilesKey } from '../../lib/billing'
import type { BillingFields, BillingProfile, CustomerType } from '../../lib/billing'
import { useSession } from '../../auth/session'
import type { User } from '../../lib/user'
import { validateBilling } from '../NewCampaignPage/billing'
import { useAccountText } from './accountText'

export function BillingProfiles({ user }: { user: User }) {
  const { text } = useAccountText()
  const revision = useSession((state) => state.revision)
  const cache = useQueryClient()
  const key = billingProfilesKey(revision, user.id)
  const profiles = useQuery({ queryKey: key, queryFn: ({ signal }) => api.billingProfiles(user.id, signal), gcTime: 0 })
  const [type, setType] = useState<CustomerType | null>(null)
  const [draft, setDraft] = useState<{ type: CustomerType, fields: BillingFields } | null>(null)
  const [removing, setRemoving] = useState<BillingProfile | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const save = useMutation({ mutationFn: (value: { type: CustomerType, fields: BillingFields }) => api.saveBillingProfile(user.id, value.type, value.fields),
    onSuccess: async () => { setDraft(null); setMessage(text('Datele au fost salvate.', 'Billing details saved.')); await cache.invalidateQueries({ queryKey: key }) }, onError: (cause) => setError(errorMessage(cause)) })
  const remove = useMutation({ mutationFn: (profile: BillingProfile) => api.removeBillingProfile(user.id, profile.id, profile.version),
    onSuccess: async () => { setRemoving(null); setMessage(text('Adresa de facturare a fost ștearsă.', 'Billing profile deleted.')); await cache.invalidateQueries({ queryKey: key }) }, onError: (cause) => setError(errorMessage(cause)) })
  const busy = save.isPending || remove.isPending
  function add() {
    setError(''); setMessage(''); setDraft({ type: type ?? 'individual', fields: { name: '', address: '', email: user.email, phone: '', cui: '' } })
  }
  function update(field: keyof BillingFields, value: string) { if (draft) setDraft({ ...draft, fields: { ...draft.fields, [field]: value } }) }
  function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('')
    if (!draft || busy) return
    if (Object.keys(validateBilling(draft.fields, draft.type)).length) { setError(text('Verifică toate câmpurile. Completează un e-mail valid, CUI-ul firmei sau numărul de telefon al persoanei fizice.', 'Check every field. Enter a valid email and company CUI or individual phone number.')); return }
    save.mutate(draft)
  }
  function field(name: 'name' | 'address' | 'email' | 'phone' | 'cui', label: string, placeholder: string, inputType = 'text') {
    return <label className="ma-field">{label}<input required name={name} type={inputType} value={draft?.fields[name] ?? ''} maxLength={name === 'address' ? 500 : name === 'email' ? 254 : name === 'name' ? 200 : 20} placeholder={placeholder} autoComplete={name === 'name' ? (draft?.type === 'company' ? 'organization' : 'name') : name === 'address' ? 'street-address' : name === 'phone' ? 'tel' : name === 'email' ? 'email' : 'off'} onChange={(event) => update(name, event.target.value)} /></label>
  }
  return <div className="ma-stack">
    <div className="ma-stack" role="group" aria-label={text('Tip client', 'Customer type')}>{(['individual', 'company'] as const).map((value) => <button key={value} className={'ma-button ' + (type === value ? 'is-selected' : '')} aria-pressed={type === value} disabled={busy || Boolean(draft)} onClick={() => setType(type === value ? null : value)}>{value === 'individual' ? text('Persoană fizică', 'Individual') : text('Persoană juridică', 'Company')}</button>)}</div>
    {profiles.isPending ? <p role="status">{text('Se încarcă…', 'Loading…')}</p> : profiles.isError ? <><p role="alert">{errorMessage(profiles.error)}</p><button className="ma-button" onClick={() => void profiles.refetch()}>{text('Reîncearcă', 'Retry')}</button></> : <>
      {profiles.data.filter((profile) => !type || profile.type === type).map((profile) => <article className="ma-card ma-billing-card" key={profile.id}>
        <button className="ma-trash" aria-label={text('Șterge adresa de facturare: ', 'Delete billing profile: ') + profile.name} disabled={busy} onClick={() => { setRemoving(profile); setError(''); setMessage('') }}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" /></svg></button>
        <h2>{profile.name}</h2><p>{profile.type === 'company' ? 'CUI ' + profile.cui : text('Persoană fizică', 'Individual')} · {profile.address}</p><p>{profile.email}{profile.phone ? ' · ' + profile.phone : ''}</p>
        <button className="ma-text-button" disabled={busy} onClick={() => { setDraft({ type: profile.type, fields: { ...profile } }); setError(''); setMessage('') }}>{text('Modifică datele', 'Edit details')}</button>
      </article>)}
      {!profiles.data.some((profile) => !type || profile.type === type) && <p className="ma-empty">{text('Nu există date salvate pentru selecția aleasă.', 'No saved details for this selection.')}</p>}
    </>}
    {removing && <section className="ma-card" role="alert"><h2>{text('Ștergi această adresă?', 'Delete this billing profile?')}</h2><p>{removing.name} · {removing.address}</p><p>{text('Datele din campaniile existente rămân păstrate.', 'Billing details in existing campaigns are preserved.')}</p><div className="ma-stack"><button className="ma-button ma-danger" disabled={busy} onClick={() => remove.mutate(removing)}>{text('Confirmă ștergerea', 'Confirm deletion')}</button><button className="ma-button" disabled={busy} onClick={() => setRemoving(null)}>{text('Anulează', 'Cancel')}</button></div></section>}
    {!draft ? <button className="ma-button" disabled={busy || profiles.isPending || profiles.isError} onClick={add}>+ {text('Adaugă date noi', 'Add new details')}</button> : <form onSubmit={submit} className="ma-card ma-stack" noValidate>
      <h2>{draft.fields.id ? text('Modifică datele', 'Edit details') : text('Date noi de facturare', 'New billing details')}</h2>
      <fieldset disabled={busy} className="ma-stack ma-fieldset"><label className="ma-field">{text('Tip client', 'Customer type')}<select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as CustomerType })}><option value="individual">{text('Persoană fizică', 'Individual')}</option><option value="company">{text('Persoană juridică', 'Company')}</option></select></label>
        {field('name', draft.type === 'individual' ? text('Nume și prenume', 'Full name') : text('Denumirea firmei', 'Company name'), draft.type === 'individual' ? 'Alex Exemplu' : 'Exemplu SRL')}
        {draft.type === 'company' && field('cui', 'CUI', 'RO12345678')}
        {field('address', text('Adresă de facturare', 'Billing address'), text('Strada Exemplu 10, București', '10 Example Street, Bucharest'))}
        {field('email', text('E-mail pentru documente', 'Document email'), user.email, 'email')}
        {draft.type === 'individual' && field('phone', text('Telefon', 'Phone'), '07xx xxx xxx', 'tel')}
        {draft.type === 'company' && <p className="ma-muted">{text('Completează datele manual. Verificarea online a CUI-ului nu este încă disponibilă.', 'Enter details manually. Online CUI lookup is not available yet.')}</p>}
        <button className="ma-button ma-primary" type="submit">{save.isPending ? text('Se salvează…', 'Saving…') : text('Salvează datele', 'Save details')}</button><button className="ma-button" type="button" onClick={() => setDraft(null)}>{text('Anulează', 'Cancel')}</button>
      </fieldset>
    </form>}
    {error && <p className="ma-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    <Link className="ma-button ma-primary" to="/account" search={{ section: 'billing' }}>{text('Înapoi în cont', 'Back to account')}</Link>
  </div>
}

export function PaymentMethods() {
  const { text } = useAccountText()
  const [notice, setNotice] = useState(false)
  return <div className="ma-stack"><section className="ma-notice"><h2>{text('Niciun card salvat', 'No saved cards')}</h2><p>{text('Integrarea Stripe pentru carduri salvate urmează să fie disponibilă.', 'Stripe saved-card integration is not available yet.')}</p></section><section className="ma-notice"><h2>{text('Tu confirmi fiecare plată', 'You confirm every payment')}</h2><p>{text('Salvarea cardului este opțională. O campanie nouă are propriul checkout.', 'Saving a card is optional. Every new campaign has its own checkout.')}</p></section><button className="ma-button" onClick={() => setNotice(true)}>{text('Adaugă un card', 'Add a card')}</button>{notice && <p role="status">{text('Adăugarea cardurilor nu este încă activă. Nu colectăm date de card în această machetă.', 'Adding cards is not enabled yet. This wireframe does not collect card details.')}</p>}<Link className="ma-button ma-primary" to="/account" search={{ section: 'billing' }}>{text('Înapoi', 'Back')}</Link></div>
}
