import { api, ApiError } from '../../lib/api'
import { prepareVideoUpload, videoPickerAccept, VideoSelectionError } from './videoUpload'
import type { VideoSelectionFailure } from './videoUpload'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n/context'
import { estimateDraft } from './calculator'
import { materialCopy } from './materialCopy'
import './MaterialStep.css'
import { useCampaignFlow } from './campaignFlowState'
import type { SelectedVideo } from './campaignFlowState'

import type { CampaignDraft } from './campaign'
export type { CampaignDraft } from './campaign'
type PreviewStatus = 'loading' | 'playing' | 'paused' | 'blocked' | 'unsupported' | 'error'

function pausePolling(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    function aborted() { clearTimeout(timer); reject(new DOMException('Cancelled', 'AbortError')) }
    const timer = setTimeout(() => { signal.removeEventListener('abort', aborted); resolve() }, 1000)
    if (signal.aborted) aborted()
    else signal.addEventListener('abort', aborted, { once: true })
  })
}

export default function MaterialStep({ draft, onBack }: { draft: CampaignDraft, onBack: () => void, accountEmail: string }) {
  const { language } = useLanguage()
  const t = materialCopy[language]
  const { state, setState, complete } = useCampaignFlow()
  const selected = state.video
  function setSelected(video: SelectedVideo | null) { setState((previous) => ({ ...previous, video, completed: previous.completed.filter((step) => ![3, 4, 6].includes(step)) })) }
  const [progress, setProgress] = useState<{ loaded: number, total: number } | null>(null)
  const [optimization, setOptimization] = useState<number | null>(null)
  const [error, setError] = useState<VideoSelectionFailure | 'metadataFailed' | 'readFailed' | 'timeout' | 'optimizationFailed' | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [guide, setGuide] = useState(false)
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>('loading')
  const [previewAttempt, setPreviewAttempt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const upload = useRef<AbortController | null>(null)
  const job = useRef(0)
  const currentUrl = useRef<string | null>(null)
  const estimate = estimateDraft(draft, selected?.seconds ?? 10)
  const locale = language === 'ro' ? 'ro-RO' : 'en-GB'
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const start = new Date(draft.start)
  const end = new Date(start)
  end.setDate(end.getDate() + estimate.days - 1)
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    document.title = t.title + ' · BUCUREȘTI / ADS'
  }, [t])
  useEffect(() => () => {
    job.current++
    upload.current?.abort()
    setState((previous) => previous.busy ? { ...previous, busy: false } : previous)
    if (currentUrl.current) URL.revokeObjectURL(currentUrl.current)
  }, [setState])
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow || !selected) return
      if (event.data?.type === 'camioane-preview-ready') {
        frame.current?.contentWindow?.postMessage({ type: 'camioane-preview-file', requestId: selected.fileId, file: selected.file, language }, location.origin)
      }
      if (event.data?.type === 'camioane-preview-status' && event.data.requestId === selected.fileId
        && ['loading', 'playing', 'paused', 'blocked', 'unsupported', 'error'].includes(event.data.status)) setPreviewStatus(event.data.status as PreviewStatus)
    }
    window.addEventListener('message', receive)
    const timer = selected ? setTimeout(() => setPreviewStatus((previous) => previous === 'loading' ? 'error' : previous), 20000) : undefined
    return () => { window.removeEventListener('message', receive); clearTimeout(timer) }
  }, [selected, language, previewAttempt])

  function cancel() {
    job.current++
    upload.current?.abort()
    setState((previous) => ({ ...previous, busy: false }))
    setProgress(null)
    setOptimization(null)
    setPreparing(false)
    if (!selected && currentUrl.current) { URL.revokeObjectURL(currentUrl.current); currentUrl.current = null }
  }
  function resetMaterial() {
    cancel()
    setSelected(null)
    if (currentUrl.current) { URL.revokeObjectURL(currentUrl.current); currentUrl.current = null }
    setError(null)
    setPreviewStatus('loading')
  }
  function replace() {
    resetMaterial()
    if (input.current) input.current.value = ''
  }
  function openPicker() {
    if (state.busy || !input.current) return
    // Resetăm înainte de alegere, niciodată după primirea noului fișier nativ.
    input.current.value = ''
    input.current.click()
  }
  function sendPreview() {
    if (selected) frame.current?.contentWindow?.postMessage({ type: 'camioane-preview-file', requestId: selected.fileId, file: selected.file, language }, location.origin)
  }
  useEffect(() => {
    if (selected) frame.current?.contentWindow?.postMessage({ type: 'camioane-preview-file', requestId: selected.fileId, file: selected.file, language }, location.origin)
  }, [selected, language])

  async function choose(source?: File) {
    if (!source) return
    resetMaterial()
    const id = ++job.current
    setPreparing(true)
    setState((previous) => ({ ...previous, busy: true }))
    let optimizing = false
    try {
      const controller = new AbortController()
      upload.current = controller
      const file = await prepareVideoUpload(source, controller.signal)
      if (job.current !== id) return
      setPreparing(false)
      setProgress({ loaded: 0, total: file.size })
      const saved = await api.uploadVideo(file, (loaded, total) => { if (job.current === id) setProgress({ loaded, total }) }, controller.signal)
      if (job.current !== id) return
      optimizing = true
      setProgress({ loaded: saved.size, total: saved.size })
      setOptimization(0)
      let preview = await api.ensureVideoPreview(saved.id, controller.signal)
      const deadline = Date.now() + 30 * 60_000
      while (preview.status !== 'READY') {
        if (preview.status === 'FAILED') throw new Error('optimizationFailed')
        if (Date.now() > deadline) throw new Error('optimizationFailed')
        if (job.current !== id) return
        setOptimization(preview.progress)
        await pausePolling(controller.signal)
        preview = await api.videoPreview(saved.id, controller.signal)
      }
      setOptimization(100)
      const blob = await api.downloadPreview(saved.id, controller.signal)
      if (job.current !== id) return
      const proxy = new File([blob], saved.originalName, { type: 'video/mp4' })
      const url = URL.createObjectURL(proxy)
      currentUrl.current = url
      const duration = saved.durationSeconds
      await new Promise((resolve) => setTimeout(resolve, 250))
      if (job.current !== id) return
      setSelected({ file: proxy, url, seconds: Math.ceil(duration), fileId: saved.id })
      currentUrl.current = null
      setProgress(null)
      setOptimization(null)
      setState((previous) => ({ ...previous, busy: false }))
    } catch (cause) {
      if (job.current !== id) return
      const message = cause instanceof Error ? cause.message : ''
      setError(cause instanceof VideoSelectionError ? cause.code : optimizing ? 'optimizationFailed'
        : cause instanceof ApiError && cause.status === 413 ? 'fileTooLarge'
        : cause instanceof ApiError && cause.status === 415 ? 'fileFormat'
        : cause instanceof ApiError && cause.status === 422 ? 'metadataFailed'
        : message === 'timeout' ? 'timeout' : 'readFailed')
      setPreparing(false)
      setProgress(null)
      setOptimization(null)
      setState((previous) => ({ ...previous, busy: false }))
      if (currentUrl.current) { URL.revokeObjectURL(currentUrl.current); currentUrl.current = null }
    }
  }


  return <div className="wf-page campaign-page account-step material-step">
    <div className="campaign-header"><button className="account-step-back" onClick={onBack}>‹ {t.back}</button></div>
    <main id="main" className="campaign-main"><h1 tabIndex={-1} ref={heading}>{t.title}</h1><p className="campaign-subtitle">{t.subtitle}</p>
      <>
        <div className="account-step-panel material-panel">
          <input ref={input} type="file" accept={videoPickerAccept} hidden onChange={(event) => { void choose(event.currentTarget.files?.[0]) }} />
          {!selected && !progress && !preparing && <><button className="wf-button" onClick={() => setGuide(!guide)} aria-expanded={guide}>{t.guide}</button>{guide && <p role="status">{t.guidePending}</p>}<section className="material-card"><h2>{t.one}</h2><p>{t.description}</p><button className="wf-button wf-dark" onClick={openPicker}>{t.choose}</button></section></>}
          {preparing && <section className="material-card" role="status"><h2>{t.checkingFile}</h2><p>{t.checkingFileHint}</p><button className="wf-button" onClick={cancel}>{t.cancel}</button></section>}
          {progress && <section className="material-card material-progress" aria-live="polite">
            <h2>{optimization === null ? t.reading : t.optimizing}</h2>
            <div className="material-progress-stages"><span className={optimization === null ? 'is-current' : ''}>{t.uploadStage}</span><span className={optimization !== null ? 'is-current' : ''}>{t.optimizeStage}</span></div>
            <progress aria-label={t.progressLabel} max={100} value={optimization === null ? Math.min(50, progress.loaded / progress.total * 50) : 50 + optimization / 2} />
            <p>{Math.min(100, Math.floor(progress.loaded / progress.total * 100))}% · {(progress.loaded / 1048576).toFixed(1)} / {(progress.total / 1048576).toFixed(1)} MB</p>
            {optimization !== null ? <p>{optimization === 100 ? t.preparing : t.optimizing + ' · ' + optimization + '%'}</p> : progress.loaded >= progress.total && <p>{t.validating}</p>}
            <button className="wf-button" onClick={cancel}>{t.cancel}</button>
          </section>}
          {selected && <><section className="material-preview"><p className="campaign-subtitle">{t.preview}</p><h2>{t.context}</h2><iframe key={previewAttempt} ref={frame} src="/truck-preview/index.html" title={t.preview} onLoad={sendPreview} onError={() => setPreviewStatus('error')} allow="autoplay" /><p>{t.rotate}</p><p className="material-preview-status" role={previewStatus === 'error' || previewStatus === 'unsupported' ? 'alert' : 'status'}>{previewStatus === 'playing' || previewStatus === 'paused' ? t.previewReady : previewStatus === 'blocked' ? t.previewBlocked : previewStatus === 'unsupported' ? t.previewUnsupported : previewStatus === 'error' ? t.previewFailed : t.previewLoading}</p>{previewStatus === 'error' && <button type="button" className="wf-button" onClick={() => { setPreviewStatus('loading'); setPreviewAttempt((previous) => previous + 1) }}>{t.previewReload}</button>}<p className="material-filename">{selected.file.name}</p></section>
          <section className="material-card"><h2>{t.final}: {selected.seconds} {t.seconds}</h2><p>{t.recalculated}</p><dl className="material-summary"><div><dt>{t.cost}</dt><dd>{number.format(estimate.unitPrice)} lei</dd></div><div><dt>{t.total}</dt><dd>{estimate.total} {t.finalPlays}</dd></div><div><dt>{t.budget}</dt><dd>{number.format(draft.budget)} lei</dd></div><div><dt>{t.end}</dt><dd>{dateFormat.format(start)} – {dateFormat.format(end)}</dd></div></dl></section><button className="wf-button" onClick={replace}>{t.replace}</button><p className="campaign-disclaimer">{t.demo}</p></>}
          {error && <p role="alert" className="account-step-error">{t[error]}</p>}<p className="campaign-disclaimer">{t.local}</p>
        </div>
        {selected && <div className="campaign-submit"><button className="wf-button wf-dark" disabled={previewStatus !== 'playing' && previewStatus !== 'paused'} onClick={() => complete(3)}>{t.confirm}</button></div>}
      </>
    </main>
  </div>
}
