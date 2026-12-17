const {EventEmitter}=require('node:events');
const assert=require('node:assert/strict');
const events=[];
let shows=0;
class Win extends EventEmitter{
  constructor(id){super();this.id=id;this.visible=true;}
  show(){this.visible=true;shows++;events.push(()=>this.emit('focus'))}
  hide(){this.visible=false}
  isVisible(){return this.visible}
  isFullScreen(){return false}
  isMinimized(){return false}
  isDestroyed(){return false}
  getBounds(){return {}}
  getTitle(){return String(this.id)}
  setBounds(){}
}
const group=require('../groups.cjs')(()=>{},()=>{},b=>b);
const windows=[1,2,3,4,5].map(id=>new Win(id));
windows.forEach(group.attach);
function flush(){
  for(let i=0;i<100 && events.length;i++)events.shift()();
  console.log({shows,pending:events.length});
  assert.equal(events.length,0);
}
flush();
assert.deepEqual(windows.filter(w=>w.visible).map(w=>w.id),[5]);
group.action(5,0,0);
flush();
assert.equal(windows[0].visible,true);
group.action(1,2,-1,0,20,30);
group.action(1,1,-1,0,40,60);
flush();
const before=shows;
group.merge(1);
group.merge(1);
flush();
assert.equal(shows,before);
assert.deepEqual(windows.filter(w=>w.visible).map(w=>w.id),[1]);
console.log('merge separated groups, no extra focus events PASS')
