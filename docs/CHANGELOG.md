# Changelog

## 4.0.0
**Added**
- **Split view** with a draggable divider between the raw text and the cards.
- **Presentation mode**: one section per slide, with arrow key navigation.
- **Zoom** from 50% to 200% (status bar control, Ctrl +/-/0, Ctrl+scroll).
- **Float Mode**: keeps the window on top and fades it when not in use (no fading on Linux).
- **Toggle Checklist** button in the format toolbar.
- **Export** to Markdown, copy as rich text and copy outline.
- Numbered lists in Organised view and exports.
- Section count and date in the start page's recent files.

**Changed**
- Redesigned toolbar, sidebar, cards, start page, dialogs and Zen mode.
- `- ` lines are checklists and `* ` lines are plain bullets, in `.txt` and `.md`.
- Organised view only rebuilds the sections that changed.
- Indent width is set by the `--indent-step` CSS variable.
- Exports use a light style with print rules.

**Fixed**
- Organised view edits can be undone from the raw editor.
- Tabs display 4 characters wide in the raw editor.

## 3.9.0
**Added**
- Code Block Copy Button: Markdown code blocks now feature a hover-revealed "Copy" button in the top-right corner for quick clipboard copying.
**Fixed**
- Tab Key Undo History: Pressing the Tab key to insert indentation or replace highlighted text now correctly preserves the native undo stack (Ctrl+Z works again).
- Multi-step Undo: Fixed an issue where background syncing between the Organised and Raw views was wiping the native undo history, limiting Ctrl+Z to a single step.

## 3.8.0
**Added**
- Added **drag-and-drop** support to rearrange tabs in the top bar.

## 3.7.0

**Added**
- **JavaScript Plugin Connectors:** Evolved the plugin system from CSS-only themes to full JavaScript connectors. Plugins can now use the new `HashtagNotepadAPI` to interact with the workspace, manipulate the UI (add toolbar buttons, toasts), listen to app events, and register MCP (Model Context Protocol) tools for future AI integration.
- **Linux Desktop Integration Script:** Added `scripts/install-linux.sh` to seamlessly integrate the AppImage into Linux desktop environments (KDE, GNOME, etc.) without requiring root/sudo privileges. It installs the app icon, creates the `.desktop` entry, and adds a terminal symlink.
- **Linux Installation Docs:** Added comprehensive Linux installation instructions to the `README.md`, highlighting the recommended `.deb` package and the new AppImage integration script.
- **Updated Plugin Documentation:** Expanded `docs/PLUGINS.md` to document the new Connector API, manifest structure, security model, and examples.

**Fixed**
- **Linux AppImage Icon & Taskbar:** Fixed the missing application icon and improper taskbar integration on Linux (specifically KDE Plasma). Updated `package.json` to include `StartupWMClass` and explicitly bundle the `assets` folder, ensuring the icon displays correctly in the app menu and taskbar.

## 3.6.4
**Fixed**
- embeding md code blocks works now

## 3.6.3
**Fixed**
- linux `.AppImage` was rendering black screen in most distros

## 3.6.2
**Fixed**
- **section editing** - when you click a section title it toggles into raw mode to be able to edit the section

## 3.6.1
**Fixed**
- **Heading formatting** — `**bold**`, `*italic*`, `__underline__`, code and
  links now render properly in section headings (both .txt and .md) instead
  of showing the raw markers.

## 3.6.0
**Added**
- **Markdown images** — `.md` files now render `![alt](src)` images in the
  Organised view. Works for both full block images on their own line and
  smaller inline images inside normal paragraphs.
- **Local and remote photos** — relative and absolute local paths are
  resolved and embedded, while remote web URLs load directly. Missing
  images show a clean placeholder instead of breaking the layout.

**Changed**
- Updated the Content-Security-Policy in `renderer.html` to allow `data:`,
  `https:`, and `http:` image sources.

## 3.5.0
**Added**
- **Nested lists** — indent a line with 2 spaces (or a tab) and it shows up
  nested under the item above it in the Organised view. Works for `- ` bullets,
  `=> ` notes and plain lines, in both .txt and .md files.
