import { useLanguage } from '../i18n/context'

export default function LandingProcess() {
  const { copy } = useLanguage()
  return (
    <section className="wf-process" id="how-it-works" aria-labelledby="process-title">
      <div className="wf-container">
        <h2 id="process-title">{copy.processTitle}</h2>
        <ol className="wf-process-grid">
          {copy.processSteps.map((step, index) => (
            <li key={index}>
              <span className="wf-step-number" aria-hidden="true">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
