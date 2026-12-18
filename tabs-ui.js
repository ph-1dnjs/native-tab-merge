function mix(rgb,to,t){return rgb.map(v=>Math.round(v+(to-v)*t));}
function light(rgb){
  return rgb.map(v=>v/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
    .reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
}
function ink(rgb){
  const y=light(rgb),end=y>.179?0:255;
  for(let i=1;i<=20;i++){
    const candidate=mix(rgb,end,i/20),v=light(candidate);
    if((Math.max(y,v)+.05)/(Math.min(y,v)+.05)>=4.5)return candidate;
  }
  return mix(rgb,end,1);
}
export function palette(hex){
  const active=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
  const end=light(active)>.179?0:255;
  const idle=mix(active,end,.13);
  return {active,idle,text:ink(active),muted:ink(idle),line:mix(active,end,.34)};
}
export function projectTabRoot(body){
  const channel='vscode:folderTabs',ipc=window.vscode.ipcRenderer;
  const send=(...args)=>ipc.send(channel,...args);
  const host=document.createElement('div'),root=document.createElement('div');
  host.style.cssText='height:30px;width:100%;position:relative;flex:none';
  root.style.cssText='position:fixed;inset:30px 0 0 0;overflow:hidden';
  const shadow=host.attachShadow({mode:'open'});
  const style=document.createElement('style');
  style.textContent=`
    nav{display:flex;height:30px;font:12px -apple-system,BlinkMacSystemFont,sans-serif;
      background:var(--idle);color:var(--muted);user-select:none;-webkit-app-region:no-drag}
    button{font:inherit;background:transparent;border:none;outline-offset:-2px;color:inherit;
      border-right:1px solid var(--line);cursor:pointer;display:flex;align-items:center;justify-content:center;
      flex:0 0 34px;box-sizing:border-box;min-width:0;padding:0;position:relative}
    .tab{flex:1 1 0;touch-action:none;padding:0 19px}
    .tab[aria-selected=true]{background:var(--active);color:var(--text);font-weight:600}
    .label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .close{position:absolute;left:3px;font-size:15px;width:16px;opacity:0;border-radius:4px}
    button:hover .close{opacity:1}
    .close:hover,button:hover:not(.tab){background:color-mix(in srgb,currentColor 12%,transparent)}
    .before{box-shadow:inset 2px 0 currentColor}.after{box-shadow:inset -2px 0 currentColor}
    .add{font-size:20px}svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7}
  `;
  const nav=document.createElement('nav');
  nav.setAttribute('aria-label','Project Tabs');
  shadow.append(style,nav);
  function tint(hex){
    for(const [key,rgb] of Object.entries(palette(hex)))nav.style.setProperty('--'+key,'rgb('+rgb.join(',')+')');
  }
  function button(title,text,cls){
    const el=document.createElement('button');
    el.title=title;el.setAttribute('aria-label',title);el.textContent=text;el.className=cls;
    nav.append(el);return el;
  }
  let drag;
  function clear(){for(const e of nav.children)e.classList.remove('before','after');}
  function paint(names,active){
    if(drag)return;
    nav.replaceChildren();
    names.forEach((name,i)=>{
      const tab=button(name,'','tab');
      tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(i===active));
      const label=document.createElement('span'),close=document.createElement('span');
      label.textContent=name;label.className='label';close.className='close';close.textContent='×';close.title='Close';
      tab.append(label,close);
      close.onclick=e=>{e.stopPropagation();send('close',i);};
      tab.onclick=e=>{if(e.detail===0)send('select',i);};
      tab.onpointerdown=e=>{
        if(e.button!==0||e.target===close)return;
        tab.setPointerCapture(e.pointerId);
        drag={x:e.screenX,y:e.screenY,moved:false};
      };
      tab.onpointermove=e=>{
        if(!drag)return;
        if(Math.hypot(e.screenX-drag.x,e.screenY-drag.y)>5)drag.moved=true;
        if(!drag.moved)return;
        clear();
        const hit=shadow.elementFromPoint(e.clientX,e.clientY)?.closest('.tab');
        if(hit)hit.classList.add(e.clientX<hit.offsetLeft+hit.offsetWidth/2?'before':'after');
      };
      tab.onpointerup=e=>{
        if(!drag)return;
        const op=drag.moved?'drop':'select';
        drag=null;clear();send(op,i);
      };
      tab.onlostpointercapture=()=>{drag=null;clear();};
    });
    button('New Project Window','+','add').onclick=()=>send('new');
    const picker=button('Pick a Color from the Screen','','picker');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d','M14 6L18 2a2.8 2.8 0 0 1 4 4l-4 4M11 5l8 8M13 7L3 17l-1 5 5-1 10-10');
    svg.append(path);picker.append(svg);
    picker.onclick=async()=>{
      try{send('color',(await new EyeDropper().open()).sRGBHex);}
      catch(e){if(e.name!=='AbortError')picker.title='Could not pick a color: '+e.message;}
    };
  }
  ipc.on(channel,(_,op,...args)=>{
    if(op==='paint'){tint(args[2]);paint(args[0],args[1]);}
    if(op==='color')tint(args[0]);
  });
  tint('#fff9f3');
  body.append(host,root);
  send('ready');
  return root;
}
