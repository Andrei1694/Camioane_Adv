import type { LocalVideo } from '../screen/types'
import type { PanelFits, Size } from '../truck-screen/profile'
import type { RepeatPreference } from './repeatPreference'

/** A copy of the clip composed for the truck's panels. Only these are ever played. */
export interface PreparedClip extends Size {
  /** preparationKey of the calibration and fits it was made for. */
  key: string
  file: string
  size: number
}

export interface PlaylistItem {
  id: string
  name: string
  source: 'device' | 'server'
  fileId?: string
  size: number
  /** The untouched original, relative to the user's playlist directory; never an arbitrary file path. */
  file: string
  /** Chosen from the clip's shape when it is first prepared; null until then. */
  fits: PanelFits | null
  prepared: PreparedClip | null
}

export interface PlaylistStore {
  /** Reads the list and deletes files it no longer references. Call before native readers exist. */
  open(): Promise<PlaylistItem[]>
  load(): Promise<PlaylistItem[]>
  playbackHeld(): boolean
  readRepeat(): RepeatPreference
  saveRepeat(preference: RepeatPreference): void
  setPlaybackHeld(held: boolean): void
  original(item: PlaylistItem): LocalVideo
  /** The prepared copy's URI. */
  uri(item: PlaylistItem): string
  addLocal(video: LocalVideo, source: PlaylistItem['source'], fileId?: string): Promise<PlaylistItem[]>
  setFits(id: string, fits: PanelFits): Promise<PlaylistItem[]>
  /** Takes over the rendered file. The copy it replaces stays on disk until the next open(). */
  setPrepared(id: string, fits: PanelFits, key: string, video: LocalVideo, size: Size): Promise<PlaylistItem[]>
  /** Caller must detach native readers before removing a file. */
  remove(id: string): Promise<PlaylistItem[]>
  move(from: number, to: number): Promise<PlaylistItem[]>
}
