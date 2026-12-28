'use strict';
// Local drape, bend and inertia. scarf.cjs separately tests the actual
// emitted mesh against the completed coat, glider and hair triangles.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion']){
  require('../journey/'+part+'.js');
}
const all=process.argv.includes('--all');
const {hypot,max,min,acos,PI,abs,sin}=Math;
const diff=(a,b)=>a.map((x,i)=>x-b[i]);
const angle=(a,b)=>acos(max(-1,min(1,a.reduce((s,v,i)=>s+v*b[i],0)/(hypot(...a)*hypot(...b)))))*180/PI;
// Capture the centreline and its actual woven edge in dressed shoulder
// coordinates. Discard unrelated triangles in this process only.
let line;
const code=fs.readFileSync(require.resolve('../journey/traveler.js'),'utf8');
Function('measure',code.replace("q.sink.section?.('tail');",'measure(spine,N,at);return;')
  .replace("mesh.sink.section?.('face');",'return;'))((spine,N,at)=>{
    line=spine.slice(0,N+1).map((p,i)=>({p,across:diff(at(i/N,1),at(i/N,-1))}));
  });
const g=artist();
g.sink.flat=g.sink.add=()=>{};
function pulse(rate){
  const sim=createSnowScarfMotion(),track=[];
  for(let i=0;i<rate*5;i++){
    const air=i<rate*2?{side:.29,back:.76,speed:.81}:{side:0,back:0,speed:0};
    sim.tick(1/rate,{airflow:air});
    if((i+1)%(rate/4)===0)track.push([...sim.pose.back]);
  }
  sim.reset();
  for(const axis of Object.values(sim.pose))assert(axis.every(x=>x===0),'residual motion after reset');
  return track;
}
const reference=pulse(120);
assert(reference[0][0]>reference[0].at(-1),'missing delayed stream from root to hem');
assert(reference[8].at(-1)>reference[8][0],'missing delayed release');
assert(reference[7].at(-1)>.8&&abs(reference.at(-1).at(-1))<.01,'missing drive or damping');
for(const rate of [20,24,60,144]){
  const trial=pulse(rate);
  const deviation=max(...trial.flatMap((v,i)=>diff(v,reference[i]).map(abs)));
  assert(deviation<.04,'cloth depends on frame rate '+rate+' Hz, delta '+deviation);
}
// Remove atmospheric forcing altogether. Only an impulse of the body
// may excite a free link, independent of the cadence of the simulation.
function inertia(rate,yaw){
  const coast=createSnowScarfMotion(),turn=createSnowScarfMotion();
  const rest={side:0,back:0,speed:0};
  coast.tick(1/rate,{airflow:rest,vx:4.5*sin(yaw),vz:-4.5*Math.cos(yaw),yaw});
  turn.tick(1/rate,{airflow:rest,yaw});
  let brake=0,bounce=0,cross=0,pivot=0;
  for(let i=0;i<rate*3;i++){
    coast.tick(1/rate,{airflow:rest,yaw});
    turn.tick(1/rate,{airflow:rest,yaw:yaw+PI/2});
    brake=min(brake,coast.pose.back.at(-1));
    bounce=max(bounce,coast.pose.back.at(-1));
    cross=max(cross,abs(coast.pose.side.at(-1)));
    pivot=max(pivot,turn.pose.side.at(-1));
  }
  assert(cross<1e-6,'wrong frame for the velocity impulse');
  assert(brake<-.12&&bounce>.005,'lost the braking impulse or return swing');
  assert(pivot>.02,'turning the anchor has no effect');
  assert(abs(coast.pose.back.at(-1))+abs(turn.pose.side.at(-1))<.003,'impulse did not settle');
  return [brake,bounce,pivot];
}
const impulse=inertia(120,0);
for(const rate of [20,24,30,60,120,144]){
  const errors=diff(inertia(rate,2.73),impulse);
  assert(max(...errors.map(abs))<.01,'acceleration depends on frame rate at '+rate+' Hz');
}
function sample(mode){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const actor=createSnowActing(),p=ctrl.p;
  actor.set('soft');actor.reset();p.acting=actor.pose;
  const carry=mode==='carry';
  if(carry)p.yaw=3.92;
  const motion=createTravelerMotion(p);
  const sprint=['run','stop','vault','bank','swerve','reverse'].includes(mode);
  const walk=!['rest','portrait','carry','jump'].includes(mode);
  const camera=carry?{balance:1,footing:{x:-.10872,z:-.19177}}:undefined;
  const rate=all?120:60,n=all?960:300,dt=1/rate;
  let slow=Infinity,fast=-Infinity,short=Infinity,long=0,bend=0,twist=0,peak=0,previous;
  let atBend,atPeak,free,drift=0,depth=-Infinity;
  for(let i=0;i<n;i++){
    const t=(i+1)*dt;
    const forward=mode==='stop'&&t>2?0:mode==='reverse'&&t>2?-1:+walk;
    const right=mode==='swerve'||mode==='bank'?sin(t*6.48):0;
    if((mode==='flight'||mode==='bank')&&i===6)ctrl.fly();
    ctrl.step(dt,{forward,sprint,right,jump:['jump','vault','flight','bank'].includes(mode)&&t%1.26<.2});
    actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying,portrait:mode==='portrait',carry,viewer:carry?0:.0934});
    motion.tick(dt);
    const draw=()=>drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,
      {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,grounded:p.grounded,detail:false,
        acting:p.acting,motion:p.motion,camera});
    draw();
    if(i===30){const first=line;draw();assert.deepEqual(line,first,'reflection advanced cloth');}
    const offset=diff(line.at(-1).p,line[0].p);
    if(i===0)free=offset;
    const down=-offset[1];
    drift=max(drift,hypot(...diff(offset,free)));
    slow=min(slow,down);fast=max(fast,down);depth=max(depth,offset[2]);
    const speed=previous?hypot(...diff(offset,previous))/dt:0;
    if(speed>peak){peak=speed;atPeak=t;}
    previous=offset;
    let length=0,last;
    for(let j=1;j<line.length;j++){
      const a=line[j-1],b=line[j],d=diff(b.p,a.p);
      length+=hypot(...d);
      const change=last?angle(last,d):0;
      if(change>bend){bend=change;atBend=t;}
      twist=max(twist,angle(a.across,b.across));
      last=d;
    }
    short=min(short,length);long=max(long,length);
  }
  const fmt=x=>x.toFixed(3);
  console.log(mode,'drop',fmt(slow),fmt(fast),'length',fmt(short),fmt(long),'rear',fmt(depth),
    'range',fmt(drift),'bend',fmt(bend),'at',fmt(atBend),'twist',fmt(twist),'speed',fmt(peak),'at',fmt(atPeak));
  assert(short>.8579&&long<.8581,mode+' compressed or stretched centreline');
  assert(bend<30&&twist<31,mode+' sharp corner or fold');
  assert(peak<3.8,mode+' sudden hem displacement');
  if(['rest','portrait','carry'].includes(mode)){
    assert(slow>.61,mode+' missing gravity drape');
    assert(drift>.042&&drift<.24,mode+' missing gust or excessive drift');
  }
  if(mode==='run'||mode==='stop')assert(depth>.45&&slow<.53,mode+' missing slipstream');
  if(mode==='stop')assert(previous[1]<-.64&&previous[2]<.32,'did not settle after stop');
}
for(const mode of ['rest','portrait','carry','walk','run','stop','jump','vault','swerve','reverse','flight','bank'])sample(mode);
