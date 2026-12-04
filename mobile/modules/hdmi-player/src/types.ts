export type PlaybackState = 'idle' | 'loading' | 'ready' | 'playing' | 'buffering' | 'paused' | 'stopped' | 'error'
export type RepeatMode = 'off' | 'one' | 'all'

/** Offset and uniform scale in HDMI pixels, independent of the editor canvas. */
export interface HdmiPlacement { x: number; y: number; scale: number }

/** Test pictures drawn natively in HDMI pixels, hiding the video. `panels` outlines the truck's LED panels. */
export type TestPattern = 'off' | 'grid' | 'panels' | 'white'

/** One LED panel in HDMI pixels. The radii draw an ellipse that looks round on the physical panel. */
export interface PatternPanel {
  label: string
  x: number
  y: number
  width: number
  height: number
  radiusX: number
  radiusY: number
}

export interface HdmiStatus {
  sessionId: string
  /** Identifies this visit to a clip, including a new pass through a loop. */
  clipToken?: number | null
  display: { name: string; width: number; height: number } | null
  /**
   * `loading` is initial preparation; `buffering` retains an explicit Play request.
   * A terminal `error` is emitted only after the native media readers detach.
   */
  playback: PlaybackState
  /** iOS is sending video to the external display through AVPlayer. */
  externalPlayback: boolean
  error: string | null
  index: number | null
  count: number
  video: { width: number; height: number } | null
  placement: HdmiPlacement
  modes: { width: number; height: number }[]
  pattern: TestPattern
}

export interface HdmiPlayer {
  /** Test and calibration pass the login deadline in epoch milliseconds. Playlists and offline preview pass null. */
  start(sessionId: string, expiresAt?: number | null): Promise<HdmiStatus>
  /** Integer offsets −4096…4096, finite scale 0.1…4. Rejects stale/expired sessions. */
  setPlacement(sessionId: string, x: number, y: number, scale: number): Promise<void>
  /** Temporarily hides video without changing playback intent. `panels` is only used by that pattern. */
  setPattern(sessionId: string, pattern: TestPattern, panels: PatternPanel[]): Promise<void>
  /**
   * Switches the display to one of the sizes in `status.modes`. iOS only; rejects with
   * ERR_HDMI_MODE elsewhere and when the display refuses. The display may still negotiate another mode:
   * read the result from `status.display`.
   */
  setMode(sessionId: string, width: number, height: number): Promise<void>
  /**
   * Prepares the list at startIndex (default 0), resolving when its first item
   * is playable. An empty list detaches readers and returns to idle.
   * ERR_HDMI_PREPARE_FAILED and ERR_HDMI_CANCELLED confirm that the replaced
   * and attempted media have been detached. Other failures require release
   * before their cached files may be deleted. Release cancels pending preparation.
   */
  prepare(sessionId: string, uris: string[], startIndex?: number): Promise<void>
  /** Changes what happens at the end of the current clip and returns its index at the time of the change. */
  setRepeatMode?(sessionId: string, mode: RepeatMode): Promise<number | null>
  /** Insert a prepared local clip without restarting the current clip. Older native builds use prepare. */
  insertPrepared?(sessionId: string, uri: string, index: number): Promise<boolean>
  /** Jump to an item, preserving the current play/pause intent. */
  skip(sessionId: string, index: number): Promise<void>
  /** Times are in seconds. A replaced clip never accepts a read or a seek for its predecessor. */
  getProgress(sessionId: string, clipToken: number): Promise<{ position: number; duration: number } | null>
  seek(sessionId: string, clipToken: number, seconds: number): Promise<boolean>
  play(sessionId: string): Promise<void>
  pause(sessionId: string): Promise<void>
  stop(sessionId: string): Promise<void>
  /** Resolves after teardown; a failed release retains ownership for a retry. */
  release(sessionId: string): Promise<void>
  addListener(event: 'onStatus', listener: (status: HdmiStatus) => void): { remove(): void }
}
