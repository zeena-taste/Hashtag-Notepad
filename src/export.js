// export.js — Organised view → standalone HTML / PDF.
// Renders the same structure as the Organised view, but as static markup:
// no editable fields, no drag handles — just a clean read-only document,
// which is what makes it worth turning into a PDF or a shareable HTML page.
const path = require('path')
const { ipcRenderer: ipc, clipboard } = require('electron')
const { escapeHtml } = require('./utils')

const tabsMod = require('./tabs')
const viewsMod = require('./views')

// Styles for exported documents. Colors are fixed and light on purpose, so the
// output does not follow the app theme and prints cleanly on white paper.
const EXPORT_CSS = `
:root{color-scheme:light}
body{font-family:'Segoe UI',system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#1a1a1a;background:#fff;line-height:1.55}
.exp-section{margin-bottom:28px}
.exp-h1{font-size:26px;border-bottom:2px solid #ddd;padding-bottom:6px}
.exp-h2{font-size:22px}
.exp-h3{font-size:19px}
.exp-h4{font-size:17px}
.exp-h5{font-size:15px;text-transform:uppercase;letter-spacing:.03em}
.exp-h6{font-size:14px;color:#666}
.exp-item{margin:4px 0}
.exp-done{color:#999;text-decoration:line-through}
.exp-arrow{margin:4px 0 4px 18px;color:#555}
.exp-quote{border-left:3px solid #ccc;margin:8px 0;padding:2px 12px;color:#555}
.exp-code{background:#f4f4f4;border-radius:6px;padding:10px;font-family:Consolas,monospace;white-space:pre-wrap}
.exp-table{border-collapse:collapse;margin:10px 0}
.exp-table td,.exp-table th{border:1px solid #ccc;padding:6px 10px}
.exp-table th{background:#f0f0f0}
code{background:#f0f0f0;padding:1px 5px;border-radius:3px;font-family:Consolas,monospace}
@media print{
  body{max-width:none;margin:0;padding:0}
  .exp-section{break-inside:avoid;page-break-inside:avoid}
  h1,h2{break-after:avoid;page-break-after:avoid}
  .exp-item,.exp-arrow,.exp-quote,.exp-code,.exp-table tr{break-inside:avoid;page-break-inside:avoid}
}
`

function renderInlineHtml(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
}

function buildExportSectionsHtml(tab) {
  const sections = viewsMod.applyOrder(viewsMod.parseContent(tab.textareaEl.value, tab.isMd), tab).filter(s => s.title)
  let out = ''
  sections.forEach(s => {
    out += `<section class="exp-section"><h2 class="exp-h${Math.min(s.level, 6)}">${escapeHtml(s.title)}</h2>`
    const lines = viewsMod.trimTrailingEmpty(s.lines)
    let inCode = false, codeLines = [], i = 0
    while (i < lines.length) {
      const line = lines[i]
      if (line.startsWith('```')) {
        if (inCode) { out += `<pre class="exp-code">${escapeHtml(codeLines.join('\n'))}</pre>`; codeLines = []; inCode = false }
        else inCode = true
        i++; continue
      }
      if (inCode) { codeLines.push(line); i++; continue }
      if (viewsMod.isTableRow(line)) {
        const { tableLines, endIdx } = viewsMod.parseTable(lines, i)
        out += '<table class="exp-table">'
        let headerDone = false
        tableLines.forEach(tl => {
          if (viewsMod.isTableSep(tl)) { headerDone = true; return }
          const cells = viewsMod.splitTableCells(tl)
          out += '<tr>'
          cells.forEach(c => {
            const { label, span } = viewsMod.parseHeaderCell(c)
            const tag = headerDone ? 'td' : 'th'
            out += `<${tag}${span > 1 ? ` colspan="${span}"` : ''}>${escapeHtml(label)}</${tag}>`
          })
          out += '</tr>'
        })
        out += '</table>'
        i = endIdx; continue
      }
      const key = s.title + '::' + i
      if (line.trim() === '') { i++; continue }
      // Lists and sub-notes, indented the same way as in Organised view
      const indent = line.match(/^[ \t]*/)[0]
      const depth = Math.min(8, Math.floor(indent.replace(/\t/g, '  ').length / 2))
      const nest = extra => (depth || extra) ? ` style="margin-left:${depth * 18 + extra}px"` : ''
      const rest = line.slice(indent.length)
      if (rest.startsWith('=> ') || rest.startsWith('-> ')) {
        out += `<div class="exp-arrow"${nest(18)}>→ ${renderInlineHtml(rest.slice(3))}</div>`; i++; continue
      }
      if (rest.startsWith('- ')) {
        const done = tab.doneLines.has(key)
        out += `<div class="exp-item${done ? ' exp-done' : ''}"${nest(0)}><span class="exp-check">${done ? '☑' : '☐'}</span> ${renderInlineHtml(rest.slice(2))}</div>`
        i++; continue
      }
      if (rest.startsWith('* ')) { out += `<div class="exp-item"${nest(0)}>• ${renderInlineHtml(rest.slice(2))}</div>`; i++; continue }
      const numbered = rest.match(/^(\d+)\. (.*)$/)
      if (numbered) { out += `<div class="exp-item"${nest(0)}>${numbered[1]}. ${renderInlineHtml(numbered[2])}</div>`; i++; continue }
      if (tab.isMd && line.startsWith('> ')) { out += `<blockquote class="exp-quote">${renderInlineHtml(line.substring(2))}</blockquote>`; i++; continue }
      out += `<p class="exp-plain">${renderInlineHtml(line)}</p>`
      i++
    }
    out += '</section>'
  })
  return out
}

