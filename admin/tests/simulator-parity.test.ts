import { resolve } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import type { Rect, Size } from '../src/lib/framing'
import {
  canvas, composeCopies, copiesProblem, decodeSignal, defaultSignal, exactPanels, litRect, panelIds, panelLoss,
  rectLimits, stretchedPanels, suggestFits, truckPanels, validRect,
} from '../src/pages/SimulatorPage/truckScreen'
import type { PanelFits, TruckSignal } from '../src/pages/SimulatorPage/truckScreen'

type Profile = TruckSignal & { confirmed: boolean }
interface PhoneProfileModule {
  canvas: Size
  panels: { id: string, label: string, cm: Size }[]
  rectLimits: typeof rectLimits
  exactPanels: typeof exactPanels
  stretchedPanels: typeof stretchedPanels
  validRect: typeof validRect
  decodeProfile: (text: string) => Profile
  defaultProfile: () => Profile
  suggestFits: typeof suggestFits
  visibleRect: typeof litRect
  profileProblem: (profile: Profile) => string
  composeFor: (profile: Profile, source: Size, fits: PanelFits) => Size & { regions: ReturnType<typeof composeCopies> }
  lostPanels: (profile: Profile) => { label: string, pixels: Size, cm: Size }[]
}

let phone: PhoneProfileModule
beforeAll(async () => {
  // Mobile is a sibling checkout at test time and is outside the admin Docker build.
  const path = resolve(import.meta.dirname, '../../mobile/src/features/truck-screen/profile.ts')
  phone = await import(/* @vite-ignore */ path)
})

it('matches phone defaults, panel order, physical dimensions and calibration limits', () => {
  expect(canvas).toEqual(phone.canvas)
  expect(rectLimits).toEqual(phone.rectLimits)
  expect(panelIds.map((id) => ({ id, label: truckPanels[id].label, cm: truckPanels[id].cm }))).toEqual(phone.panels)
  expect(exactPanels()).toEqual(phone.exactPanels())
  expect(phone.defaultProfile()).toEqual({ ...defaultSignal(), confirmed: false })
  for (const n of [63, 64, 4096, 4097, 8192, 8193, 64.5]) {
    const rect = { x: 0, y: 0, width: n, height: 64 }
    expect(validRect(rect)).toBe(phone.validRect(rect))
    const input = { ...defaultSignal(), frame: { width: n, height: 64 } }
    if (decodeSignal(input)) expect(phone.decodeProfile(JSON.stringify(input))).toMatchObject(input)
    else expect(() => phone.decodeProfile(JSON.stringify(input))).toThrow()
  }
})

it.each([
  ['native', 2304, 512, false, 0],
  ['Full HD', 1920, 1080, false, 0],
  ['HD with a missing right screen', 1280, 720, false, 0],
  ['scaled on different axes', 1281, 721, true, 0],
  ['partly off the left edge', 1920, 1080, true, -83],
  ['beyond encoder limit', 5000, 1080, true, 0],
] as const)('matches visibility, loss, fit suggestions and composed regions for %s', (_name, width, height, stretch, offset) => {
  const frame = { width, height }
  expect(stretchedPanels(frame)).toEqual(phone.stretchedPanels(frame))
  const profile = { frame, panels: stretch ? stretchedPanels(frame) : exactPanels(), confirmed: false }
  profile.panels.left.x += offset
  const losses = phone.lostPanels(profile)
  for (const id of panelIds) {
    expect(litRect(profile.panels[id], frame)).toEqual(phone.visibleRect(profile.panels[id], frame))
    const loss = panelLoss(id, profile)
    const phoneLoss = losses.find(({ label }) => label === truckPanels[id].label)
    if (loss) expect(phoneLoss).toMatchObject(loss)
    else expect(phoneLoss).toBeUndefined()
  }
  expect(Boolean(copiesProblem(profile))).toBe(Boolean(phone.profileProblem(profile)))
  for (const source of [canvas, { width: 1920, height: 1080 }, { width: 600, height: 800 }]) {
    const suggested = suggestFits(profile, source)
    expect(suggested).toEqual(phone.suggestFits(profile, source))
    for (const fits of [suggested, { left: 'contain', back: 'cover', right: 'contain' } as const]) {
      const result = composeCopies(profile, source, fits)
      if (phone.profileProblem(profile)) {
        expect(() => phone.composeFor(profile, source, fits)).toThrow()
        expect(result).toEqual([])
      } else {
        expect(result).toEqual(phone.composeFor(profile, source, fits).regions)
      }
    }
  }
})

it.each([1, 32, 63, 64])('shows %i lit pixels while enforcing the phone minimum for prepared clips', (width) => {
  const profile = phone.defaultProfile()
  const rect: Rect = { ...profile.panels.right, x: profile.frame.width - width }
  profile.panels.right = rect
  const lit = { ...rect, width }
  expect(litRect(rect, profile.frame)).toEqual(lit)
  expect(phone.visibleRect(rect, profile.frame)).toEqual(width < 64 ? null : lit)
  expect(panelLoss('right', profile)?.pixels.width).toBe(rect.width - width)
  expect(phone.lostPanels(profile)[0].pixels.width).toBe(width < 64 ? rect.width : rect.width - width)
  expect(Boolean(copiesProblem(profile))).toBe(width < 64)
  expect(Boolean(phone.profileProblem(profile))).toBe(width < 64)
})
