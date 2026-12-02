import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import SimulatorPage from '../src/pages/SimulatorPage/SimulatorPage'
import { defaultSignal } from '../src/pages/SimulatorPage/truckScreen'
import { openSimulator } from './helpers/simulator'
import { renderPage } from './helpers/render'

const storageKey = 'camioane.simulator.v1'
const stretch = 'Întinde pe toată imaginea'
const exact = '1 pixel HDMI = 1 LED'
const reset = 'Revino la valorile inițiale'
const preset = 'Mărimea imaginii trimise'
const leftX = 'De la stânga, X (px)'

function button(name: string) { return screen.getByRole('button', { name }) }

async function edit(input: HTMLElement, value: string) {
  const actor = userEvent.setup()
  await actor.clear(input)
  await actor.type(input, value)
}

async function leftFields() {
  await userEvent.click(screen.getByText('Locul fiecărui ecran în imagine (avansat)'))
  return within(screen.getByRole('group', { name: 'Stânga' }))
}

it.each([[287, 512], [6145, 512], [2304, 4097]])('prevents an unsavable stretched mapping for %i × %i and retains settings after reload', async (width, height) => {
  const { actor, unmount } = await openSimulator()
  await actor.selectOptions(screen.getByLabelText('Grilă'), 'off')
  await actor.selectOptions(screen.getByLabelText('Mărime'), 'leds')
  await actor.click(screen.getByText('Cum folosești simulatorul'))
  await actor.selectOptions(screen.getByLabelText(preset), 'custom')
  const field = width === 2304 ? 'Înălțimea imaginii (px)' : 'Lățimea imaginii (px)'
  await edit(screen.getByRole('spinbutton', { name: field }), String(width === 2304 ? height : width) + '{Enter}')
  expect(button(stretch)).toBeDisabled()
  expect(button(stretch)).toHaveAccessibleDescription(/limite/i)
  await actor.click(button(stretch))
  unmount()
  await renderPage(<SimulatorPage />)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByLabelText('Grilă')).toHaveValue('off')
  expect(screen.getByLabelText('Mărime')).toHaveValue('leds')
  expect(screen.getByText('Cum folosești simulatorul').closest('details')).not.toHaveAttribute('open')
  expect(screen.getByRole('img', { name: `Imaginea HDMI, ${width} × ${height} px` })).toBeVisible()
})

it.each([reset, exact, stretch])('%s replaces invalid panel drafts even when the applied value stays the same', async (action) => {
  await openSimulator()
  const left = await leftFields()
  await edit(left.getByLabelText(leftX), '4100{Enter}')
  expect(left.getByRole('alert')).toHaveTextContent('întreg')
  await userEvent.click(button(action))
  expect(left.getByLabelText(leftX)).toHaveValue(0)
  expect(left.queryByRole('alert')).toBeNull()
})

it('describes a one-pixel loss on each axis in centimetres', async () => {
  await openSimulator()
  const left = await leftFields()
  await edit(left.getByLabelText(leftX), '-1{Enter}')
  await edit(left.getByLabelText('De sus, Y (px)'), '-1{Enter}')
  expect(screen.getByText(/Rămân stinși/)).toHaveTextContent('sub 1 cm din lățime (1 px) și sub 1 cm din înălțime (1 px)')
})

it('updates the zoom and grid descriptions and makes the LED scroller keyboard reachable', async () => {
  const { actor } = await openSimulator()
  const grid = screen.getByLabelText('Grilă')
  const zoom = screen.getByLabelText('Mărime')
  const scroller = screen.getByRole('group', { name: 'Ecranele camionului' })
  expect(scroller).not.toHaveAttribute('tabindex')
  expect(grid).toHaveAccessibleDescription(/Cutiile cu LED/)
  await actor.selectOptions(grid, 'modules')
  expect(grid).toHaveAccessibleDescription(/Plăcile mici/)
  await actor.selectOptions(zoom, 'leds')
  expect(zoom).toHaveAccessibleDescription(/Derulează în lateral/)
  await actor.tab()
  expect(scroller).toHaveFocus()
  await actor.selectOptions(grid, 'off')
  expect(grid).toHaveAccessibleDescription(/fără linii/)
  expect(screen.queryByText(/Liniile albastre/)).toBeNull()
})

