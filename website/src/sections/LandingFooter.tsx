import { useLanguage } from '../i18n/context'

const footerPaths = ['/contact', '/terms', '/privacy', '/cookies']

export default function LandingFooter() {
  const { copy } = useLanguage()
  return (
    <footer className="wf-footer" id="contact">
      <div className="wf-container">
        <h2>{copy.footerTitle}</h2>
        <a className="wf-button wf-dark wf-footer-cta" href="/campanie-noua">{copy.cta}</a>
        <div className="wf-footer-bottom">
          <a className="wf-brand" href="/">BUCUREȘTI / ADS</a>
          <nav aria-label={copy.contact}>
            {copy.footerLinks.map((label, index) => <a href={footerPaths[index]} key={footerPaths[index]}>{label}</a>)}
          </nav>
        </div>
      </div>
    </footer>
  )
}

