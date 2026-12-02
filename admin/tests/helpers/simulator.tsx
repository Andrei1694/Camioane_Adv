import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, vi } from 'vitest'
import SimulatorPage from '../../src/pages/SimulatorPage/SimulatorPage'
import { api } from '../../src/lib/api'
import { file, id } from './fixtures'
import { authenticate, renderPage } from './render'
import { installMedia } from './media'
import { installCanvas } from './canvas'

export function clip(n: number, name: string) {
  return file({ id: id(n), originalName: name, mimeType: 'video/mp4' })
}

export function simulatorFakes(files = [clip(3, 'A.mp4')]) {
  const media = installMedia()
  const canvas = installCanvas()
  const listFiles = vi.spyOn(api, 'files').mockImplementation(async ({ offset, limit }) => ({
    files: files.slice(offset, offset + limit), total: files.length,
  }))
  const download = vi.spyOn(api, 'downloadFile').mockImplementation(async (stored) => new Blob([stored.id], { type: 'video/mp4' }))
  return { media, canvas, listFiles, download }
}

export async function openSimulator({ files = [clip(3, 'A.mp4')], linked = false, downloadFile }: {
  files?: ReturnType<typeof file>[], linked?: boolean, downloadFile?: typeof api.downloadFile
} = {}) {
  authenticate()
  const fakes = simulatorFakes(files)
  if (downloadFile) fakes.download.mockImplementation(downloadFile)
  const actor = userEvent.setup()
  const view = await renderPage(<SimulatorPage />, { path: linked ? '/files/$fileId/simulator' : '/simulator' })
  const [first, second] = view.container.querySelectorAll('video')
  async function add(...names: string[]) {
    await actor.click(screen.getByRole('button', { name: 'Adaugă din Fișiere' }))
    const picker = within(await screen.findByRole('dialog'))
    for (const name of names) {
      const row = (await picker.findByText(name, { selector: 'strong' })).closest('li')!
      await actor.click(within(row).getByRole('button', { name: /^Alege/ }))
    }
    await actor.click(picker.getByRole('button', { name: 'Închide lista de fișiere' }))
  }
  async function assigned(video: HTMLVideoElement, n: number) {
    await waitFor(() => expect(video).toHaveAttribute('data-item-id', id(n)))
  }
  return { ...view, ...fakes, actor, add, assigned, first, second }
}
