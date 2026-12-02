import type { CSSProperties, RefObject } from 'react'
import type { Rect } from '../../../lib/framing'
import { formatSize, panelIds, panelLoss, truckPanels } from '../truckScreen'
import type { TruckSignal } from '../truckScreen'

/** The smallest area holding the HDMI picture and every screen, which may reach past it. */
function mapArea({ frame, panels }: TruckSignal): Rect {
  const rects = [{ x: 0, y: 0, ...frame }, ...panelIds.map((id) => panels[id])]
  const x = Math.min(...rects.map((rect) => rect.x))
  const y = Math.min(...rects.map((rect) => rect.y))
  return {
    x, y,
    width: Math.max(...rects.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...rects.map((rect) => rect.y + rect.height)) - y,
  }
}

/** The live HDMI picture, with the part each screen takes from it. */
export default function SignalMap({ signal, picture }: { signal: TruckSignal, picture: RefObject<HTMLCanvasElement | null> }) {
  const area = mapArea(signal)
  const lost = panelIds.some((id) => panelLoss(id, signal))

  function position({ x, y, width, height }: Rect): CSSProperties {
    return {
      left: `${(x - area.x) / area.width * 100}%`, top: `${(y - area.y) / area.height * 100}%`,
      width: `${width / area.width * 100}%`, height: `${height / area.height * 100}%`,
    }
  }

  return <figure className="simulator-map">
    <div className="simulator-map-area" style={{ aspectRatio: `${area.width} / ${area.height}`, maxWidth: `${area.width / area.height * 320}px` }}>
      {panelIds.map((id) => <div key={id} className="simulator-map-dark" style={position(signal.panels[id])} />)}
      <canvas ref={picture} width={signal.frame.width} height={signal.frame.height} style={position({ x: 0, y: 0, ...signal.frame })}
        role="img" aria-label={`Imaginea HDMI, ${formatSize(signal.frame)} px`} />
      {panelIds.map((id) => <div key={id} className="simulator-map-panel" style={position(signal.panels[id])}>
        <span>{truckPanels[id].label}</span>
      </div>)}
    </div>
    <figcaption className="simulator-note">
      Imaginea pe care o trimite telefonul. Fiecare chenar este bucata pe care o arată un ecran.
      {lost && ' Zona hașurată este în afara imaginii: acolo LED-urile rămân stinse.'}
    </figcaption>
  </figure>
}
