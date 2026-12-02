import { productText } from './campaign'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '../../i18n/context'
import { getEmailError, getPasswordError } from '../../lib/user'
import { api, ApiError } from '../../lib/api'
import { signIn, useSession } from '../../auth/session'
import ProviderIcon from './ProviderIcon'
import { accountStepCopy } from './accountStepCopy'
import './AccountStep.css'
import { useCampaignFlow } from './campaignFlowState'
import type { CampaignDraft } from './MaterialStep'

type Mode = 'choice' | 'login' | 'register'

export default function AccountStep({ onBack, draft }: { onBack: () => void, draft: CampaignDraft }) {
  const { language } = useLanguage()
  const t = accountStepCopy[language]
  const session = useSession((state) => state.session)
  const revision = useSession((state) => state.revision)
  const [mode, setMode] = useState<Mode>('choice')
  const { state, setState } = useCampaignFlow()
  const email = state.email
  function setEmail(email: string) { setState((previous) => ({ ...previous, email })) }
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>('')
  const [notice, setNotice] = useState(false)
  const [pending, setPending] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const request = useRef<AbortController | null>(null)
  const needsPassword = mode !== 'choice'
  const account = useQuery({
    queryKey: ['campaign-account', revision],
    queryFn: ({ signal }) => api.me(signal),
    enabled: session !== null,
    retry: false,
    gcTime: 0,
    staleTime: 0,
  })

  useEffect(() => {
    if (!session) { heading.current?.focus({ preventScroll: true }); document.title = t.titles[mode] + ' · BUCUREȘTI / ADS' }
  }, [mode, t, session])
  useEffect(() => () => request.current?.abort(), [])

  function changeMode(value: Mode) {
    if (pending) return
    setMode(value)
    setPassword('')
    setError('')
    setNotice(false)
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (getEmailError(email.trim())) { setError(t.emailError); return }
    if (needsPassword && getPasswordError(password)) { setError(t.passwordError); return }
    if (mode === 'choice') { changeMode('register'); return }
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setState((previous) => ({ ...previous, busy: true }))
    setError('')
    try {
      const credentials = { email: email.trim(), password }
      const result = mode === 'login' ? await api.login(credentials, controller.signal) : await api.register(credentials, controller.signal)
      if (controller.signal.aborted) return
      setPassword('')
      signIn(result.accessToken, result.expiresIn)
    } catch (cause) {
      if (controller.signal.aborted) return
      setError(cause instanceof ApiError && cause.status === 401 ? t.invalidCredentials
        : cause instanceof ApiError && cause.status === 409 && cause.message === 'Email is already registered' ? t.emailExists
        : cause instanceof ApiError && cause.status === 429 ? t.rateLimit : t.serverError)
    } finally {
      if (!controller.signal.aborted) { setPending(false); setState((previous) => ({ ...previous, busy: false })) }
    }
  }

  if (session) {
    if (account.isSuccess && account.isFetchedAfterMount) return <p role="status">{t.checking}</p>
    return <div className="wf-page campaign-page account-step"><div className="campaign-header"><button className="account-step-back" onClick={onBack}>‹ {t.back}</button></div><main id="main" className="campaign-main"><h1>{t.checking}</h1>{account.isError ? <><p role="alert">{t.serverError}</p><button className="wf-button" disabled={account.isFetching} onClick={() => void account.refetch()}>{t.retry}</button></> : <p role="status">{t.checking}</p>}</main></div>
  }

  const button = pending ? t.working : mode === 'choice' ? t.continue : mode === 'login' ? t.login : t.register
  return <div className="wf-page campaign-page account-step">
    <div className="campaign-header"><button type="button" className="account-step-back" disabled={pending} onClick={mode === 'choice' ? onBack : () => changeMode('choice')}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{t.titles[mode]}</h1>
      <p className="campaign-subtitle">{productText(t.subtitle, draft.product)}</p>
      <form onSubmit={submit} noValidate aria-busy={pending}>
        <fieldset className="account-step-panel account-step-fields" disabled={pending}>
          <button type="button" className="wf-button account-provider" onClick={() => setNotice(true)}><ProviderIcon provider="google" />{t.google}</button>
          <button type="button" className="wf-button account-provider" onClick={() => setNotice(true)}><ProviderIcon provider="apple" />{t.apple}</button>
          <div className="account-step-divider"><span>{t.divider}</span></div>
          <label className="campaign-field">{t.email}<input type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => { setEmail(event.target.value); setError('') }} aria-describedby={error ? 'account-step-error' : undefined} /></label>
          {needsPassword && <label className="campaign-field">{t.password}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} aria-describedby={error ? 'account-step-error' : undefined} /></label>}
          {mode === 'choice' && <><button type="button" className="wf-button" onClick={() => changeMode('login')}>{t.existing}</button><aside className="campaign-notice"><h2>{t.keepTitle}</h2><p>{t.keepText}</p></aside></>}
          {mode === 'login' && <><button type="button" className="wf-button" onClick={() => setNotice(true)}>{t.forgot}</button><button type="button" className="wf-button" onClick={() => changeMode('register')}>{t.create}</button></>}
          {mode === 'register' && <><p className="account-step-consent">{t.consentStart}<a href="/terms" target="_blank" rel="noreferrer">{t.terms}</a>{t.and}<a href="/privacy" target="_blank" rel="noreferrer">{t.privacy}</a>.</p><button type="button" className="wf-button" onClick={() => changeMode('login')}>{t.signIn}</button></>}
          {error && <p id="account-step-error" className="account-step-error" role="alert">{error}</p>}
          <p role="status" className="account-step-status">{notice ? t.unavailable : ''}</p>
        </fieldset>
        <div className="campaign-submit"><button type="submit" disabled={pending} className="wf-button wf-dark">{button}</button></div>
      </form>
    </main>
  </div>
}
