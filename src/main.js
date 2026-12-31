const { app, BrowserWindow, dialog, ipcMain, nativeTheme, Menu, MenuItem, nativeImage } = require('electron')
const path = require('path')
const fs = require('fs')
const os = require('os')
const store = require('./store')
const { discoverThemePlugins } = require('./plugins')

app.setAppUserModelId('com.hashtagnotepad.app')

const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png'
const iconPath = app.isPackaged
  ? path.join(process.resourcesPath, iconFile)
  : path.join(__dirname, '..', 'assets', iconFile)

let appIcon = null
try {
  const img = nativeImage.createFromPath(iconPath)
  if (!img.isEmpty()) appIcon = img
  else console.warn('Icon loaded but empty, continuing without it:', iconPath)
} catch (e) {
  console.warn('Icon failed to load, continuing without it:', e)
}

const windows = new Set()
const bundledPluginsDir = path.join(__dirname, '..', 'plugins')

function userPluginsDir() {
  return path.join(app.getPath('userData'), 'plugins')
}

function createWindow(filePath = null, content = null) {
  const prefs = store.load()
  const bounds = prefs.windowBounds || {}
  const win = new BrowserWindow({
    width: bounds.width || 1000,
    height: bounds.height || 680,
    x: bounds.x,
    y: bounds.y,
    minWidth: 600,
    minHeight: 400,
    frame: false,
    backgroundColor: '#1a1a1a',
    ...(appIcon ? { icon: appIcon } : {}),
    title: filePath ? path.basename(filePath) + ' — Hashtag Notepad' : 'Hashtag Notepad',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      spellcheck: true,
    }
  })

  if (appIcon) {
    try {
      win.setIcon(appIcon)
    } catch (e) {
      console.warn('setIcon failed, continuing without it:', e)
    }
  }
  win._isModified = false
  windows.add(win)
  win.loadFile('src/renderer.html')

  win.webContents.once('did-finish-load', () => {
    win.webContents.send('system-theme', nativeTheme.shouldUseDarkColors ? 'dark' : 'light')
    if (filePath && content !== null) {
      win.webContents.send('load-file', { content, filePath })
    }
  })

  let boundsSaveTimer = null
  const saveBoundsDebounced = () => {
    clearTimeout(boundsSaveTimer)
    boundsSaveTimer = setTimeout(() => {
      if (win.isDestroyed()) return
      const b = win.getBounds()
      store.save({ windowBounds: b })
    }, 400)
  }
  win.on('resize', saveBoundsDebounced)
  win.on('move', saveBoundsDebounced)

  win.on('close', (e) => {
    if (win._isModified) {
      e.preventDefault()
      win.webContents.send('check-save-before-close')
    } else {
      windows.delete(win)
    }
  })
  win.on('closed', () => windows.delete(win))

  // ── Context Menu (Spellcheck suggestions & Cut/Copy/Paste) ──
  win.webContents.on('context-menu', (event, params) => {
    const menu = new Menu()

    if (params.misspelledWord) {
      for (const suggestion of params.dictionarySuggestions.slice(0, 5)) {
        menu.append(new MenuItem({
          label: suggestion,
          click: () => win.webContents.replaceMisspelling(suggestion)
        }))
      }
      if (!params.dictionarySuggestions.length) {
        menu.append(new MenuItem({ label: 'No suggestions', enabled: false }))
      }
      menu.append(new MenuItem({ type: 'separator' }))
      menu.append(new MenuItem({
        label: 'Add to dictionary',
        click: () => win.webContents.session.addWordToSpellCheckerDictionary(params.misspelledWord)
      }))
      menu.append(new MenuItem({ type: 'separator' }))
    }

    if (params.isEditable) {
      menu.append(new MenuItem({ role: 'undo' }))
      menu.append(new MenuItem({ role: 'redo' }))
      menu.append(new MenuItem({ type: 'separator' }))
      menu.append(new MenuItem({ role: 'cut' }))
      menu.append(new MenuItem({ role: 'copy' }))
      menu.append(new MenuItem({ role: 'paste' }))
      menu.append(new MenuItem({ role: 'selectAll' }))
    } else if (params.selectionText) {
      menu.append(new MenuItem({ role: 'copy' }))
    }

    if (menu.items.length) menu.popup()
  })

  return win
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', (event, argv) => {
    const filePath = argv.find(a => (a.endsWith('.txt') || a.endsWith('.md')) && fs.existsSync(a))
    const first = [...windows][0]
    if (filePath) {
      const content = fs.readFileSync(filePath, 'utf-8')
      store.addRecentFile(filePath)
      if (first) {
        if (first.isMinimized()) first.restore()
        first.focus()
        first.webContents.send('open-file-external', { content, filePath })
      } else {
        createWindow(filePath, content)
      }
    } else if (first) {
      if (first.isMinimized()) first.restore()
      first.focus()
    }
  })

  app.whenReady().then(() => {
    const filePath = process.argv.find(a => (a.endsWith('.txt') || a.endsWith('.md')) && fs.existsSync(a))
    if (filePath) {
      const content = fs.readFileSync(filePath, 'utf-8')
      store.addRecentFile(filePath)
      createWindow(filePath, content)
    } else {
      createWindow()
    }
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
app.on('activate', () => {
  if (windows.size === 0) createWindow()
})

nativeTheme.on('updated', () => {
  const theme = nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  windows.forEach(w => w.webContents.send('system-theme', theme))
})

// ── File I/O ─────────────────────────────────────────────────────────────
ipcMain.handle('open-file', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = await dialog.showOpenDialog(win, {
    filters: [{ name: 'Text & Markdown', extensions: ['txt', 'md'] }, { name: 'All Files', extensions: ['*'] }],
    properties: ['openFile']
  })
  if (!result.canceled && result.filePaths.length > 0) {
    const fp = result.filePaths[0]
    store.addRecentFile(fp)
    return { content: fs.readFileSync(fp, 'utf-8'), filePath: fp }
  }
  return null
})

ipcMain.handle('save-file', async (event, { content, filePath }) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (filePath) {
    fs.writeFileSync(filePath, content, 'utf-8')
    store.addRecentFile(filePath)
    return filePath
  }
  return await doSaveAs(win, content)
})

