import { useLanguage } from '../i18n/context'

export default function LandingFaq() {
  const { copy } = useLanguage()
  return (
    <section className="wf-faq wf-container" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">{copy.faqTitle}</h2>
      <dl>
        {copy.questions.map(({ question, answer }) => (
          <div className="wf-faq-row" key={question}>
            <dt>{question}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
