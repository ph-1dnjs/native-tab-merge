# Native Tab Merge 1.4

## Merge project windows

On macOS, enable `window.nativeTabs`. Click **Merge** in the status bar or press ⌘⌥⇧M to group windows in the current window. To change the shortcut, press ⌘K followed by ⌘S and search for `nativeTabMerge.merge`. Right-click the status bar to hide or show the button.

Windows restored or opened during the first 25 seconds may merge automatically. Tabs display folder names unless you override `window.title`.

## Custom tab colors (experimental)

Click the color icon or open the Command Palette (⌘⇧P) and run **Native Tab Merge: Apply Project Tab Theme**. Read the warning and select **Back Up and Apply Theme**. Only after the success message appears, save your work, quit with ⌘Q, and reopen VS Code.

Click the eyedropper beside the project tabs to pick a screen color. Press Esc to cancel. The extension adjusts tab backgrounds, text, and dividers while preserving the editor theme. Drag tabs to reorder them or drag a tab outside the window to detach it.

This feature backs up and modifies `main.js` (or `mainImpl.js`) and `workbench.desktop.main.js` on the macOS builds listed in the README. Earlier versions could switch windows repeatedly. The current version avoids reopening windows on focus. Integrity warnings, startup problems, and write permission errors are possible. Updates may overwrite the changes. When running from a read-only temporary location, the extension targets the installation in /Applications and verifies the original file hashes. If applying the theme fails, keep the default mode and resolve the error before restarting.

## Project tab shortcuts

With custom tabs active, use ⌥1–⌥8 for tabs by position and ⌥9 for the last tab. Press ⌘K then ⌘S, search for **Native Tab Merge: Switch to**, and double-click a command to assign a different shortcut. Press Enter to save.

## Restore default tabs

**After uninstalling, fully quit VS Code with ⌘Q and reopen it.** Save your work in all windows first. Closing a window or running **Reload Window** does not complete removal. If custom tabs still appear, quit and reopen VS Code once more.

To restore the original tabs while keeping the extension installed, run **Native Tab Merge: Restore Default Project Tabs** in a trusted window, then quit with **⌘Q** and reopen VS Code.

Switching between custom and default tabs resets the current VS Code build’s compiled JavaScript cache to prevent blank windows. Cleanup restores verified installation backups and removes the saved tab color. It leaves your own settings, including `window.nativeTabs`, unchanged. If the installation is read-only or the backups fail verification, reinstall the extension and run the restore command to see the error.

If VS Code cannot open, quit it completely. With Node.js installed, run this command in Terminal to restore the default installation from backup.

```sh
node "$HOME/.vscode/extensions/unana-dev.native-tab-merge-1.4.8/patch.cjs" restore
```

For local development builds, replace `unana-dev` with `local-una` in the path.

## Development

Use Node.js 20 or later and Python 3.9 or later. No additional packages are required.

```sh
git clone git@github.com:ph-1dnjs/native-tab-merge.git
cd native-tab-merge
node --test test/*.cjs
# Optional integration test against pristine app resources copied to a temporary directory
NTM_TEST_BUILDS="/Applications/Visual Studio Code.app/Contents/Resources/app" node --test test/compatibility.cjs
python3 scripts/package.py
```

If you use an SSH alias, replace github.com in the clone URL with your alias. Install `native-tab-merge-1.4.8.vsix` using **Extensions: Install from VSIX...**. Open the repository in VS Code and press F5 to launch the Extension Development Host. Tests simulate startup merging, focus changes, and tab groups. Verify rendering separately on macOS.

- `extension.js` and `package.json` define commands, keybindings, status bar controls, and startup merging.
- `patch.cjs` checks compatibility, backs up installation files, and restores them.
- `tabs-main.js`, `groups.cjs`, and `tabs-ui.js` manage window groups and render custom tabs.

For a supported upgrade from 1.1.2 or 1.2.0, install the new VSIX, run **Native Tab Merge: Apply Project Tab Theme**, select **Update Project Tabs**, then quit and reopen VS Code. The previous original backups are retained. See the README for Workspace Trust and zoom settings.
