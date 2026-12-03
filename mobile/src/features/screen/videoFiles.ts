import { Directory, File, Paths } from 'expo-file-system'
import type { LocalVideo } from './types'

let nextFile = 0
export function allocateVideo(name: string): LocalVideo {
  const directory = new Directory(Paths.cache, `screen-${Date.now()}-${++nextFile}`)
  directory.create()
  const safeName = Array.from(name, (character) => character.charCodeAt(0) < 32 || /[\\/]/.test(character) ? '_' : character).join('')
  const file = new File(directory, safeName.slice(-180) || 'video.mp4')
  return { uri: file.uri, name, size: 0 }
}

export function completeVideo(video: LocalVideo): LocalVideo {
  const file = new File(video.uri)
  if (!file.exists || !file.size) throw new Error('Videoclipul rezultat este gol.')
  return { ...video, size: file.size }
}

export async function deleteVideo(video: LocalVideo) {
  const file = new File(video.uri)
  if (file.exists) file.delete()
  // Only our private, single-file directories are removed, never a picker/provider directory.
  const parent = file.parentDirectory
  if (parent.uri.startsWith(Paths.cache.uri) && /\/screen-\d+-\d+\/$/.test(parent.uri) && parent.exists) parent.delete()
}
