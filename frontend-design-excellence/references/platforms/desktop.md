# Desktop: macOS, Windows, Linux, Electron, Tauri

Read this for desktop apps, native or web-based. Canvas, selection, undo and large documents: `references/platforms/web.md` §7. Checked 2026-12-27.

## Contents
1. Conventions per platform
2. Shortcuts, focus and commands
3. Windows, preferences and documents
4. Pointer, drag and drop, context menus, tray
5. Density and touch
6. Resizable panes and splitters
7. Electron and Tauri
8. Native frameworks
9. Verify

## 1. Conventions per platform

| | macOS | Windows | Linux (GNOME) | Linux (KDE) |
|---|---|---|---|---|
| Menus | Global menu bar, always: App, File, Edit, Format, View, custom, Window, Help | In-window menu bar, or command bar + overflow | Header bar with a primary menu; no menu bar | Menu bar by default, user can hide; toolbars configurable |
| Window controls | Left (traffic lights) | Right: min, max, close | Right, often close only; user-configurable | Right, user-configurable |
| Settings | "Settings…" in app menu, Cmd+, | A page in the app, gear at the bottom of the nav pane | Primary menu > Preferences, Ctrl+, | Settings menu > Configure…, Ctrl+Shift+, |
| Dialog buttons | Primary rightmost | Primary left of Cancel | Primary at the end | Follows Qt platform order |
| Quit | Closing the last window usually keeps the app running | Closing the last window quits | Quits | Quits, or minimizes to tray if the user chose it |
| Font | SF Pro 13pt | Segoe UI Variable 14 | Adwaita Sans / system | System (Noto Sans) |

Do not hardcode dialog order or control side; use the platform dialog and the overlay APIs. Button order (2026-12-27): https://developer.apple.com/design/human-interface-guidelines/alerts , https://learn.microsoft.com/en-us/windows/apps/design/controls/dialogs-and-flyouts/dialogs , https://developer.gnome.org/hig/patterns/feedback/dialogs.html

