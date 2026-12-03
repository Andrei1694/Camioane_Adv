import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useSearch } from '@tanstack/react-router'
import { api, errorMessage } from '../../lib/api'
import { useSession } from '../../auth/session'
import type { User } from '../../lib/user'
import { allCampaigns, sections } from './accountData'
import { useAccountText } from './accountText'
import { CampaignDetail, CampaignFilters } from './CampaignViews'
import { BillingProfiles, PaymentMethods } from './BillingViews'
import { SettingsView, SupportView } from './SupportSettings'
import type { SupportDraft } from './SupportSettings'
import './AccountWorkspace.css'

function NavIcon({ index }: { index: number }) {
  const paths = ['M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10', 'M4 10h5l11-5v14L9 14H4zM7 14l2 7h3l-2-7', 'M3 6h18v15H3zM3 6V3h15v3M15 12h6v5h-6z', 'M4 4h16v13H9l-5 4zM8 9h8M8 13h5', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 22v-3a8 8 0 0 1 16 0v3']
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[index]} /></svg>
}
export default function AccountWorkspace({ user }: { user: User }) {
  const { text, money } = useAccountText()
  const revision = useSession((state) => state.revision)
  const search = useSearch({ from: '/account' })
  const hash = useLocation({ select: (location) => location.hash })
  const section = search.section ?? (hash === 'campaigns' ? 'campaigns' : 'home')
  const campaigns = useQuery({ queryKey: ['account-campaigns', revision], queryFn: ({ signal }) => allCampaigns(signal), gcTime: 0 })
  const promotion = useQuery({ queryKey: ['account-promotion', revision], queryFn: ({ signal }) => api.promotion(signal), gcTime: 0 })
  const [support, setSupport] = useState<SupportDraft>({ campaign: '', subject: '', message: '' })
  const heading = useRef<HTMLHeadingElement>(null)
  const labels = [text('Acasă', 'Home'), text('Campanii', 'Campaigns'), text('Facturare', 'Billing'), text('Suport', 'Support'), text('Cont', 'Account')]
  const titles = [text('Bun venit', 'Welcome') + (user.displayName.trim() ? ', ' + user.displayName.trim().split(/\s+/)[0] : ''), text('Campanii', 'Campaigns'), text('Facturare și credit', 'Billing and credit'), text('Suport', 'Support'), text('Cont și setări', 'Account settings')]
  let title = titles[sections.indexOf(section)]
  if (section === 'campaigns' && search.campaign) title = text('Detalii campanie', 'Campaign details')
  if (section === 'billing' && search.view === 'billing-details') title = text('Date de facturare', 'Billing details')
  if (section === 'billing' && search.view === 'payment-methods') title = text('Metode de plată', 'Payment methods')
  if (section === 'support' && search.view === 'conversations') title = text('Conversații', 'Conversations')
  const subtitles = [text('Activitatea contului', 'Account activity'), text('Toate campaniile', 'All campaigns'), text('Sold și istoricul contului', 'Balance and account history'), text('Formular și chat', 'Form and chat'), user.displayName || user.email]
  useEffect(() => {
    document.title = title + ' · BUCUREȘTI / ADS'
    heading.current?.focus({ preventScroll: true })
  }, [title, section, search.view, search.campaign])
  function campaignList(home = false) {
    if (campaigns.isPending) return <p role="status">{text('Se încarcă campaniile…', 'Loading campaigns…')}</p>
    if (campaigns.isError) return <div className="ma-stack"><p role="alert">{errorMessage(campaigns.error)}</p><button className="ma-button" onClick={() => void campaigns.refetch()}>{text('Reîncearcă', 'Retry')}</button></div>
    return <CampaignFilters campaigns={campaigns.data} limit={home ? 3 : undefined} />
  }
  function credit(home = false) {
    if (promotion.isPending) return <p role="status">{text('Se încarcă soldul…', 'Loading balance…')}</p>
    if (promotion.isError) return <div className="ma-notice"><p role="alert">{text('Soldul nu a putut fi încărcat.', 'The balance could not be loaded.')}</p><button className="ma-button" onClick={() => void promotion.refetch()}>{text('Reîncearcă', 'Retry')}</button></div>
    return <section className="ma-notice"><h2>{home ? text('Credit disponibil', 'Available credit') + ' · ' + money(promotion.data.availableMinor) : money(promotion.data.availableMinor) + ' ' + text('credit disponibil', 'available credit')}</h2><p>{home ? text('Vezi istoricul creditului și facturile.', 'View your credit history and invoices.') : promotion.data.availableMinor > 0 ? text('Poți folosi creditul la o campanie nouă. Diferența se achită prin Stripe, când plata online va fi activată.', 'Use this credit for a new campaign. Pay the difference through Stripe once online payments are enabled.') : text('Nu mai ai credit disponibil. La o campanie nouă, suma de achitat apare la checkout.', 'You have no remaining credit. The amount due for a new campaign is shown at checkout.')}</p>{home && <Link className="ma-text-button" to="/account" search={{ section: 'billing' }}>{text('Vezi facturarea', 'View billing')}</Link>}</section>
  }
  return <div className="my-account"><div className="ma-layout">
    <aside className="ma-rail"><nav className="ma-nav" aria-label={text('Contul meu', 'My account')}>{sections.map((key, index) => <Link key={key} to="/account" search={{ section: key }} className={'ma-nav-link ' + (section === key ? 'is-active' : '')} aria-current={section === key ? 'page' : undefined}><NavIcon index={index} /><span>{labels[index]}</span></Link>)}</nav><Link className="ma-button ma-primary ma-desktop-create" to="/campanie-noua">{text('Creează campanie', 'Create campaign')}</Link></aside>
    <main id="main" className="ma-main"><header className="ma-heading"><Link to="/account" search={{ section: 'home' }} className="ma-back">‹ {text('Acasă', 'Home')}</Link><h1 ref={heading} tabIndex={-1}>{title}</h1><p>{subtitles[sections.indexOf(section)]}</p></header>
      <div className="ma-panel ma-stack">
        {section === 'home' && <>{credit(true)}{campaignList(true)}</>}
        {section === 'campaigns' && (search.campaign ? <CampaignDetail key={search.campaign} id={search.campaign} /> : campaignList())}
        {section === 'billing' && (search.view === 'billing-details' ? <BillingProfiles user={user} /> : search.view === 'payment-methods' ? <PaymentMethods /> : <>
          {credit()}<Link className="ma-button" to="/account" search={{ section: 'billing', view: 'billing-details' }}>{text('Date de facturare', 'Billing details')}</Link><Link className="ma-button" to="/account" search={{ section: 'billing', view: 'payment-methods' }}>{text('Metode de plată', 'Payment methods')}</Link>
          <section className="ma-credit-history"><h2>{text('Istoric credit', 'Credit history')}</h2>{promotion.data && <dl className="ma-details"><div><dt>{text('Credit inițial eligibil', 'Initial eligible credit')}</dt><dd>+{money(promotion.data.grantMinor)}</dd></div><div><dt>{text('Credit aplicat la campanii', 'Credit applied to campaigns')}</dt><dd>−{money(promotion.data.usedMinor)}</dd></div></dl>}
            {campaigns.isError ? <p role="alert">{text('Istoricul campaniilor nu a putut fi încărcat.', 'Campaign history could not be loaded.')}</p> : campaigns.isPending ? <p role="status">{text('Se încarcă istoricul…', 'Loading history…')}</p> : <dl className="ma-details">{campaigns.data.filter((campaign) => campaign.creditAppliedMinor > 0).map((campaign) => <div key={campaign.id}><dt><Link to="/account" search={{ section: 'campaigns', campaign: campaign.id }}>{campaign.name}</Link></dt><dd>−{money(campaign.creditAppliedMinor)}</dd></div>)}</dl>}
            <p className="ma-muted">{text('Totalul utilizat de mai sus este sumarul, iar rândurile cu campanii arată detalierea lui. Nu există încă facturi sau restituiri în acest sistem.', 'The used total above is a summary; campaign rows show its breakdown. Invoices and refunds are not available in this system yet.')}</p>
          </section></>)}
        {section === 'support' && <><SupportView campaigns={campaigns.data ?? []} draft={support} onChange={setSupport} conversations={search.view === 'conversations'} />{campaigns.isError && <p role="alert">{text('Lista campaniilor nu a putut fi încărcată.', 'The campaign list could not be loaded.')}</p>}</>}
        {section === 'settings' && <SettingsView user={user} />}
      </div>
      <Link className="ma-button ma-primary ma-mobile-create" to="/campanie-noua">{text('Creează campanie', 'Create campaign')}</Link>
    </main>
  </div></div>
}
