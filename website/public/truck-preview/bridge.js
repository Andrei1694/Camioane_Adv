// Same-origin adapter for the supplied standalone preview build.
// Keep the generated Three/React bundle intact; synchronize through its DOM UI.
let language = 'ro'
let activeRequest = null
let status = 'loading'
let job = null
let playPrompt = null
// This iframe alone uses fewer WebGL pixels on touch devices; the parent is unaffected.
if (matchMedia('(pointer: coarse)').matches && window.devicePixelRatio > 1) {
  try { Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true }) } catch { /* Keep the browser default if read-only. */ }
}
const english = { 'Stânga': 'Left', 'Spate': 'Rear', 'Dreapta': 'Right', '⏸ Rotire': '⏸ Rotate', '↻ Rotire': '↻ Rotate', '⏸ Clip': '⏸ Video', '▶ Clip': '▶ Video', '↔   Trage pentru a roti   ·   Scroll pentru zoom': '↔ Drag to rotate · Scroll to zoom' }

function publish(next) {
  status = next
  if (playPrompt) playPrompt.element.hidden = next !== 'blocked'
  parent.postMessage({ type: 'camioane-preview-status', requestId: activeRequest, status: next }, location.origin)
}
function translateControls() {
  document.documentElement.lang = language
  for (const element of document.querySelectorAll('.preview-bottom button,.scene-tip')) {
    const text = element.textContent.trim()
    let translated = text
    if (language === 'en' && english[text]) translated = english[text]
    if (language === 'ro') for (const [ro, en] of Object.entries(english)) if (text === en) translated = ro
    if (translated !== text) element.textContent = translated
  }
  if (playPrompt) {
    const copy = language === 'en'
      ? ['Play the video on the truck', 'Your phone needs a tap to start playback.', 'Start preview', 'Starting…']
      : ['Vezi videoclipul pe camionetă', 'Telefonul are nevoie de o atingere pentru a porni redarea.', 'Pornește preview-ul', 'Se pornește…']
    for (const [element, text] of [[playPrompt.title, copy[0]], [playPrompt.description, copy[1]], [playPrompt.button, copy[playPrompt.button.disabled ? 3 : 2]]]) {
      if (element.textContent !== text) element.textContent = text
    }
  }
}
function waitFor(find, signal, timeout = 10000) {
  return new Promise((resolve, reject) => {
    let observer
    let timer
    function cleanup() { observer?.disconnect(); clearTimeout(timer); signal.removeEventListener('abort', aborted) }
    function aborted() { cleanup(); reject(new DOMException('Cancelled', 'AbortError')) }
    function check() {
      const value = find()
      if (value) { cleanup(); resolve(value) }
    }
    if (signal.aborted) { aborted(); return }
    observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true })
    timer = setTimeout(() => { cleanup(); reject(new Error('Preview did not become ready')) }, timeout)
    signal.addEventListener('abort', aborted, { once: true })
    check()
  })
}
function prepareVideo(video) {
  video.muted = true
  video.defaultMuted = true
  video.playsInline = true
  video.setAttribute('muted', '')
  video.setAttribute('playsinline', '')
  video.setAttribute('webkit-playsinline', '')
}
function mediaFailure(video) {
  publish([3, 4].includes(video.error?.code) ? 'unsupported' : 'error')
}
function attachPlayback(video, signal) {
  prepareVideo(video)
  const scene = document.querySelector('.scene-wrap')
  if (!scene) throw new Error('Preview scene is missing')
  const element = document.createElement('section')
  element.className = 'preview-play-prompt'
  element.hidden = true
  element.setAttribute('role', 'group')
  element.setAttribute('aria-labelledby', 'preview-play-title')
  const title = document.createElement('h2')
  title.id = 'preview-play-title'
  const description = document.createElement('p')
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'preview-play-button'
  element.append(title, description, button)
  scene.append(element)
  const prompt = { element, title, description, button }
  playPrompt = prompt
  translateControls()
  let frameHandle = null
  let played = false
  let timeout
  function decodedFrame() {
    if (signal.aborted || video.paused || video.readyState < 2) return
    played = true
    clearTimeout(timeout)
    if (status !== 'playing') publish('playing')
  }
  function playing() {
    if (video.requestVideoFrameCallback) frameHandle = video.requestVideoFrameCallback(decodedFrame)
    else decodedFrame()
  }
  function paused() { if (played && !signal.aborted) publish('paused') }
  function failed() { if (!signal.aborted) { clearTimeout(timeout); mediaFailure(video) } }
  function showBlocked() {
    button.disabled = false
    translateControls()
    publish('blocked')
  }
  function checkBlocked() {
    if (!played && !signal.aborted && ['loading', 'blocked'].includes(status)) showBlocked()
  }
  function playbackRejected() {
    if (signal.aborted) return
    if (video.error) mediaFailure(video)
    else showBlocked()
  }
  function startFromTap() {
    if (signal.aborted || button.disabled) return
    prepareVideo(video)
    button.disabled = true
    translateControls()
    clearTimeout(timeout)
    timeout = setTimeout(checkBlocked, 6000)
    // Keep play() in this real iframe click's synchronous call stack. Sending
    // a message from the parent and starting later can lose iOS activation.
    const playback = document.querySelector('.playback-buttons button:last-child')
    if (video.paused && playback && !playback.disabled) {
      // The supplied renderer calls play() immediately and also updates its label.
      playback.click()
    } else {
      try { video.play().catch(playbackRejected) } catch { playbackRejected() }
    }
    // Do not hide the prompt when play() resolves: decodedFrame confirms output.
  }
  function autoplay() {
    prepareVideo(video)
    video.play().then(() => {
      if (!signal.aborted && !played) playing()
    }).catch(playbackRejected)
  }
  button.addEventListener('click', startFromTap)
  video.addEventListener('loadeddata', autoplay)
  video.addEventListener('playing', playing)
  video.addEventListener('timeupdate', decodedFrame)
  video.addEventListener('pause', paused)
  video.addEventListener('error', failed)
  timeout = setTimeout(checkBlocked, 6000)
  signal.addEventListener('abort', () => {
    clearTimeout(timeout)
    if (frameHandle !== null) video.cancelVideoFrameCallback?.(frameHandle)
    video.removeEventListener('playing', playing)
    video.removeEventListener('timeupdate', decodedFrame)
    video.removeEventListener('pause', paused)
    video.removeEventListener('error', failed)
    video.removeEventListener('loadeddata', autoplay)
    button.removeEventListener('click', startFromTap)
    element.remove()
    if (playPrompt === prompt) playPrompt = null
    video.pause()
  }, { once: true })
}
async function loadFile(data, signal) {
  try {
    const input = await waitFor(() => document.querySelector('input[type=file]'), signal)
    const video = await waitFor(() => document.querySelector('video.video-source'), signal)
    attachPlayback(video, signal)
    // The parent has already validated this upload as MP4. iOS file pickers can
    // return an empty/generic MIME; normalize metadata, without altering the bytes.
    // A unique internal name makes readiness unambiguous when two uploads share
    // the same original filename. The parent still displays the original name.
    const name = 'preview-' + data.requestId + '.mp4'
    const file = new File([data.file], name, { type: 'video/mp4' })
    const transfer = new DataTransfer()
    transfer.items.add(file)
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
    // Wait for React to acknowledge the selected file rather than guessing 100ms.
    await waitFor(() => document.querySelector('.upload-content strong')?.textContent === name, signal)
    const preview = await waitFor(() => document.querySelector('.primary-button'), signal)
    if (!signal.aborted) preview.click()
  } catch {
    if (!signal.aborted) publish('error')
  }
}
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'camioane-preview-file') return
  const data = event.data
  language = data.language === 'en' ? 'en' : 'ro'
  translateControls()
  if (typeof data.requestId !== 'string' || !data.requestId) return
  if (data.requestId === activeRequest) { publish(status); return }
  job?.abort()
  activeRequest = data.requestId
  job = new AbortController()
  if (!(data.file instanceof Blob) || !data.file.size) { publish('error'); return }
  publish('loading')
  void loadFile(data, job.signal)
})
new MutationObserver(translateControls).observe(document.body, { childList: true, subtree: true })
window.addEventListener('pagehide', () => { job?.abort(); activeRequest = null })
window.addEventListener('pageshow', (event) => {
  if (event.persisted) parent.postMessage({ type: 'camioane-preview-ready' }, location.origin)
})
parent.postMessage({ type: 'camioane-preview-ready' }, location.origin)
