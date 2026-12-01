import { productText } from './campaign'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n/context'
import { getEmailError, getPasswordError } from '../../lib/user'
import ProviderIcon from './ProviderIcon'
import { accountStepCopy } from './accountStepCopy'
import './AccountStep.css'
import MaterialStep from './MaterialStep'
import type { CampaignDraft } from './MaterialStep'

type Mode = 'choice' | 'login' | 'register' | 'verify' | 'material'

export default function AccountStep({ onBack, draft }: { onBack: () => void, draft: CampaignDraft }) {
  const { language } = useLanguage()
  const t = accountStepCopy[language]
  const [mode, setMode] = useState<Mode>('choice')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<'emailError' | 'passwordError' | null>(null)
  const [notice, setNotice] = useState<'unavailable' | 'resent' | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const needsPassword = mode === 'login' || mode === 'register'

  useEffect(() => {
    heading.current?.focus()
    document.title = t.titles[mode] + ' · BUCUREȘTI / ADS'
  }, [mode, t])

  function changeMode(value: Mode) {
    setMode(value)
    setPassword('')
    setError(null)
    setNotice(null)
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (getEmailError(email.trim())) { setError('emailError'); return }
    if (needsPassword && getPasswordError(password)) { setError('passwordError'); return }
    if (mode === 'choice') changeMode('register')
    else if (mode === 'register') changeMode('verify')
    else if (mode === 'login') changeMode('material')
    else if (mode === 'verify') changeMode('material')
  }

  function goBack() {
    if (mode === 'choice') onBack()
    else if (mode === 'material') changeMode('choice')
    else changeMode('choice')
  }

  if (mode === 'material') return <MaterialStep accountEmail={email.trim()} draft={draft} onBack={() => changeMode('choice')} />

  const button = mode === 'choice' ? t.continue : mode === 'login' ? t.login : mode === 'register' ? t.register : t.confirmed
  return <div className="wf-page campaign-page account-step">
    <div className="campaign-header"><button type="button" className="account-step-back" onClick={goBack}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{t.titles[mode]}</h1>
      <p className="campaign-subtitle">{mode === 'verify' ? t.verifySubtitle : productText(t.subtitle, draft.product)}</p>
      <form onSubmit={submit} noValidate>
        <div className="account-step-panel">
          {mode === 'verify' ? <>
            <section className="account-step-inbox"><h2>{t.inbox}</h2><p>{t.sent} <strong>{email.trim()}</strong>.</p><p className="account-step-demo">{t.simulatedMail}</p></section>
            <button type="button" className="wf-button" onClick={() => setNotice('resent')}>{t.resend}</button>
            <button type="button" className="wf-button" onClick={() => changeMode('register')}>{t.correct}</button>
            <aside className="campaign-notice"><h2>{t.safeTitle}</h2><p>{t.safeText}</p></aside>
          </> : <>
            <button type="button" className="wf-button account-provider" onClick={() => setNotice('unavailable')}><ProviderIcon provider="google" />{t.google}</button>
            <button type="button" className="wf-button account-provider" onClick={() => setNotice('unavailable')}><ProviderIcon provider="apple" />{t.apple}</button>
            <div className="account-step-divider"><span>{t.divider}</span></div>
            <label className="campaign-field">{t.email}<input type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => { setEmail(event.target.value); setError(null) }} aria-invalid={error === 'emailError'} aria-describedby={error === 'emailError' ? 'account-step-error' : undefined} /></label>
            {needsPassword && <label className="campaign-field">{t.password}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={(event) => { setPassword(event.target.value); setError(null) }} aria-invalid={error === 'passwordError'} aria-describedby={error === 'passwordError' ? 'account-step-error' : undefined} /></label>}
            {mode === 'choice' && <><button type="button" className="wf-button" onClick={() => changeMode('login')}>{t.existing}</button><aside className="campaign-notice"><h2>{t.keepTitle}</h2><p>{t.keepText}</p></aside></>}
            {mode === 'login' && <><button type="button" className="wf-button" onClick={() => setNotice('unavailable')}>{t.forgot}</button><button type="button" className="wf-button" onClick={() => changeMode('register')}>{t.create}</button></>}
            {mode === 'register' && <><p className="account-step-consent">{t.consentStart}<a href="/terms" target="_blank" rel="noreferrer">{t.terms}</a>{t.and}<a href="/privacy" target="_blank" rel="noreferrer">{t.privacy}</a>.</p><button type="button" className="wf-button" onClick={() => changeMode('login')}>{t.signIn}</button></>}
          </>}
          {error && <p id="account-step-error" className="account-step-error" role="alert">{t[error]}</p>}
          <p role="status" className="account-step-status">{notice ? t[notice] : ''}</p>
          <p className="account-step-demo">{t.mock}</p>
        </div>
        <div className="campaign-submit"><button type="submit" className="wf-button wf-dark">{button}</button></div>
      </form>
    </main>
  </div>
}
