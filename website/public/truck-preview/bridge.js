// Same-origin adapter for the supplied standalone preview build.
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'camioane-preview-file' || !(event.data.file instanceof File)) return
  const file = event.data.file
  let attempts = 0
  const timer = setInterval(() => {
    const input = document.querySelector('input[type=file]')
    const preview = document.querySelector('.primary-button')
    if (++attempts > 100) { clearInterval(timer); parent.postMessage({type:'camioane-preview-error'}, location.origin); return }
    if (!input || !preview) return
    clearInterval(timer)
    const transfer = new DataTransfer()
    transfer.items.add(file)
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
    setTimeout(() => preview.click(), 100)
  }, 100)
})

// Translate visible controls without changing the supplied generated bundle.
const english = { 'Stânga': 'Left', 'Spate': 'Rear', 'Dreapta': 'Right', '⏸ Rotire': '⏸ Rotate', '↻ Rotire': '↻ Rotate', '⏸ Clip': '⏸ Video', '▶ Clip': '▶ Video', '↔   Trage pentru a roti   ·   Scroll pentru zoom': '↔ Drag to rotate · Scroll to zoom' }
let language = 'ro'
function translateControls() {
  document.documentElement.lang = language
  for (const element of document.querySelectorAll('.preview-bottom button,.scene-tip')) {
    const text = element.textContent.trim()
    if (language === 'en' && english[text]) element.textContent = english[text]
    if (language === 'ro') for (const [ro, en] of Object.entries(english)) if (text === en) element.textContent = ro
  }
}
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'camioane-preview-file') return
  language = event.data.language === 'en' ? 'en' : 'ro'
  translateControls()
})
new MutationObserver(translateControls).observe(document.body, { childList: true, subtree: true })
