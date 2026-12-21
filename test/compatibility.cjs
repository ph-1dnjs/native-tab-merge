const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const patch = require('../patch.cjs');

test('unknown builds leave installation untouched', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ntm-unknown-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.writeFileSync(path.join(dir,'package.json'),'{"version":"1.999.0"}');
  assert.throws(()=>patch(dir,false),/Unverified/);
  assert.deepEqual(fs.readdirSync(dir),['package.json']);
});

test('1.151.1 is recognized but an altered mainImpl.js is rejected', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ntm-1511-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,'out'));
  fs.writeFileSync(path.join(dir,'package.json'),'{"version":"1.151.1"}');
  const main = path.join(dir,'out/mainImpl.js');
  fs.writeFileSync(main,'modified');
  assert.throws(()=>patch(dir,false),/does not match the verified VS Code 1\.151\.1 build: mainImpl\.js/);
  assert.equal(fs.readFileSync(main,'utf8'),'modified');
  assert.ok(!fs.existsSync(path.join(dir,'out/folder-tabs')));
});

// Supply official Contents/Resources/app directories separated by the platform path delimiter.
for (const source of (process.env.NTM_TEST_BUILDS || '').split(path.delimiter).filter(Boolean)) {
  test('apply and restore '+source, t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ntm-build-'));
    t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
    const main = fs.existsSync(path.join(source,'out/mainImpl.js'))?'mainImpl.js':'main.js';
    const files=['out/'+main,'out/vs/workbench/workbench.desktop.main.js'];
    for(const f of ['package.json',...files]){
      fs.mkdirSync(path.dirname(path.join(dir,f)),{recursive:true});
      fs.copyFileSync(path.join(source,f),path.join(dir,f));
    }
    assert.equal(patch(dir,false),true);
    assert.equal(patch(dir,false),false);
    for(const f of files)execFileSync(process.execPath,['--check','--input-type=module'],{input:fs.readFileSync(path.join(dir,f))});
    const processSource=fs.readFileSync(path.join(dir,files[0]),'utf8');
    assert.match(processSource,/titleBarStyle="hidden",\w+\.trafficLightPosition=\{x:12,y:9\}/);
    assert.doesNotMatch(processSource,/\.tabbingIdentifier=\w+\.nameShort/);
    const workbench=fs.readFileSync(path.join(dir,files[1]),'utf8');
    const bridge=workbench.match(/([\w$]+)\.id==="workbench\.action\.mergeAllWindowTabs"&&([\w$]+)\.registerCommand\("nativeTabMerge\._selectProjectTab".*?selectProjectTab\(n\)\)/);
    assert.ok(bridge);
    const commands=new Map();
    const register=new Function(bridge[1],bridge[2],'selectProjectTab',bridge[0]);
    register({id:'workbench.action.mergeAllWindowTabs'},{registerCommand:(id,fn)=>commands.set(id,fn)},n=>n);
    assert.equal(commands.get('nativeTabMerge._selectProjectTab')(null,9),9);
    assert.equal(patch(dir,true),true);
    for(const f of files)assert.ok(fs.readFileSync(path.join(dir,f)).equals(fs.readFileSync(path.join(source,f))));
    fs.appendFileSync(path.join(dir,files[1]),' ');
    assert.throws(()=>patch(dir,false),/does not match/);
    assert.ok(!fs.existsSync(path.join(dir,'out/folder-tabs')));
    assert.ok(fs.readFileSync(path.join(dir,files[0])).equals(fs.readFileSync(path.join(source,files[0]))));
  });
}
