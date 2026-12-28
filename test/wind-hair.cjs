'use strict';
// Run node test/wind-hair.cjs. Exercise the same weather, motion step and
// centre lines as the game. No WebGL or frame-time approximation needed.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/locks.js');
require('../journey/motion.js');
require('../journey/traveler.js');
const {abs,cos,sin,max,min,hypot,PI}=Math;
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
function actor(yaw=3.855){
  const p={x:0,y:0,z:0,yaw,grounded:true};
  return {p,motion:createTravelerMotion(p)};
}
function hair(motion,t,roll=0){
  const side=[],back=[];
  const h={p:(x,y,z)=>[x*cos(roll)-y*sin(roll),x*sin(roll)+y*cos(roll),z]};
  snowLocks({motion,t,h,detail:true,m:0,stride:0,line(){},
    fringe(rows,c,s,l,id){if(id>=64&&id<=71)side.push(rows)},
    brush(rows){back.push(rows)}});
  assert.equal(side.length,8);
  return {side,back:back.slice(9,18)};
}
const span=(row,axis)=>row.at(-1)[axis]-row[0][axis];

// The same world gust reaches the opposite shoulder when facing away.
// Motion into a still patch of air also generates apparent wind.
function sample(yaw,vx,vz){
  const {p,motion}=actor(yaw),air=motion.pose.airflow;
  for(let i=0;i<60;i++){
    p.x+=vx/60;p.z+=vz/60;
    motion.tick(1/60);
    assert.equal(p.motion.airflow,air);
    assert.ok(air.speed<1&&abs(air.speed-hypot(air.side,air.back))<1e-10);
  }
  return air;
}
const a=sample(0,0,0),b=sample(PI,0,0);
assert.equal(a.worldX,b.worldX);assert.equal(a.worldZ,b.worldZ);
assert.ok(abs(a.side+b.side)+abs(a.back+b.back)<1e-10);
assert.ok(sample(0,4,0).side<-.6&&sample(0,-4,0).side>.6);
assert.ok(sample(0,0,-4).back>.6&&sample(PI/2,4,0).back>.6);

// Gravity is world vertical even as the head inclines. The rooted end
// turns with the head and the tips compensate in the opposite direction.
for(const roll of [-.35,.35]){
  const still=hair(null,0),lean=hair(null,0,roll);
  for(const [j,r] of lean.side.entries()){
    assert.deepEqual(r[0],still.side[j][0]);
    const correction=-Math.sign(roll)*(span(r,0)-span(still.side[j],0));
    assert.ok(correction>.065&&correction<.24,'tip rigidly follows head tilt');
  }
}

function breeze(fps){
  const {p,motion}=actor(),samples=[];
  for(let i=1;i<=6*fps;i++){
    motion.tick(1/fps);
    if(i%(fps/12))continue;
    const t=i/fps,{side,back}=hair(p.motion,t);
    const rows=side.concat(back),gust=p.motion.airflow.gust;
    if(t<1.45||t>4.6){
      assert.equal(gust,0);
      for(const r of side){
        const drop=-span(r,1);
        assert.ok(drop>.31&&abs(span(r,0))<.83*drop,'horizontal resting lock');
      }
    }
    samples.push({gust,scarf:p.motion.scarf.side.at(-1),
      reach:mean(side.map(r=>span(r,0))),nape:mean(back.map(r=>span(r,0))),
      tips:rows.map(r=>r.at(-1).slice(0,3))});
  }
  p.x+=60;motion.tick(1/fps);
  assert.deepEqual(p.motion.airflow,actor().p.motion.airflow,'wind after fast travel');
  assert.equal(p.motion.crosswind,0);assert.equal(p.motion.tailwind,0);
  assert.deepEqual(p.motion.scarf,actor().p.motion.scarf,'scarf did not reset with hair');
  return samples;
}
const base=breeze(120),peak=key=>base.reduce((i,r,j)=>r[key]>base[i][key]?j:i,0);
const pulse=peak('gust'),drift=peak('reach'),swing=peak('nape'),cloth=peak('scarf');
assert.ok(base[pulse].gust>.6&&min(drift,swing)>pulse&&max(drift,swing)<pulse+11);
assert.ok(cloth>pulse&&cloth<pulse+14,'scarf missed the same gust');
for(const key of ['reach','nape','scarf']){
  const still=max(base[11][key],base.at(-1)[key]);
  assert.ok(base[peak(key)][key]-still>.06,'missing gust or no recovery');
}
console.log('Air / side / nape / scarf peaks (s)',[pulse,drift,swing,cloth].map(i=>((i+1)/12).toFixed(2)).join(' / '));
for(const [fps,limit] of [[12,.018],[24,.008],[60,.003]]){
  const trace=breeze(fps);
  const error=max(...trace.flatMap((s,i)=>s.tips.map((r,j)=>
    hypot(...r.map((x,k)=>x-base[i].tips[j][k])))));
  assert.ok(error<limit,'gust varies with frame rate at '+fps+' fps');
  console.log(fps,'fps, worst idle tip deviation from 120 fps',(1000*error).toFixed(2),'mm.');
}

// Keep checking after the composed opening gust. Advancing a random
// sequence once per rendered frame would diverge on the second cycle.
function cycle(fps){
  const {motion}=actor(),air=motion.pose.airflow,samples=[];
  for(let i=1;i<=24*fps;i++){
    motion.tick(1/fps);
    if(i%(fps/12)===0)samples.push(air.gust);
  }
  return samples;
}
const gusts=cycle(60),low=cycle(24);
const fronts=gusts.filter((v,i)=>v>0&&gusts[i-1]===0);
assert.ok(fronts.length>=3,'no recurring pauses between gusts');
assert.ok(max(...low.map((v,i)=>abs(v-gusts[i])))<1e-8,'frame-dependent weather');
