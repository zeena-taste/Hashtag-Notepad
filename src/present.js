// present.js — Presentation mode: shows one section at a time, read-only.
const tabsMod = require('./tabs')
const viewsMod = require('./views')
const exportMod = require('./export')

let overlay = null
let slides = []
let index = 0

function startPresentation() {
  const t = tabsMod.activeTab()
  if (!t || overlay) return
  viewsMod.commitActiveInlineEdit()
  if (document.activeElement) document.activeElement.blur()

  // Reuse the export markup so slides match what gets exported
  const holder = document.createElement('div')
  holder.innerHTML = exportMod.buildExportSectionsHtml(t)
  slides = [...holder.children]
  index = 0

  overlay = document.createElement('div')
  overlay.id = 'present'
  // Start below the tab bar so the window controls stay usable
  overlay.style.top = document.getElementById('tabbar').offsetHeight + 'px'
  overlay.innerHTML = `
    <div id="present-bar"><span id="present-count"></span><button class="tb-btn" data-act="exit">Exit (Esc)</button></div>
    <div id="present-stage"><div id="present-card"></div></div>
    <div id="present-nav"><button class="tb-btn" data-act="prev">← Previous</button><button class="tb-btn" data-act="next">Next →</button></div>`
  overlay.addEventListener('click', e => {
    const button = e.target.closest('[data-act]')
    if (!button) return
    if (button.dataset.act === 'exit') stopPresentation()
    else show(index + (button.dataset.act === 'next' ? 1 : -1))
    button.blur()
  })
  document.body.appendChild(overlay)
  document.body.classList.add('presenting')
  window.addEventListener('keydown', onKey, true)
  show(0)
}

function show(n) {
  index = Math.max(0, Math.min(n, slides.length - 1))
  const card = overlay.querySelector('#present-card')
  if (slides.length) card.replaceChildren(slides[index])
  else card.textContent = 'Add a # heading to create a slide.'
  overlay.querySelector('#present-count').textContent = slides.length ? `Section ${index + 1} of ${slides.length}` : ''
  overlay.querySelector('[data-act="prev"]').disabled = index === 0
  overlay.querySelector('[data-act="next"]').disabled = index >= slides.length - 1
  overlay.querySelector('#present-stage').scrollTop = 0
}

// Captures every key so editor shortcuts cannot change the note underneath
function onKey(e) {
  e.preventDefault()
  e.stopImmediatePropagation()
  if (e.key === 'Escape') stopPresentation()
  else if (['ArrowRight', 'PageDown', ' '].includes(e.key)) show(index + 1)
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) show(index - 1)
}

function stopPresentation() {
  if (!overlay) return
  window.removeEventListener('keydown', onKey, true)
  overlay.remove()
  overlay = null
  document.body.classList.remove('presenting')
}

document.getElementById('present-toggle').addEventListener('click', startPresentation)
