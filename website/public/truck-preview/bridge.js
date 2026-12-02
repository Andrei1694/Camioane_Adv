// Same-origin adapter for the supplied standalone preview build.
// Keep the generated Three/React bundle intact; synchronize through its DOM UI.
let language = 'ro'
let activeRequest = null
let status = 'loading'
let job = null
let startButton = null
const english = { 'Stânga': 'Left', 'Spate': 'Rear', 'Dreapta': 'Right', '⏸ Rotire': '⏸ Rotate', '↻ Rotire': '↻ Rotate', '⏸ Clip': '⏸ Video', '▶ Clip': '▶ Video', '↔   Trage pentru a roti   ·   Scroll pentru zoom': '↔ Drag to rotate · Scroll to zoom' }

function publish(next) {
  status = next
  if (startButton) startButton.hidden = next !== 'blocked'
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
  if (startButton) {
    const text = language === 'en' ? 'Play video on the truck' : 'Pornește clipul pe camionetă'
    if (startButton.textContent !== text) startButton.textContent = text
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
  startButton = document.createElement('button')
  const button = startButton
  button.type = 'button'
  button.className = 'preview-start-button'
  button.hidden = true
  video.parentElement.append(button)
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
  function checkBlocked() { if (!played && !signal.aborted && status === 'loading') publish('blocked') }
  function playFromTap() {
    // Call play synchronously in the actual iframe click, retaining iOS activation.
    prepareVideo(video)
    const playback = document.querySelector('.playback-buttons button:last-child')
    if (playback && !playback.disabled) {
      // Reuse the renderer's handler so its Play/Pause label stays synchronized.
      playback.click()
      return
    }
    video.play().then(() => {
      if (!signal.aborted && !played) playing()
    }).catch(() => {
      if (signal.aborted) return
      if (video.error) mediaFailure(video)
      else publish('blocked')
    })
  }
  button.addEventListener('click', playFromTap)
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
    button.removeEventListener('click', playFromTap)
    button.remove()
    if (startButton === button) startButton = null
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
