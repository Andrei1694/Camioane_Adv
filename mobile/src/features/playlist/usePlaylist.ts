import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { getDocumentAsync } from 'expo-document-picker'
import { launchImageLibraryAsync, UIImagePickerPreferredAssetRepresentationMode, VideoExportPreset } from 'expo-image-picker'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { hdmiPlayer } from '../../../modules/hdmi-player'
import { useCurrentUser } from '../../auth/currentUser'
import { useSession } from '../../auth/session'
import { api } from '../../lib/api'
import { isPlaylistVideo } from '../../lib/file'
import type { StoredFile } from '../../lib/file'
import { deleteVideo } from '../screen/videoFiles'
import { abortError, mediaError } from '../screen/types'
import type { LocalVideo } from '../screen/types'
import { preparationKey, profileProblem } from '../truck-screen/profile'
import type { PanelFits } from '../truck-screen/profile'
import { useTruckProfile } from '../truck-screen/useTruckProfile'
import { createPlaylistStore } from './playlistStore'
import { prepareClip } from './prepareClip'
import { useHdmiPlaylist } from './useHdmiPlaylist'
import { useServerWatch } from './useServerWatch'
import type { ImportResult } from './useServerWatch'
import type { PlaylistItem } from './types'

let nextWake = 0

async function pickDocuments(): Promise<LocalVideo[]> {
  const result = await getDocumentAsync({ type: 'video/*', multiple: true, copyToCacheDirectory: true })
  return result.canceled ? [] : result.assets.map((asset) => ({ uri: asset.uri, name: asset.name, size: asset.size ?? 0 }))
}

async function pickPhotos(): Promise<LocalVideo[]> {
  // Originals, not a second transcode: the clips are converted for the panels anyway.
  const result = await launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: true, orderedSelection: true,
    videoExportPreset: VideoExportPreset.Passthrough,
    preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Current })
  if (result.canceled) return []
  return result.assets.map((asset, index) => ({
    uri: asset.uri, name: asset.fileName || `Videoclip ${index + 1}${/\.[a-z0-9]+$/i.exec(asset.uri)?.[0] ?? '.mp4'}`, size: asset.fileSize ?? 0,
  }))
}

