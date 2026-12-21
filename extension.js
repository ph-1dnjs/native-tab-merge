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

async function changeTheme(restore,contextDir) {
  if (!vscode.workspace.isTrusted) {
    const manage = 'Manage Workspace Trust';
    const choice = await vscode.window.showWarningMessage(
      'Restricted Mode blocks changes to VS Code files. Open a project you trust, review Workspace Trust, then run the command again.',manage);
    if (choice === manage) await vscode.commands.executeCommand('workbench.trust.manage');
    return;
  }
  const installed = '/Applications/Visual Studio Code.app/Contents/Resources/app';
  const root = vscode.env.appRoot.includes('/AppTranslocation/') ? installed : vscode.env.appRoot;
  try {
    if (!restore) {
      const active = hasTheme(vscode.env.appRoot);
      if (active && ['tabs-main.js','tabs-ui.js','groups.cjs'].every(file =>
        fs.readFileSync(path.join(vscode.env.appRoot,'out/folder-tabs',file)).equals(fs.readFileSync(path.join(contextDir,file))))) {
        return vscode.window.showInformationMessage('Use the eyedropper to the right of the project tabs to pick a color.');
      }
      if (!active && hasTheme(root)) return vscode.window.showInformationMessage('The theme is already installed. Save your work, quit VS Code with ⌘Q, then reopen it.');
      const yes = active ? 'Update Project Tabs' : 'Back Up and Apply Theme';
      const answer = await vscode.window.showWarningMessage(
        'This experimental theme backs up and modifies VS Code installation files. Your project files are unchanged. You may see an integrity warning or startup issues. After applying, save your work, quit with ⌘Q, and reopen VS Code. After uninstalling, fully quit VS Code with ⌘Q and reopen it to finish removal. Reload Window alone is not enough.',
        {modal:true, detail:root}, yes);
      if (answer !== yes) return;
    }
    if (root !== vscode.env.appRoot && require(path.join(root,'package.json')).version !== vscode.version) {
      return vscode.window.showErrorMessage('The running version of VS Code differs from the installation in /Applications. Open the installed copy and try again.');
    }
    const patch = require('./patch.cjs');
    const changed = patch(root,restore,patch.userData());
    if (!changed) return vscode.window.showInformationMessage(restore ? 'Default project tabs are already active.' : 'Quit VS Code with ⌘Q and reopen it to load the updated tabs.');
    return vscode.window.showInformationMessage('Changes saved. Save your work, quit all VS Code windows with ⌘Q, then reopen VS Code. Reload Window alone will not apply these changes.');
  } catch (e) {
    return vscode.window.showErrorMessage('Could not change the tab theme: '+e.message);
  }
}

async function registerTabShortcuts(add) {
  const select = 'nativeTabMerge._selectProjectTab';
  const available = (await vscode.commands.getCommands()).includes(select);
  if (!available) return;
  const groups = ['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Last'];
  groups.forEach((group,index) => add('switchToTab'+(index+1),async () => {
    if (!await vscode.commands.executeCommand(select,index+1)) {
      return vscode.commands.executeCommand('workbench.action.focus'+group+'EditorGroup');
    }
  }));
  await vscode.commands.executeCommand('setContext','nativeTabMerge.projectTabs',available);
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
  add('theme', () => changeTheme(false,context.extensionPath));
  add('restore', () => changeTheme(true,context.extensionPath));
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
  if (hasTheme(vscode.env.appRoot)) return registerTabShortcuts(add);
  return mergeAtStartup(context);
};

// Cleanup at shutdown also covers a timeout in VS Code's post-uninstall process.
exports.deactivate = () => {
  if (process.platform !== 'darwin') return;
  const {publisher,name} = require('./package.json');
  const data = require('./patch.cjs').userData();
  require('./uninstall.cjs').onShutdown(__dirname,publisher+'.'+name,process.execPath,data);
};
