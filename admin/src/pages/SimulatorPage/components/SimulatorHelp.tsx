import type { ReactNode } from 'react'
import { fitLabels, fitText } from '../fitText'
import { canvas, defaultSignal, fitOutcome, formatSize, panelIds, suggestFits, truckPanels } from '../truckScreen'

const wideClip = { width: 1920, height: 1080 }

type Certainty = 'sure' | 'check' | 'missing'

const certainty: Record<Certainty, { label: string, pill: string }> = {
  sure: { label: 'Sigur', pill: 'pill-positive' },
  check: { label: 'De verificat', pill: 'pill-warning' },
  missing: { label: 'Nu e simulat', pill: 'pill-neutral' },
}

const accuracy: { what: string, level: Certainty, why: string }[] = [
  { what: 'Mărimea ecranelor în centimetri', level: 'sure', why: 'A fost măsurată pe camion, deci și proporțiile dintre ecrane sunt cele reale.' },
  { what: 'Cum sunt tăiate cele trei copii', level: 'sure', why: 'Se folosesc aceleași reguli ca în playlistul din telefon. Contează ca pozițiile ecranelor să fie aceleași ca în telefon.' },
  { what: 'Numărul de LED-uri', level: 'check', why: 'Este calculat din centimetri, la 2,56 LED-uri pe centimetru. Nu a fost citit pe camion.' },
  { what: 'Locul fiecărui ecran în imaginea HDMI', level: 'check', why: 'Se presupune că ecranele vin unul după altul, fără spații. Dacă pe camion e altfel, tăieturile și zonele stinse vor fi în alt loc.' },
  { what: 'Cabinetele și modulele din grilă', level: 'check', why: 'Mărimea lor este dedusă din fotografii.' },
  { what: 'Luminozitate, culori, soare, unghi de privire', level: 'missing', why: 'Monitorul tău nu luminează ca un ecran LED. Nu te baza pe simulator pentru culori.' },
  { what: 'Sacadări, întârzieri și probleme de cablu', level: 'missing', why: 'Țin de telefon, de adaptor și de cablu.' },
]

const words: { word: string, meaning: string }[] = [
  { word: 'LED', meaning: 'O luminiță care arată un singur punct de culoare. Imaginea este făcută din sute de mii.' },
  { word: 'Pixel (px)', meaning: 'Un punct dintr-o imagine. Pe camion, un pixel ajunge de obicei pe un LED.' },
  { word: 'Modul', meaning: 'O placă de 25 × 25 cm, cu 64 × 64 LED-uri.' },
  { word: 'Cabinet', meaning: 'O cutie de 50 × 100 cm, cu 8 module. Ecranele sunt făcute din cabinete alăturate.' },
  { word: 'Ecran sau panou', meaning: 'Toate LED-urile de pe o parte a camionului: stânga, spate sau dreapta.' },
  { word: 'HDMI', meaning: 'Cablul prin care telefonul trimite imaginea la camion.' },
  { word: 'Imagine HDMI, cadru sau mod HDMI', meaning: 'Imaginea întreagă trimisă prin cablu și mărimea ei, de exemplu 1920 × 1080 px.' },
  { word: 'TB60', meaning: 'Controlerul din camion. Primește imaginea și dă fiecărui ecran bucata lui.' },
  { word: '1:1', meaning: 'Fără mărire sau micșorare: un pixel din fișier rămâne un pixel în imaginea HDMI.' },
  { word: '16:9, 2:1, 3:2', meaning: 'Forma unei imagini: lățimea față de înălțime.' },
  { word: 'Playlist', meaning: 'O listă de videoclipuri care se redau pe rând și apoi de la capăt.' },
  { word: 'MP4', meaning: 'Tipul de fișier video pe care îl poate reda simulatorul.' },
]

function Question({ title, children }: { title: string, children: ReactNode }) {
  return <details className="simulator-question">
    <summary>{title}</summary>
    <div className="simulator-answer">{children}</div>
  </details>
}

/** What a usual wide clip loses on each screen, worked out with the rules the panels above use. */
function WideClipExample() {
  const signal = defaultSignal()
  const fits = suggestFits(signal, wideClip)
  return <ul>
    {panelIds.map((id) => {
      const outcome = fitOutcome(id, signal, wideClip, fits[id])
      return outcome && <li key={id}><strong>{truckPanels[id].label}</strong> ({formatSize(truckPanels[id].cm)} cm): {fitLabels[fits[id]].toLocaleLowerCase('ro')}. {fitText(outcome)}</li>
    })}
  </ul>
}