ipcMain.handle('save-as', async (event, content) => {
  return await doSaveAs(BrowserWindow.fromWebContents(event.sender), content)
})

async function doSaveAs(win, content) {
  const result = await dialog.showSaveDialog(win, {
    filters: [{ name: 'Text Files', extensions: ['txt'] }, { name: 'Markdown', extensions: ['md'] }, { name: 'All Files', extensions: ['*'] }],
    defaultPath: 'notes.txt'
  })
  if (!result.canceled) {
    fs.writeFileSync(result.filePath, content, 'utf-8')
    store.addRecentFile(result.filePath)
    return result.filePath
  }
  return null
}

ipcMain.handle('read-dropped-file', async (event, filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8')
  store.addRecentFile(filePath)
  return { content, filePath }
})

ipcMain.handle('open-recent-file', async (event, filePath) => {
  if (!fs.existsSync(filePath)) return null
  const content = fs.readFileSync(filePath, 'utf-8')
  store.addRecentFile(filePath)
  return { content, filePath }
})

// Section count and last-modified time for the start page's recent files
function describeFiles(files) {
  const info = {}
  for (const fp of files) {
    try {
      const heading = fp.toLowerCase().endsWith('.md') ? /^#{1,6}\s+.+$/ : /^#+\s*.+$/
      let inCode = false, sections = 0
      for (const line of fs.readFileSync(fp, 'utf-8').split(/\r?\n/)) {
        if (line.startsWith('```')) inCode = !inCode
        else if (!inCode && heading.test(line)) sections++
      }
      info[fp] = { sections, modified: fs.statSync(fp).mtimeMs }
    } catch {} // moved or deleted files are listed without details
  }
  return info
}

