import { useEffect, useId, useRef, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import FilePickerDialog from '../../components/FilePickerDialog'
import { useDisplayPlayback } from '../../lib/useDisplayPlayback'
import { defaultFraming } from './truckScreen'
import type { ClipFraming } from './truckScreen'
import { useClips } from './useClips'
import type { Clip } from './useClips'
import { useSimulatorDrawing } from './useSimulatorDrawing'
import type { PanelCanvases } from './useSimulatorDrawing'
import { useSimulatorSettings } from './useSimulatorSettings'
import type { GridLines, Zoom } from './useSimulatorSettings'
import ClipFramingPanel from './components/ClipFramingPanel'
import ClipList from './components/ClipList'
import PanelsView from './components/PanelsView'
import SignalPanel from './components/SignalPanel'
import SimulatorGuide from './components/SimulatorGuide'
import SimulatorHelp from './components/SimulatorHelp'
import SimulatorTransport from './components/SimulatorTransport'
import './SimulatorPage.css'

// This page is its own output; the playback hook only needs the window that shows the video.
const output = { window }

const helpId = 'simulator-help'

const gridOptions: { value: GridLines, label: string, hint: string }[] = [
  { value: 'cabinets', label: 'Cabinete 50 × 100 cm', hint: 'Cutiile cu LED-uri din care e făcut ecranul. Liniile te ajută să măsori din ochi și nu apar pe camion.' },
  { value: 'modules', label: 'Module 25 × 25 cm', hint: 'Plăcile mici din fiecare cabinet, câte 8. Liniile te ajută să măsori din ochi și nu apar pe camion.' },
  { value: 'off', label: 'Fără grilă', hint: 'Doar imaginea, fără linii ajutătoare.' },
]
const zoomOptions: { value: Zoom, label: string, hint: string }[] = [
  { value: 'fit', label: 'Încape în pagină', hint: 'Vezi toate ecranele odată, micșorate la fel.' },
  { value: 'leds', label: '1 LED = 1 pixel', hint: 'Vezi fiecare LED ca un punct de pe monitor. Derulează în lateral pentru restul ecranelor.' },
]

function hintOf<T>(options: { value: T, hint: string }[], selected: T) {
  return options.find(({ value }) => value === selected)?.hint
}

function idleReason(clips: Clip[]) {
  if (!clips.length) return 'Ecranele sunt negre pentru că nu ai adăugat încă un videoclip.'
  return clips.some(({ loading }) => loading)
    ? 'Ecranele rămân negre până se descarcă videoclipul.'
    : 'Ecranele sunt negre pentru că niciun videoclip din listă nu poate fi redat.'
}

export default function SimulatorPage() {
  const { fileId } = useParams({ strict: false })
  return <SimulatorWorkspace key={fileId ?? 'empty'} fileId={fileId} />
}

function SimulatorWorkspace({ fileId }: { fileId?: string }) {
  const ids = useId()
  const canvases = useRef<PanelCanvases>({ left: null, back: null, right: null })
  const picture = useRef<HTMLCanvasElement>(null)
  const [picking, setPicking] = useState(false)
  const [framings, setFramings] = useState<Record<string, ClipFraming>>({})
  const { settings, error, update } = useSimulatorSettings()
  const { clips, items, add, remove, move } = useClips(fileId)
  const playback = useDisplayPlayback(output)
  const { prepare, first, second } = playback

  useEffect(() => { prepare(items, true) }, [items, prepare])
  useSimulatorDrawing(playback, settings.signal, framings, canvases, picture)

  const current = playback.items[playback.index]

  return <section className="simulator">
    <header className="page-heading">
      <div>
        <h1>Simulator ecran</h1>
        <p className="page-description">Vezi cum va arăta un videoclip pe cele trei ecrane ale camionului. Totul rulează în browser: nimic nu se trimite pe camion și fișierele nu se modifică.</p>
      </div>
      <button type="button" onClick={() => setPicking(true)}>Adaugă din Fișiere</button>
    </header>

    <SimulatorGuide open={settings.guide} helpId={helpId} onToggle={(guide) => update({ guide })} />

    <div className="simulator-options">
      <div className="form-field">
        <label htmlFor={`${ids}-grid`}>Grilă</label>
        <select id={`${ids}-grid`} aria-describedby={`${ids}-grid-hint`} value={settings.grid} onChange={(event) => update({ grid: event.currentTarget.value as GridLines })}>
          {gridOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <p className="field-hint" id={`${ids}-grid-hint`}>{hintOf(gridOptions, settings.grid)}</p>
      </div>
      <div className="form-field">
        <label htmlFor={`${ids}-zoom`}>Mărime</label>
        <select id={`${ids}-zoom`} aria-describedby={`${ids}-zoom-hint`} value={settings.zoom} onChange={(event) => update({ zoom: event.currentTarget.value as Zoom })}>
          {zoomOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <p className="field-hint" id={`${ids}-zoom-hint`}>{hintOf(zoomOptions, settings.zoom)}</p>
      </div>
    </div>

    <PanelsView canvases={canvases} signal={settings.signal} grid={settings.grid} zoom={settings.zoom} />
    <video ref={first} hidden muted playsInline preload="auto" />
    <video ref={second} hidden muted playsInline preload="auto" />
    <SimulatorTransport playback={playback} idleReason={idleReason(clips)} />

    <p className="simulator-caveat">Mărimile în centimetri sunt măsurate pe camion. Numărul de LED-uri și locul fiecărui ecran în imagine sunt calculate și trebuie încă verificate pe camion. Luminozitatea, culorile și unghiul de privire nu sunt simulate. <a href={`#${helpId}-accuracy`}>Cât de exact e simulatorul</a></p>

    <section className="simulator-section" aria-labelledby={`${ids}-clips`}>
      <div>
        <h2 id={`${ids}-clips`}>Videoclipuri</h2>
        <p className="simulator-note">Se redau de sus în jos, apoi de la capăt. Lista se golește când pleci de pe pagină, dar fișierele rămân în Fișiere.</p>
      </div>
      <ClipList clips={clips} currentId={current?.id} onMove={move} onRemove={remove} />
    </section>

    {current && playback.video && <ClipFramingPanel name={current.name} source={playback.video} signal={settings.signal}
      framing={framings[current.id] ?? defaultFraming}
      onChange={(framing) => setFramings((value) => ({ ...value, [current.id]: framing }))} />}

    <SignalPanel signal={settings.signal} picture={picture} error={error} onChange={(signal) => update({ signal })} />

    <SimulatorHelp id={helpId} />

    {picking && <FilePickerDialog selectedIds={new Set(clips.map(({ id }) => id))} onSelect={add} onClose={() => setPicking(false)} />}
  </section>
}
