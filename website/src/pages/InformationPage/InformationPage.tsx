import { useLanguage } from '../../i18n/context'
import '../../LandingWireframe.css'

function InformationContent({ page }: { page: number }) {
  const { copy } = useLanguage()
  return (
    <div className="wf-page wf-information">
      <main id="main" className="wf-container">
        <h1>{copy.footerLinks[page]}</h1>
        <p>{copy.pagePending}</p>
        <a className="wf-button" href="/">{copy.back}</a>
      </main>
    </div>
  )
}
export default function InformationPage({ page }: { page: number }) {
  return <InformationContent page={page} />
}
