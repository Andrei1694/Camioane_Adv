import { Link } from '@tanstack/react-router'
import { useLanguage } from '../i18n/context'
import '../LandingWireframe.css'

const anchors = ['routes', 'packages', 'how-it-works', 'faq']

export default function SiteHeader() {
  const { language, setLanguage, copy } = useLanguage()
  return (
    <header className="wf-header wf-page">
      <div className="wf-container wf-header-inner">
        <Link className="wf-brand" to="/" hash="top">BUCUREȘTI / ADS</Link>
        <nav aria-label={language === 'ro' ? 'Secțiuni' : 'Sections'}>
          {copy.nav.map((label, index) => <Link to="/" hash={anchors[index]} key={anchors[index]}>{label}</Link>)}
        </nav>
        <div className="wf-header-actions">
          <label className="sr-only" htmlFor="site-language">{copy.language}</label>
          <select id="site-language" value={language} onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'ro')}><option value="ro">RO</option><option value="en">EN</option></select>
          <Link className="wf-button" to="/login">{copy.login}</Link>
        </div>
      </div>
    </header>
  )
}