function buildExportHTML() {
  const t = tabsMod.activeTab()
  const title = t && t.filePath ? path.basename(t.filePath) : 'Hashtag Notepad export'
  const body = t ? buildExportSectionsHtml(t) : ''
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title><style>${EXPORT_CSS}</style></head><body><h1>${escapeHtml(title)}</h1>${body}</body></html>`
}

async function exportAsHTML() {
  const t = tabsMod.activeTab(); if (!t) return
  const base = t.filePath ? path.basename(t.filePath).replace(/\.[^.]+$/, '') : 'export'
  await ipc.invoke('export-html', { html: buildExportHTML(), suggestedName: base + '.html' })
}
async function exportAsPDF() {
  const t = tabsMod.activeTab(); if (!t) return
  const base = t.filePath ? path.basename(t.filePath).replace(/\.[^.]+$/, '') : 'export'
  await ipc.invoke('export-pdf', { html: buildExportHTML(), suggestedName: base + '.pdf' })
}

// ── Markdown, rich text and outline ─────────────────────────────────────
// Sections in the order Organised view shows them, with any leading text first
function orderedSections(tab) {
  const all = viewsMod.parseContent(tab.textareaEl.value, tab.isMd)
  const titled = viewsMod.applyOrder(all, tab).filter(s => s.title)
  return [...all.filter(s => !s.title), ...titled]
}

function buildMarkdown(tab) {
  return orderedSections(tab).map(s => {
    let inCode = false
    const lines = viewsMod.trimTrailingEmpty(s.lines).map((line, i) => {
      if (line.startsWith('```')) { inCode = !inCode; return line }
      if (inCode) return line
      const check = line.match(/^([ \t]*)- (.*)$/)
      if (check) return `${check[1]}- [${tab.doneLines.has(s.title + '::' + i) ? 'x' : ' '}] ${check[2]}`
      const note = line.match(/^[ \t]*(?:=>|->)\s*(.*)$/)
      return note ? `> → ${note[1]}` : line
    })
    if (s.title) lines.unshift('#'.repeat(Math.min(s.level, 6)) + ' ' + s.title)
    return lines.join('\n')
  }).join('\n\n') + '\n'
}

function buildOutline(tab) {
  return orderedSections(tab).filter(s => s.title)
    .map(s => '  '.repeat(s.level - 1) + '- ' + s.title).join('\n')
}

async function exportAsMarkdown() {
  const t = tabsMod.activeTab(); if (!t) return
  const base = t.filePath ? path.basename(t.filePath).replace(/\.[^.]+$/, '') : 'export'
  await ipc.invoke('export-markdown', { text: buildMarkdown(t), suggestedName: base + '.md' })
}
function copyAsRichText() {
  const t = tabsMod.activeTab(); if (!t) return
  clipboard.write({ html: buildExportHTML(), text: buildMarkdown(t) })
}
function copyOutline() {
  const t = tabsMod.activeTab(); if (!t) return
  clipboard.writeText(buildOutline(t))
}

module.exports.exportAsMarkdown = exportAsMarkdown
module.exports.copyAsRichText = copyAsRichText
module.exports.copyOutline = copyOutline
module.exports.renderInlineHtml = renderInlineHtml
module.exports.buildExportSectionsHtml = buildExportSectionsHtml
module.exports.buildExportHTML = buildExportHTML
module.exports.exportAsHTML = exportAsHTML
module.exports.exportAsPDF = exportAsPDF
