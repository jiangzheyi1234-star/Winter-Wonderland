'use strict';
// node test/acting.cjs — exercise the acting clock without a DOM or renderer.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/acting.js');

const portrait={portrait:true},modes=['soft','joy','awe','shy','sad','focus'];
const weights=['smile','joy','surprise','shy','sad','focus','blush','open','breath','blinkL','blinkR'];
const actor=createSnowActing(),pose=actor.pose;
function check(p){
  assert.equal(Object.getPrototypeOf(p),Object.prototype);
  for(const key of weights)assert.ok(p[key]>=0&&p[key]<=1,key+' out of range: '+p[key]);
  for(const key of ['gazeX','gazeY'])assert.ok(Math.abs(p[key])<=1);
  assert.ok(Math.abs(p.headYaw)<.24&&Math.abs(p.headPitch)<.18&&Math.abs(p.headRoll)<.1);
}
function close(p,q,tol=1e-9){
  for(const k of Object.keys(p))assert.ok(Math.abs(p[k]-q[k])<tol,k+' '+p[k]+' vs '+q[k]);
}
assert.equal(actor.mode,'auto');
assert.equal(actor.set('constructor'),false);
assert.equal(actor.set('invalid'),false);
assert.equal(actor.mode,'auto');
assert.equal(actor.tick(0),pose);
const initial={...pose};
for(const bad of [undefined,NaN,Infinity,-1])assert.deepEqual(actor.tick(bad),initial);

// Landmarks for a continuous take and for random access after reset.
const frames=[.65,1.10,2.05,3.75,4.35,4.95,6.30,9.4];
const shots=frames.map(t=>{
  assert.equal(actor.reset(),pose);
  assert.equal(actor.tick(t,portrait),pose);
  check(pose);return {...pose};
});
const [soft,blink,wonder,joy,laugh,reopen,shy,back]=shots;
assert.ok(soft.smile>.36&&soft.smile<.5&&soft.blinkR<.01);
assert.ok(blink.blinkL>.98&&blink.blinkR>.98);
assert.ok(wonder.gazeX>.42&&wonder.gazeY>.24&&wonder.surprise>.48&&wonder.headYaw<-.06&&wonder.headPitch>.04);
assert.ok(joy.joy>.86&&joy.open>.28&&joy.blinkL<.01);
assert.ok(laugh.joy>.9&&laugh.smile>.95&&laugh.blinkL>.999&&laugh.blinkR>.999);
assert.ok(reopen.joy>.8&&reopen.blinkL<.01&&reopen.blinkR<.01);
assert.ok(shy.shy>.75&&shy.blush>.7&&shy.gazeY<-.14&&shy.gazeX<-.25&&shy.headPitch<-.05);
assert.ok(back.shy<.01&&Math.abs(back.gazeX)<.01&&back.smile>.35);
for(const rate of [24,30,60,120]){
  actor.reset();let t=0;
  for(let i=0;i<frames.length;i++){
    const end=frames[i];
    while(t+1/rate<end-1e-8){actor.tick(1/rate,portrait);t+=1/rate;}
    actor.tick(end-t,portrait);t=end;close(pose,shots[i]);
  }
}
console.log('Verified portrait beats and repeatable 24/30/60/120 fps takes.');

// A manual selection keeps its reading during play and across a reset.
const readings={
  soft:p=>p.smile>.37&&p.smile<.46&&p.joy>.12,
  joy:p=>p.smile>.95&&p.joy>.91&&p.blush>.53,
  awe:p=>p.surprise>.91&&p.open>.62&&p.headPitch>.075,
  shy:p=>p.shy>.91&&p.blush>.82&&p.headPitch<-.06,
  sad:p=>p.sad>.91&&p.smile<.01&&p.gazeY<-.16,
  focus:p=>p.focus>.91&&p.open<.08&&p.smile<.07
};
for(const name of modes){
  const prev={...pose};
  assert.ok(actor.set(name));assert.deepEqual(pose,prev);
  actor.tick(1/120,portrait);
  assert.ok(Math.abs(pose.smile-prev.smile)<.02&&Math.abs(pose.headPitch-prev.headPitch)<.003);
  actor.tick(.9,portrait);
  assert.ok(readings[name](pose)&&pose.blinkL<.01&&pose.blinkR<.01,name);
  actor.reset();assert.equal(actor.mode,name);assert.ok(readings[name](pose));
  const still={...pose};actor.tick(6,{portrait:true,calm:true});close(still,pose);
  actor.reset();
  let blinked=false;
  for(let i=0;i<360;i++){
    assert.ok(actor.set(name)); // a UI binding can repeat the active choice
    actor.tick(1/60,{run:1,spell:1,air:1,portrait:true});
    check(pose);assert.ok(readings[name](pose),name);
    blinked||=pose.blinkL>.92;
  }
  assert.ok(blinked);
}
console.log('Verified held manual expressions, smooth cuts, calm mode and blinking.');

// The first lid should close quickly and take longer to reopen. Blinks
// are neither a fixed loop nor a new random choice on every frame.
function sample(seed){
  const a=createSnowActing(seed),times=[];
  let rise=0,closed=0,fall=0,opened=0,offset=0,lo=1,hi=0,prev=0;
  for(let i=1;i<=120*27;i++){
    const p=a.tick(1/120),v=p.blinkL;
    if(prev<.05&&v>=.05){times.push(i);rise||=i;}
    if(prev<.95&&v>=.95)closed||=i;
    if(prev>.95&&v<=.95)fall||=i;
    if(prev>.05&&v<=.05)opened||=i;
    lo=Math.min(lo,p.breath);hi=Math.max(hi,p.breath);
    offset=Math.max(offset,Math.abs(v-p.blinkR));prev=v;
  }
  assert.ok(hi>.95&&lo<.05&&offset>.05&&offset<.3);
  assert.ok(closed-rise>=4&&closed-rise<=8&&opened-fall>1.6*(closed-rise));
  assert.ok(times.length>=4&&new Set(times.slice(1).map((v,i)=>v-times[i])).size>=3);
  return times;
}
assert.deepEqual(sample(0),sample(0));assert.notDeepEqual(sample(0),sample(42));

actor.set('auto');actor.reset();actor.tick(1,{near:true});
assert.ok(pose.smile>.37);
actor.tick(1,{walk:1});assert.ok(pose.focus>.21&&pose.focus<.33);
actor.tick(1,{air:1});assert.ok(pose.surprise>.21);
actor.tick(1,{flight:true});assert.ok(pose.surprise>.28&&pose.headPitch>0);
actor.tick(1/60,{spell:1});actor.tick(.24);
assert.ok(pose.surprise>.55&&pose.open>.39);
actor.tick(1);assert.ok(pose.surprise<.02);
actor.tick(1,{lookX:2,lookY:2});assert.ok(pose.gazeX>.99&&pose.gazeY>.99&&pose.headYaw<-.17&&pose.headPitch>.08);
actor.tick(1,{lookX:-2,lookY:-2});assert.ok(pose.gazeX<-.99&&pose.gazeY<-.99&&pose.headYaw>.17&&pose.headPitch<-.08);
actor.reset();
for(let i=0;i<1200;i++){
  const prev={...pose};
  actor.tick(1/60,{run:1,walk:1,portrait:true});check(pose);
  assert.ok(Math.abs(prev.gazeX-pose.gazeX)<.006&&Math.abs(prev.headYaw-pose.headYaw)<.001);
  if(i>45)assert.ok(pose.focus>.92&&pose.joy<.05);
}
console.log('Verified eye timing, breath, seeded takes, travel, spell, gaze and steady running.');
