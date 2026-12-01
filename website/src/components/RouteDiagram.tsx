import { useLanguage } from '../i18n/context'

export default function RouteDiagram({ route }: { route: number }) {
  const { copy } = useLanguage()
  return (<svg className="wf-map" viewBox="0 0 640 280" role="img" aria-label={`${copy.route} ${route + 1}`}><rect width="640" height="280" rx="12" fill="#ebedef"/><g stroke="#d7dade" strokeWidth="6"><path d="M50 0V280M130 0V280M230 0V280M0 32H640M0 68H640M0 104H640"/></g><path d="M65 12V84H575V118" fill="none" stroke="#939aa3" strokeWidth="3" strokeDasharray="5 5"/><path d={route === 0 ? 'M32 112V48H122L152 26H610' : 'M32 220H190V150H360V68H610'} fill="none" stroke="#34383d" strokeWidth="4" strokeLinejoin="round"/><circle cx="32" cy={route === 0 ? 112 : 220} r="5" fill="#34383d"/><circle cx="610" cy={route === 0 ? 26 : 68} r="5" fill="#34383d"/></svg>)
}