- **Per-tab view mode** — each tab now remembers if it was on Raw or Organised.
  Switching tabs no longer forces all tabs into the same view.

## 3.4.0
**Added**
- **Spellcheck context menu** — right-clicking a misspelled word now shows live
  dictionary suggestions that fix the word in place, plus "Add to dictionary".
  Editable areas also get a proper undo/redo/cut/copy/paste menu (Electron ships
  none by default).
- **As-you-type autocorrect** — common misspellings (teh, recieve, seperate…)
  correct themselves the moment you hit space or punctuation. Undo-safe:
  Ctrl+Z still works and the Organised view / status bar stay in sync.
- **Collapsed sidebar tooltips** — hovering the `#`/`##`/`###` minimap glyphs
  now shows an instant, theme-matched tooltip with the section title,
  replacing the slow native OS tooltip.

### Changed
- New `src/autocorrect.js` renderer module (added to the package.json build
  files list).
- ARCHITECTURE.md updated for the new module, the context menu, and the
  collapsed-rail behavior.

## 3.3.0
**Changed**
- Sidebar is now resizable by dragging its right edge.
- Collapsed sidebar uses colored dots instead of hash-mark stacks for a cleaner look.
- The section you're currently viewing is now highlighted in the sidebar
  (tracks as you scroll in organised view, or when you jump to a section).
- Tightened indentation and tag sizing in the expanded sidebar so titles show more text.
**Fixes**
Save Dialog Overflow: Fixed a visual glitch where extremely long, unbroken filenames

## 3.2.1
**Fixed**
- Packaged Windows build no longer opens on a black screen

## 3.2.0

**Changed**
- renderer.js split into feature modules (state, dom, tabs, views, file-ops, ui, export) — no behavior change

**Fixed**
- Organised-view edits (table cells, section edit box, inline lines) no longer vanish when switching to Raw view or changing tabs — pending edits are now committed before the switch
- Table rows with an empty first cell no longer lose the first column
- All-empty table rows are no longer misread as separator lines and swallowed
- HTML/PDF export renders tables with empty leading cells correctly

## v3.1.1
**Fixed**
- restored theme plugin loading and removed abonded plugin-api code
- Cleaned up dead JS plugin runtime code (loadJsPlugins, buildAppBridge, emitPluginEvent, etc.)
- Removed leftover emitPluginEvent calls from file save/load operations
- Fixed setEditorValue to attempt execCommand before .value assignment to preserve undo history
- Added console error logging for theme plugin IPC failures instead of silently catchi

## v3.1.0
**Added**
- URLs (https://, http://, www.) render as clickable links in organised view
- Markdown links [label](url) render with the label as the link text
- Ctrl+Click opens URLs in raw view
- Links revert to plain text when editing a line, restore on blur
- Works in both .txt and .md files

## v3.0.0

**Fixed**
- CRLF (Windows) line endings no longer leak stray `\r` characters into headings/bullets/table cells
- `Save As` correctly re-detects `.txt` vs `.md` mode for the new file
- Editing via Organised view no longer wipes Raw view's undo/redo history

**Added**
- Tabs (Ctrl+T / Ctrl+W / Ctrl+Tab), with Open now opening into a tab instead of always a new window
- Find & Replace (Ctrl+F)
- Word / character count in the status bar
- Persisted preferences: theme, window bounds, recent files
- Done-checkboxes / section order / collapsed state persist across close-reopen (hidden trailing state block)
- Start page with recent files, shown in empty untitled tabs
- Export Organised view to standalone HTML or PDF
- Zen mode (Ctrl+Shift+Z)
- H4–H6 markdown heading support
- Basic theme-plugin system (`plugins/`), with Nord and Solarized Dark as samples
- Hierarchy-aware section dragging (dragging a parent heading brings its nested children along)
- Smarter empty-section rendering for organisational parent headings

## v2.0.0

- Multi-window support
- Light/dark theme with system detection
- Inline editing in Organised view
- Markdown support (`#`/`##`/`###` headings, bold/italic/code, blockquotes, bullets)

## v1.0.0

- Initial release: `.txt` notepad with `#hashtag` collapsible sections, bullets, sub-notes, and basic tables
