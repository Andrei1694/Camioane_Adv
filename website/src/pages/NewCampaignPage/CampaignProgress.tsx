import { useEffect, useRef } from 'react'
import { useLanguage } from '../../i18n/context'
import { canVisit, useCampaignFlow, campaignStageLabels } from './campaignFlowState'

export default function CampaignProgress({ current, authenticated }: { current: number, authenticated: boolean }) {
  const { language } = useLanguage()
  const { state, navigate } = useCampaignFlow()
  const labels = campaignStageLabels[language]
  const track = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const element = track.current
    const active = element?.children[current - 1] as HTMLElement | undefined
    if (!element || !active) return
    const relativeLeft = active.getBoundingClientRect().left - element.getBoundingClientRect().left
    if (relativeLeft < 0 || relativeLeft + active.offsetWidth > element.clientWidth) {
      element.scrollLeft += relativeLeft - (element.clientWidth - active.offsetWidth) / 2
    }
  }, [current, language])
  let completed = 0
  while (completed < 7 && state.completed.includes(completed + 1) && (completed === 0 || authenticated)) completed++
  return <nav className="campaign-progress" aria-label={language === 'ro' ? 'Etapele campaniei' : 'Campaign steps'}>
    <ol ref={track} className="campaign-progress-track">{labels.map((label, index) => {
      const step = index + 1
      const done = step <= completed
      return <li key={label} className={(done ? 'is-complete ' : '') + (step === current ? 'is-current' : '')}><button type="button" aria-current={step === current ? 'step' : undefined} disabled={!canVisit(state, step) || (!authenticated && step > 2)} onClick={() => navigate(step)}><span className="campaign-progress-number">{step}.</span><span className="campaign-progress-label">{label}</span>{done && <span className="campaign-progress-check" aria-hidden="true">✓</span>}<span className="sr-only">{done ? (language === 'ro' ? 'Finalizat' : 'Completed') : ''}</span></button></li>
    })}</ol>
    <span className="sr-only" role="status">{completed} / 7 {language === 'ro' ? 'pași finalizați' : 'steps completed'}</span>
  </nav>
}
