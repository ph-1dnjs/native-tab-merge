const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
class Window extends EventEmitter {
  constructor(id,title){super();this.id=id;this.title=title;this.bounds={x:0,y:0,width:900,height:650};}
  getTitle(){return this.title}
  getBounds(){return this.bounds}
  setBounds(b){this.bounds=b;this.emit('move')}
  show(){this.visible=true;this.emit('focus')}
  hide(){this.visible=false}
  isMinimized(){return false}
  isFullScreen(){return false}
  isDestroyed(){return !!this.closed}
  close(){this.emit('close');this.closed=true;this.emit('closed')}
}
const [a,b,c]=['alpha','beta','gamma'].map((t,i)=>new Window(i+1,t));
const g=require('../groups.cjs')((w,n,i)=>{w.labels=n;w.index=i;assert.equal(n[i],w.title)},()=>{},(b,x,y)=>({...b,x,y}));
[a,b,c].forEach(g.attach);
assert.deepEqual(c.labels,['alpha','beta','gamma']);
g.action(3,0,0);assert(a.visible&&!b.visible&&!c.visible);
g.action(1,0,1,3);assert.deepEqual(a.labels,['beta','gamma','alpha']);
g.action(1,2,1,0);assert.deepEqual(a.labels,['alpha','beta','gamma']);
g.action(1,0,-1,0,500,200);assert(a.visible&&b.visible&&!c.visible);assert.equal(a.bounds.x,500);
assert.deepEqual(b.labels,['beta','gamma']);
g.action(1,0,2,1);assert.deepEqual(a.labels,['beta','alpha','gamma']);assert(!b.visible);
g.action(1,2,-1,0,100,400);assert(a.visible&&c.visible);
g.action(1,0,3,0);assert.deepEqual(b.labels,['beta','gamma']);assert(a.visible&&b.visible&&!c.visible);
g.cycle(2,-1);assert(c.visible&&!b.visible);
g.action(3,1,-2);assert(b.visible&&c.closed);
b.title='folder';b.emit('page-title-updated');
setImmediate(()=>{assert.deepEqual(b.labels,['folder']);console.log('PASS: switch, reorder both ways, active and inactive detach, merge, transfer, cycle, close and retitle');});
