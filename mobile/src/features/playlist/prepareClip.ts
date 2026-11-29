import { screenMedia } from '../../../modules/screen-video/index'
import { renderVideo } from '../screen/renderVideo'
import { deleteVideo } from '../screen/videoFiles'
import type { LocalVideo, MediaInfo } from '../screen/types'
import { composeFor, preparationKey, suggestFits } from '../truck-screen/profile'
import type { TruckProfile } from '../truck-screen/profile'
import type { PlaylistItem, PlaylistStore } from './types'

let nextJob = 0

async function readSize(video: LocalVideo, signal: AbortSignal): Promise<MediaInfo> {
  if (!screenMedia) throw new Error('Pregătirea clipurilor necesită o versiune nouă a aplicației instalate.')
  const id = `playlist-probe-${Date.now()}-${++nextJob}`
  function cancel() { void screenMedia?.release(id).catch(() => {}) }
  signal.addEventListener('abort', cancel, { once: true })
  try {
    return await screenMedia.open(id, video.uri)
  } finally {
    signal.removeEventListener('abort', cancel)
    await screenMedia.release(id)
  }
}

/** Composes one clip for the truck's panels and saves the copy. The original is never changed. */
export async function prepareClip(store: PlaylistStore, item: PlaylistItem, profile: TruckProfile, signal: AbortSignal,
  onProgress: (fraction: number) => void) {
  const source = store.original(item)
  const info = await readSize(source, signal)
  signal.throwIfAborted()
  const fits = item.fits ?? suggestFits(profile, info)
  const composition = composeFor(profile, info, fits)
  const rendered = await renderVideo(`playlist-job-${Date.now()}-${++nextJob}`, source, `${item.id}.mp4`, composition, signal, onProgress)
  try {
    signal.throwIfAborted()
    return await store.setPrepared(item.id, fits, preparationKey(profile, fits), rendered, composition)
  } finally { await deleteVideo(rendered) }
}
