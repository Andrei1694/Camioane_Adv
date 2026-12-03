import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState } from 'react-native'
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
 * While enabled, focused and in front, lists the newest server files every 5 s. MP4s uploaded after
 * the first check are imported one per check, oldest first, until they are prepared. A locked or
 * backgrounded phone catches up when it returns. Uploads made before the first check, or while the
 * app was closed, are added by hand. A failed import is retried on later checks, up to 3 times.
 */
export function useServerWatch(enabled: boolean, fleetStaff: boolean, prepared: (fileId: string) => boolean,
  importFile: (file: StoredFile, playNow: boolean) => Promise<ImportResult>) {
  // undefined until the first check; null when the server had no files then.
  const mark = useRef<Mark | null | undefined>(undefined)
  const queue = useRef(new Map<string, Queued>())

  const selectedApproval = useRef<string | null>(null)
  const campaignRetryAt = useRef(new Map<string, number>())

  async function queueUploads(signal: AbortSignal) {
    const { files } = await api.files(0, signal, pageSize)
    signal.throwIfAborted()
    if (mark.current === undefined) {
      mark.current = files[0] ? markOf(files[0]) : null
      return
    }
    const uploads = files.filter((file) => newer(file, mark.current ?? null))
    if (uploads[0]) mark.current = markOf(uploads[0])
    for (const file of uploads.reverse()) {
      if (!file.campaignPublishedAt && file.mimeType === 'video/mp4') queue.current.set(file.id, { file, attempts: 0 })
    }
  }

  // Fetch every page needed to find the next missing clip. The backend orders by approval time.
  async function nextCampaign(signal: AbortSignal) {
    let offset = 0
    for (;;) {
      const { files, total } = await api.fleetFiles(offset, signal)
      signal.throwIfAborted()
      for (const [index, file] of files.entries()) {
        const approval = file.id + '/' + file.campaignPublishedAt
        const select = offset === 0 && index === 0 && selectedApproval.current !== approval
        if ((select || !prepared(file.id)) && (campaignRetryAt.current.get(approval) ?? 0) <= Date.now()) {
          return { file, approval, select }
        }
      }
      offset += files.length
      if (!files.length || offset >= total) return null
    }
  }

  const check = useEffectEvent(async (signal: AbortSignal) => {
    const [, campaignResult] = await Promise.allSettled([
      queueUploads(signal), fleetStaff ? nextCampaign(signal) : Promise.resolve(null),
    ])
    signal.throwIfAborted()
    if (campaignResult.status === 'rejected') selectedApproval.current = null
    const campaign = campaignResult.status === 'fulfilled' ? campaignResult.value : null
    for (const id of queue.current.keys()) if (prepared(id)) queue.current.delete(id)
    const next = queue.current.values().next().value
    if (campaign && (campaign.select || !next)) {
      const result = await importFile(campaign.file, campaign.select)
      if (signal.aborted || result === 'busy') return
      if (result === 'done') {
        if (campaign.select) selectedApproval.current = campaign.approval
        campaignRetryAt.current.delete(campaign.approval)
      } else {
        // Let other missing clips proceed while this download or conversion waits for a retry.
        campaignRetryAt.current.set(campaign.approval, Date.now() + (result === 'cancelled' ? 300_000 : 60_000))
      }
      return
    }
    if (!next) return
    const result = await importFile(next.file, true)
    // Leaving the screen or the app cancels the import too: keep the file for when it returns.
    if (signal.aborted || result === 'busy') return
    if (result === 'failed' && ++next.attempts < maxAttempts) return
    queue.current.delete(next.file.id)
  })

  const focused = useIsFocused()
  // iOS cancels preparation in background, so a locked phone waits until it is unlocked.
  const [inFront, setInFront] = useState(AppState.currentState === 'active')
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => setInFront(state === 'active'))
    return () => listener.remove()
  }, [])
  const watching = enabled && focused && inFront
  useEffect(() => {
    if (!watching) return
    selectedApproval.current = null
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
