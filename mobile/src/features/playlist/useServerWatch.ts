import { useEffect, useEffectEvent, useRef } from 'react'
import { useIsFocused } from 'expo-router'
import { api } from '../../lib/api'
import type { StoredFile } from '../../lib/file'

const checkInterval = 5000
// Uploads arrive at the top of the newest-first list, so a small page keeps checks light on mobile data.
const pageSize = 10
const maxAttempts = 3

export type ImportResult = 'busy' | 'done' | 'failed' | 'cancelled'
interface Mark { time: number; id: string }
interface Queued { file: StoredFile; attempts: number }

function markOf(file: StoredFile): Mark {
  return { time: Date.parse(file.createdAt), id: file.id }
}

function newer(file: StoredFile, mark: Mark | null) {
  if (!mark) return true
  const time = Date.parse(file.createdAt)
  // The API lists newest first, with descending IDs breaking timestamp ties.
  return time > mark.time || (time === mark.time && file.id > mark.id)
}

/**
 * While enabled and focused, lists the newest server files every 5 s. MP4s uploaded after the
 * first check are imported one per check, oldest first. Uploads made before it, or while the app
 * was closed, are added by hand. A failed import is retried on later checks, up to 3 times.
 */
export function useServerWatch(enabled: boolean, inPlaylist: (fileId: string) => boolean,
  importFile: (file: StoredFile) => Promise<ImportResult>) {
  // undefined until the first check; null when the server had no files then.
  const mark = useRef<Mark | null | undefined>(undefined)
  const queue = useRef(new Map<string, Queued>())

  const check = useEffectEvent(async (signal: AbortSignal) => {
    const { files } = await api.files(0, signal, pageSize)
    if (mark.current === undefined) {
      mark.current = files[0] ? markOf(files[0]) : null
      return
    }
    const uploads = files.filter((file) => newer(file, mark.current ?? null))
    if (uploads[0]) mark.current = markOf(uploads[0])
    for (const file of uploads.reverse()) {
      if (file.mimeType === 'video/mp4') queue.current.set(file.id, { file, attempts: 0 })
    }
    for (const id of queue.current.keys()) if (inPlaylist(id)) queue.current.delete(id)
    const next = queue.current.values().next().value
    if (!next) return
    const result = await importFile(next.file)
    // Leaving the screen cancels the import too: keep the file for when the playlist returns.
    if (signal.aborted || result === 'busy') return
    if (result === 'failed' && ++next.attempts < maxAttempts) return
    queue.current.delete(next.file.id)
  })

  const focused = useIsFocused()
  const watching = enabled && focused
  useEffect(() => {
    if (!watching) return
    const controller = new AbortController()
    const timer = { id: undefined as ReturnType<typeof setTimeout> | undefined }
    async function loop() {
      try { await check(controller.signal) } catch { /* Offline or slow server: try again at the next check. */ }
      if (!controller.signal.aborted) timer.id = setTimeout(() => void loop(), checkInterval)
    }
    void loop()
    return () => { controller.abort(); clearTimeout(timer.id) }
  }, [watching])
}
