import type { LocalVideo } from './types'

export function fromBlob(blob: Blob, name: string): LocalVideo {
  return { uri: URL.createObjectURL(blob), name, size: blob.size }
}
export async function deleteVideo(video: LocalVideo) { URL.revokeObjectURL(video.uri) }
export function allocateVideo(name: string): LocalVideo { return { uri: '', name, size: 0 } }
export function completeVideo(video: LocalVideo) { return video }