it('shows preset geometry and lost LEDs, then stretches and restores the original mapping', async () => {
  const { actor } = await openSimulator()
  const select = screen.getByLabelText(preset)
  await actor.selectOptions(select, '1280 × 720')
  expect(screen.getByText(/Tot ecranul rămâne stins/)).toBeVisible()
  await actor.selectOptions(select, '1920 × 1080')
  expect(screen.getByText(/150 cm din lățime \(384 px\)/)).toBeVisible()
  const hdmi = screen.getByRole('img', { name: 'Imaginea HDMI, 1920 × 1080 px' })
  expect(hdmi).toHaveStyle({ left: '0%', top: '0%', height: '100%' })
  expect(parseFloat(hdmi.style.width)).toBeCloseTo(100 * 1920 / 2304)
  const map = within(hdmi.closest('figure')!)
  const right = map.getByText('Dreapta').parentElement!
  expect(parseFloat(right.style.left)).toBeCloseTo(100 * 1536 / 2304)
  expect(parseFloat(right.style.width)).toBeCloseTo(100 / 3)
  expect(map.getByText(/Zona hașurată/)).toBeVisible()
  await actor.click(button(stretch))
  expect(map.queryByText(/Zona hașurată/)).toBeNull()
  expect(hdmi).toHaveStyle({ width: '100%' })
  await actor.click(button(exact))
  expect(map.getByText(/Zona hașurată/)).toBeVisible()
  await actor.click(button(reset))
  expect(select).toHaveValue('2304 × 512')
})

it('applies only integer positions within the inclusive limits on Enter or Aplică', async () => {
  await openSimulator()
  const left = await leftFields()
  const x = left.getByLabelText(leftX)
  for (const invalid of ['-4097', '4097', '1.5']) {
    await edit(x, invalid + '{Enter}')
    expect(x).toBeInvalid()
    expect(left.getByRole('alert')).toHaveTextContent('între -4096 și 4096')
    expect(localStorage.getItem(storageKey)).toBeNull()
  }
  await edit(x, '-4096')
  await userEvent.click(left.getByRole('button', { name: `Aplică ${leftX}` }))
  expect(x).toBeValid()
  expect(JSON.parse(localStorage.getItem(storageKey)!).signal.panels.left.x).toBe(-4096)
  await edit(x, '4096{Enter}')
  expect(JSON.parse(localStorage.getItem(storageKey)!).signal.panels.left.x).toBe(4096)
})

it.each(['{', 'null', JSON.stringify({ signal: { frame: {}, panels: {} }, grid: 'off' })])('recovers from invalid stored settings %s', async (stored) => {
  localStorage.setItem(storageKey, stored)
  await openSimulator()
  expect(screen.getByRole('alert')).toHaveTextContent('Setările salvate nu au putut fi citite')
  expect(screen.getByLabelText(preset)).toHaveValue('2304 × 512')
  expect(screen.getByLabelText('Grilă')).toHaveValue('cabinets')
})

it('uses defaults for unknown grid and zoom values while preserving a valid signal', async () => {
  localStorage.setItem(storageKey, JSON.stringify({ signal: { ...defaultSignal(), frame: { width: 720, height: 480 } }, grid: 'bad', zoom: 'bad' }))
  await openSimulator()
  expect(screen.getByLabelText('Grilă')).toHaveValue('cabinets')
  expect(screen.getByLabelText('Mărime')).toHaveValue('fit')
  expect(screen.getByLabelText('Lățimea imaginii (px)')).toHaveValue(720)
})

it('remains usable when storage reads and writes throw', async () => {
  const get = Storage.prototype.getItem
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key) {
    if (key === storageKey) throw new Error('blocked')
    return get.call(this, key)
  })
  const { actor } = await openSimulator()
  expect(screen.getByRole('alert')).toHaveTextContent('citite')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  await actor.selectOptions(screen.getByLabelText('Mărime'), 'leds')
  expect(screen.getByRole('alert')).toHaveTextContent('Modificarea este temporară')
  expect(screen.getByLabelText('Mărime')).toHaveValue('leds')
})

it('saves the guide only after a toggle and restores both choices', async () => {
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const { actor, unmount } = await openSimulator()
  const summary = screen.getByText('Cum folosești simulatorul')
  expect(summary.closest('details')).toHaveAttribute('open')
  // Let the browser deliver the initial toggle for the open details.
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  expect(write.mock.calls.filter(([key]) => key === storageKey)).toHaveLength(0)
  await actor.click(summary)
  await waitFor(() => expect(JSON.parse(localStorage.getItem(storageKey)!).guide).toBe(false))
  unmount()
  await renderPage(<SimulatorPage />)
  const restored = screen.getByText('Cum folosești simulatorul')
  expect(restored.closest('details')).not.toHaveAttribute('open')
  await actor.click(restored)
  await waitFor(() => expect(JSON.parse(localStorage.getItem(storageKey)!).guide).toBe(true))
})
