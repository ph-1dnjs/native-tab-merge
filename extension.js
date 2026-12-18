const vscode = require('vscode');
const fs = require('node:fs');
const path = require('node:path');

async function mergeAtStartup(context) {
  if (process.platform !== 'darwin' || !vscode.workspace.getConfiguration('window').get('nativeTabs')) return;
  if (hasTheme(vscode.env.appRoot)) return;
  const key = 'nativeRestore';
  const parent = process.ppid;
  const previous = context.globalState.get(key);
  const started = previous?.parent === parent ? previous.started : Date.now();
  const deadline = started + 25000;
  if (Date.now() >= deadline) return;

  const dir = context.globalStorageUri.fsPath;
  fs.mkdirSync(dir, { recursive: true });
  const stamp = path.join(dir, 'restore-start');
  fs.writeFileSync(stamp, String(Date.now()));
  if (previous?.parent !== parent) await context.globalState.update(key, { parent, started });

  // Only check at fixed points during startup. Focus changes never trigger a command.
  const timers = [];
  let busy = false;
  async function check() {
    if (busy || Date.now() > deadline || !vscode.window.state.focused) return;
    busy = true;
    try {
      const latest = fs.statSync(stamp).mtimeMs;
      const state = context.globalState.get(key);
      if (state?.parent !== parent || latest <= (state.merged || 0)) return;
      await context.globalState.update(key, { parent, started, merged: latest });
      await vscode.commands.executeCommand('workbench.action.mergeAllWindowTabs');
    } catch (error) {
      console.warn('Native Tab Merge', error.message);
    } finally {
      busy = false;
    }
  }
  for (const delay of [4000, 10000, 18000, 24000]) {
    if (Date.now() + delay < deadline) timers.push(setTimeout(check, delay));
  }
  context.subscriptions.push({dispose: () => timers.forEach(clearTimeout)});
}

const hasTheme = root => fs.existsSync(path.join(root, 'out/folder-tabs/tabs-main.js'));

async function changeTheme(restore) {
  if (!vscode.workspace.isTrusted) return vscode.window.showWarningMessage('You can only change the tab theme in a trusted workspace.');
  if (vscode.version !== '1.103.1') return vscode.window.showErrorMessage('Custom tab colors require VS Code 1.103.1.');
  const installed = '/Applications/Visual Studio Code.app/Contents/Resources/app';
  const root = vscode.env.appRoot.includes('/AppTranslocation/') ? installed : vscode.env.appRoot;
  if (!restore && hasTheme(root)) {
    return vscode.window.showInformationMessage('Use the eyedropper to the right of the project tabs to pick a color. If the tabs are missing, quit and reopen VS Code.');
  }
  if (!restore) {
    const yes = 'Back Up and Apply Theme';
    const answer = await vscode.window.showWarningMessage(
      'This experimental feature modifies main.js and workbench.desktop.main.js in VS Code. Earlier versions caused repeated window switching. You may see an integrity warning or experience startup issues. Restore the default tabs before uninstalling the extension.',
      {modal:true, detail:root}, yes);
    if (answer !== yes) return;
  }
  try {
    const changed = require('./patch.cjs')(root,restore);
    if (!changed) return vscode.window.showInformationMessage('Default project tabs are already active.');
    return vscode.window.showInformationMessage('Changes saved. Save your work, quit VS Code with ⌘Q, then reopen it.');
  } catch (e) {
    return vscode.window.showErrorMessage('Could not change the tab theme: '+e.message);
  }
}

exports.activate = context => {
  if (process.platform !== 'darwin') return;
  const add = (name, fn) => context.subscriptions.push(vscode.commands.registerCommand('nativeTabMerge.'+name,fn));
  add('merge', () => {
    if (!hasTheme(vscode.env.appRoot) && !vscode.workspace.getConfiguration('window').get('nativeTabs')) {
      return vscode.window.showWarningMessage('Enable Window: Native Tabs in Settings and restart VS Code.');
    }
    return vscode.commands.executeCommand('workbench.action.mergeAllWindowTabs');
  });
  add('theme', () => changeTheme(false));
  add('restore', () => changeTheme(true));
  for (const [name,label,tip,priority] of [
    ['merge','$(merge) Merge','Merge All Windows',101],
    ['theme','$(color-mode)','Apply Project Tab Theme',100]
  ]) {
    const button = vscode.window.createStatusBarItem('nativeTabMerge.'+name,vscode.StatusBarAlignment.Left,priority);
    button.name = tip;
    button.text = label;
    button.tooltip = tip;
    button.command = 'nativeTabMerge.'+name;
    context.subscriptions.push(button);
    button.show();
  }
  return mergeAtStartup(context);
};
