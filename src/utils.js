function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

// Replace a <textarea>'s value while keeping the browser's native undo/redo
// stack intact. execCommand is deprecated but Electron ships a fixed,
// known Chromium version so it's safe to rely on here.
function setEditorValue(ta, value) {
  if (!ta) return
  if (ta.value === value) return

  // Try the undo-friendly way first. execCommand only writes to the focused
  // element, so borrow focus for a moment and hand it back afterwards. This also
  // works while Organised view has the raw editor hidden with visibility.
  const previous = document.activeElement
  const wasFocused = previous === ta
  const start = ta.selectionStart
  const end = ta.selectionEnd
  let ok = false

  if (!wasFocused) {
    ta.style.visibility = 'visible'
    ta.focus({ preventScroll: true })
  }

  if (document.activeElement === ta) {
    ta.select()
    try {
      ok = document.execCommand('insertText', false, value)
    } catch {
      ok = false
    }
    try {
      ta.setSelectionRange(start, end)
    } catch {}
  }

  if (!wasFocused) {
    ta.blur()
    ta.style.visibility = ''
    if (previous && previous !== document.body) previous.focus({ preventScroll: true })
  }

  if (ok && ta.value === value) return

  // Fallback that writes the value without adding an undo step.
  try {
    ta.setRangeText(value, 0, ta.value.length, 'end')
    if (ta.value === value) return
  } catch {}

  // Final fallback.
  ta.value = value
}

module.exports = { escapeHtml, escapeRegex, setEditorValue }
