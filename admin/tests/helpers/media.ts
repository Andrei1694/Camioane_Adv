import { act } from '@testing-library/react'
import { vi } from 'vitest'

function emptyMedia() {
  return { videoWidth: 0, videoHeight: 0, readyState: 0, duration: NaN, paused: true, ended: false, error: null as MediaError | null }
}

export function installMedia() {
  const elements = new WeakMap<HTMLMediaElement, ReturnType<typeof emptyMedia>>()
  function state(video: HTMLMediaElement) {
    const existing = elements.get(video)
    if (existing) return existing
    const media = emptyMedia()
    elements.set(video, media)
    for (const key of Object.keys(media) as (keyof typeof media)[]) {
      Object.defineProperty(video, key, { configurable: true, get: () => media[key] })
    }
    return media
  }
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
    Object.assign(state(this), emptyMedia())
    this.currentTime = 0
    this.dispatchEvent(new Event('emptied'))
  })
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    state(this).paused = false
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) { state(this).paused = true })
  let url = 0
  vi.mocked(URL.createObjectURL).mockImplementation(() => `blob:simulator-${++url}`)

  function loadMetadata(video: HTMLVideoElement, width: number, height: number, duration: number) {
    act(() => {
      Object.assign(state(video), { videoWidth: width, videoHeight: height, duration, readyState: 1 })
      video.dispatchEvent(new Event('loadedmetadata'))
      video.dispatchEvent(new Event('durationchange'))
    })
  }
  function loadVideo(video: HTMLVideoElement, width = 1920, height = 1080, duration = 30) {
    loadMetadata(video, width, height, duration)
    act(() => {
      state(video).readyState = 2
      video.dispatchEvent(new Event('loadeddata'))
      video.dispatchEvent(new Event('canplay'))
    })
  }
  function startPlaying(video: HTMLVideoElement) {
    act(() => {
      video.dispatchEvent(new Event('playing'))
    })
  }
  function endVideo(video: HTMLVideoElement) {
    act(() => {
      // The browser loops a single clip without sending ended.
      if (video.loop) { video.currentTime = 0; video.dispatchEvent(new Event('timeupdate')); return }
      Object.assign(state(video), { paused: true, ended: true })
      video.dispatchEvent(new Event('ended'))
    })
  }
  function failVideo(video: HTMLVideoElement) {
    act(() => {
      state(video).error = { code: 3, message: 'Decode error' } as MediaError
      video.dispatchEvent(new Event('error'))
    })
  }
  return { loadMetadata, loadVideo, startPlaying, endVideo, failVideo, play }
}
