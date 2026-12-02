import { expect, it } from 'vitest'
import { placement } from '../src/lib/framing'
import { fitText } from '../src/pages/SimulatorPage/fitText'
import {
  cabinet, canvas, composeCopies, copiesProblem, decodeSignal, defaultSignal, exactPanels, fitOutcome, frameLimits,
  ledModule, litRect, panelIds, panelLoss, rectLimits, resolveMode, stretchedPanels, suggestFits, truckPanels, validFrame, validPanels, validRect,
} from '../src/pages/SimulatorPage/truckScreen'
import type { PanelFits } from '../src/pages/SimulatorPage/truckScreen'

const source = { width: 200, height: 100 }
const mixed: PanelFits = { left: 'cover', back: 'contain', right: 'cover' }

it('joins the measured panels at 2.56 LEDs per cm with whole cabinets and eight modules per cabinet', () => {
  expect(panelIds).toEqual(['left', 'back', 'right'])
  expect(cabinet).toEqual({ width: 128, height: 256 })
  expect(ledModule).toEqual({ width: 64, height: 64 })
  expect(cabinet.width * cabinet.height / (ledModule.width * ledModule.height)).toBe(8)
  const panels = exactPanels()
  let x = 0
  for (const id of panelIds) {
    const { cm, leds } = truckPanels[id]
    expect(leds).toEqual({ width: cm.width * 2.56, height: cm.height * 2.56 })
    expect(leds.width % cabinet.width).toBe(0)
    expect(leds.height % cabinet.height).toBe(0)
    expect(panels[id]).toEqual({ x, y: 0, ...leds })
    x += leds.width
  }
  expect(canvas).toEqual({ width: 2304, height: 512 })
  expect(x).toBe(canvas.width)
  expect(panelIds.map((id) => panels[id].height)).toEqual([512, 512, 512])
})

it.each([287, 288, 1281, 1919, 1920, 6144, 8191])('scales shared edges once at width %i', (width) => {
  const { left, back, right } = stretchedPanels({ width, height: 721 })
  expect(left.x).toBe(0)
  expect(left.x + left.width).toBe(back.x)
  expect(back.x + back.width).toBe(right.x)
  expect(right.x + right.width).toBe(width)
  for (const panel of [left, back, right]) expect(panel).toMatchObject({ y: 0, height: 721 })
})

it.each([[286, 64, true], [287, 512, false], [288, 512, true], [6144, 4096, true], [6145, 512, false], [288, 4097, false]] as const)(
  'checks the rounded stretched rectangles at %i × %i', (width, height, valid) => {
    const frame = { width, height }
    const panels = stretchedPanels(frame)
    expect(validPanels(panels)).toBe(valid)
    expect(Boolean(decodeSignal({ frame, panels }))).toBe(valid)
  },
)

it('accepts inclusive calibration limits and rejects fractional, nonfinite and out-of-range values on either axis', () => {
  expect(rectLimits).toEqual({ position: 4096, minSize: 64, maxSize: 4096 })
  expect(frameLimits).toEqual({ min: 64, max: 8192 })
  for (const key of ['width', 'height']) {
    for (const n of [63, 64.5, 8193, NaN, Infinity]) expect(validFrame({ ...canvas, [key]: n })).toBe(false)
    for (const n of [64, 8192]) expect(validFrame({ ...canvas, [key]: n })).toBe(true)
    for (const n of [63, 65.5, 4097, NaN]) expect(validRect({ ...exactPanels().left, [key]: n })).toBe(false)
    for (const n of [64, 4096]) expect(validRect({ ...exactPanels().left, [key]: n })).toBe(true)
  }
  for (const key of ['x', 'y']) {
    for (const n of [-4097, 4097, 0.1]) expect(validRect({ ...exactPanels().left, [key]: n })).toBe(false)
    for (const n of [-4096, 4096]) expect(validRect({ ...exactPanels().left, [key]: n })).toBe(true)
  }
})

it('decodes complete signals without coercing malformed input or sharing the defaults', () => {
  const signal = defaultSignal()
  signal.panels.left.x = -12
  const loaded = decodeSignal(JSON.parse(JSON.stringify(signal)))
  expect(loaded).toEqual(signal)
  expect(defaultSignal().panels.left.x).toBe(0)
  for (const input of [null, [], {}, 0, { ...signal, frame: [] }, { ...signal, frame: { width: 63, height: 64 } },
    { ...signal, panels: { ...signal.panels, back: null } }, { ...signal, panels: { ...signal.panels, right: { ...signal.panels.right, x: '10' } } },
    { ...signal, panels: { ...signal.panels, left: { ...signal.panels.left, height: 4097 } } }]) expect(decodeSignal(input)).toBeNull()
})

