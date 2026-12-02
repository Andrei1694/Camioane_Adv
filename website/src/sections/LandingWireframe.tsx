import { Link } from '@tanstack/react-router'
import RouteDiagram from '../components/RouteDiagram'
import { useState } from 'react'
import LandingProcess from './LandingProcess'
import LandingFaq from './LandingFaq'
import LandingFooter from './LandingFooter'
import { useLanguage } from '../i18n/context'

export default function LandingWireframe() {
  const { copy } = useLanguage()
  const [route, setRoute] = useState(0)
  const [paused, setPaused] = useState(false)
  return <>
    <section className="wf-hero wf-container" id="top" aria-labelledby="hero-title">
      <div><p className="wf-eyebrow">{copy.eyebrow}</p><h1 id="hero-title">{copy.title}</h1><p className="wf-lead">{copy.lead}</p><a className="wf-button wf-dark wf-hero-cta" href="/campanie-noua">{copy.cta}</a><p className="wf-small">{copy.credit}</p></div>
      <div className="wf-truck-panel"><div className={'wf-truck-stage' + (paused ? ' is-paused' : '')}>
        <svg className="wf-truck" viewBox="0 0 600 270" role="img" aria-label={copy.truckNote}><path d="M12 238H588" stroke="#c9cdd2" strokeWidth="2"/><rect x="25" y="18" width="405" height="180" rx="6" fill="white" stroke="#a5abb4" strokeWidth="2"/><rect x="45" y="38" width="365" height="140" fill="#e2e4e7"/><path d="M432 85H523L575 140V198H432Z" fill="white" stroke="#a5abb4" strokeWidth="2"/><path d="M450 102H512L545 138H450Z" fill="#e2e4e7"/><g fill="#34383d"><circle cx="110" cy="203" r="29"/><circle cx="500" cy="203" r="29"/></g></svg>
      </div><strong>{copy.truck}</strong><div className="wf-truck-caption"><p className="wf-small">{copy.truckNote}</p><button className="wf-motion" onClick={() => setPaused(!paused)} aria-label={paused ? copy.play : copy.pause}>{paused ? '▶' : 'Ⅱ'}</button></div></div>
    </section>
    <section className="wf-routes" id="routes" aria-labelledby="routes-title"><div className="wf-container"><h2 id="routes-title">{copy.routesTitle}</h2><p className="wf-section-lead">{copy.routesLead}</p><div className="wf-route-grid">
      <RouteDiagram route={route} />
      <div><div className="wf-route-buttons" aria-label={copy.nav[0]}>{[0, 1].map((index) => <button key={index} aria-pressed={route === index} onClick={() => setRoute(index)}>{copy.route} {index + 1}</button>)}</div><ol className="wf-stops" aria-live="polite">{copy.stops[route].map((stop, index) => <li key={index}><span>0{index + 1}</span> {stop}</li>)}</ol><p className="wf-small">{copy.routeNote}</p><a className="wf-button" href="/account">{copy.routeCta}</a><p className="wf-small">{copy.plusNote}</p></div>
    </div></div></section>
    <section className="wf-packages wf-container" id="packages" aria-labelledby="packages-title"><h2 id="packages-title">{copy.packagesTitle}</h2><div className="wf-cards">{['Start', 'Plus', 'Premium'].map((name, index) => <article className="wf-card" key={name}><h3>{name}</h3><p className="wf-price">{copy.prices[index]}</p><p className="wf-small">{copy.units[index]}</p><ul>{copy.features[index].map((text) => <li key={text}>{text}</li>)}</ul><Link to={index === 2 ? '/premium' : index === 1 ? '/campanie-plus' : '/campanie-noua'} className={'wf-button' + (index === 0 ? ' wf-dark' : '')}>{copy.packageCtas[index]}</Link></article>)}</div><aside className="wf-tariff"><h3>{copy.tariffTitle}</h3><p className="wf-small">{copy.tariff}</p></aside></section>
    <LandingProcess />
    <LandingFaq />
    <LandingFooter />
  </>
}

