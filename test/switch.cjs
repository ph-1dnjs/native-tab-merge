const assert=require('node:assert/strict');
const test=require('node:test');
const {EventEmitter}=require('node:events');
const groups=require('../groups.cjs');

class Win extends EventEmitter {
  constructor(id){
    super();
    this.id=id;
    this.visible=true;
    this.opacity=1;
    this.webContents={getZoomLevel:()=>this.zoom,setZoomLevel:z=>this.zoom=z};
    this.zoom=0;
  }
  getTitle(){return String(this.id)}
  isVisible(){return this.visible}
  isFullScreen(){return false}
  isMinimized(){return false}
  isDestroyed(){return !!this.closed}
  getBounds(){return {x:5,y:10,width:900,height:640}}
  setBounds(b,animate){assert.notEqual(animate,true);this.bounds=b}
  show(){this.visible=true;this.shown=true}
  showInactive(){this.visible=true}
  focus(){this.emit('focus')}
  hide(){this.visible=false}
  setOpacity(n){this.opacity=n}
}

test('keep the old project visible until the new frame, and ignore stale replies',()=>{
  const [a,b,c]=[1,2,3].map(id=>new Win(id));
  const pending=[];
  const g=groups(()=>{},()=>{},x=>x,(win,ready)=>{pending.push(ready);return ()=>{}});
  [a,b,c].forEach(g.attach);
  a.shown=false;
  c.zoom=-2;
  g.action(3,0,0);
  assert.equal(a.zoom,-2);
  assert.equal(a.opacity,0);
  assert(c.visible && !a.shown);
  g.action(3,1,0);
  pending[0]();
  assert(!a.visible && c.visible);
  pending[1]();
  assert(b.visible && !c.visible);
  assert.equal(b.opacity,1);
  assert.equal(b.zoom,-2);
  g.cycle(2,1);
  g.action(2,1,0);
  pending[2]();
  assert(b.visible && !c.visible);
  assert.equal(c.opacity,1);
});

test('project toolbar keeps room for system controls when zoom changes',()=>{
  const fs=require('node:fs');
  const source=fs.readFileSync('tabs-main.js','utf8');
  const layout=new Function(source.slice(source.indexOf('function layout('),source.indexOf('function updateLayout('))+';return layout')();
  for(const scale of [0.5,0.85,1,1.44,2]){
    const win={webContents:{getZoomFactor:()=>scale},isFullScreen:()=>false};
    const {height,left}=layout(win);
    assert(Math.abs(height*scale-38)<=scale/2);
    assert(left*scale>=84);
    win.isFullScreen=()=>true;
    assert.equal(layout(win).left,left);
  }
  assert.equal(require('../package.json').contributes.configurationDefaults['window.zoomPerWindow'],false);
});

test('closing a pending project cancels the handoff',()=>{
  const [a,b]=[new Win(1),new Win(2)];
  let ready;
  const group=groups(()=>{},()=>{},x=>x,(_,fn)=>{ready=fn;return ()=>{}});
  group.attach(a);
  group.attach(b);
  group.action(2,0,0);
  a.closed=true;
  a.emit('closed');
  ready();
  assert(b.visible);
});

test('variable tab widths use measured midpoints and trailing space appends',()=>{
  const source=require('node:fs').readFileSync('tabs-main.js','utf8');
  const cursor={x:0,y:12};
  const win={id:2,isDestroyed:()=>false,isVisible:()=>true,getContentBounds:()=>({x:0,y:0,width:900})};
  const drop=new Function('screen','windows','layout',source.slice(source.indexOf('function dropPoint('),source.indexOf("app.on('browser-window-created'"))+';return dropPoint')(
    {getCursorScreenPoint:()=>cursor},[{win,count:3,centers:[140,320,500]}],()=>({zoom:0.8,height:48,left:105}));
  for(const [x,slot] of [[90,0],[120,1],[255,1],[260,2],[410,3],[720,3]]){
    cursor.x=x;
    assert.deepEqual(drop(win),[2,slot,x,12]);
  }
});