export function usePlaylist() {
  const user = useCurrentUser()
  const revision = useSession((state) => state.revision)
  const preview = useSession((state) => state.session?.kind === 'preview')
  const expired = useSession((state) => state.expired)
  const store = useMemo(() => createPlaylistStore(user.id, () => {
    if (useSession.getState().revision !== revision) throw abortError()
  }), [user.id, revision])
  const [items, setItems] = useState<PlaylistItem[] | null>(null)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState('')
  const [progress, setProgress] = useState(0)
  const operation = useRef<AbortController | null>(null)
  const focused = useRef(false)
  const { profile, error: profileError, update: updateProfile } = useTruckProfile()
  // Only clips composed for the current calibration and fits ever reach HDMI.
  const playable = useMemo(() => items && profile
    ? items.filter((item) => item.fits && item.prepared?.key === preparationKey(profile, item.fits)) : null, [items, profile])
  const pending = items && playable ? items.filter((item) => !playable.includes(item)) : []
  const hdmi = useHdmiPlaylist(playable, store, profile?.frame ?? null)
  const working = !!phase

  useEffect(() => {
    if (!working) return
    const tag = `playlist-work-${++nextWake}`
    const activation = new AbortController()
    void activateKeepAwakeAsync(tag).then(() => {
      if (activation.signal.aborted) void deactivateKeepAwake(tag).catch(() => {})
    }).catch(() => {})
    return () => { activation.abort(); void deactivateKeepAwake(tag).catch(() => {}) }
  }, [working])

  useEffect(() => {
    let alive = true
    void store.open().then((next) => { if (alive) setItems(next) }).catch((failure) => {
      if (alive) setError(mediaError(failure))
    })
    return () => { alive = false }
  }, [store])

  useFocusEffect(useCallback(() => {
    focused.current = true
    const cancel = () => { focused.current = false; operation.current?.abort() }
    const unsubscribe = useSession.subscribe((state) => { if (state.revision !== revision) cancel() })
    return () => { cancel(); unsubscribe() }
  }, [revision]))

  // Edits keep the truck playing. The changed list then replaces the playing one and resumes.
  async function run(label: string, work: (signal: AbortSignal) => Promise<void>): Promise<ImportResult> {
    if (!hdmiPlayer || !items || !hdmi.ready || hdmi.busy || operation.current || !focused.current) return 'busy'
    const controller = new AbortController()
    operation.current = controller
    setError('')
    setPhase(label)
    setProgress(0)
    let result: ImportResult = 'done'
    try {
      await work(controller.signal)
    } catch (failure) {
      result = controller.signal.aborted ? 'cancelled' : 'failed'
      if (!controller.signal.aborted && useSession.getState().revision === revision) setError(mediaError(failure))
    } finally {
      // Refresh from disk even when an import partially succeeded or navigation cancelled it.
      if (useSession.getState().revision === revision) {
        try {
          const next = await store.load()
          if (focused.current) setItems(next)
        } catch (failure) { if (focused.current) setError(mediaError(failure)) }
      }
      if (operation.current === controller) {
        operation.current = null
        setPhase('')
      }
    }
    return result
  }

  async function prepareAll(list: PlaylistItem[], signal: AbortSignal) {
    const problem = profile ? profileProblem(profile) : 'Calibrarea ecranelor nu este încă citită.'
    if (!profile || problem) throw new Error(problem)
    const failures: string[] = []
    for (const [index, item] of list.entries()) {
      signal.throwIfAborted()
      setPhase(`Se pregătește pentru ecrane ${index + 1} din ${list.length}: ${item.name}`)
      setProgress(0)
      try {
        await prepareClip(store, item, profile, signal, (fraction) => { if (!signal.aborted) setProgress(fraction) })
      } catch (failure) {
        if (signal.aborted) throw failure
        failures.push(`„${item.name}”: ${mediaError(failure)}`)
      }
    }
    if (failures.length) throw new Error(failures.join('\n'))
  }

  function addLocal(label: string, pick: () => Promise<LocalVideo[]>) {
    return run(label, async (signal) => {
      const copies = await pick()
      const added: PlaylistItem[] = []
      try {
        for (const [index, copy] of copies.entries()) {
          signal.throwIfAborted()
          if (!/\.(mp4|mov|m4v)$/i.test(copy.name)) {
            throw new Error(`„${copy.name}” nu este un fișier MP4, MOV sau M4V. Fișierele adăugate anterior au fost păstrate.`)
          }
          const saved = await store.addLocal(copy, 'device')
          if (!signal.aborted) setItems(saved)
          added.push(saved[saved.length - 1])
          setProgress((index + 1) / copies.length)
        }
      } finally {
        // Successful moves leave no cache file. Cancelled/unprocessed copies are removed too.
        for (const copy of copies) await deleteVideo(copy)
      }
      if (added.length) await prepareAll(added, signal)
    })
  }

  async function download(file: StoredFile, signal: AbortSignal) {
    const video = await api.downloadFile(file, { signal, onProgress: (fraction) => {
      if (!signal.aborted) setProgress(fraction)
    } })
    let saved: PlaylistItem[]
    try {
      signal.throwIfAborted()
      saved = await store.addLocal(video, 'server', file.id)
    } finally { await deleteVideo(video) }
    if (!signal.aborted) setItems(saved)
    return saved[saved.length - 1]
  }

  /**
   * playNow: the server check's new uploads go on screen as soon as they are prepared. A copy left
   * unprepared by an interrupted import is prepared again rather than downloaded twice.
   */
  function addServer(file: StoredFile, playNow = false) {
    const existing = (file.campaignPublishedAt || playNow) ? items?.find((item) => item.fileId === file.id) : undefined
    return run(existing ? 'Se pregătește pentru ecrane…' : `Se descarcă „${file.originalName}”…`, async (signal) => {
      if (preview) throw new Error('Fișierele de pe server nu sunt disponibile în contul de previzualizare.')
      if (!isPlaylistVideo(file)) throw new Error('Alege un videoclip disponibil pentru playlist.')
      const added = existing ?? await download(file, signal)
      if (!playable?.some((item) => item.id === added.id)) await prepareAll([added], signal)
      signal.throwIfAborted()
      if (playNow) hdmi.startWith(added.id)
    })
  }

  function preparePending() {
    return run('Se pregătește pentru ecrane…', async (signal) => {
      await prepareAll(pending, signal)
    })
  }

  function setFits(id: string, fits: PanelFits) {
    return run('Se salvează încadrarea…', async () => {
      await store.setFits(id, fits)
    })
  }

  function remove(id: string) {
    return run('Se elimină…', async (signal) => {
      // Detachment is acknowledged by prepare before the store may delete the files.
      await hdmi.replace(playable!.filter((item) => item.id !== id), true)
      signal.throwIfAborted()
      const saved = await store.remove(id)
      if (!signal.aborted) setItems(saved)
    })
  }

  function move(from: number, to: number) {
    return run('Se schimbă ordinea…', async (signal) => {
      const saved = await store.move(from, to)
      if (!signal.aborted) setItems(saved)
    })
  }

  useServerWatch(!preview && !expired && !!playable, user.role !== 'USER',
    (fileId) => !!playable?.some((item) => item.fileId === fileId), addServer)

  /** Keeps the panel positions but composes clips for the frame the display gives now. */
  function adoptFrame() {
    const display = hdmi.status.display
    if (profile && display) updateProfile({ ...profile, frame: { width: display.width, height: display.height }, confirmed: false })
  }

  return { items, playable, pending, profile, profileError, hdmi, preview, expired, phase, progress, error, busy: working || hdmi.busy,
    clipUri: store.uri, addDocuments: () => addLocal('Se adaugă din Fișiere…', pickDocuments), addPhotos: () => addLocal('Se adaugă din Poze…', pickPhotos),
    addServer, preparePending, setFits, remove, move, adoptFrame, cancel: () => operation.current?.abort() }
}
