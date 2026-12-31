// zoom.js — zooms the note content only, like a word processor.
const MIN = 50, MAX = 200, STEP = 10
let level = 100

const range = document.getElementById('zoom-range')
const label = document.getElementById('zoom-level')

function setZoom(value) {
  level = Math.min(MAX, Math.max(MIN, Math.round(value) || 100))
  document.documentElement.style.setProperty('--zoom', level / 100)
  range.value = level
  label.textContent = level + '%'
  try { localStorage.setItem('zoom', level) } catch {} // not remembered if storage fails
}

document.getElementById('zoom-out').addEventListener('click', () => setZoom(level - STEP))
document.getElementById('zoom-in').addEventListener('click', () => setZoom(level + STEP))
label.addEventListener('click', () => setZoom(100))
range.addEventListener('input', () => setZoom(Number(range.value)))

// Ctrl/Cmd with - or + zooms, and Ctrl/Cmd+0 resets
window.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return
  if (e.key === '+' || e.key === '=') setZoom(level + STEP)
  else if (e.key === '-' || e.key === '_') setZoom(level - STEP)
  else if (e.key === '0') setZoom(100)
  else return
  e.preventDefault() // also stops Electron zooming the whole window
}, true)

// Ctrl+scroll. Deltas are added up so a touchpad pinch does not jump too fast
let wheelTotal = 0
window.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  wheelTotal += e.deltaY
  if (Math.abs(wheelTotal) < 50) return
  setZoom(level - Math.sign(wheelTotal) * STEP)
  wheelTotal = 0
}, { passive: false })

let saved = null
try { saved = localStorage.getItem('zoom') } catch {}
setZoom(Number(saved))
