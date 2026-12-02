import { useId, useState } from 'react'
import type { RefObject } from 'react'
import NumericField from '../../../components/NumericField'
import type { Rect, Size } from '../../../lib/framing'
import { canvas, defaultSignal, exactPanels, formatSize, frameLimits, panelIds, rectLimits, sameSize, stretchedPanels, truckPanels, validFrame, validPanels, validRect } from '../truckScreen'
import type { PanelId, TruckSignal } from '../truckScreen'
import SignalMap from './SignalMap'

const frames: { size: Size, note: string }[] = [
  { size: canvas, note: 'cât toate ecranele' },
  { size: { width: 1920, height: 1080 }, note: 'Full HD' },
  { size: { width: 1280, height: 720 }, note: 'HD' },
]
const fields: { key: keyof Rect, label: string }[] = [
  { key: 'x', label: 'De la stânga, X' }, { key: 'y', label: 'De sus, Y' },
  { key: 'width', label: 'Lățime' }, { key: 'height', label: 'Înălțime' },
]

function fieldRange(key: keyof Rect) {
  return key === 'x' || key === 'y'
    ? { min: -rectLimits.position, max: rectLimits.position }
    : { min: rectLimits.minSize, max: rectLimits.maxSize }
}

/** What the phone sends and where the TB60 reads each panel from it. */
export default function SignalPanel({ signal, picture, error, onChange }: {
  signal: TruckSignal
  picture: RefObject<HTMLCanvasElement | null>
  error: string
  onChange: (signal: TruckSignal) => void
}) {
  const id = useId()
  const preset = frames.find(({ size }) => sameSize(size, signal.frame))
  const [custom, setCustom] = useState(!preset)

  const [mappingRevision, setMappingRevision] = useState(0)
  const stretched = stretchedPanels(signal.frame)
  const canStretch = validPanels(stretched)

  function applyMapping(next: TruckSignal) {
    setMappingRevision((revision) => revision + 1)
    onChange(next)
  }
  function changeFrame(frame: Size) {
    if (validFrame(frame)) onChange({ ...signal, frame })
  }
  function changePanel(panel: PanelId, change: Partial<Rect>) {
    const rect = { ...signal.panels[panel], ...change }
    if (validRect(rect)) onChange({ ...signal, panels: { ...signal.panels, [panel]: rect } })
  }

  return <section className="simulator-section" aria-labelledby={`${id}-title`}>
    <div>
      <h2 id={`${id}-title`}>Semnal HDMI</h2>
      <p className="simulator-note">Telefonul trimite prin cablul HDMI o singură imagine. Controlerul din camion, TB60, dă fiecărui ecran bucata lui. Dacă nu știi ce să alegi aici, lasă valorile inițiale.</p>
    </div>
    <SignalMap signal={signal} picture={picture} />
    <div className="simulator-frame">
      <div className="form-field">
        <label htmlFor={`${id}-frame`}>Mărimea imaginii trimise</label>
        <select id={`${id}-frame`} aria-describedby={`${id}-frame-hint`} value={custom || !preset ? 'custom' : formatSize(preset.size)} onChange={(event) => {
          const next = frames.find(({ size }) => formatSize(size) === event.currentTarget.value)
          setCustom(!next)
          if (next) changeFrame({ ...next.size })
        }}>
          {frames.map(({ size, note }) => <option key={formatSize(size)} value={formatSize(size)}>{formatSize(size)} px, {note}</option>)}
          <option value="custom">Altă mărime</option>
        </select>
        <p className="field-hint" id={`${id}-frame-hint`}>În aplicația din telefon o găsești la Calibrare ecrane, lângă „Mod curent”. Dacă are sub {canvas.width} px în lățime sau sub {canvas.height} px în înălțime, o parte din LED-uri poate rămâne stinsă.</p>
      </div>
      {(custom || !preset) && <>
        <NumericField label="Lățimea imaginii (px)" value={signal.frame.width} min={frameLimits.min} max={frameLimits.max} integer
          onApply={(width) => changeFrame({ ...signal.frame, width })} />
        <NumericField label="Înălțimea imaginii (px)" value={signal.frame.height} min={frameLimits.min} max={frameLimits.max} integer
          onApply={(height) => changeFrame({ ...signal.frame, height })} />
      </>}
    </div>
    <div className="simulator-mapping" role="group" aria-labelledby={`${id}-mapping`}>
      <strong id={`${id}-mapping`}>Cum împarte TB60 imaginea</strong>
      <div className="simulator-actions">
        <button type="button" aria-describedby={`${id}-exact`} onClick={() => applyMapping({ ...signal, panels: exactPanels() })}>1 pixel HDMI = 1 LED</button>
        <button type="button" aria-describedby={`${id}-stretched`} disabled={!canStretch} onClick={() => applyMapping({ ...signal, panels: stretched })}>Întinde pe toată imaginea</button>
        <button type="button" className="text-button" onClick={() => { setCustom(false); applyMapping(defaultSignal()) }}>Revino la valorile inițiale</button>
      </div>
      <ul className="simulator-note">
        <li id={`${id}-exact`}><strong>1 pixel HDMI = 1 LED:</strong> ecranele iau punctele din imagine unul câte unul, de la colțul din stânga sus. Este varianta presupusă pentru camion.</li>
        <li id={`${id}-stretched`}><strong>Întinde pe toată imaginea:</strong> ecranele își împart toată imaginea. Alege-o doar dacă TB60 mărește sau micșorează imaginea.
          {!canStretch && ` Opțiunea este indisponibilă pentru această imagine. Limitele fiecărei zone sunt de ${rectLimits.minSize}–${rectLimits.maxSize} px pe latură și cel mult ${rectLimits.position} px de la origine pe fiecare axă.`}</li>
      </ul>
    </div>
    <details className="simulator-details">
      <summary>Locul fiecărui ecran în imagine (avansat)</summary>
      <p className="simulator-note">Pentru cine a fost la camion și a citit valorile din telefon, la Calibrare ecrane, cu imaginea de test „Cadre”. X este distanța de la marginea stângă a imaginii, iar Y de la marginea de sus, în pixeli. Scrie numărul și apasă Aplică. Se păstrează în acest browser.</p>
      <div className="simulator-rects">
        {panelIds.map((panel) => <fieldset key={panel}>
          <legend>{truckPanels[panel].label}</legend>
          {fields.map(({ key, label }) => <NumericField key={`${mappingRevision}-${key}`} label={`${label} (px)`} value={signal.panels[panel][key]}
            {...fieldRange(key)} integer onApply={(value) => changePanel(panel, { [key]: value })} />)}
        </fieldset>)}
      </div>
    </details>
    {error && <p className="request-error" role="alert">{error}</p>}
  </section>
}
