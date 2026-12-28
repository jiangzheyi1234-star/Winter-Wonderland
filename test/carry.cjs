'use strict';
// node test/carry.cjs — compare eye, head and smile timing at common frame rates.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/acting.js');
function check(fps){
  const actor=createSnowActing();
  actor.set('soft');actor.reset();
  const step=(carry=true,calm=false)=>({...actor.tick(1/fps,{portrait:true,viewer:.06,carry,calm})});
  const rows=Array.from({length:fps*13},()=>step());
  const pose=t=>rows[Math.round(t*fps)-1];
  for(const frame of rows)assert(Object.values(frame).every(Number.isFinite));
  const away=pose(.85),near=pose(2.78),back=pose(4.43),flake=pose(5.8);
  for(const frame of [away,back,pose(6.8),pose(12.85)]){
    assert(Math.abs(frame.gazeX+.31)<.002&&Math.abs(frame.gazeY-.32)<.002);
    assert(Math.abs(frame.smile-.42)<.007);
  }
  assert(near.gazeX>.26&&near.smile>.56&&near.gazeY<.01);
  assert(flake.gazeY<-.01&&flake.gazeX<-.13&&flake.gazeX>-.15);
  assert(pose(9.5).gazeY>.38&&pose(9.5).gazeX<-.44);
  const middle=fn=>{
    const i=rows.findIndex((f,i)=>i/fps>=1.65&&fn(f));
    assert(i>0);return (i+1)/fps;
  };
  const eyes=middle(p=>p.gazeX>(near.gazeX+away.gazeX)/2);
  const chin=middle(p=>p.headYaw<(near.headYaw+away.headYaw)/2);
  const smile=middle(p=>p.smile>(near.smile+away.smile)/2);
  assert(chin-eyes>.07&&chin-eyes<.24&&smile-chin>.2&&smile-chin<.6);
  // Cutting away resets the timed cue. It must not resume mid-smile.
  for(let i=0;i<fps*2;i++)step();
  for(let i=0;i<fps;i++)step(false);
  let again;for(let i=0;i<fps;i++)again=step();
  assert(Math.abs(again.gazeX-away.gazeX)<.0001&&Math.abs(again.smile-.42)<.0001);
  for(let i=0;i<fps;i++)step(true,true);
  for(let i=0;i<fps*13;i++){
    const still=step(true,true);
    assert(Math.abs(still.gazeX+.31)<.0001&&Math.abs(still.gazeY-.32)<.0001&&still.blinkL<.0001&&still.blinkR<.0001);
    assert(Math.abs(still.smile-.42)<.0001);
  }
  return {fps,eyes,chin,smile};
}
const rates=[24,30,48,60,90,120,144,240],runs=rates.map(check);
for(const key of ['eyes','chin','smile']){
  const values=runs.map(t=>t[key]);assert(Math.max(...values)-Math.min(...values)<.043);
}
console.log('Carry, 24–240 Hz. Halfway points at 120 Hz (s):',JSON.stringify(runs[5]),'cut and reduced motion verified.');
