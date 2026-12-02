import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../lib/api'
import { useSession } from '../auth/session'
import { useLanguage } from '../i18n/context'

export default function AccountCampaigns() {
  const { language } = useLanguage()
  const ro = language === 'ro'
  const revision = useSession((state) => state.revision)
  const [offset, setOffset] = useState(0)
  const [video, setVideo] = useState<{ id: string, url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  const campaigns = useQuery({ queryKey: ['my-campaigns', revision, offset], queryFn: ({ signal }) => api.campaigns(offset, signal), retry: false, gcTime: 0 })
  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url) }, [video])
  useEffect(() => () => request.current?.abort(), [])
  async function show(id: string) {
    if (busy) return
    const controller = new AbortController(); request.current = controller
    setBusy(true); setError('')
    try { const blob = await api.downloadVideo(id, controller.signal); if (!controller.signal.aborted) setVideo({ id, url: URL.createObjectURL(blob) }) }
    catch (cause) { if (!controller.signal.aborted) setError(errorMessage(cause)) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  return <section id="campaigns" className="saved-billing" aria-labelledby="account-campaigns-title"><h2 id="account-campaigns-title">{ro ? 'Campaniile mele' : 'My campaigns'}</h2>
    {campaigns.isPending ? <p role="status">{ro ? 'Se încarcă…' : 'Loading…'}</p> : campaigns.isError ? <><p role="alert">{errorMessage(campaigns.error)}</p><button className="button" onClick={() => void campaigns.refetch()}>{ro ? 'Reîncearcă' : 'Retry'}</button></> : <>
      {!campaigns.data.total && <p>{ro ? 'Nu ai trimis încă o campanie.' : 'No campaigns submitted yet.'}</p>}
      {campaigns.data.campaigns.map((campaign) => <article key={campaign.id}><h3>{campaign.name} · {campaign.product}</h3><dl className="account-details"><div><dt>{ro ? 'Stare' : 'Status'}</dt><dd>{campaign.status === 'UNDER_REVIEW' ? (ro ? 'În analiză' : 'Under review') : (ro ? 'Așteaptă plata' : 'Awaiting payment')}</dd></div><div><dt>{ro ? 'Plată' : 'Payment'}</dt><dd>{campaign.paymentStatus === 'CREDIT_COVERED' ? (ro ? 'Acoperită din credit' : 'Covered by credit') : (ro ? 'În așteptare' : 'Pending')}</dd></div><div><dt>{ro ? 'Buget' : 'Budget'}</dt><dd>{campaign.budgetMinor / 100} lei · {campaign.playbacks} {ro ? 'difuzări estimate' : 'estimated playbacks'}</dd></div><div><dt>{ro ? 'Perioadă solicitată' : 'Requested period'}</dt><dd>{campaign.startLocal.replace('T', ' ')} – {campaign.endLocal} · Europe/Bucharest</dd></div><div><dt>{ro ? 'Facturare' : 'Billing'}</dt><dd>{campaign.billingSnapshot.name} · {campaign.billingSnapshot.address}</dd></div></dl><button className="button" disabled={busy} onClick={() => void show(campaign.file.id)}>{ro ? 'Vezi videoclipul salvat' : 'View saved video'}</button>{video?.id === campaign.file.id && <><video style={{ display: 'block', width: '100%', maxHeight: 360 }} src={video.url} controls playsInline /><a className="button" href={video.url} download={campaign.file.originalName}>{ro ? 'Descarcă' : 'Download'}</a></>}</article>)}
      <div className="account-actions"><button className="button" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - 20))}>{ro ? 'Anterior' : 'Previous'}</button><button className="button" disabled={offset + 20 >= campaigns.data.total} onClick={() => setOffset(offset + 20)}>{ro ? 'Următor' : 'Next'}</button></div>
    </>}{error && <p role="alert">{error}</p>}
  </section>
}
