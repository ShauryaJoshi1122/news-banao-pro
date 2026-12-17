# Building News Banno Pro for Windows

This project is ready for **Windows Desktop** in two ways:

## Option 1: Install as a Windows App immediately (Edge / Chrome PWA)
1. Start or host the web build (`pnpm build && pnpm preview --host 0.0.0.0`).
2. Open it in **Microsoft Edge** or **Google Chrome** on Windows.
3. Click the **Install app** icon in the address bar to run News Banno Pro in its own standalone Windows window.

## Option 2: Build a Native Windows `.exe` Installer (Electron)
On a Windows PC (or via `.github/workflows/build-windows.yml` on GitHub Actions):

```bash
pnpm install
pnpm run win:setup
pnpm run win:dist
```

This generates:
- `release/News Banno Pro Setup *.exe` (NSIS installer with Desktop & Start Menu shortcuts)
- `release/News Banno Pro *.exe` (Portable standalone executable)

> Note: `electron` and `electron-builder` are installed via `pnpm run win:setup` on Windows/CI rather than bundled in default `devDependencies` because Electron does not publish native `android-arm64` binaries for Termux.

## Desktop Keyboard Shortcuts
- `Space` — Play / Pause preview (when not typing in a text box)
- `Ctrl + Z` — Undo
- `Ctrl + Y` or `Ctrl + Shift + Z` — Redo
- `Ctrl + S` — Save project draft
