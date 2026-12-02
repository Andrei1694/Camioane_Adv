import type { Fit } from '../../lib/screenPreset'
import type { FitOutcome } from './truckScreen'

/** The phone playlist's own words, so both apps name the same choice alike. */
export const fitLabels: Record<Fit, string> = { cover: 'Umple, taie marginile', contain: 'Încape tot, cu benzi negre' }

// Smaller cuts and bars can't be noticed on the truck.
const minCut = 0.005
const minBarCm = 1

// Clips are centred, so each side gets half.
function cutPerSide(share: number) { return `${Math.max(1, Math.round(share * 50))}%` }
function barPerSide(cm: number) { return `${Math.max(1, Math.round(cm / 2))} cm` }

export function fitText({ cut, bars }: FitOutcome) {
  if (cut.width >= minCut) return `Se taie ${cutPerSide(cut.width)} din lățime în stânga și tot atât în dreapta.`
  if (cut.height >= minCut) return `Se taie ${cutPerSide(cut.height)} din înălțime sus și tot atât jos.`
  if (bars.width >= minBarCm) return `Rămân benzi negre de ${barPerSide(bars.width)} în stânga și în dreapta.`
  if (bars.height >= minBarCm) return `Rămân benzi negre de ${barPerSide(bars.height)} sus și jos.`
  return 'Se potrivește: nu se taie nimic și nu rămân benzi negre.'
}
