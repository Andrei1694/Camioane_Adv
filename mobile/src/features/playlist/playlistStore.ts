import { Directory, File, Paths } from 'expo-file-system'
import type { PanelFits } from '../truck-screen/profile'
import type { PlaylistItem, PlaylistStore, PreparedClip } from './types'
import { decodeRepeat, defaultRepeat } from './repeatPreference'

// Shared across hook instances, including navigation and rapid account changes.
const writes = new Map<string, Promise<unknown>>()
let nextFile = 0

function uniqueSuffix() {
  return `${Date.now()}-${++nextFile}-${Math.random().toString(36).slice(2)}`
}

function isFit(value: unknown): value is PanelFits['left'] {
  return value === 'cover' || value === 'contain'
}

function decodeFits(value: unknown): PanelFits | null {
  if (typeof value !== 'object' || value === null) return null
  const { left, back, right } = value as Record<string, unknown>
  return isFit(left) && isFit(back) && isFit(right) ? { left, back, right } : null
}

function decodePrepared(value: unknown, id: string): PreparedClip | null {
  if (typeof value !== 'object' || value === null) return null
  const { key, file, width, height, size } = value as Record<string, unknown>
  if (typeof key !== 'string' || typeof file !== 'string' || !new RegExp(`^prepared/${id}-[a-z0-9-]+\\.mp4$`).test(file)
    || typeof width !== 'number' || typeof height !== 'number' || typeof size !== 'number') return null
  return { key, file, width, height, size }
}

// Lists saved before clips were prepared have neither fits nor a prepared copy.
function decode(value: unknown): PlaylistItem | null {
  if (typeof value !== 'object' || value === null) return null
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || !/^[a-zA-Z0-9-]+$/.test(item.id)
    || typeof item.name !== 'string' || !item.name
    || (item.source !== 'device' && item.source !== 'server')
    || (item.fileId !== undefined && typeof item.fileId !== 'string')
    || (item.source === 'server' && !item.fileId)
    || typeof item.size !== 'number' || !Number.isSafeInteger(item.size) || item.size <= 0
    || typeof item.file !== 'string' || !['mp4', 'mov', 'm4v'].some((extension) => item.file === `videos/${item.id}.${extension}`)) return null
  return { id: item.id, name: item.name, source: item.source, fileId: item.fileId, size: item.size, file: item.file,
    fits: decodeFits(item.fits), prepared: decodePrepared(item.prepared, item.id) }
}

