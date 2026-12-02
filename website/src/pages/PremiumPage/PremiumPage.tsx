import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { useLanguage } from '../../i18n/context'
import { getEmailError } from '../../lib/user'
import { premiumCopy } from './copy'
import '../NewCampaignPage/NewCampaignPage.css'
import '../NewCampaignPage/AccountStep.css'
import './PremiumPage.css'

type Fields = { name: string, area: string, schedule: string, needs: string, phone: string, email: string }
type Errors = Partial<Record<keyof Fields, 'required' | 'invalidEmail' | 'invalidPhone'>>

export default function PremiumPage() {
  const { language } = useLanguage()
  const t = premiumCopy[language]
  const [values, setValues] = useState<Fields>({ name: '', area: '', schedule: '', needs: '', phone: '', email: '' })
  const [mode, setMode] = useState('moving')
  const [errors, setErrors] = useState<Errors>({})
  const [completed, setCompleted] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    document.title = 'Premium · BUCUREȘTI / ADS'
    heading.current?.focus()
  }, [completed])

  function update(key: keyof Fields, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined }))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result: Errors = {}
    for (const key of ['name', 'area', 'schedule', 'needs'] as const) if (!values[key].trim()) result[key] = 'required'
    if (getEmailError(values.email.trim())) result.email = 'invalidEmail'
    if (!/^\+?\d{7,15}$/.test(values.phone.replace(/[\s()-]/g, ''))) result.phone = 'invalidPhone'
    setErrors(result)
    if (Object.keys(result).length) {
      form.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${Object.keys(result)[0]}"]`)?.focus()
      return
    }
    setCompleted(true)
  }
  function field(key: keyof Fields, label: string, placeholder: string, maxLength: number, type = 'text', autoComplete = 'off') {
    const attributes = { name: key, required: true, maxLength, value: values[key], placeholder, autoComplete, 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `premium-${key}-error` : undefined }
    return <label className="campaign-field">{label}{key === 'needs' ? <textarea {...attributes} rows={3} onChange={(event) => update(key, event.target.value)} /> : <input {...attributes} type={type} onChange={(event) => update(key, event.target.value)} />}{errors[key] && <span className="premium-field-error" id={`premium-${key}-error`} role="alert">{t[errors[key]]}</span>}</label>
  }

  return <div className="wf-page campaign-page account-step premium-page">
    <div className="campaign-header"><Link to="/" hash="packages">‹ {t.back}</Link></div>
    <main id="main" className="campaign-main">
      <h1 ref={heading} tabIndex={-1}>{t.title}</h1><p className="campaign-subtitle">{t.subtitle}</p>
      {completed ? <section className="campaign-next"><p role="status">{t.completed}</p><button className="wf-button" onClick={() => setCompleted(false)}>{t.edit}</button></section> : <form ref={form} onSubmit={submit} noValidate>
        <div className="account-step-panel premium-panel">
          {field('name', t.name, t.namePlaceholder, 200)}
          <fieldset className="premium-mode"><legend className="sr-only">{t.mode}</legend>{(['moving', 'stationary'] as const).map((value) => <label key={value} className={mode === value ? 'is-selected' : ''}><input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} /><span>{t[value]}</span></label>)}</fieldset>
          {field('area', t.area, t.areaPlaceholder, 500)}
          {field('schedule', t.schedule, t.schedulePlaceholder, 200)}
          {field('needs', t.needs, t.needsPlaceholder, 3000)}
          {field('phone', t.phone, t.phonePlaceholder, 30, 'tel', 'tel')}
          {field('email', t.email, t.emailPlaceholder, 254, 'email', 'email')}
          <p className="premium-note">{t.note}</p><p className="campaign-disclaimer">{t.demo}</p>
        </div>
        <div className="campaign-submit"><button type="submit" className="wf-button wf-dark">{t.submit}</button></div>
      </form>}
    </main>
  </div>
}
