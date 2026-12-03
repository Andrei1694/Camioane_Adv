import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { api, errorMessage } from '../../lib/api'
import { signOut, useSession } from '../../auth/session'
import type { User } from '../../lib/user'
import type { SavedCampaign } from '../../lib/submissions'
import { useAccountText } from './accountText'

export interface SupportDraft { campaign: string, subject: string, message: string }
export function SupportView({ campaigns, draft, onChange, conversations }: { campaigns: SavedCampaign[], draft: SupportDraft, onChange: (draft: SupportDraft) => void, conversations: boolean }) {
  const { text } = useAccountText()
  const [notice, setNotice] = useState(false)
  function submit(event: FormEvent) { event.preventDefault(); setNotice(true) }
  if (conversations) return <div className="ma-stack"><section className="ma-notice"><h2>{text('Conversațiile tale', 'Your conversations')}</h2><p>{text('Chatul și istoricul solicitărilor nu sunt încă disponibile. Nu există un serviciu de suport conectat la această machetă.', 'Chat and request history are not available yet. No support service is connected to this wireframe.')}</p></section><Link className="ma-button" to="/account" search={{ section: 'support' }}>{text('Înapoi la formular', 'Back to form')}</Link></div>
  return <form className="ma-stack" onSubmit={submit}>
    <label className="ma-field">{text('Campanie asociată', 'Related campaign')}<input list="account-campaign-options" value={draft.campaign} maxLength={250} placeholder={text('Alege o campanie…', 'Choose a campaign…')} onChange={(event) => onChange({ ...draft, campaign: event.target.value })} /><datalist id="account-campaign-options">{campaigns.map((campaign) => <option key={campaign.id} value={campaign.name + ' · ' + campaign.id.slice(0, 8)} />)}</datalist></label>
    <label className="ma-field">{text('Subiect', 'Subject')}<input required maxLength={200} value={draft.subject} onChange={(event) => onChange({ ...draft, subject: event.target.value })} placeholder={text('Întrebare despre difuzare', 'Question about playbacks')} /></label>
    <label className="ma-message"><span>{text('Mesaj', 'Message')}</span><textarea required maxLength={5000} rows={5} value={draft.message} onChange={(event) => onChange({ ...draft, message: event.target.value })} placeholder={text('Scrie aici cu ce te putem ajuta…', 'Tell us how we can help…')} /></label>
    <section className="ma-notice"><h2>{text('Modificări în timpul campaniei', 'Changes during a campaign')}</h2><p>{text('Echipa confirmă orice intervenție. Trimiterea unui mesaj nu oprește campania.', 'The team confirms any intervention. Sending a message does not stop the campaign.')}</p></section>
    <p className="ma-muted">{text('Machetă: trimiterea și chatul nu sunt încă activate. Textul rămâne aici cât timp navighezi în cont; nu este trimis echipei.', 'Wireframe: sending and chat are not enabled yet. Your draft stays while navigating the account; it is not sent to the team.')}</p>
    <button className="ma-button ma-primary" type="submit">{text('Trimite solicitarea', 'Send request')}</button>
    {notice && <p role="status">{text('Solicitarea nu a fost trimisă. Serviciul de suport trebuie conectat înainte de activare.', 'The request was not sent. The support service needs to be connected first.')}</p>}
    <Link className="ma-button" to="/account" search={{ section: 'support', view: 'conversations' }}>{text('Deschide conversațiile', 'Open conversations')}</Link>
  </form>
}

export function SettingsView({ user }: { user: User }) {
  const { text } = useAccountText()
  const revision = useSession((state) => state.revision)
  const cache = useQueryClient()
  const [name, setName] = useState(user.displayName)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const save = useMutation({ mutationFn: api.saveProfile, onSuccess: async (saved) => {
    cache.setQueryData(['account', revision], saved)
    await cache.invalidateQueries({ queryKey: ['campaign-account', revision] })
    setMessage(text('Numele și telefonul au fost salvate.', 'Your name and phone number were saved.'))
  }, onError: (cause) => setError(errorMessage(cause)) })
  function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('')
    let number = phone.replace(/[\s()-]/g, '')
    if (/^07\d{8}$/.test(number)) number = '+4' + number
    if (number && !/^\+[1-9]\d{1,14}$/.test(number)) { setError(text('Introdu un număr de telefon valid, de exemplu +40712345678.', 'Enter a valid phone number, for example +40712345678.')); return }
    if (!save.isPending) save.mutate({ displayName: name.trim(), phone: number || null })
  }
  return <form className="ma-stack" onSubmit={submit}>
    <fieldset className="ma-fieldset ma-stack" disabled={save.isPending}>
      <label className="ma-field">{text('Nume și prenume', 'Full name')}<input autoComplete="name" maxLength={200} value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Exemplu" /></label>
      <label className="ma-field">E-mail<input type="email" autoComplete="email" value={user.email} readOnly /></label>
      <p className="ma-muted">{text('Pentru schimbarea adresei de e-mail, contactează administratorul.', 'Contact the administrator to change your email address.')}</p>
      <label className="ma-field">{text('Telefon', 'Phone')}<input type="tel" autoComplete="tel" maxLength={25} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="07xx xxx xxx" /></label>
      <Link className="ma-button" to="/account" search={{ section: 'billing', view: 'billing-details' }}>{text('Date de facturare · PF / PJ', 'Billing details · Individual / Company')}</Link>
      <section className="ma-card"><h2>{text('Preferințe notificări', 'Notification preferences')}</h2><fieldset disabled className="ma-fieldset ma-stack ma-checks">{[text('Aprobări și corecții', 'Approvals and corrections'), text('Achiziții și plăți', 'Purchases and payments'), text('Schimbarea estimării de finalizare', 'Changes to estimated completion')].map((label) => <label key={label}><input type="checkbox" defaultChecked />{label}</label>)}</fieldset><p className="ma-muted">{text('Configurarea notificărilor va fi disponibilă după conectarea serviciului.', 'Notification settings will be available once the service is connected.')}</p></section>
      <button className="ma-button" type="button" onClick={() => signOut()}>{text('Ieși din cont', 'Sign out')}</button>
      <button className="ma-button ma-primary" type="submit">{save.isPending ? text('Se salvează…', 'Saving…') : text('Salvează modificările', 'Save changes')}</button>
    </fieldset>{error && <p className="ma-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}
  </form>
}