export function createPlaylistStore(userId: string, assertActive: () => void): PlaylistStore {
  if (!/^[a-zA-Z0-9_-]+$/.test(userId)) throw new Error('Identificatorul contului nu este valid.')
  const key = userId
  const root = new Directory(Paths.document, 'hdmi-playlist', key)
  const videos = new Directory(root, 'videos')
  const preparedClips = new Directory(root, 'prepared')
  const manifest = new File(root, 'playlist.json')
  const hold = new File(root, 'playback-held')
  const repeat = new File(root, 'repeat.json')
  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = (writes.get(key) ?? Promise.resolve()).catch(() => {}).then(() => {
      assertActive()
      return operation()
    })
    writes.set(key, next)
    void next.finally(() => { if (writes.get(key) === next) writes.delete(key) }).catch(() => {})
    return next
  }
  async function read(): Promise<PlaylistItem[]> {
    if (!manifest.exists) return []
    const value: unknown = JSON.parse(await manifest.text())
    if (!Array.isArray(value)) throw new Error('Playlistul salvat nu este valid.')
    const seen = new Set<string>()
    return value.flatMap((entry) => {
      const item = decode(entry)
      if (!item || seen.has(item.id) || !new File(root, item.file).exists) return []
      seen.add(item.id)
      const prepared = item.prepared && new File(root, item.prepared.file).exists ? item.prepared : null
      return [{ ...item, prepared }]
    })
  }
  async function save(items: PlaylistItem[]) {
    assertActive()
    root.create({ intermediates: true, idempotent: true })
    const temporary = new File(root, 'playlist.next.json')
    await temporary.write(JSON.stringify(items))
    assertActive()
    await temporary.move(manifest, { overwrite: true })
    return items
  }
  function discard(path: string) {
    const file = new File(root, path)
    if (file.exists) file.delete()
  }
  function change(id: string, next: (item: PlaylistItem) => PlaylistItem) {
    return enqueue(async () => save((await read()).map((item) => item.id === id ? next(item) : item)))
  }
  return {
    open: () => enqueue(async () => {
      const items = await read()
      const referenced = new Set(items.flatMap((item) => [item.file, ...item.prepared ? [item.prepared.file] : []]))
      for (const [name, directory] of [['videos', videos], ['prepared', preparedClips]] as const) {
        if (!directory.exists) continue
        for (const entry of directory.list()) {
          if (entry instanceof File && !referenced.has(`${name}/${entry.name}`)) entry.delete()
        }
      }
      return items
    }),
    load: () => enqueue(read),
    readRepeat() {
      if (!repeat.exists) return defaultRepeat
      const text = repeat.textSync()
      try { return decodeRepeat(JSON.parse(text)) } catch { return defaultRepeat }
    },
    saveRepeat(preference) {
      assertActive()
      root.create({ intermediates: true, idempotent: true })
      const temporary = new File(root, 'repeat.next.json')
      temporary.writeSync(JSON.stringify(preference))
      temporary.moveSync(repeat, { overwrite: true })
    },
    playbackHeld: () => hold.exists,
    setPlaybackHeld(held) {
      assertActive()
      if (held && !hold.exists) {
        root.create({ intermediates: true, idempotent: true })
        hold.create()
      } else if (!held && hold.exists) hold.delete()
    },
    original: (item) => ({ uri: new File(root, item.file).uri, name: item.name, size: item.size }),
    uri: (item) => {
      if (!item.prepared) throw new Error('Videoclipul nu este pregătit pentru ecranele dubei.')
      return new File(root, item.prepared.file).uri
    },
    addLocal: (video, source, fileId) => enqueue(async () => {
      const items = await read()
      assertActive()
      const original = new File(video.uri)
      if (!original.exists || !original.size) throw new Error('Alege un fișier video care nu este gol.')
      const id = uniqueSuffix()
      const extension = /\.(mov|m4v)$/i.exec(video.name)?.[1].toLowerCase() ?? 'mp4'
      const item: PlaylistItem = { id, name: video.name, source, fileId, size: original.size, file: `videos/${id}.${extension}`,
        fits: null, prepared: null }
      videos.create({ intermediates: true, idempotent: true })
      const destination = new File(root, item.file)
      await original.move(destination)
      try { return await save([...items, item]) } catch (error) {
        // This new file has never been handed to native playback.
        if (destination.exists) destination.delete()
        throw error
      }
    }),
    setFits: (id, fits) => change(id, (item) => ({ ...item, fits })),
    setPrepared: (id, fits, preparedKey, video, { width, height }) => enqueue(async () => {
      const items = await read()
      assertActive()
      if (!items.some((item) => item.id === id)) throw new Error('Videoclipul nu mai este în playlist.')
      const rendered = new File(video.uri)
      const prepared: PreparedClip = { key: preparedKey, file: `prepared/${id}-${uniqueSuffix()}.mp4`, width, height, size: rendered.size }
      preparedClips.create({ intermediates: true, idempotent: true })
      await rendered.move(new File(root, prepared.file))
      try { return await save(items.map((item) => item.id === id ? { ...item, fits, prepared } : item)) } catch (error) {
        discard(prepared.file)
        throw error
      }
    }),
    remove: (id) => enqueue(async () => {
      const items = await read()
      const item = items.find((entry) => entry.id === id)
      const next = await save(items.filter((entry) => entry.id !== id))
      if (item) discard(item.file)
      if (item?.prepared) discard(item.prepared.file)
      return next
    }),
    move: (from, to) => enqueue(async () => {
      const items = await read()
      if (!Number.isInteger(from) || !Number.isInteger(to) || !items[from] || !items[to]) return items
      const next = [...items]
      next.splice(to, 0, next.splice(from, 1)[0])
      return save(next)
    }),
  }
}
