import type { RefObject } from 'react'
import { cabinet, formatSize, ledModule, litRect, panelIds, panelLoss, truckPanels } from '../truckScreen'
import type { PanelLoss, TruckSignal } from '../truckScreen'
import type { PanelCanvases } from '../useSimulatorDrawing'
import type { GridLines, Zoom } from '../useSimulatorSettings'
import type { Size } from '../../../lib/framing'

function Grid({ leds, cell, kind }: { leds: Size, cell: Size, kind: GridLines }) {
  return <div className={`simulator-grid simulator-grid-${kind}`} aria-hidden="true"
    style={{ backgroundSize: `${cell.width / leds.width * 100}% ${cell.height / leds.height * 100}%` }} />
}

function lostCm(value: number) {
  return value === 0 ? 'sub 1 cm' : `${value} cm`
}

function lossText({ pixels, cm }: PanelLoss) {
  return `Rămân stinși ${[
    pixels.width ? `${lostCm(cm.width)} din lățime (${pixels.width} px)` : '',
    pixels.height ? `${lostCm(cm.height)} din înălțime (${pixels.height} px)` : '',
  ].filter(Boolean).join(' și ')}: imaginea trimisă de telefon nu ajunge până aici.`
}

export default function PanelsView({ canvases, signal, grid, zoom }: {
  canvases: RefObject<PanelCanvases>
  signal: TruckSignal
  grid: GridLines
  zoom: Zoom
}) {
  return <div className="simulator-view">
    <div className={`simulator-panels simulator-panels-${zoom}`} role="group" aria-label="Ecranele camionului"
      // A scrolling area must be reachable by keyboard.
      tabIndex={zoom === 'leds' ? 0 : undefined}>
      {panelIds.map((id) => {
        const { label, place, cm, leds, edges } = truckPanels[id]
        const loss = panelLoss(id, signal)
        return <figure key={id} className={`simulator-panel simulator-panel-${id}`}>
          <figcaption>
            <span className="simulator-panel-name"><strong>{label}</strong>, {place}</span>
            <span className="num">{formatSize(cm)} cm</span>{' '}
            <span className="num">{formatSize(leds)} LED-uri</span>
          </figcaption>
          <div className="simulator-screen">
            <canvas ref={(element) => { canvases.current[id] = element }} width={leds.width} height={leds.height}
              role="img" aria-label={`Ecranul ${label.toLocaleLowerCase('ro')}, ${formatSize(cm)} cm`} />
            {grid === 'modules' && <Grid leds={leds} cell={ledModule} kind="modules" />}
            {grid !== 'off' && <Grid leds={leds} cell={cabinet} kind="cabinets" />}
          </div>
          <p className="simulator-edges" aria-hidden="true"><span>← {edges[0]}</span><span>{edges[1]} →</span></p>
          {loss && <p className="simulator-loss">
            {litRect(signal.panels[id], signal.frame) ? lossText(loss) : 'Tot ecranul rămâne stins: imaginea trimisă de telefon nu ajunge până la el.'}
          </p>}
        </figure>
      })}
    </div>
    <p className="simulator-note">
      Negru înseamnă LED-uri care nu luminează. {grid !== 'off' && 'Liniile albastre sunt doar ajutor. '}Săgețile spun ce se află dincolo de marginea ecranului, când stai cu fața la el.
    </p>
  </div>
}
