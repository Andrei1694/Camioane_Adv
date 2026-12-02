import { Link } from '@tanstack/react-router'
import { truckPanels } from '../truckScreen'

// The truck seen from above, cab at the top. Screens are to scale: 0.25 units per centimetre.
function TruckFromAbove() {
  const { left, back, right } = truckPanels
  const scale = 0.25
  const rear = { x: 57, y: 158 }
  const width = back.cm.width * scale
  return <svg className="simulator-truck" viewBox="0 0 164 172" role="img"
    aria-label="Camionul văzut de sus: ecranul din stânga pe partea șoferului, cel din spate în capăt, cel din dreapta pe partea pasagerului">
    <rect x={rear.x} y={4} width={width} height={42} rx={10} className="simulator-truck-body" />
    <rect x={rear.x} y={50} width={width} height={rear.y - 50} className="simulator-truck-body" />
    <text x={rear.x + width / 2} y={29} textAnchor="middle">cabină</text>
    <rect x={rear.x - 7} y={rear.y - left.cm.width * scale} width={7} height={left.cm.width * scale} className="simulator-truck-screen" />
    <rect x={rear.x} y={rear.y} width={width} height={7} className="simulator-truck-screen" />
    <rect x={rear.x + width} y={rear.y - right.cm.width * scale} width={7} height={right.cm.width * scale} className="simulator-truck-screen" />
    <text x={rear.x - 12} y={rear.y - left.cm.width * scale / 2} textAnchor="end">Stânga</text>
    <text x={rear.x + width / 2} y={rear.y - 8} textAnchor="middle">Spate</text>
    <text x={rear.x + width + 12} y={rear.y - right.cm.width * scale / 2}>Dreapta</text>
  </svg>
}

export default function SimulatorGuide({ open, helpId, onToggle }: { open: boolean, helpId: string, onToggle: (open: boolean) => void }) {
  return <details className="simulator-section simulator-guide" open={open}
    // The browser also reports the initial state, which is not a change.
    onToggle={(event) => { if (event.currentTarget.open !== open) onToggle(event.currentTarget.open) }}>
    <summary>Cum folosești simulatorul</summary>
    <div className="simulator-guide-content">
      <div>
        <ol className="simulator-steps">
          <li><strong>Adaugă un videoclip.</strong> Apasă „Adaugă din Fișiere” și alege un MP4. Dacă nu este acolo, încarcă-l mai întâi în <Link to="/files">Fișiere</Link>.</li>
          <li><strong>Apasă Redă.</strong> Videoclipul apare pe cele trei ecrane, cum l-ar arăta camionul. Se reia singur, fără sunet.</li>
          <li><strong>Caută ce nu e bine.</strong> Uită-te după text tăiat la margini, benzi negre și zone stinse. Ce rămâne stins scrie sub ecran, iar ce se taie scrie la „Încadrare”.</li>
          <li><strong>Încearcă altă încadrare.</strong> Pentru fiecare ecran alegi dacă videoclipul îl umple sau încape tot. Alegerea rămâne aici: pe camion o faci din nou, în playlistul din telefon.</li>
        </ol>
        <p><a href={`#${helpId}`}>Vezi toate explicațiile</a>: întrebări, cât de exact e și ce înseamnă fiecare cuvânt.</p>
      </div>
      <figure className="simulator-where">
        <TruckFromAbove />
        <figcaption className="simulator-note">Camionul văzut de sus. Toate ecranele au 200 cm înălțime, cam cât o ușă de interior.</figcaption>
      </figure>
    </div>
  </details>
}
