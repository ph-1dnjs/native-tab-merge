# Native Tab Merge

**Bring all your VS Code projects together.**

Stop switching between multiple VS Code windows. Merge them into a single window and navigate between projects using native macOS tabs.

![VS Code on macOS with five project tabs above the editor and Home.tsx open in orbit-web](assets/preview.png)

*Preview with sample projects and the experimental custom tab theme enabled.*

The top row shows your projects. The tabs below the search bar show files in the active project. In this example, press **⌥2** to switch to `orbit-api`, then **⌥1** to return to `Home.tsx` in `orbit-web`. Each project keeps its own open files and terminal sessions.

### Why Native Tab Merge?

Working across frontend, backend, and multiple projects often means keeping several VS Code windows open. Native Tab Merge brings them together into one organized workspace without losing your open files or terminal sessions.

### Features

- **Merge All Windows** — Combine multiple VS Code windows into a single window with one click or keyboard shortcut.
- **Project Name Tabs** — Easily identify projects by their folder names, even when opening files with identical names.
- **Auto Merge on Startup** — Automatically merge restored windows during startup.
- **Native macOS Tabs** — Switch between projects using familiar macOS native tabs.
- **Custom Tab Colors (Experimental)** — Personalize project tabs with custom colors to distinguish your workspaces.

### How to Use

#### 1. Merge your projects

1. On macOS, open **Settings** (⌘,) and search for `window.nativeTabs`. Enable **Window: Native Tabs**. If VS Code asks to restart, save your work and restart it.
2. Open each project in a separate VS Code window. In the window you want to keep, click **Merge** in the status bar or press **⌘⌥⇧M**.
3. Click a tab to switch projects, drag it to reorder, or drag it out to create a separate window.

Native tabs work without modifying VS Code. Windows restored during the first 25 seconds are merged automatically. If a project opens later, click **Merge** again.

#### 2. Enable custom tabs and colors (optional, experimental)

Use this mode for a single top row with the macOS window buttons on the left and colored project tabs on the right. VS Code tools stay in the row below. The editor theme stays unchanged.

**Before you start:** This feature changes VS Code installation files and may cause an integrity warning or startup issues. It requires write access to VS Code and a verified macOS build of 1.103.1, 1.105.1, 1.110.0, 1.120.0, 1.140.0, 1.149.1, 1.150.0, 1.151.0, or 1.151.1.

1. **Check Workspace Trust.** If the status bar says **Restricted Mode**, open the Command Palette (⌘⇧P) and run **Workspaces: Manage Workspace Trust**. Review the folder and its contents. Only select **Trust** for a project you know is safe. If unsure, leave it restricted and use a trusted project for setup. The change applies to the VS Code installation.
2. **Start setup.** Click the color icon next to **Merge**, or run **Native Tab Merge: Apply Project Tab Theme** from the Command Palette. If you just changed trust, run this command again.
3. **Confirm the backup.** Check the installation path in the dialog. Select **Back Up and Apply Theme** to back up the original VS Code files and enable custom tabs. Your project files are untouched. If upgrading an older theme, select **Update Project Tabs** to keep the original backup. **Cancel** makes no changes.
4. **Wait for confirmation.** When you see **Changes saved**, save your work in every window, quit VS Code completely with **⌘Q**, then reopen the app. Closing one window or running **Reload Window** is not enough. If setup reports an error, resolve it before restarting.
5. **Pick a color.** Find the eyedropper at the right end of the project tabs. Click it, then click a pixel on your screen. Press **Esc** to cancel. If the eyedropper is already visible, you can change colors without running setup again.

#### 3. Switch tabs and share zoom

- **Option + 1–8 (⌥1–⌥8)** selects a custom tab by its current position. **Option + 9 (⌥9)** selects the last tab. If only one project is open or the position is empty, the corresponding editor group receives focus.
- To customize a shortcut, press **⌘K** then **⌘S** and search for **Native Tab Merge: Switch to**. Double-click the command, press your preferred keys, then press **Enter**. Each tab has its own command. Existing user shortcuts take priority.
- Use **View → Appearance → Zoom In / Zoom Out** to change the size of the whole workspace. Shared zoom is the default. If windows still differ, open Settings, search for `window.zoomPerWindow`, turn it off, then zoom once. Editor font size is a separate setting.

#### Restore or uninstall

**After uninstalling, fully quit VS Code with ⌘Q and reopen it.** Save your work in all windows first. Closing a window or running **Reload Window** does not complete removal. If custom tabs still appear, quit and reopen VS Code once more.

To restore the original tabs while keeping the extension installed, run **Native Tab Merge: Restore Default Project Tabs** in a trusted window, then quit with **⌘Q** and reopen VS Code.

Switching between custom and default tabs resets the current VS Code build’s compiled JavaScript cache to prevent blank windows. Cleanup restores verified installation backups and removes the saved tab color. It leaves your own settings, including `window.nativeTabs`, unchanged. If the installation is read-only or the backups fail verification, reinstall the extension and run the restore command to see the error.

### Built for Multi-Project Workflows

Whether you're working on frontend and backend simultaneously or managing several repositories, Native Tab Merge keeps your development environment organized and accessible.

**One Window. Multiple Projects. Seamless Switching.**