// ── Preferences ──────────────────────────────────────────────────────────
ipcMain.handle('get-prefs', () => {
  const p = store.load()
  return { theme: p.theme, recentFiles: p.recentFiles, recentInfo: describeFiles(p.recentFiles) }
})
ipcMain.on('set-theme-pref', (event, themeId) => store.save({ theme: themeId }))

// ── Plugins (Themes & Connectors) ────────────────────────────────────────
ipcMain.handle('get-plugins', () => discoverThemePlugins(bundledPluginsDir, userPluginsDir()))

// ── Export ───────────────────────────────────────────────────────────────
ipcMain.handle('export-html', async (event, { html, suggestedName }) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = await dialog.showSaveDialog(win, {
    defaultPath: suggestedName || 'export.html',
    filters: [{ name: 'HTML', extensions: ['html'] }]
  })
  if (result.canceled) return null
  fs.writeFileSync(result.filePath, html, 'utf-8')
  return result.filePath
})

ipcMain.handle('export-markdown', async (event, { text, suggestedName }) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = await dialog.showSaveDialog(win, {
    defaultPath: suggestedName || 'export.md',
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  })
  if (result.canceled) return null
  fs.writeFileSync(result.filePath, text, 'utf-8')
  return result.filePath
})

ipcMain.handle('export-pdf', async (event, { html, suggestedName }) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = await dialog.showSaveDialog(win, {
    defaultPath: suggestedName || 'export.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  })
  if (result.canceled) return null

  const tmpPath = path.join(os.tmpdir(), `hashtag-notepad-export-${Date.now()}-${Math.random().toString(36).slice(2)}.html`)
  fs.writeFileSync(tmpPath, html, 'utf-8')
  const printWin = new BrowserWindow({ show: false, webPreferences: { offscreen: true } })
  try {
    await printWin.loadFile(tmpPath)
    const pdfBuffer = await printWin.webContents.printToPDF({ printBackground: true, pageSize: 'A4' })
    fs.writeFileSync(result.filePath, pdfBuffer)
  } finally {
    printWin.destroy()
    fs.unlink(tmpPath, () => {})
  }
  return result.filePath
})

// ── Window chrome / tab-close plumbing ──────────────────────────────────
ipcMain.on('set-title', (event, title) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) win.setTitle(title)
})

ipcMain.on('new-window', () => createWindow())
ipcMain.on('set-modified', (event, modified) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) win._isModified = modified
})
ipcMain.on('force-close', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) { win._isModified = false; win.close() }
})
ipcMain.on('minimize-window', (event) => BrowserWindow.fromWebContents(event.sender)?.minimize())
ipcMain.on('maximize-window', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win?.isMaximized()) win.unmaximize(); else win?.maximize()
})
// Float Mode keeps the window on top and fades it while it is not in use.
// The cursor is polled because drag regions do not report mouse events.
// setOpacity has no effect on Linux.
ipcMain.on('set-float-mode', (event, enabled) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return
  const { screen } = require('electron')
  clearInterval(win._floatTimer)
  win.setAlwaysOnTop(enabled, 'floating')
  if (!enabled) { win.setOpacity(1); return }

  win._floatTimer = setInterval(() => {
    if (win.isDestroyed()) return
    const { x, y } = screen.getCursorScreenPoint()
    const b = win.getBounds()
    const hovered = x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height
    const opacity = hovered || win.isFocused() ? 1 : 0.3
    if (Math.abs(win.getOpacity() - opacity) > 0.01) win.setOpacity(opacity)
  }, 150)
  win.once('closed', () => clearInterval(win._floatTimer))
})

ipcMain.on('close-window', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win) { if (win._isModified) win.webContents.send('check-save-before-close'); else win.close() }
})