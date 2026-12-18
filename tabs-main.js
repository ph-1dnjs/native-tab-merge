import {app,screen} from 'electron';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import groupsFactory from './groups.cjs';

const channel='vscode:folderTabs';
const windows=new Map();
let color='#fff9f3';
const valid=c=>typeof c==='string' && /^#[0-9a-f]{6}$/i.test(c);
const colorFile=()=>join(app.getPath('userData'),'folder-tabs-color.txt');
app.once('ready',()=>{
  try {
    const saved=readFileSync(colorFile(),'utf8').trim();
    if(valid(saved)) color=saved;
  } catch(e) { if(e.code!=='ENOENT') console.warn(e.message); }
});
function send(win,...args){
  if(!win.isDestroyed() && !win.webContents.isDestroyed()) win.webContents.send(channel,...args);
}
let sequence=0;
const frames=new Map();
function waitForFrame(win,ready){
  const token=++sequence;
  const cancel=()=>{clearTimeout(timer);frames.delete(win.id);};
  const finish=()=>{cancel();ready();};
  const timer=setTimeout(finish,350);
  frames.set(win.id,{token,finish});
  send(win,'prepare',token);
  return cancel;
}
function layout(win){
  const zoom=win.webContents.getZoomFactor();
  const height=Math.round(38/zoom);
  const left=Math.ceil(84/zoom);
  return {zoom,height,left};
}
function updateLayout(win){
  const {zoom,height,left}=layout(win);
  if(!win.isFullScreen()){
    const y=Math.round((height*zoom-14)/2);
    const buttons=win.getWindowButtonPosition();
    if(buttons?.x!==12 || buttons.y!==y)win.setWindowButtonPosition({x:12,y});
  }
  send(win,'layout',height,left,zoom);
}
const groups=groupsFactory((win,names,index)=>{
  windows.set(win.id,{win,count:names.length});
  send(win,'paint',names,index,color);
},()=>spawn(process.execPath,['--new-window'],{detached:true,stdio:'ignore'}).unref(),
(bounds,x,y)=>{
  const r=screen.getDisplayNearestPoint({x,y}).workArea;
  const width=Math.min(bounds.width,r.width),height=Math.min(bounds.height,r.height);
  return {width,height,x:Math.max(r.x,Math.min(r.x+r.width-width,x-Math.round(width/2))),
    y:Math.max(r.y,Math.min(r.y+r.height-height,y-32))};
},waitForFrame);
function dropPoint(source){
  const {x,y}=screen.getCursorScreenPoint();
  const candidates=[...windows.values()].filter(({win})=>!win.isDestroyed() && win.isVisible());
  candidates.sort((a,b)=>Number(b.win===source)-Number(a.win===source));
  for(const {win,count,centers} of candidates){
    const r=win.getContentBounds(),{zoom,height,left}=layout(win);
    if(x<r.x+left*zoom || x>=r.x+r.width || y<r.y-4 || y>r.y+height*zoom+4)continue;
    const slot=centers?.findIndex(center=>x<r.x+center*zoom) ?? -1;
    return [win.id,slot<0?count:slot,x,y];
  }
  return [-1,0,x,y];
}
app.on('browser-window-created',(_event,win)=>{
  const wc=win.webContents,id=win.id;
  const workbench=()=>!wc.isDestroyed() && wc.getURL().startsWith('vscode-file://vscode-app/') &&
    wc.getURL().split(/[?#]/)[0].endsWith('/vs/code/electron-browser/workbench/workbench.html');
  win.once('closed',()=>windows.delete(id));
  for(const event of ['enter-full-screen','leave-full-screen']){
    win.on(event,()=>{if(windows.has(id))updateLayout(win);});
  }
  wc.on('did-finish-load',()=>{
    if(!workbench())return;
    updateLayout(win);
    if(windows.has(id))groups.refresh(id);
    else groups.attach(win);
  });
  wc.ipc.on(channel,(evt,operation,value)=>{
    if(!workbench() || evt.senderFrame!==wc.mainFrame || !windows.has(id))return;
    if(operation==='centers'){
      const state=windows.get(id);
      if(Array.isArray(value) && value.length===state.count && value.every(Number.isFinite))state.centers=value;
      return;
    }
    if(operation==='layout')return updateLayout(win);
    if(operation==='frame'){
      const frame=frames.get(id);
      if(frame && frame.token===value)frame.finish();
      return;
    }
    if(operation==='ready'){updateLayout(win);groups.refresh(id);}
    if(operation==='color' && valid(value)){
      color=value;
      for(const {win:w} of windows.values())send(w,'color',color);
      try{writeFileSync(colorFile(),color);}catch(e){console.warn(e.message);}
    }
    if(operation==='merge')return groups.merge(id);
    if(operation==='new')groups.action(id,-1);
    if(!Number.isInteger(value)||value<0||value>=windows.get(id).count)return;
    if(operation==='select')groups.action(id,value,0);
    if(operation==='close')groups.action(id,value,-2);
    if(operation==='drop')groups.action(id,value,...dropPoint(win));
  });
  wc.on('before-input-event',(event,key)=>{
    if(key.type==='keyDown' && key.meta && key.shift && ['BracketLeft','BracketRight'].includes(key.code)
        && groups.cycle(id,key.code==='BracketLeft'?-1:1))event.preventDefault();
  });
});
