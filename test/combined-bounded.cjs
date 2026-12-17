const fs=require('node:fs'),assert=require('node:assert/strict');
let now=100000,stamp,record,calls=0;
const timers=[];
const context={subscriptions:[],globalStorageUri:{fsPath:'/mock'},globalState:{get:()=>record,update:async(k,v)=>record=v}};
const api={window:{state:{focused:true}},workspace:{getConfiguration:()=>({get:()=>true})},commands:{executeCommand:async name=>{assert.equal(name,'workbench.action.mergeAllWindowTabs');calls++;api.window.state.focused=false;api.window.state.focused=true;}}};
const mock={existsSync:()=>false,mkdirSync(){},writeFileSync(){stamp=now},statSync:()=>({mtimeMs:stamp})};
const ext={},commands={},buttons=[];
api.StatusBarAlignment={Left:1};
api.window.createStatusBarItem=()=>({show(){buttons.push(this)}});
api.commands.registerCommand=(name,handler)=>commands[name]=handler;
api.env={appRoot:'/mock'};

new Function('exports','require','process','setTimeout','Date',fs.readFileSync('extension.js','utf8'))(ext,n=>n==='vscode'?api:n==='node:fs'?mock:require(n),{platform:'darwin',ppid:51},(fn,delay)=>timers.push([now+delay,fn]),{now:()=>now});
async function tick(t){while(timers.some(([at])=>at<=t)){timers.sort((a,b)=>a[0]-b[0]);const [at,fn]=timers.shift();now=at;await fn()}now=t}
(async()=>{
 for(let i=0;i<5;i++)await ext.activate(context);
 await tick(106000);assert.equal(calls,1);
 await ext.activate(context);await tick(112000);assert.equal(calls,2);
 await tick(130000);await ext.activate(context);assert.equal(timers.length,0);assert.equal(calls,2);
 console.log('PASS five windows, late window, fixed deadline, no focus listener');
 assert.equal(buttons[0].text,'$(merge) Merge');
 await commands[buttons[0].command]();
 assert.equal(calls,3);
 console.log('PASS button binding');
})();
