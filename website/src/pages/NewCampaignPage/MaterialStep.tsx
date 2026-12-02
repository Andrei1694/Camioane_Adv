import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n/context'
import { estimateDraft } from './calculator'
import { materialCopy } from './materialCopy'
import './MaterialStep.css'
import ConfirmationStep from './ConfirmationStep'

import type { CampaignDraft } from './campaign'
export type { CampaignDraft } from './campaign'
interface SelectedVideo { file: File, url: string, seconds: number }

export default function MaterialStep({ draft, onBack, accountEmail }: { draft: CampaignDraft, onBack: () => void, accountEmail: string }) {
  const { language } = useLanguage()
  const t = materialCopy[language]
  const [selected, setSelected] = useState<SelectedVideo | null>(null)
  const [progress, setProgress] = useState<{ loaded: number, total: number } | null>(null)
  const [error, setError] = useState<'invalid' | 'failed' | 'metadataFailed' | 'readFailed' | 'timeout' | null>(null)
  const [guide, setGuide] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [campaignName, setCampaignName] = useState('')
  const [previewError, setPreviewError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const job = useRef(0)
  const metadataCleanup = useRef<(() => void) | null>(null)
  const currentUrl = useRef<string | null>(null)
  const estimate = estimateDraft(draft, selected?.seconds ?? 10)
  const locale = language === 'ro' ? 'ro-RO' : 'en-GB'
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const start = new Date(draft.start)
  const end = new Date(start)
  end.setDate(end.getDate() + estimate.days - 1)
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })

  useEffect(() => {
    heading.current?.focus()
    document.title = (confirmed ? t.next : t.title) + ' · BUCUREȘTI / ADS'
  }, [confirmed, t])
  useEffect(() => () => {
    job.current++
    metadataCleanup.current?.()
    if (currentUrl.current) URL.revokeObjectURL(currentUrl.current)
  }, [])
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin === location.origin && event.source === frame.current?.contentWindow && event.data?.type === 'camioane-preview-error') setPreviewError(true)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])

  function cancel() {
    job.current++
    metadataCleanup.current?.()
    setProgress(null)
    if (!selected && currentUrl.current) { URL.revokeObjectURL(currentUrl.current); currentUrl.current = null }
  }
  function replace() {
    cancel()
    setSelected(null)
    if (currentUrl.current) { URL.revokeObjectURL(currentUrl.current); currentUrl.current = null }
    setError(null)
    setPreviewError(false)
    if (input.current) input.current.value = ''
  }
  function sendPreview() {
    if (selected) frame.current?.contentWindow?.postMessage({ type: 'camioane-preview-file', file: selected.file, language }, location.origin)
  }
  useEffect(() => {
    if (selected) frame.current?.contentWindow?.postMessage({ type: 'camioane-preview-file', file: selected.file, language }, location.origin)
  }, [selected, language])

  async function choose(file?: File) {
    if (!file) return
    replace()
    if (!file.size || file.size > 100 * 1024 * 1024 || !/\.mp4$/i.test(file.name)) { setError('invalid'); return }
    const id = ++job.current
    setProgress({ loaded: 0, total: file.size })
    try {
      const chunk = 1024 * 1024
      for (let offset = 0; offset < file.size; offset += chunk) {
        await file.slice(offset, offset + chunk).arrayBuffer()
        if (job.current !== id) return
        setProgress({ loaded: Math.min(offset + chunk, file.size), total: file.size })
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
      const url = URL.createObjectURL(file)
      currentUrl.current = url
      const duration = await new Promise<number>((resolve, reject) => {
        const video = document.createElement('video')
        video.muted = true
        video.playsInline = true
        const timer = setTimeout(() => finish(undefined, 'timeout'), 30000)
        function finish(value?: number, reason = 'metadataFailed') {
          clearTimeout(timer)
          video.onloadedmetadata = null
          video.onerror = null
          video.removeAttribute('src')
          video.load()
          metadataCleanup.current = null
          if (value === undefined) reject(new Error(reason))
          else resolve(value)
        }
        metadataCleanup.current = () => finish(undefined)
        video.preload = 'metadata'
        video.onloadedmetadata = () => finish(video.duration)
        video.onerror = () => finish(undefined)
        video.src = url
        video.load()
      })
      if (job.current !== id) return
      if (!Number.isFinite(duration) || duration <= 0) throw new Error('metadataFailed')
      await new Promise((resolve) => setTimeout(resolve, 250))
      if (job.current !== id) return
      setSelected({ file, url, seconds: Math.ceil(duration) })
      setProgress(null)
    } catch (cause) {
      if (job.current !== id) return
      const message = cause instanceof Error ? cause.message : ''
      setError(message === 'timeout' ? 'timeout' : message === 'metadataFailed' ? 'metadataFailed' : 'readFailed')
      setProgress(null)
      if (currentUrl.current) { URL.revokeObjectURL(currentUrl.current); currentUrl.current = null }
    }
  }

  if (confirmed && selected) return <ConfirmationStep accountEmail={accountEmail} draft={draft} seconds={selected.seconds} name={campaignName} onNameChange={setCampaignName} onBack={() => setConfirmed(false)} />

  return <div className="wf-page campaign-page account-step material-step">
    <div className="campaign-header"><button className="account-step-back" onClick={confirmed ? () => setConfirmed(false) : onBack}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main"><h1 tabIndex={-1} ref={heading}>{confirmed ? t.next : t.title}</h1><p className="campaign-subtitle">{t.subtitle}</p>
      {confirmed ? <section className="campaign-next"><p>{t.pending}</p><button className="wf-button" onClick={() => setConfirmed(false)}>{t.back}</button></section> : <>
        <div className="account-step-panel material-panel">
          <input ref={input} type="file" accept="video/mp4,.mp4" hidden onChange={(event) => { void choose(event.target.files?.[0]) }} />
          {!selected && !progress && <><button className="wf-button" onClick={() => setGuide(!guide)} aria-expanded={guide}>{t.guide}</button>{guide && <p role="status">{t.guidePending}</p>}<section className="material-card"><h2>{t.one}</h2><p>{t.description}</p><button className="wf-button wf-dark" onClick={() => input.current?.click()}>{t.choose}</button></section></>}
          {progress && <section className={'material-card material-progress' + (progress.loaded === progress.total ? ' is-finishing' : '')} aria-live="polite"><h2>{t.reading}</h2><progress max={progress.total} value={progress.loaded} /><p>{Math.floor(progress.loaded / progress.total * 100)}% · {(progress.loaded / 1048576).toFixed(1)} / {(progress.total / 1048576).toFixed(1)} MB</p><button className="wf-button" onClick={cancel}>{t.cancel}</button></section>}
          {selected && <><section className="material-preview"><p className="campaign-subtitle">{t.preview}</p><h2>{t.context}</h2><iframe ref={frame} src="/truck-preview/index.html" title={t.preview} onLoad={sendPreview} onError={() => setPreviewError(true)} allow="autoplay" /><p>{t.rotate}</p>{previewError && <p role="status">{t.previewFailed}</p>}<p className="material-filename">{selected.file.name}</p></section>
          <section className="material-card"><h2>{t.final}: {selected.seconds} {t.seconds}</h2><p>{t.recalculated}</p><dl className="material-summary"><div><dt>{t.cost}</dt><dd>{number.format(estimate.unitPrice)} lei</dd></div><div><dt>{t.total}</dt><dd>{estimate.total} {t.finalPlays}</dd></div><div><dt>{t.budget}</dt><dd>{number.format(draft.budget)} lei</dd></div><div><dt>{t.end}</dt><dd>{dateFormat.format(start)} – {dateFormat.format(end)}</dd></div></dl></section><button className="wf-button" onClick={replace}>{t.replace}</button><p className="campaign-disclaimer">{t.demo}</p></>}
          {error && <p role="alert" className="account-step-error">{t[error]}</p>}<p className="campaign-disclaimer">{t.local}</p>
        </div>
        {selected && <div className="campaign-submit"><button className="wf-button wf-dark" onClick={() => setConfirmed(true)}>{t.confirm}</button></div>}
      </>}
    </main>
  </div>
}
