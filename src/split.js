// split.js — draggable divider between the raw editor and the cards in split view.
const area = document.getElementById('editor-area')
const divider = document.createElement('div')
divider.id = 'split-divider'
divider.title = 'Drag to resize, double-click to reset'
area.appendChild(divider)

// Share of the width given to the raw editor, kept between 20% and 80%
function setSplit(percent) {
  const value = Math.min(80, Math.max(20, percent || 50))
  area.style.setProperty('--split', value + '%')
  try { localStorage.setItem('split', value) } catch {} // not remembered if storage fails
}

divider.addEventListener('pointerdown', e => {
  e.preventDefault()
  divider.setPointerCapture(e.pointerId)
})
divider.addEventListener('pointermove', e => {
  if (!divider.hasPointerCapture(e.pointerId)) return
  const box = area.getBoundingClientRect()
  setSplit((e.clientX - box.left) / box.width * 100)
})
divider.addEventListener('dblclick', () => setSplit(50))

let saved = null
try { saved = localStorage.getItem('split') } catch {}
setSplit(Number(saved))
