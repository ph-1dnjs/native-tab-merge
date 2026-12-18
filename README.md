# Native Tab Merge

**Bring all your VS Code projects together.**

Stop switching between multiple VS Code windows. Merge them into a single window and navigate between projects using native macOS tabs.

### Why Native Tab Merge?

Working across frontend, backend, and multiple projects often means keeping several VS Code windows open. Native Tab Merge brings them together into one organized workspace without losing your open files or terminal sessions.

### Features

- **Merge All Windows** — Combine multiple VS Code windows into a single window with one click or keyboard shortcut.
- **Project Name Tabs** — Easily identify projects by their folder names, even when opening files with identical names.
- **Auto Merge on Startup** — Automatically merge restored windows during startup.
- **Native macOS Tabs** — Switch between projects using familiar macOS native tabs.
- **Custom Tab Colors (Experimental)** — Personalize project tabs with custom colors to distinguish your workspaces.

### How to Use

1. On macOS, open VS Code Settings (⌘,) and search for `window.nativeTabs`. Enable **Window: Native Tabs** and restart VS Code if prompted.
2. Open each project in a separate VS Code window.
3. In the window you want to keep, click **Merge** in the status bar or press **⌘⌥⇧M**.
4. Click a project tab to switch projects. Drag a tab left or right to reorder it, or drag it out of the window to work separately.

When you reopen VS Code, Native Tab Merge groups windows restored during the first 25 seconds. If a project opens later, click **Merge** again.

### Customize Tab Colors (Experimental)

This option replaces native tabs with custom tabs on a supported macOS build of VS Code 1.103.1. It modifies VS Code installation files and may trigger an integrity warning.

1. Click the color icon next to **Merge** and select **Back Up and Apply Theme**.
2. Once the change is confirmed, save your work, quit VS Code with **⌘Q**, and reopen it.
3. Click the eyedropper at the right end of the project tabs, then click any color on your screen. Press **Esc** to cancel. The editor theme stays unchanged.

**Before uninstalling**, if you enabled custom colors, open the Command Palette (⌘⇧P), run **Native Tab Merge: Restore Default Project Tabs**, and restart VS Code.

### Built for Multi-Project Workflows

Whether you're working on frontend and backend simultaneously or managing several repositories, Native Tab Merge keeps your development environment organized and accessible.

**One Window. Multiple Projects. Seamless Switching.**
