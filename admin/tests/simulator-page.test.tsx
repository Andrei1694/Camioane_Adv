import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from '../src/App'
import { api } from '../src/lib/api'
import { fitLabels, fitText } from '../src/pages/SimulatorPage/fitText'
import { defaultSignal, fitOutcome, formatSize, panelIds, suggestFits, truckPanels } from '../src/pages/SimulatorPage/truckScreen'
import { file, id, user } from './helpers/fixtures'
import { authenticate } from './helpers/render'
import { clip, openSimulator, simulatorFakes } from './helpers/simulator'

function referencesResolve(root: HTMLElement) {
  for (const element of root.querySelectorAll('[aria-describedby], [aria-labelledby], a[href^="#"]')) {
    for (const attr of ['aria-describedby', 'aria-labelledby', 'href']) {
      const value = element.getAttribute(attr)
      if (!value || attr === 'href' && !value.startsWith('#')) continue
      for (const target of value.replace(/^#/, '').split(/\s+/)) {
        expect(document.getElementById(target), `${attr}="${value}"`).toBeInTheDocument()
      }
    }
  }
}

it('opens both real routes from the sidebar and the MP4 row and only reads the chosen file', async () => {
  const movie = clip(7, 'Ad.mp4')
  const image = file()
  const otherVideo = file({ id: id(8), originalName: 'Ad.webm', mimeType: 'video/webm' })
  const { download, media } = simulatorFakes([movie, image, otherVideo])
  authenticate()
  vi.spyOn(api, 'me').mockResolvedValue(user())
  vi.spyOn(api, 'users').mockResolvedValue([user()])
  const upload = vi.spyOn(api, 'uploadFile')
  const remove = vi.spyOn(api, 'deleteFile')
  const actor = userEvent.setup()
  window.history.replaceState(null, '', '/dashboard')
  render(<App />)
  const sidebar = within(await screen.findByRole('complementary', { name: 'Bară laterală' }))
  await actor.click(await sidebar.findByRole('link', { name: 'Simulator ecran' }))
  expect(await screen.findByRole('heading', { name: 'Simulator ecran' })).toBeVisible()
  expect(window.location.pathname).toBe('/simulator')
  expect(download).not.toHaveBeenCalled()
  await actor.click(sidebar.getByRole('link', { name: 'Fișiere' }))
  const row = await screen.findByRole('row', { name: /Ad.mp4/ })
  for (const name of [/creative.png/, /Ad.webm/]) {
    expect(within(screen.getByRole('row', { name })).queryByRole('link', { name: /Simulează/ })).toBeNull()
  }
  const link = within(row).getByRole('link', { name: /Simulează/ })
  expect(link).toHaveAttribute('href', `/files/${movie.id}/simulator`)
  await actor.click(link)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Redă' })).toBeEnabled())
  expect(window.location.pathname).toBe(`/files/${movie.id}/simulator`)
  expect(download).toHaveBeenCalledWith(movie, expect.any(AbortSignal))
  const video = document.querySelector('video')!
  media.loadVideo(video)
  await actor.selectOptions(screen.getByLabelText('Cum ajunge pe ecrane'), 'direct')
  await actor.click(screen.getByRole('button', { name: 'Redă' }))
  media.startPlaying(video)
  await actor.click(screen.getByRole('button', { name: /Elimină.*Ad.mp4/ }))
  expect(screen.getByText(/Niciun videoclip adăugat/)).toBeVisible()
  expect(upload).not.toHaveBeenCalled()
  expect(remove).not.toHaveBeenCalled()
})

it.each(['OPERATOR', 'DRIVER', 'USER'] as const)('denies both real simulator routes to %s', async (role) => {
  const account = user({ role })
  authenticate(account)
  vi.spyOn(api, 'me').mockResolvedValue(account)
  const users = vi.spyOn(api, 'users')
  const files = vi.spyOn(api, 'files')
  const download = vi.spyOn(api, 'downloadFile')
  vi.spyOn(api, 'billing').mockResolvedValue(null)
  const actor = userEvent.setup()
  render(<App />)
  for (const path of ['/simulator', `/files/${id(3)}/simulator`]) {
    // Start from an allowed page so each denial proves a fresh redirect.
    await actor.click(await screen.findByRole('link', { name: 'Profil' }))
    expect(await screen.findByRole('heading', { name: 'Profil' })).toBeVisible()
    await act(async () => window.history.pushState(null, '', path))
    await waitFor(() => expect(window.location.pathname).toBe('/access-denied'))
    expect(await screen.findByRole('heading', { name: 'Este necesar accesul de administrator' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Simulator ecran' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Simulator ecran' })).toBeNull()
  }
  expect(users).not.toHaveBeenCalled()
  expect(files).not.toHaveBeenCalled()
  expect(download).not.toHaveBeenCalled()
})

it('resolves control descriptions, section labels and help links in empty, playable, invalid and picker states', async () => {
  const { actor, container, add, assigned, first, media } = await openSimulator()
  referencesResolve(container)
  await add('A.mp4')
  await assigned(first, 3)
  media.loadVideo(first)
  referencesResolve(container)
  await actor.selectOptions(screen.getByLabelText('Mărimea imaginii trimise'), 'custom')
  const width = screen.getByLabelText('Lățimea imaginii (px)')
  await actor.clear(width)
  await actor.type(width, '1{Enter}')
  expect(width).toHaveAccessibleDescription(/număr întreg/)
  referencesResolve(container)
  await actor.click(screen.getByRole('button', { name: 'Adaugă din Fișiere' }))
  expect(screen.getByRole('dialog')).toBeVisible()
  referencesResolve(container)
})

it('explains the same computed crop and borders as the live framing controls for a Full HD clip', async () => {
  const { actor, assigned, first, media } = await openSimulator({ linked: true })
  await assigned(first, 3)
  const source = { width: 1920, height: 1080 }
  media.loadVideo(first, source.width, source.height)
  const question = screen.getByText('De ce se taie marginile sau apar benzi negre?')
  await actor.click(question)
  const example = within(question.closest('details')!)
  const framing = within(screen.getByRole('region', { name: 'Încadrare' }))
  const signal = defaultSignal()
  const fits = suggestFits(signal, source)
  for (const id of panelIds) {
    const { label, cm } = truckPanels[id]
    const outcome = fitText(fitOutcome(id, signal, source, fits[id])!)
    const row = example.getByText(label).closest('li')
    expect(row).toHaveTextContent(`${label} (${formatSize(cm)} cm): ${fitLabels[fits[id]].toLocaleLowerCase('ro')}. ${outcome}`)
    expect(framing.getByLabelText(label)).toHaveAccessibleDescription(outcome)
  }
})
