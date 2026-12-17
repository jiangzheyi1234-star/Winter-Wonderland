const assert=require('node:assert/strict');
global.window=global;
const store=new Map();
global.localStorage={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
for(const file of ['land','village','palace','world','motion'])require('./realm/'+file+'.js');
const v=createRealm(), m=createMotion(v),{p}=m;
const run=(frames,f=0,r=0)=>{for(let i=0;i<frames;i++)m.step(1/60,{forward:f,right:r,sprint:true});};
function at(id){
  let s=v.places.find(s=>s.id===id);
  const dx=s.x-p.x,dy=s.y-p.eye,dz=s.z-p.z,d=Math.hypot(dx,dy,dz);
  console.log(id,'distance',d.toFixed(2),'position',p.x,p.y,p.z);
  assert(d<4.8,'too far away from '+id);
  assert.equal(v.ray({x:p.x,y:p.eye,z:p.z},dx/d,dy/d,dz/d,d-.9),null);
}
m.goHome();run(397,1);run(50);at('letter');run(144,1);run(50);at('wish');
m.goHome();run(70,-1);run(50);at('gift');
m.goHome();run(410,1);run(35);run(78,0,1);run(92,1);run(18,0,-1);run(148,-1);run(21,0,1);run(15,-1);run(40);at('bell');
m.goHome();
const ray=v.ray({x:p.x,y:p.eye,z:p.z},0,-.5,-Math.sqrt(.75));
assert.equal(ray.y,4);assert.equal(ray.py,5);
const {px,py,pz}=ray;
assert(v.change(px,py,pz,'lamp'));assert.equal(createRealm().get(px,py,pz),'lamp');
assert(v.change(px,py,pz,'air'));assert.equal(v.changes.size,0);
v.undo(m.intersects);assert.equal(v.get(px,py,pz),'lamp');
v.undo(m.intersects);assert.equal(v.changes.size,0);
// The grotto is outside the palace. Make sure the approach across the lake
// stays passable without having to fly, jump, dig or place blocks.
m.goHome();
run(48,1);run(40);run(126,0,-1);run(40);run(142,1);run(40);run(214,0,-1);run(40);run(15,1);run(40);run(311,0,-1);run(50);
at('cave');
console.log('Walking, reachability, visibility, saved edits and undo passed.');
