import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { api, errorMessage } from '../../lib/api'
import { useSession } from '../../auth/session'
import { campaignStatusLabels } from '../../lib/submissions'
import type { SavedCampaign } from '../../lib/submissions'
import { inPeriod, stateFilters } from './accountData'
import { useAccountText } from './accountText'

function FilterChevron() {
  return <svg className="ma-filter-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
}

export function PaymentStatus({ campaign }: { campaign: SavedCampaign }) {
  const { text } = useAccountText()
  return <>{campaign.paymentStatus === 'CREDIT_COVERED' ? text('Confirmată · acoperită din credit', 'Confirmed · covered by credit') : text('În așteptare', 'Pending')}</>
}
export function CampaignCard({ campaign }: { campaign: SavedCampaign }) {
  const { language, text } = useAccountText()
  const description = campaign.status === 'UNDER_REVIEW' ? text('Materiale și alocare în verificare', 'Creative and allocation under review')
    : campaign.status === 'AWAITING_PAYMENT' ? text('Configurație și materiale salvate', 'Configuration and creative saved')
    : campaignStatusLabels[language][campaign.status]
  return <Link className="ma-card ma-campaign" to="/account" search={{ section: 'campaigns', campaign: campaign.id }}>
    <span className={'ma-badge ma-status-' + campaign.status.toLowerCase()}>{campaignStatusLabels[language][campaign.status]}</span>
    <h2>{campaign.name}</h2><p>{campaign.product} · {description}</p>
    <p className="ma-payment">{text('Plată', 'Payment')}: <PaymentStatus campaign={campaign} /></p>
  </Link>
}
export function CampaignFilters({ campaigns, limit }: { campaigns: SavedCampaign[], limit?: number }) {
  const { text, language } = useAccountText()
  const [period, setPeriod] = useState(0)
  const [status, setStatus] = useState('ALL')
  const [menu, setMenu] = useState<'period' | 'status' | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const periods = [[1, text('Astăzi', 'Today')], [7, text('Ultimele 7 zile', 'Last 7 days')], [30, text('Ultimele 30 de zile', 'Last 30 days')], [0, text('Toată perioada', 'All time')]] as const
  const base = campaigns.filter((campaign) => inPeriod(campaign, period) && campaign.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  const filtered = base.filter((campaign) => status === 'ALL' || campaign.status === status)
  useEffect(() => {
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setMenu(null) }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setMenu(null) }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [])
  const active = stateFilters.find((item) => item[0] === status)!
  return <div ref={root} className="ma-stack">
    <div className="ma-filters">
      <div className="ma-filter"><button className="ma-button" aria-expanded={menu === 'period'} onClick={() => setMenu(menu === 'period' ? null : 'period')}><span className="ma-filter-label">{period ? periods.find((item) => item[0] === period)?.[1] : text('Perioadă', 'Period')}</span><FilterChevron /></button>
        {menu === 'period' && <div className="ma-options" role="group" aria-label={text('Perioadă', 'Period')}>{periods.map(([days, label]) => <button key={days} aria-pressed={period === days} onClick={() => { setPeriod(days); setMenu(null) }}><span className={'ma-dot ' + (period === days ? 'is-selected' : '')} />{label}</button>)}</div>}
      </div>
      <div className="ma-filter"><button className="ma-button" aria-expanded={menu === 'status'} onClick={() => setMenu(menu === 'status' ? null : 'status')}><span className="ma-filter-label">{text('Stare', 'Status')}: {active[language === 'ro' ? 1 : 2]}</span><FilterChevron /></button>
        {menu === 'status' && <div className="ma-options" role="group" aria-label={text('Stare', 'Status')}>{stateFilters.map(([code, ro, en]) => <button key={code} aria-pressed={status === code} onClick={() => { setStatus(code); setMenu(null) }}><span className={'ma-dot ' + (status === code ? 'is-selected' : '')} /><span>{text(ro, en)}</span><span className="ma-count">({code === 'ALL' ? base.length : base.filter((campaign) => campaign.status === code).length})</span></button>)}</div>}
      </div>
    </div>
    {!limit && <><button className="ma-button" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>{text('Caută o campanie', 'Search campaigns')}</button>{searchOpen && <label className="ma-field">{text('Numele campaniei', 'Campaign name')}<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={text('Caută după nume…', 'Search by name…')} /></label>}</>}
    <div className="ma-stack" aria-live="polite">{filtered.slice(0, limit).map((campaign) => <CampaignCard key={campaign.id} campaign={campaign} />)}{!filtered.length && <p className="ma-empty">{text('Nu există campanii pentru filtrele alese.', 'No campaigns match these filters.')}</p>}</div>
    {limit && filtered.length > limit && <Link className="ma-button" to="/account" search={{ section: 'campaigns' }}>{text('Vezi toate campaniile', 'View all campaigns')}</Link>}
  </div>
}

