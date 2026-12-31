# Hashtag Notepad v4

A lightweight notepad with collapsible `#hashtag` sections. Works with `.txt` and `.md` files, on Windows, macOS, and Linux.

## Features

### Writing
- **Raw, Split and Organised views.** Write plain text, see it as section cards, or both side by side. Drag the divider to resize, or double-click it to reset.
- **Tabs** with drag-to-rearrange, and separate windows when you want them.
- **Find & Replace**, spellcheck suggestions and as-you-type autocorrect.
- **Zoom** from 50% to 200%, using the status bar control, shortcuts or Ctrl+scroll.

### Organising
- **Checklists, bullets and numbered lists**, with a Toggle Checklist button.
- **Collapsible sections** with H1 to H6 badges. Dragging a section brings its subsections with it.
- **Tables**, links, images and code blocks with a copy button.
- **Saved state.** Ticks, section order and collapsed sections survive closing and reopening a file.

### Viewing and sharing
- **Presentation mode** shows one section at a time.
- **Zen mode** hides the toolbars and leaves a narrow rail of section dots.
- **Float Mode** keeps the window on top and fades it when not in use (no fading on Linux).
- **Export** to HTML, PDF or Markdown, or copy as rich text or an outline.

### Themes and plugins
- Light and dark themes that can follow your system, plus theme plugins.
- Connector plugins (JavaScript). They are **not sandboxed**, so only install ones you trust. The editor access API does not work yet. See [`PLUGINS.md`](docs/PLUGINS.md).

## Writing syntax

| Type this | To get |
|---|---|
| `#Title`, `##Subtitle` (in `.md`: `# Title`) | A section |
| `- item` | A checklist item |
| `* item` | A bullet |
| `1. item` | A numbered item |
| `=> note` or `-> note` | A sub-note (`.txt`) |
| `\| col \| col \|` | A table |

Indent a line with 2 spaces or a tab to nest it.

## Keyboard shortcuts

Use `Cmd` instead of `Ctrl` on macOS.

| Shortcut | Action |
|---|---|
| `Ctrl+T` / `Ctrl+W` | New tab / close tab |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / previous tab (not while typing in the raw editor) |
| `Ctrl+Shift+N` | New window |
| `Ctrl+O` / `Ctrl+S` | Open / save |
| `Ctrl+F` | Find & Replace |
| `Tab` / `Shift+Tab` | Indent / unindent selected lines |
| `Ctrl++` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset |
| `Ctrl+Shift+Z` | Zen mode |
| `←` / `→` | Previous / next slide while presenting |
| `Esc` | Leave Find, Zen or presentation mode |

## Build it yourself

**Prerequisites:** Node.js (https://nodejs.org — LTS version)

```
npm install
npm run build:win     # Windows installer + portable .exe  → dist/
npm run build:mac      # macOS .dmg + .zip (must run on a Mac) → dist/
npm run build:linux    # Linux AppImage + .deb              → dist/
npm run build:all      # all three at once (see note below)
```

Note: Apple's tooling requires the macOS build step to actually run on macOS — you can't cross-build a `.dmg` from Windows/Linux. Windows and Linux builds work fine from any of the three.

Unsigned builds will show an "unidentified developer" (macOS) or SmartScreen (Windows) warning on first launch — this is normal for a project without a paid code-signing certificate and just needs one extra click to bypass.

---

## Linux Installation

Hashtag Notepad provides both an **AppImage** (universal) and a **`.deb`** package for Linux.

### Option 1: The `.deb` Package (Recommended)

The `.deb` package is the easiest method because it automatically handles desktop integration, file associations, and the application icon for you.

* **Debian / Ubuntu / Pop!_OS:** Double-click the `.deb` file to install via your software center, or run:

  ```bash
  sudo apt install ./Hashtag\ Notepad-*.deb
  ```

* **Arch Linux / Manjaro:** You can install the `.deb` file directly using `pacman` or an AUR helper like `yay`:

  ```bash
  sudo pacman -U Hashtag\ Notepad-*.deb
  ```

  Or:

  ```bash
  yay -U Hashtag\ Notepad-*.deb
  ```

### Option 2: The AppImage (Universal)

AppImages are portable and don't require root privileges to run, but they do not automatically integrate with your desktop environment (menu shortcuts, icons).

**1. Make the AppImage executable**

Right-click the file, go to **Properties → Permissions**, and check **Allow executing file as program**.

Or run:

```bash
chmod +x Hashtag\ Notepad-*.AppImage
```

**2. (Optional) Integrate with your desktop menu and icon theme**

We provide a helper script to automatically place the AppImage in your local apps folder, install the icon, and create the `.desktop` entry for your application menu.

Download [`install-linux.sh`](scripts/install-linux.sh) into the **same folder** as the downloaded AppImage, then run:

```bash
chmod +x install-linux.sh
./install-linux.sh
```

> **Note:** This installs the app to `~/.local/share/hashtag-notepad` and does not require `sudo` or root privileges. To uninstall, simply run the commands printed at the end of the installation.

---

## The hidden state block

When you check off items, reorder sections, or collapse a section, that state is invisible in the editor but gets appended to the file on save, looking like this:

```
<!-- hashtag-notepad:state
{"done":["Shopping::0"],"order":["Shopping","Ideas"],"collapsed":["Ideas"]}
-->
```

Other programs see it as an ordinary HTML comment.

## More documentation

- [`ARCHITECTURE.md`](docs/ARCHITECTURE.md): how the app is put together
- [`PLUGINS.md`](docs/PLUGINS.md): writing themes and connectors
- [`CHANGELOG.md`](docs/CHANGELOG.md): version history
