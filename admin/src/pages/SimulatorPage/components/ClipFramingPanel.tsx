import { useId } from 'react'
import type { Size } from '../../../lib/framing'
import type { Fit } from '../../../lib/screenPreset'
import { fitLabels, fitText } from '../fitText'
import { canvas, copiesProblem, fitOutcome, formatSize, panelIds, resolveMode, sameSize, suggestFits, truckPanels } from '../truckScreen'
import type { ClipFraming, ClipMode, TruckSignal } from '../truckScreen'

const modes: { value: ClipMode, label: string }[] = [
  { value: 'auto', label: 'Automat' },
  { value: 'copies', label: 'Trei copii, ca în playlistul din telefon' },
  { value: 'direct', label: 'Fișierul neschimbat (1:1), ca în Redare pe ecran' },
]

function modeHint(framing: ClipFraming, mode: 'copies' | 'direct', source: Size) {
  const effect = mode === 'copies'
    ? 'Videoclipul apare de trei ori, câte o copie pentru fiecare ecran. Așa îl pregătește playlistul din telefon.'
    : 'Fișierul se trimite exact cum este, din colțul din stânga sus. Fiecare ecran arată doar bucata lui din imagine.'
  if (framing.mode !== 'auto') return effect
  return `${effect} Ales automat pentru că fișierul ${sameSize(source, canvas) ? 'are' : 'nu are'} exact ${formatSize(canvas)} px, mărimea tuturor ecranelor la un loc.`
}

/** How the current clip reaches the HDMI picture. */
export default function ClipFramingPanel({ name, source, signal, framing, onChange }: {
  name: string
  source: Size
  signal: TruckSignal
  framing: ClipFraming
  onChange: (framing: ClipFraming) => void
}) {
  const id = useId()
  const mode = resolveMode(framing.mode, source)
  const suggested = suggestFits(signal, source)
  const fits = framing.fits ?? suggested
  const problem = mode === 'copies' ? copiesProblem(signal) : ''
  return <section className="simulator-section" aria-labelledby={`${id}-title`}>
    <div>
      <div className="simulator-heading">
        <h2 id={`${id}-title`}>Încadrare</h2>
        <span className="simulator-note"><span className="simulator-file-name">{name}</span> · <span className="num">{formatSize(source)} px</span></span>
      </div>
      <p className="simulator-note">Ecranele au alte forme decât videoclipul. Aici alegi cum se potrivește videoclipul curent pe fiecare.</p>
    </div>
    <div className="form-field simulator-mode">
      <label htmlFor={`${id}-mode`}>Cum ajunge pe ecrane</label>
      <select id={`${id}-mode`} aria-describedby={`${id}-mode-hint`} value={framing.mode}
        onChange={(event) => onChange({ ...framing, mode: event.currentTarget.value as ClipMode })}>
        {modes.map(({ value, label }) => <option key={value} value={value}>
          {value === 'auto' ? `Automat: ${resolveMode('auto', source) === 'direct' ? 'fișierul neschimbat (1:1)' : 'trei copii'}` : label}
        </option>)}
      </select>
      <p className="field-hint" id={`${id}-mode-hint`}>{modeHint(framing, mode, source)}</p>
    </div>
    {mode === 'copies' ? <>
      <div className="simulator-fits">
        {panelIds.map((panel) => {
          const outcome = fitOutcome(panel, signal, source, fits[panel])
          return <div className="form-field" key={panel}>
            <label htmlFor={`${id}-${panel}`}>{truckPanels[panel].label}</label>
            <select id={`${id}-${panel}`} aria-describedby={`${id}-${panel}-hint`} value={fits[panel]}
              onChange={(event) => onChange({ ...framing, fits: { ...fits, [panel]: event.currentTarget.value as Fit } })}>
              {(['cover', 'contain'] as const).map((fit) => <option key={fit} value={fit}>
                {fitLabels[fit]}{suggested[panel] === fit ? ' (sugerat)' : ''}
              </option>)}
            </select>
            <p className="field-hint" id={`${id}-${panel}-hint`}>{outcome ? fitText(outcome) : 'Imaginea nu ajunge până la acest ecran.'}</p>
          </div>
        })}
      </div>
      {framing.fits && <button type="button" className="ghost-button simulator-reset" onClick={() => onChange({ ...framing, fits: null })}>Folosește sugestiile</button>}
      {sameSize(source, canvas) && <p className="simulator-note">Fișierul are deja trei copii, dar playlistul din telefon îl pregătește încă o dată: pe fiecare ecran apar toate cele trei, micșorate. Pentru telefon folosește reclama originală.</p>}
      {problem && <p className="simulator-warning" role="status">{problem}</p>}
    </> : <p className="simulator-note">
      {sameSize(source, canvas)
        ? 'Așa apare în testul HDMI din telefon și în Redare pe ecran. Playlistul din telefon ar face din nou trei copii din el; alege „Trei copii” ca să vezi rezultatul.'
        : 'Videoclipul nu este mărit sau micșorat. Ce trece de marginea imaginii HDMI se pierde, iar ecranele la care nu ajunge rămân negre.'}
    </p>}
  </section>
}
