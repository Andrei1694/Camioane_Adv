import type { WebsiteCampaign } from '../../lib/websiteCampaign'
import { websiteCampaignStatusLabels } from '../../lib/websiteCampaign'
import { formatCount, formatMoney } from '../../lib/format'
import WebsiteCampaignVideo from './WebsiteCampaignVideo'
import WebsiteCampaignActions from './WebsiteCampaignActions'

const dayFormat = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Bucharest' })
function campaignDay(value: string) {
  const date = new Date(value.slice(0, 10) + 'T12:00:00Z')
  return Number.isNaN(date.getTime()) ? '—' : dayFormat.format(date)
}
export default function WebsiteCampaignCard({ campaign, revision }: { campaign: WebsiteCampaign, revision: number }) {
  const status = websiteCampaignStatusLabels[campaign.status]
  const covered = campaign.paymentStatus === 'CREDIT_COVERED'
  const targeting = campaign.targeting === 'segment' ? 'Segment central' : campaign.targeting === 'time' ? 'Interval orar' : 'Traseu integral'
  return <article className="website-campaign-card" aria-labelledby={'campaign-title-' + campaign.id}>
    <WebsiteCampaignVideo file={campaign.file} revision={revision} />
    <div className="website-campaign-content">
      <div className="website-campaign-title-row"><div><span className="website-campaign-eyebrow">Campanie {campaign.product}</span><h3 id={'campaign-title-' + campaign.id}>{campaign.name}</h3></div><div className="website-campaign-review"><span className={'website-campaign-badge ' + status.tone}><span aria-hidden="true" />{status.label}</span><WebsiteCampaignActions campaign={campaign} revision={revision} /></div></div>
      <p className="website-campaign-client">{campaign.billingSnapshot.name} <span aria-hidden="true">·</span> {campaign.billingSnapshot.email}</p>
      <dl className="website-campaign-facts"><div><dt>Buget total</dt><dd>{formatMoney(campaign.budgetMinor, 'RON')}</dd></div><div><dt>Difuzări estimate</dt><dd>{formatCount(campaign.playbacks)}</dd></div><div><dt>Material</dt><dd>{formatCount(campaign.durationSeconds)} secunde</dd></div></dl>
      <p className="website-campaign-schedule">Traseul {campaign.route + 1} · {targeting}<br /><time dateTime={campaign.startLocal}>{campaignDay(campaign.startLocal)}</time> – <time dateTime={campaign.endLocal}>{campaignDay(campaign.endLocal)}</time> · {campaign.timeFrom}–{campaign.timeTo}</p>
      <details className="website-campaign-details"><summary>Detaliile campaniei<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></summary>
        <div className="website-campaign-detail-grid">
          <section><h4>Plată și credit</h4><span className={'website-campaign-badge ' + (covered ? 'is-positive' : 'is-warning')}>{covered ? 'Acoperită din credit' : 'Plată în așteptare'}</span><dl className="website-campaign-values"><div><dt>Total campanie</dt><dd>{formatMoney(campaign.budgetMinor, 'RON')}</dd></div><div><dt>Credit aplicat</dt><dd>−{formatMoney(campaign.creditAppliedMinor, 'RON')}</dd></div><div><dt>Rămâne de plată</dt><dd>{formatMoney(campaign.dueMinor, 'RON')}</dd></div></dl></section>
          <section><h4>Date de facturare</h4><p className="website-campaign-billing-name">{campaign.billingSnapshot.name}</p><p>{campaign.billingSnapshot.address}</p><a href={'mailto:' + campaign.billingSnapshot.email}>{campaign.billingSnapshot.email}</a><p className="website-campaign-hint">Datele salvate la trimiterea cererii.</p></section>
        </div>
        <div className="website-campaign-reference"><span>ID campanie</span><code>{campaign.id}</code><span>ID utilizator</span><code>{campaign.ownerId ?? 'Cont șters'}</code></div>
        <p className="website-campaign-hint">Orele sunt în fusul Europe/Bucharest. Perioada și difuzările sunt estimative; alocarea necesită verificarea echipei.</p>
        <p className="website-campaign-status-note">Statusul campaniei poate fi schimbat de administrator. La aprobare, videoclipul apare în Fișiere și ajunge în Playlist HDMI pe toate camioanele. Plata se confirmă separat. Respingerea sau ștergerea nu restituie automat creditul.</p>
      </details>
    </div>
  </article>
}
