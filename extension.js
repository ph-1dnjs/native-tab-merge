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
  if (!vscode.workspace.isTrusted) return vscode.window.showWarningMessage('신뢰된 창에서만 테마를 변경할 수 있습니다.');
  if (vscode.version !== '1.103.1') return vscode.window.showErrorMessage('색상 테마는 VS Code 1.103.1 전용입니다.');
  const installed = '/Applications/Visual Studio Code.app/Contents/Resources/app';
  const root = vscode.env.appRoot.includes('/AppTranslocation/') ? installed : vscode.env.appRoot;
  if (!restore && hasTheme(root)) {
    return vscode.window.showInformationMessage('프로젝트 탭 오른쪽의 스포이드로 색을 선택하세요. 탭이 보이지 않으면 VS Code를 완전히 종료하고 다시 여세요.');
  }
  if (!restore) {
    const yes = '백업 후 테마 적용';
    const answer = await vscode.window.showWarningMessage(
      '실험 기능입니다. VS Code의 main.js와 workbench.desktop.main.js를 수정합니다. 이전 버전에서 창 전환이 반복됐고 무결성 경고나 실행 문제가 생길 수 있습니다. 확장 삭제 전에 기본 탭으로 복구하세요.',
      {modal:true, detail:root}, yes);
    if (answer !== yes) return;
  }
  try {
    const changed = require('./patch.cjs')(root,restore);
    if (!changed) return vscode.window.showInformationMessage('이미 기본 탭 상태입니다.');
    return vscode.window.showInformationMessage('변경을 저장했습니다. 작업을 저장하고 ⌘Q로 완전히 종료한 후 다시 여세요.');
  } catch (e) {
    return vscode.window.showErrorMessage('탭 테마 변경 실패 · '+e.message);
  }
}

exports.activate = context => {
  if (process.platform !== 'darwin') return;
  const add = (name, fn) => context.subscriptions.push(vscode.commands.registerCommand('nativeTabMerge.'+name,fn));
  add('merge', () => {
    if (!hasTheme(vscode.env.appRoot) && !vscode.workspace.getConfiguration('window').get('nativeTabs')) {
      return vscode.window.showWarningMessage('Window: Native Tabs 설정을 켜고 VS Code를 다시 시작하세요.');
    }
    return vscode.commands.executeCommand('workbench.action.mergeAllWindowTabs');
  });
  add('theme', () => changeTheme(false));
  add('restore', () => changeTheme(true));
  for (const [name,label,tip,priority] of [
    ['merge','$(merge) Merge','모든 프로젝트 창 합치기',101],
    ['theme','$(color-mode)','프로젝트 탭 색상 테마 적용',100]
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