Look: macOS 26+ uses Liquid Glass on bars and sidebars, from system components. Windows 11 Fluent uses [Mica](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) (opaque, wallpaper-tinted) for long-lived windows and [Acrylic](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic) for transient surfaces. [GNOME HIG](https://developer.gnome.org/hig/) favours few controls and generous space; [KDE HIG](https://develop.kde.org/hig/) favours configurability. A cross-platform brand can own color, type and content areas; chrome, menus and shortcuts stay per platform.

## 2. Shortcuts, focus and commands

| Action | macOS | Windows | Linux |
|---|---|---|---|
| Primary modifier | Cmd | Ctrl | Ctrl |
| Redo | Shift+Cmd+Z | Ctrl+Y (also accept Ctrl+Shift+Z) | Ctrl+Shift+Z |
| Close window / quit | Cmd+W / Cmd+Q | Ctrl+W / Alt+F4 | Ctrl+W / Ctrl+Q |
| Full screen | Ctrl+Cmd+F | F11 | F11 |
| Rename | Return (in file lists) | F2 | F2 |
| Context menu key | none standard | Shift+F10, Menu key | Shift+F10, Menu key |

Sources (2026-12-27): https://support.apple.com/en-us/102650 , https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec , https://developer.gnome.org/hig/reference/keyboard.html . Rename on macOS and F11/F2/context keys on Linux are convention, not confirmed there; KDE entries are unchecked.

- Every command lives in a menu; shortcuts and buttons are accelerators to it. One command registry drives menus, palette, tooltips and shortcuts so labels and enabled state agree.
- Disabled menu items stay visible; hidden ones destroy discoverability. Add an ellipsis only when more input is needed.
- Match on `KeyboardEvent.key` for letters (layout-aware) and `code` for positional keys (WASD). Ignore events while `isComposing`. Never take AltGr combinations (Ctrl+Alt on Windows) for shortcuts.
- Focus: Tab moves between regions and controls, arrows move within toolbars, lists, trees and grids (roving `tabindex`), F6 cycles panes on Windows/Linux. Show `:focus-visible`. Dim selection highlight and title content when the window is inactive.
- Type-ahead in lists. Escape closes the topmost layer only.

## 3. Windows, preferences and documents

- Restore size, position, maximized state, pane widths and open documents. Clamp restored bounds to a display that still exists. Set a real minimum size and design it.
- Multi-window when people compare or move things between documents. State lives in one owner (main process, store or database); windows subscribe, so two views never diverge. Menu commands act on the focused window.
- Never stack app-modal dialogs for window-level decisions: use window-modal sheets/dialogs.
- Preferences apply immediately (no Save button on macOS or GNOME), live in a separate non-resizable window on macOS, and are few. Follow system theme, accent, reduced motion and contrast by default.
- Documents: autosave, show the unsaved marker where the platform does (dot in the close button on macOS, `•` or `*` in the title elsewhere), and offer recent files and file associations.

## 4. Pointer, drag and drop, context menus, tray

- Cursors carry meaning: `col-resize`, `grab/grabbing`, `not-allowed` on invalid drop. Desktop apps use the arrow, not the hand, on buttons.
- Drag and drop: accept files from the OS and offer drag out. Show the valid target and insertion line during the drag, a count badge for multi-drag, Escape to cancel, autoscroll near edges, and undo after drop. Offer "Move to…" for keyboard users. In a webview, `preventDefault` `dragover` and `drop` on `window`, or a dropped file navigates the app away.
- Context menus on everything selectable. Right-click on an unselected item selects it first; on a selected item keeps the whole selection. Use native menus in Electron/Tauri; keep the native text menu (spelling, paste) in inputs.
- Tray / menu bar item: only for apps with a background job. Provide Quit there, tell the user the first time closing hides to tray, and never require the tray (GNOME shows none by default).

## 5. Density and touch

Desktop rows run 24 to 32px against 44+ on touch. Offer Comfortable and Compact instead of picking for everyone; Windows controls default to 32px high. Touch-screen laptops are common: query `any-pointer: coarse`, keep targets at least 32px with spacing, do not hide actions behind hover, support pinch in canvases and finger scrolling everywhere.

```css
:root { --row: 28px; }
:root[data-density="comfortable"] { --row: 36px; }
@media (pointer: coarse) { :root { --row: 44px; } }
```

## 6. Resizable panes and splitters

Sidebar, content, inspector: give each a minimum, a maximum and a default; side panes keep their width on window resize and content absorbs it. Collapse the inspector first, then the sidebar. A splitter is a focusable `separator` ([ARIA window splitter](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/)): arrows resize, Home/End jump, Enter collapses and restores, double-click resets. Visible line 1px, hit area 8px.

Tested in Chromium (drag and keyboard):
```js
// <div class="split"><nav id="side"></nav><div role="separator" aria-label="Resize sidebar"></div><main></main></div>
function splitter(handle, pane, { min = 180, max = 480, initial = 260, key = 'split' } = {}) {
  let size = initial, restore = initial;
  const set = (v) => {
    size = v <= 0 ? 0 : Math.round(Math.min(max, Math.max(min, v)));
    pane.style.width = `${size}px`; pane.hidden = size === 0;
    handle.setAttribute('aria-valuenow', size);
    try { localStorage.setItem(key, size); } catch {}
  };
  Object.assign(handle, { tabIndex: 0 });
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-valuemin', 0); handle.setAttribute('aria-valuemax', max);
  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault(); handle.setPointerCapture(e.pointerId);
    const x0 = e.clientX, s0 = size, dir = getComputedStyle(handle).direction === 'rtl' ? -1 : 1;
    const move = (ev) => set(s0 + (ev.clientX - x0) * dir);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', () => handle.removeEventListener('pointermove', move), { once: true });
  });
  handle.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 64 : 16, dir = getComputedStyle(handle).direction === 'rtl' ? -1 : 1;
    const toggle = () => { if (size) { restore = size; set(0); } else set(restore); };
    const act = { ArrowLeft: () => set(size - step * dir), ArrowRight: () => set(size + step * dir),
                  Home: () => set(min), End: () => set(max), Enter: toggle }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
  handle.addEventListener('dblclick', () => set(initial));
  let saved = null; try { saved = localStorage.getItem(key); } catch {}
  set(saved === null ? initial : Number(saved));
}
```
A collapsed pane also needs a toolbar button and menu item to bring it back.

## 7. Electron and Tauri

**Custom title bar** (only if it earns its space). Electron ([guide](https://www.electronjs.org/docs/latest/tutorial/custom-title-bar)), not run here:
```js
const win = new BrowserWindow({
  minWidth: 720, minHeight: 480, show: false,
  titleBarStyle: 'hidden',
  ...(process.platform !== 'darwin' ? { titleBarOverlay: { height: 40 } } : {}),   // native min/max/close
  ...(process.platform === 'darwin'
      ? { trafficLightPosition: { x: 14, y: 13 }, vibrancy: 'sidebar' }
      : { backgroundMaterial: 'mica' }),                                           // Windows 11
  webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
});
win.once('ready-to-show', () => win.show());
```
```css
.titlebar { height: env(titlebar-area-height, 40px); app-region: drag; user-select: none; }
.titlebar :is(button, input, a, [role="tab"]) { app-region: no-drag; }
.mac .titlebar { padding-left: 80px; }                     /* traffic-light inset */
.win .titlebar, .linux .titlebar { width: env(titlebar-area-width, 100%); }
.mac.fullscreen .titlebar { padding-left: 12px; }
```
Set the platform class from the preload. Materials show only where the page is transparent; keep content panes opaque, and have a solid fallback (reduced transparency, Windows 10, Linux).

Tauri v2 ([window customization](https://v2.tauri.app/learn/window-customization/)), not run here: `"titleBarStyle": "Overlay"` + `"hiddenTitle": true` on macOS; elsewhere `"decorations": false` means you draw the controls and lose native snap affordances. `data-tauri-drag-region` applies only to the element itself, not its children; it needs `core:window:allow-start-dragging` in capabilities. Materials via `setEffects` (needs `core:window:allow-set-effects`).

**Context isolation and UI.** Keep `contextIsolation` and `sandbox` on. The page gets a narrow `contextBridge` API (`platform`, `onMenuCommand`, `showContextMenu`, `openFile`), never `ipcRenderer` itself. UI consequences: menus, dialogs and window state are asynchronous messages; send enabled/checked state back to the menu when selection changes.

**Native menu** is required on macOS even for a custom-chrome app; without Edit-menu roles, copy and paste shortcuts can stop working. Use roles (`undo`, `copy`, `windowMenu`, `services`) and `CmdOrCtrl`.

**Feels like a website when:** text selects on drag across chrome; a white flash at launch (set window background and theme early, show when ready); pointer cursor everywhere; rubber-band scrolling of the whole window; blue link underlines; browser shortcuts reload the app; no context menus; focus ring on mouse clicks; spinners for local data; fonts that ignore the system. Fix with `user-select: none` on chrome only (never content), `overscroll-behavior: none`, system font stack, native dialogs.

## 8. Native frameworks

| Need | SwiftUI / AppKit | WinUI 3 |
|---|---|---|
| App structure | `NavigationSplitView` + `.inspector` / `NSSplitViewController` | `NavigationView` (Left, LeftCompact, Top) |
| Tables | `Table` / `NSTableView`, `NSOutlineView` | `ItemsView`, `TreeView` |
| Commands | `.commands`, `CommandGroup`, `CommandMenu`, `.toolbar` | `MenuBar`, `CommandBar`, `XamlUICommand` |
| Settings | `Settings` scene | Settings page (SettingsCard from the Community Toolkit) |
| Tray | `MenuBarExtra` | No built-in control; a library or Win32 |
| Materials | System bars; `.glassEffect()` sparingly | `MicaBackdrop`, `DesktopAcrylicBackdrop` |
| Title bar | `.toolbar` | `TitleBar` control or `ExtendsContentIntoTitleBar` |

The API use below was type-checked for the macOS 26 target (Xcode 27.2); `Editor`, `Properties` and `items` are yours:
```swift
NavigationSplitView {
  List(items, id: \.self, selection: $sel) { Text($0) }
    .navigationSplitViewColumnWidth(min: 180, ideal: 220, max: 320)
} detail: {
  Editor(sel)
    .inspector(isPresented: $inspector) { Properties(sel).inspectorColumnWidth(min: 220, ideal: 260, max: 360) }
    .contextMenu { Button("Duplicate") { duplicate() } }
}
// on the scene
.commands {
  SidebarCommands()
  CommandGroup(after: .newItem) { Button("Import…") { importFile() }.keyboardShortcut("i", modifiers: [.command, .shift]) }
}
Settings { SettingsView() }
```
Reach for AppKit for large outline views, complex text and fine-grained drag and drop.

## 9. Verify

At minimum size and on a second display; light, dark, high contrast, reduced transparency; keyboard only, start to finish; inactive window; 100/150/200% scaling on Windows. If you could run only one OS, name the ones not checked.
