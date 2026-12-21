const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

test('number shortcuts follow current order, last position and detached groups',async()=>{
  const source=fs.readFileSync('tabs-ui.js','utf8');
  const ui=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const selected=[];
  const element=()=>({style:{setProperty(){}},querySelectorAll:()=>[],attachShadow:element,append(){},appendChild(){},setAttribute(){},replaceChildren(){}});
  let paint;
  global.document={createElement:element,createElementNS:element};
  global.window={addEventListener(){},vscode:{ipcRenderer:{on:(_,fn)=>paint=fn,send:(_,op,i)=>{if(op==='select')selected.push(i)}}}};
  ui.projectTabRoot(element());
  paint(null,'paint',['b','c','a'],0,'#112233');
  assert.equal(ui.selectProjectTab(2),true);
  assert.equal(ui.selectProjectTab(9),true);
  assert.equal(ui.selectProjectTab(4),false);
  assert.equal(ui.selectProjectTab(1),true);
  paint(null,'paint',['a'],0,'#112233');
  assert.equal(ui.selectProjectTab(1),false);
  paint(null,'paint',Array(11).fill('project'),0,'#112233');
  ui.selectProjectTab(9);
  assert.deepEqual(selected,[1,2,10]);
});

test('Option 1–9 are individually reassignable and leave Command 1–9 free',()=>{
  const {commands,keybindings}=require('../package.json').contributes;
  for(let i=1;i<=9;i++){
    assert.ok(!keybindings.some(b=>b.key==='cmd+'+i));
    const binding=keybindings.find(b=>b.key==='alt+'+i);
    assert.equal(binding.command,'nativeTabMerge.switchToTab'+i);
    assert.equal(binding.when,'isMac && nativeTabMerge.projectTabs');
    assert.ok(commands.some(c=>c.command===binding.command));
  }
});

test('shortcut commands use the renderer and fall back to editor groups',async()=>{
  const commands={}, calls=[];
  const api={
    env:{appRoot:'/mock'},StatusBarAlignment:{Left:1},
    window:{createStatusBarItem:()=>({show(){}})},
    commands:{
      getCommands:async()=>['nativeTabMerge._selectProjectTab'],
      registerCommand:(id,fn)=>commands[id]=fn,
      executeCommand:async(...args)=>{calls.push(args);return args[1]===2}
    }
  };
  const ext={};
  new Function('exports','require','process',fs.readFileSync('extension.js','utf8'))(
    ext,id=>id==='vscode'?api:id==='node:fs'?{existsSync:()=>true}:require(id),{platform:'darwin'});
  await ext.activate({subscriptions:[]});
  await commands['nativeTabMerge.switchToTab2']();
  await commands['nativeTabMerge.switchToTab4']();
  assert.deepEqual(calls,[
    ['setContext','nativeTabMerge.projectTabs',true],
    ['nativeTabMerge._selectProjectTab',2],
    ['nativeTabMerge._selectProjectTab',4],
    ['workbench.action.focusFourthEditorGroup']
  ]);
});
