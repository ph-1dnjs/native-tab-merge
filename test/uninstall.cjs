const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const uninstall = require('../uninstall.cjs');
const patch = require('../patch.cjs');

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ntm-uninstall-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const contents = path.join(dir,'Visual Studio Code.app/Contents');
  const exe = path.join(contents,'Frameworks/Code Helper.app/Contents/MacOS/Code Helper');
  const color = path.join(dir,'folder-tabs-color.txt');
  fs.writeFileSync(color,'#123456');
  return {dir,exe,color,root:path.join(contents,'Resources/app')};
}

test('uninstall hook handles missing patches and preserves user settings',t=>{
  assert.equal(require('../package.json').scripts['vscode:uninstall'],'node ./uninstall.cjs');
  const {dir,exe,color} = fixture(t);
  const settings = path.join(dir,'settings.json');
  fs.writeFileSync(settings,'{"window.nativeTabs":true}');
  uninstall(exe,dir);
  uninstall(exe,dir);
  assert.equal(fs.existsSync(color),false);
  assert.equal(fs.readFileSync(settings,'utf8'),'{"window.nativeTabs":true}');
});

for(const source of (process.env.NTM_TEST_BUILDS || '').split(path.delimiter).filter(Boolean)){
  test('uninstall verifies backups and restores both files '+source,t=>{
    const {dir,exe,color,root} = fixture(t);
    const main = fs.existsSync(path.join(source,'out/mainImpl.js'))?'mainImpl.js':'main.js';
    const files = ['package.json','out/'+main,'out/vs/workbench/workbench.desktop.main.js'];
    for(const file of files){
      fs.mkdirSync(path.dirname(path.join(root,file)),{recursive:true});
      fs.copyFileSync(path.join(source,file),path.join(root,file));
    }
    const commit='a'.repeat(40);
    fs.writeFileSync(path.join(root,'product.json'),JSON.stringify({commit}));
    const chrome=path.join(dir,'CachedData',commit,'chrome');
    const cache=path.join(chrome,'js');
    const seed=()=>{
      fs.mkdirSync(cache,{recursive:true});
      fs.writeFileSync(path.join(cache,'workbench'),'folder-tabs/tabs-ui.js');
    };
    seed();
    fs.writeFileSync(path.join(chrome,'keep'),'unrelated');
    patch(root,false,dir);
    assert.ok(!fs.existsSync(cache));
    seed();
    const backup = path.join(root,'out/folder-tabs',main+'.original');
    const applied = fs.readFileSync(path.join(root,'out',main));
    fs.appendFileSync(backup,' ');
    assert.throws(()=>uninstall(exe,dir),/does not match/);
    assert.ok(fs.existsSync(cache));
    assert.ok(fs.readFileSync(path.join(root,'out',main)).equals(applied));
    fs.copyFileSync(path.join(source,'out',main),backup);
    uninstall(exe,dir);
    assert.ok(!fs.existsSync(cache));
    assert.equal(fs.readFileSync(path.join(chrome,'keep'),'utf8'),'unrelated');
    seed();
    uninstall(exe,dir);
    assert.ok(fs.existsSync(cache));
    for(const file of files)assert.ok(fs.readFileSync(path.join(source,file)).equals(fs.readFileSync(path.join(root,file))));
    assert.equal(fs.existsSync(path.join(root,'out/folder-tabs')),false);
    assert.equal(fs.existsSync(color),false);
  });
}

test('shutdown skips normal quits and upgrades, cleans up pending removal',t=>{
  const {dir,exe,color} = fixture(t);
  const id = 'unana-dev.native-tab-merge';
  const folder = id+'-1.4.2';
  fs.mkdirSync(path.join(dir,folder));
  const shutdown = ()=>uninstall.onShutdown(path.join(dir,folder),id,exe,dir);
  shutdown();
  assert.ok(fs.existsSync(color));

  const registry = path.join(dir,'extensions.json');
  fs.writeFileSync(registry,JSON.stringify([{identifier:{id}}]));
  shutdown();
  assert.ok(fs.existsSync(color));
  fs.writeFileSync(registry,'[]');
  shutdown();
  assert.ok(!fs.existsSync(color));
});
