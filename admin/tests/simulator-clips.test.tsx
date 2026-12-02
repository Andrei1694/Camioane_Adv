import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import App from '../src/App'
import { api, ApiError } from '../src/lib/api'
import { queryClient } from '../src/lib/queryClient'
import { deferred, file, user } from './helpers/fixtures'
import { authenticate } from './helpers/render'
import { clip, openSimulator, simulatorFakes } from './helpers/simulator'

const files = [clip(3, 'First.mp4'), clip(4, 'Next.mp4'), clip(5, 'Last.mp4')]
function playlist() { return within(screen.getByRole('list', { name: 'Ordinea videoclipurilor' })) }
function names() { return playlist().getAllByRole('listitem').map((item) => item.querySelector('strong')?.textContent) }

it('opens a file link, adds several clips without duplicates, reorders and removes them', async () => {
  const { actor, add, assigned, first, download } = await openSimulator({ files, linked: true })
  await assigned(first, 3)
  expect(names()).toEqual(['First.mp4'])
  await add('Next.mp4', 'First.mp4', 'Last.mp4', 'Next.mp4')
  expect(names()).toEqual(['First.mp4', 'Next.mp4', 'Last.mp4'])
  expect(download).toHaveBeenCalledTimes(3)
  expect(playlist().getByRole('button', { name: /Sus.*First/ })).toBeDisabled()
  expect(playlist().getByRole('button', { name: /Jos.*Last/ })).toBeDisabled()
  await actor.click(playlist().getByRole('button', { name: /Jos.*Next/ }))
  expect(names()).toEqual(['First.mp4', 'Last.mp4', 'Next.mp4'])
  await actor.click(playlist().getByRole('button', { name: /Elimină.*Last/ }))
  expect(names()).toEqual(['First.mp4', 'Next.mp4'])
})

