const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

async function run(command, active, target, version = '1.104.0', trusted = true, upgrade = false) {
  const commands = {}, calls = [];
  const api = {
    version, env: {appRoot: '/AppTranslocation/mock'}, workspace: {isTrusted:trusted, getConfiguration:()=>({get:()=>false})},
    commands: {getCommands:async()=>['nativeTabMerge._selectProjectTab'],executeCommand:async()=>{},registerCommand: (id,fn) => commands[id] = fn},
    StatusBarAlignment: {Left:1},
    window: {
      createStatusBarItem: () => ({show(){}}),
      showInformationMessage: s => calls.push(s),
      showWarningMessage: (_,options,accept) => { if(!trusted) calls.push(options); return accept; },
      showErrorMessage: s => calls.push('ERROR '+s)
    }
  };
  const ext = {};
  const modules = {
    '/Applications/Visual Studio Code.app/Contents/Resources/app/package.json': {version},
    vscode:api, 'node:path':require('node:path'),
    'node:fs':{readFileSync:f=>Buffer.from(upgrade && f.startsWith('/mock/')?'new':'installed'),existsSync: file => file.startsWith('/AppTranslocation/') ? active : target},
    './patch.cjs': (root,restore) => {calls.push(restore?'restore':'apply'); return true;}
  };
  modules['./patch.cjs'].userData=()=>'/mock';
  new Function('exports','require','process',fs.readFileSync('extension.js','utf8'))(ext,id=>modules[id],{platform:'darwin'});
  await ext.activate({subscriptions:[],extensionPath:'/mock'});
  await commands['nativeTabMerge.'+command]();
  return calls[0];
}
test('visible picker takes precedence over version check', async()=>{
  assert.match(await run('theme',true,true),/eyedropper/i);
});
test('pending restart does not prompt for another patch', async()=>{
  assert.match(await run('theme',false,true),/quit/i);
});
test('restore uses the guarded patcher even after a version change', async()=>{
  assert.equal(await run('restore',true,true),'restore');
});
test('new installs delegate build checks to the patcher', async()=>{
  assert.equal(await run('theme',false,false,'1.151.0'),'apply');
  assert.equal(await run('theme',false,false,'1.103.1'),'apply');
});

test('restricted projects offer trust management without patching',async()=>{
  assert.equal(await run('theme',false,false,'1.151.0',false),'Manage Workspace Trust');
});
test('an older installed theme offers an upgrade',async()=>{
  assert.equal(await run('theme',true,true,'1.151.0',true,true),'apply');
});
