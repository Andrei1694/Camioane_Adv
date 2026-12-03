import { maxVideoUploadBytes } from '../../lib/submissions'

export const videoPickerAccept = 'video/mp4,video/quicktime,.mp4,.mov'
export type VideoSelectionFailure = 'fileEmpty' | 'fileTooLarge' | 'fileFormat' | 'fileUnavailable'

export class VideoSelectionError extends Error {
  readonly code: VideoSelectionFailure

  constructor(code: VideoSelectionFailure) {
    super(code)
    this.name = 'VideoSelectionError'
    this.code = code
  }
}

async function readSample(blob: Blob, signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<ArrayBuffer>((resolve, reject) => {
    function aborted() { reject(signal.reason) }
    signal.addEventListener('abort', aborted, { once: true })
    // Citim doar un eșantion mic, fără să copiem întregul original în memoria JS.
    blob.arrayBuffer().then(resolve, reject).finally(() => signal.removeEventListener('abort', aborted))
  })
}

/** Păstrăm metadatele și verificăm accesul la fișier înainte de încărcare.
 * Inputul nativ trebuie să păstreze selecția până la terminarea transferului. */
export async function prepareVideoUpload(source: File, signal: AbortSignal) {
  try {
    const size = source.size
    const name = source.name.trim() || 'videoclip.mp4'
    const type = source.type.toLowerCase().split(';')[0].trim()
    if (!Number.isSafeInteger(size) || size <= 0) throw new VideoSelectionError('fileEmpty')
    if (size > maxVideoUploadBytes) throw new VideoSelectionError('fileTooLarge')
    if (!/\.(mp4|mov)$/i.test(name) && !['video/mp4', 'application/mp4', 'video/quicktime'].includes(type)) throw new VideoSelectionError('fileFormat')
    // Stabilizăm metadatele fără încărcarea întregului fișier în memorie.
    // MIME este orientativ; serverul verifică semnătura și conținutul real.
    const mime = type === 'video/quicktime' || /\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4'
    const file = new File([source], name, { type: mime, lastModified: source.lastModified })
    const reading = AbortSignal.any([signal, AbortSignal.timeout(15000)])
    const sampleSize = Math.min(file.size, 65536)
    const first = await readSample(file.slice(0, sampleSize), reading)
    if (first.byteLength !== sampleSize) throw new VideoSelectionError('fileUnavailable')
    if (file.size > sampleSize) {
      const last = await readSample(file.slice(file.size - sampleSize), reading)
      if (last.byteLength !== sampleSize) throw new VideoSelectionError('fileUnavailable')
    }
    signal.throwIfAborted()
    return file
  } catch (error) {
    if (signal.aborted) throw error
    if (error instanceof VideoSelectionError) throw error
    throw new VideoSelectionError('fileUnavailable')
  }
}