export default function SimulatorHelp({ id }: { id: string }) {
  return <section className="simulator-section simulator-help" id={id} aria-labelledby={`${id}-title`}>
    <div>
      <h2 id={`${id}-title`}>Explicații</h2>
      <p className="simulator-note">Pentru oricine, chiar dacă nu ai mai lucrat cu ecrane LED.</p>
    </div>

    <div>
      <Question title="Ce văd pe această pagină?">
        <p>Dreptunghiurile mari sunt cele trei ecrane ale camionului: stânga, spate și dreapta. Le vezi ca și cum ai sta cu fața la fiecare, puse unul lângă altul.</p>
        <p>Sunt la aceeași scară: un text de două ori mai mic aici este de două ori mai mic și pe camion.</p>
        <p>Fiecare ecran este făcut din LED-uri aflate la aproximativ 4 mm unul de altul. Simulatorul calculează ce culoare are fiecare. De aproape se văd punctele, iar de la câțiva metri imaginea pare continuă.</p>
      </Question>
      <Question title="Cum ajunge un videoclip pe LED-uri?">
        <ol>
          <li><strong>Videoclipul.</strong> Este un fișier MP4 din Fișiere.</li>
          <li><strong>Imaginea trimisă.</strong> Telefonul așază videoclipul într-o singură imagine lată și o trimite prin cablul HDMI. O vezi mai sus, la „Semnal HDMI”.</li>
          <li><strong>Împărțirea.</strong> Controlerul din camion, TB60, dă fiecărui ecran bucata lui din imagine.</li>
          <li><strong>LED-urile.</strong> Fiecare ecran își arată bucata, punct cu punct.</li>
        </ol>
        <p>Simulatorul face aceiași pași, în aceeași ordine.</p>
      </Question>
      <Question title="De ce apare același videoclip de trei ori?">
        <p>Camionul primește o singură imagine pentru toate ecranele. Dacă reclama ar fi întinsă pe toată imaginea, fiecare parte a camionului ar arăta doar o bucată din ea.</p>
        <p>De aceea aplicația din telefon pune trei copii, câte una pentru fiecare ecran. Reclama se vede astfel din orice parte.</p>
      </Question>
      <Question title="De ce se taie marginile sau apar benzi negre?">
        <p>Ecranele nu au forma videoclipului. Un videoclip obișnuit este lat (16:9). Ecranul din stânga este și mai lat (2:1), cel din dreapta este mai îngust (3:2), iar cel din spate este pătrat.</p>
        <p>Pentru fiecare ecran alegi una din două variante:</p>
        <ul>
          <li><strong>{fitLabels.cover}:</strong> tot ecranul este acoperit, dar ce nu încape se pierde.</li>
          <li><strong>{fitLabels.contain}:</strong> se vede tot videoclipul, dar o parte din ecran rămâne neagră.</li>
        </ul>
        <p>Aplicația sugerează prima variantă când se pierde cel mult un sfert din videoclip. De exemplu, un videoclip de {formatSize(wideClip)} px:</p>
        <WideClipExample />
      </Question>
      <Question title="De ce rămâne stinsă o parte din ecran?">
        <p>Cele trei ecrane au împreună {formatSize(canvas)} LED-uri. Dacă telefonul trimite o imagine mai îngustă, de exemplu Full HD (1920 × 1080 px), ea se termină înainte de capătul ecranului din dreapta. LED-urile de acolo nu primesc nimic și rămân stinse.</p>
        <p>Ca să verifici, alege la „Semnal HDMI” mărimea folosită de telefon. O găsești în aplicația din telefon, la Calibrare ecrane, lângă „Mod curent”.</p>
        <p>O zonă neagră poate fi și o bandă de la „{fitLabels.contain}”. Atunci nu apare niciun text roșu sub ecran.</p>
      </Question>
      <Question title="Ce videoclip merge cel mai bine?">
        <ul>
          <li>Un MP4 lat (16:9), cu textul și logoul departe de margini.</li>
          <li>Text mare: o literă de 10 cm are doar vreo 26 de LED-uri în înălțime, iar literele mici nu se pot citi.</li>
          <li>Pentru playlistul din telefon, folosește reclama originală. Un fișier deja compus pentru camion ({formatSize(canvas)} px) ar fi pregătit încă o dată: pe fiecare ecran ar apărea toate cele trei copii, micșorate.</li>
          <li>Un fișier făcut cu „Ecran camion” are copiile în pozițiile din configurația aleasă acolo. Dacă aici vezi o dungă neagră sau o bucată din copia vecină, pozițiile acelea nu se potrivesc cu ecranele.</li>
        </ul>
      </Question>
      <Question title="Se schimbă ceva pe camion sau în fișiere?">
        <p>Nu. Simulatorul doar arată. Nu trimite nimic la camion sau la telefon și nu modifică fișierele.</p>
        <p>De aceea, ce îți place aici trebuie ales din nou în aplicația din telefon.</p>
        <p>Grila, mărimea și semnalul HDMI se păstrează în acest browser. Lista de videoclipuri și încadrările se pierd când pleci de pe pagină.</p>
      </Question>
    </div>

    <div className="simulator-help-part">
      <h3 id={`${id}-accuracy`}>Cât de exact e simulatorul</h3>
      <table className="simulator-accuracy" aria-labelledby={`${id}-accuracy`}>
        <thead><tr><th scope="col">Ce</th><th scope="col">Cât de sigur</th><th scope="col">De ce</th></tr></thead>
        <tbody>
          {accuracy.map(({ what, level, why }) => <tr key={what}>
            <th scope="row">{what}</th>
            <td><span className={`pill ${certainty[level].pill}`}>{certainty[level].label}</span></td>
            <td>{why}</td>
          </tr>)}
        </tbody>
      </table>
    </div>

    <div className="simulator-help-part">
      <h3>Ce înseamnă cuvintele</h3>
      <dl className="simulator-words">
        {words.map(({ word, meaning }) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}
      </dl>
    </div>
  </section>
}