export function CampaignDetail({ id }: { id: string }) {
  const { text, language, money, date } = useAccountText()
  const revision = useSession((state) => state.revision)
  const campaign = useQuery({ queryKey: ['account-campaign', revision, id], queryFn: ({ signal }) => api.campaign(id, signal), gcTime: 0 })
  const [video, setVideo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => { request.current?.abort() }, [])
  useEffect(() => () => { if (video) URL.revokeObjectURL(video) }, [video])
  async function showVideo() {
    if (!campaign.data || busy) return
    const controller = new AbortController(); request.current = controller
    setBusy(true); setError('')
    try { const blob = await api.downloadPreview(campaign.data.file.id, controller.signal); if (!controller.signal.aborted) setVideo(URL.createObjectURL(blob)) }
    catch (cause) { if (!controller.signal.aborted) setError(errorMessage(cause)) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  if (campaign.isPending) return <p role="status">{text('Se încarcă…', 'Loading…')}</p>
  if (campaign.isError) return <><p role="alert">{errorMessage(campaign.error)}</p><button className="ma-button" onClick={() => void campaign.refetch()}>{text('Reîncearcă', 'Retry')}</button></>
  const c = campaign.data
  const rows = [
    [text('Număr campanie', 'Campaign ID'), c.id], [text('Produs', 'Product'), c.product], [text('Stare campanie', 'Campaign status'), campaignStatusLabels[language][c.status]],
    [text('Stare plată', 'Payment status'), <PaymentStatus key="payment" campaign={c} />], [text('Creată la', 'Created'), date(c.createdAt)],
    [text('Durată material', 'Creative duration'), c.durationSeconds + ' ' + text('secunde', 'seconds')], [text('Traseu', 'Route'), text('Traseul ', 'Route ') + c.route],
    [text('Targetare', 'Targeting'), c.targeting === 'time' ? text('Interval orar', 'Time window') : c.targeting === 'segment' ? text('Segment de traseu', 'Route segment') : text('Traseu integral', 'Full route')],
    [text('Interval de difuzare', 'Playback window'), c.timeFrom + ' – ' + c.timeTo], [text('Începere dorită', 'Requested start'), date(c.startLocal)],
    [text('Finalizare estimată', 'Estimated end'), date(c.endLocal)], [text('Zile de operare estimate', 'Estimated operating days'), c.operatingDays],
    [text('Buget', 'Budget'), money(c.budgetMinor)], [text('Cost / difuzare', 'Cost / playback'), money(c.unitPriceMinor)], [text('Difuzări estimate', 'Estimated playbacks'), c.playbacks],
    [text('Credit aplicat', 'Applied credit'), money(c.creditAppliedMinor)], [text('De achitat', 'Amount due'), money(c.dueMinor)],
  ] as const
  return <div className="ma-stack"><Link className="ma-button" to="/account" search={{ section: 'campaigns' }}>‹ {text('Înapoi la campanii', 'Back to campaigns')}</Link>
    <section className="ma-card"><h2>{c.name}</h2><dl className="ma-details">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
    <section className="ma-card"><h2>{text('Materialul salvat', 'Saved creative')}</h2><p>{c.file.originalName}</p><dl className="ma-details">
      {c.file.mimeType && <div><dt>{text('Format', 'Format')}</dt><dd>{c.file.mimeType}</dd></div>}
      {typeof c.file.size === 'number' && <div><dt>{text('Dimensiune original', 'Original size')}</dt><dd>{(c.file.size / 1048576).toFixed(2)} MB</dd></div>}
      {c.file.preview?.status === 'READY' && typeof c.file.preview.size === 'number' && <div><dt>{text('Preview optimizat', 'Optimized preview')}</dt><dd>{(c.file.preview.size / 1048576).toFixed(2)} MB</dd></div>}
    </dl><button className="ma-button" disabled={busy} onClick={() => void showVideo()}>{busy ? text('Se încarcă…', 'Loading…') : text('Vezi preview-ul optimizat', 'View optimized preview')}</button>{video && <video src={video} controls playsInline preload="metadata" />}{error && <p role="alert">{error}</p>}</section>
    <section className="ma-card"><h2>{text('Date de facturare la achiziție', 'Billing details at purchase')}</h2><dl className="ma-details">{Object.entries(c.billingSnapshot).filter(([key, value]) => ['name', 'address', 'email', 'cui', 'phone'].includes(key) && value).map(([key, value]) => <div key={key}><dt>{({ name: text('Nume / denumire', 'Name / company'), address: text('Adresă', 'Address'), email: 'E-mail', cui: 'CUI', phone: text('Telefon', 'Phone') } as Record<string, string>)[key]}</dt><dd>{value}</dd></div>)}</dl></section>
    <p className="ma-muted">{text('Capacitatea și finalizarea sunt estimative. Raportul difuzărilor efective nu este încă disponibil.', 'Capacity and completion are estimates. Actual playback reports are not available yet.')}</p>
  </div>
}