it.each([
  { files: [file()], message: 'Pot fi redate doar videoclipuri MP4.' },
  { files: [], message: 'Fișierul nu mai apare în Fișiere sau linkul este incorect.' },
])('explains an unusable link without offering a retry: $message', async ({ files, message }) => {
  const { download } = await openSimulator({ files, linked: true })
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(screen.queryByRole('button', { name: 'Reîncearcă' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Redă' })).toBeDisabled()
  expect(download).not.toHaveBeenCalled()
})

it('retries a failed download and enables playback after it succeeds', async () => {
  const pending = deferred<Blob>()
  const downloadFile = vi.fn<typeof api.downloadFile>().mockReturnValueOnce(pending.promise).mockResolvedValue(new Blob())
  const { actor, assigned, first } = await openSimulator({ linked: true, downloadFile })
  expect(screen.getByRole('button', { name: 'Redă' })).toHaveAccessibleDescription(/până se descarcă/)
  await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce())
  await act(async () => pending.reject(new ApiError(503, 'Download failed')))
  expect(await screen.findByRole('alert')).toHaveTextContent('Download failed')
  await actor.click(screen.getByRole('button', { name: 'Reîncearcă' }))
  await assigned(first, 3)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('button', { name: 'Redă' })).toBeEnabled()
  expect(downloadFile).toHaveBeenCalledTimes(2)
})

it.each(['playing', 'paused'] as const)('keeps the %s clip at its position when another download completes', async (phase) => {
  const pending = deferred<Blob>()
  const { actor, add, media, assigned, first, second } = await openSimulator({
    files, linked: true, downloadFile: async (item) => item.id === files[1].id ? pending.promise : new Blob(),
  })
  await assigned(first, 3)
  media.loadVideo(first)
  await actor.click(screen.getByRole('button', { name: 'Redă' }))
  media.startPlaying(first)
  if (phase === 'paused') await actor.click(screen.getByRole('button', { name: 'Pauză' }))
  first.currentTime = 11
  fireEvent.timeUpdate(first)
  const source = first.src
  await add('Next.mp4')
  const scrubber = screen.getByRole('slider')
  expect(scrubber).toHaveValue('11')
  await act(async () => pending.resolve(new Blob()))
  await assigned(second, 4)
  expect(scrubber).toHaveValue('11')
  expect(first.currentTime).toBe(11)
  expect(first.src).toBe(source)
  expect(first.paused).toBe(phase === 'paused')
  expect(media.play).toHaveBeenCalledTimes(1)
  expect(first.loop).toBe(false)
  media.loadVideo(second)
  if (phase === 'paused') await actor.click(screen.getByRole('button', { name: 'Redă' }))
  media.endVideo(first)
  media.startPlaying(second)
  expect(playlist().getByRole('listitem', { current: true })).toHaveTextContent('Next.mp4')
})

it('retains the second video slot when an earlier download shifts the playing index', async () => {
  const pending = deferred<Blob>()
  const { actor, add, media, assigned, first, second } = await openSimulator({
    files, downloadFile: async (item) => item.id === files[0].id ? pending.promise : new Blob(),
  })
  await add('First.mp4', 'Next.mp4', 'Last.mp4')
  await assigned(first, 4)
  await assigned(second, 5)
  media.loadVideo(second)
  await actor.click(screen.getByRole('button', { name: 'Următor' }))
  await actor.click(screen.getByRole('button', { name: 'Redă' }))
  media.startPlaying(second)
  second.currentTime = 8
  fireEvent.timeUpdate(second)
  const source = second.src
  await act(async () => pending.resolve(new Blob()))
  await assigned(first, 3)
  expect(second.src).toBe(source)
  expect(screen.getByRole('slider')).toHaveValue('8')
  expect(playlist().getByRole('listitem', { current: true })).toHaveTextContent('Last.mp4')
  media.loadVideo(first)
  media.endVideo(second)
  media.startPlaying(first)
  expect(playlist().getByRole('listitem', { current: true })).toHaveTextContent('First.mp4')
})

it('pages the picker, disables non-MP4 choices and can retry a list error', async () => {
  const { actor, listFiles } = await openSimulator({ files: [file(), ...Array.from({ length: 50 }, (_, i) => clip(i + 10, `Clip ${i}.mp4`))] })
  listFiles.mockRejectedValueOnce(new ApiError(503, 'List unavailable'))
  await actor.click(screen.getByRole('button', { name: 'Adaugă din Fișiere' }))
  const picker = within(screen.getByRole('dialog'))
  expect(await picker.findByRole('alert')).toHaveTextContent('List unavailable')
  await actor.click(picker.getByRole('button', { name: 'Reîncearcă' }))
  expect(await picker.findByRole('button', { name: /Alege.*creative.png/ })).toBeDisabled()
  await actor.click(picker.getByRole('button', { name: /Înainte/ }))
  expect(await picker.findByRole('button', { name: /Alege.*Clip 49.mp4/ })).toBeEnabled()
  expect(listFiles).toHaveBeenCalledWith({ limit: 50, offset: 50 }, expect.any(AbortSignal))
  await actor.click(picker.getByRole('button', { name: /Înapoi/ }))
  expect(await picker.findByText('creative.png', { selector: 'strong' })).toBeVisible()
})

it('drops the list, pending downloads and clip URLs on sign-out', async () => {
  const revision = authenticate()
  const { download } = simulatorFakes(files)
  vi.spyOn(api, 'me').mockResolvedValue(user())
  vi.spyOn(api, 'users').mockResolvedValue([user()])
  const pending = deferred<Blob>()
  download.mockResolvedValueOnce(new Blob()).mockReturnValueOnce(pending.promise)
  const actor = userEvent.setup()
  render(<App />)
  await actor.click(await screen.findByRole('link', { name: 'Simulator ecran' }))
  await actor.click(await screen.findByRole('button', { name: 'Adaugă din Fișiere' }))
  const picker = within(screen.getByRole('dialog'))
  await actor.click(await picker.findByRole('button', { name: /Alege.*First.mp4/ }))
  await actor.click(picker.getByRole('button', { name: /Alege.*Next.mp4/ }))
  await actor.click(picker.getByRole('button', { name: 'Închide lista de fișiere' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Redă' })).toBeEnabled())
  const signal = download.mock.calls[1][1]
  await actor.click(screen.getByRole('button', { name: 'Deconectare' }))
  expect(await screen.findByRole('heading', { name: 'Autentificare' })).toBeVisible()
  expect(signal?.aborted).toBe(true)
  expect(URL.revokeObjectURL).toHaveBeenCalledWith(vi.mocked(URL.createObjectURL).mock.results[0].value)
  await act(async () => pending.resolve(new Blob()))
  expect(queryClient.getQueriesData({ queryKey: ['file-content', revision] })).toEqual([])
  expect(screen.queryByRole('list', { name: 'Ordinea videoclipurilor' })).toBeNull()
})
