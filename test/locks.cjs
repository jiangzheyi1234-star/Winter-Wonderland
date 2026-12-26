'use strict';
// Sample the same guide curves used by both the game loft and Blender.
// Lengths are measured before head tilt or world transforms, in metres.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/locks.js');
const {hypot,max,min,acos,PI,cos,sin}=Math;
function guides(t,m,stride,detail){
  const hair=[],other=[];
  function add(rows){other.push(rows)}
  snowLocks({t,m,stride,detail,brush:rows=>hair.push(rows),fringe:add,line:add});
  return {hair,other};
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
function bends(r,i){
  const a=sub(r[i],r[i-1]),b=sub(r[i+1],r[i]);
  const d=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(hypot(...a)*hypot(...b));
  return acos(min(1,max(-1,d)))*180/PI;
}
const dt=1/24;
for(const detail of [false,true]){
  const initial=guides(0,0,0,detail);
  const base=initial.hair;
  assert.equal(base.length,detail?26:22);
  const signature=g=>g.hair.concat(g.other).map(r=>r.length);
  const topology=signature(initial);
  let maxBend=0,stretch=0,speed=0,drift=0,prev=base;
  for(let i=0;i<960;i++){
    // Twenty seconds in the ambient wind, then walking, running and stopping.
    const t=i*dt,m=i<480?0:min(1,(t-20)/3,max(0,(40-t)/4));
    const x=guides(t,m,.72*m*cos(t*8.6),detail);
    assert.deepEqual(signature(x),topology);
    for(const lines of [x.hair,x.other])for(const guide of lines){
      for(const row of guide)assert.ok(row.every(Number.isFinite)&&row[3]>=0);
    }
    for(const [j,r] of x.hair.entries()){
      const root=j<18?4:2;
      const rest=base[j];
      assert.deepEqual(r[0],rest[0]);
      assert.equal(r.at(-1)[3],0);
      for(let k=root+1;k<r.length;k++){
        const l=hypot(...sub(r[k],r[k-1]));
        const ref=hypot(...sub(rest[k],rest[k-1]));
        stretch=max(stretch,Math.abs(l-ref));
        if(k<r.length-1)maxBend=max(maxBend,bends(r,k));
      }
      if(i<480){
        speed=max(speed,hypot(...sub(r.at(-1),prev[j].at(-1)))/dt);
        drift=max(drift,hypot(...sub(r.at(-1),rest.at(-1))));
      }
    }
    prev=x.hair;
  }
  assert.ok(stretch<1e-6,'Hair changed its length in a gust');
  assert.ok(maxBend<48,'Kink at a free knot');
  assert.ok(drift>.09&&drift<.66,'Expected a loose but bounded tip arc');
  assert.ok(speed<.85,'Discontinuous tip motion in the idle breeze');
  console.log('Hair',detail?'close':'distant',base.length,'guides, 960 poses, max bend',
    maxBend.toFixed(1),'deg, peak tip speed',speed.toFixed(3),'m/s, stretch',stretch.toExponential(2),'m.');
}