it('computes lit pixels and physical loss for full HD, HD and a negative offset', () => {
  const signal = defaultSignal()
  expect(panelLoss('right', signal)).toBeNull()
  signal.frame = { width: 1920, height: 1080 }
  expect(litRect(signal.panels.right, signal.frame)).toEqual({ x: 1536, y: 0, width: 384, height: 512 })
  expect(panelLoss('right', signal)).toEqual({ pixels: { width: 384, height: 0 }, cm: { width: 150, height: 0 } })
  expect(copiesProblem(signal)).toBe('')
  signal.frame = { width: 1280, height: 720 }
  expect(litRect(signal.panels.right, signal.frame)).toBeNull()
  expect(panelLoss('right', signal)).toEqual({ pixels: { width: 768, height: 512 }, cm: { width: 300, height: 200 } })
  expect(copiesProblem(signal)).toContain('Dreapta')
  Object.assign(signal.panels.left, { x: -256, y: -128 })
  expect(litRect(signal.panels.left, signal.frame)).toEqual({ x: 0, y: 0, width: 768, height: 384 })
  expect(panelLoss('left', signal)).toEqual({ pixels: { width: 256, height: 128 }, cm: { width: 100, height: 50 } })
})

it.each(['width', 'height'] as const)('requires at least 64 visible pixels of %s for copies and caps the encoded side at 4096', (axis) => {
  const signal = defaultSignal()
  const origin = axis === 'width' ? 'x' : 'y'
  signal.panels.right[origin] = signal.frame[axis] - 63
  expect(litRect(signal.panels.right, signal.frame)?.[axis]).toBe(63)
  expect(copiesProblem(signal)).toContain('Dreapta')
  expect(composeCopies(signal, source, mixed)).toEqual([])
  expect(fitOutcome('right', signal, source, 'cover')).toBeNull()
  signal.panels.right[origin]--
  expect(copiesProblem(signal)).toBe('')
  signal.frame[axis] = 8192
  signal.panels.right[origin] = 4096 - signal.panels.right[axis]
  expect(copiesProblem(signal)).toBe('')
  signal.panels.right[origin]++
  expect(copiesProblem(signal)).toContain('4096 px')
})

it('allows exactly 25% crop in either direction and switches to contain just beyond it', () => {
  for (const [width, height, fit] of [[3, 4, 'cover'], [4, 3, 'cover'], [299, 400, 'contain'], [401, 300, 'contain']] as const) {
    expect(suggestFits(defaultSignal(), { width, height }).back).toBe(fit)
  }
})

it('centres both cropped source rectangles and letterboxed destinations', () => {
  const region = { x: 10, y: 20, width: 100, height: 100 }
  expect(placement(200, 100, region, 'cover')).toEqual({ sx: 50, sy: 0, sw: 100, sh: 100, dx: 10, dy: 20, dw: 100, dh: 100 })
  expect(placement(100, 200, region, 'contain')).toEqual({ sx: 0, sy: 0, sw: 100, sh: 200, dx: 35, dy: 20, dw: 50, dh: 100 })
})

it('places three independently fitted copies in left, rear and right order', () => {
  expect(composeCopies(defaultSignal(), source, mixed)).toEqual([
    { sx: 0, sy: 0, sw: 200, sh: 100, dx: 0, dy: 0, dw: 1024, dh: 512 },
    { sx: 0, sy: 0, sw: 200, sh: 100, dx: 1024, dy: 128, dw: 512, dh: 256 },
    { sx: 25, sy: 0, sw: 150, sh: 100, dx: 1536, dy: 0, dw: 768, dh: 512 },
  ])
})

it('fits in physical centimetres when one HDMI axis is halved and the other doubled', () => {
  const frame = { width: 1152, height: 1024 }
  expect(composeCopies({ frame, panels: stretchedPanels(frame) }, source, mixed)).toEqual([
    { sx: 0, sy: 0, sw: 200, sh: 100, dx: 0, dy: 0, dw: 512, dh: 1024 },
    { sx: 0, sy: 0, sw: 200, sh: 100, dx: 512, dy: 256, dw: 256, dh: 512 },
    { sx: 25, sy: 0, sw: 150, sh: 100, dx: 768, dy: 0, dw: 384, dh: 1024 },
  ])
})

it.each([
  [200, 100, 'cover', 'Se taie 25% din lățime în stânga și tot atât în dreapta.'],
  [100, 200, 'cover', 'Se taie 25% din înălțime sus și tot atât jos.'],
  [200, 100, 'contain', 'Rămân benzi negre de 50 cm sus și jos.'],
  [100, 200, 'contain', 'Rămân benzi negre de 50 cm în stânga și în dreapta.'],
  [100, 100, 'cover', 'Se potrivește: nu se taie nimic și nu rămân benzi negre.'],
] as const)('describes a %i × %i clip with %s on the rear screen', (width, height, fit, words) => {
  expect(fitText(fitOutcome('back', defaultSignal(), { width, height }, fit)!)).toBe(words)
})

it('automatically uses 1:1 only at the exact canvas size and honours both manual modes', () => {
  expect(resolveMode('auto', canvas)).toBe('direct')
  for (const size of [{ ...canvas, width: 2303 }, { ...canvas, height: 513 }]) {
    expect(resolveMode('auto', size)).toBe('copies')
    expect(resolveMode('direct', size)).toBe('direct')
  }
  expect(resolveMode('copies', canvas)).toBe('copies')
})
