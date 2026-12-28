'use strict';
// Inspect both sides of the flight switch, including a cancelled launch.
// The same mesh test is used here and in scarf.cjs. Only the centreline
// measurement needs a probe in the traveller's local shoulder frame.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {check}=require('./scarf.cjs');
const {abs,hypot,max,min,acos,sin,PI}=Math;
const args=process.argv.slice(2),all=args.includes('--all');
const rate=Number(args.find(s=>s.startsWith('--fps='))?.slice(6)??(all?120:60));
assert(Number.isInteger(rate)&&rate>=20&&rate<=240,'Expected --fps=20 through --fps=240');
const dt=1/rate;
const diff=(p,q)=>p.map((v,i)=>v-q[i]);
const angle=(p,q)=>acos(max(-1,min(1,p.reduce((s,v,i)=>s+v*q[i],0)/(hypot(...p)*hypot(...q)))))*180/PI;
let line;
function inspect(spine,n,at){
  line=spine.slice(0,n+1).map((p,i)=>({p,rib:diff(at(i/n,1),at(i/n,-1))}));
}
const source=fs.readFileSync(require.resolve('../journey/traveler.js'),'utf8');
Function('inspect',source.replace("q.sink.section?.('tail');","inspect(spine,N,at);q.sink.section?.('tail');"))(inspect);
let samples=0;
function series(mode,detail,wind){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const actor=createSnowActing(),p=ctrl.p;
  actor.set('soft');actor.reset();p.acting=actor.pose;
  const motion=createTravelerMotion(p,{windScale:wind});
  const reopen=mode==='reopen',idle=mode==='idle',bank=mode==='bank'||reopen,vault=mode==='vault',cancel=mode==='cancel';
  const open=Math.round(rate*(vault?.39:.68)),close=open+Math.round(rate*(cancel?.23:.78));
  let last,old=0,rise=0,fall=0,top=0,knot=0,tip=0,fold=0,twist=0,bend=0,when;
  for(let i=1;i<=close+Math.round(rate*.75);i++){
    const t=i*dt;
    const flip=reopen&&(i===open+Math.round(.16*rate)||i===open+Math.round(.29*rate));
    if(i===open||i===close||flip)ctrl.fly();
    ctrl.step(dt,{forward:idle||mode==='stop'&&i>=close?0:1,sprint:!idle&&mode!=='walk',
      jump:vault&&t>.11&&t<.22,right:bank?sin(4.4*t):0});
    actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
    motion.tick(dt);
    if(i<open-2)continue;
    const a=p.motion.deploy;
    const tag=mode+' '+(detail?'close':'far')+' t='+t.toFixed(4)+' deploy='+a?.toFixed(3);
    assert(a>=0&&a<=1,tag+' missing progress');
    // An interrupted clip still drives the loose end. It must never
    // rotate the constrained shoulder, or feed into the solver twice.
    const {bakedScarf,scarf}=p.motion;
    assert(abs(bakedScarf)<=.2&&scarf.bend[0]===0,tag+' invalid bend');
    assert(abs(scarf.bend.at(-1)-bakedScarf)<1e-9,tag+' detached cloth response');
    bend=max(bend,abs(bakedScarf));
    if(a>old)rise++;
    if(a<old)fall++;
    old=a;top=max(top,a);
    line=null;
    check(p,actor.pose,t,detail,tag);
    assert(line,tag+' missing scarf');
    samples++;
    let length=0,tangent;
    for(let k=1;k<line.length;k++){
      const start=line[k-1],end=line[k],d=diff(end.p,start.p);
      length+=hypot(...d);
      if(tangent)fold=max(fold,angle(tangent,d));
      twist=max(twist,angle(start.rib,end.rib));
      tangent=d;
    }
    assert(abs(length-.858)<.0001,tag+' stretched');
    if(last){
      knot=max(knot,hypot(...diff(last[0].p,line[0].p))*rate);
      const speed=hypot(...diff(last.at(-1).p,line.at(-1).p))*rate;
      if(speed>tip){tip=speed;when=t;}
    }
    last=line;
  }
  const fmt=x=>x.toFixed(3);
  console.log(mode,detail?'fine':'low','wind',wind,'knot, tip (m/s)',fmt(knot),fmt(tip),'at',fmt(when),
    'bend, twist (deg)',fmt(fold),fmt(twist));
  assert(rise>=rate*.1&&fall>=rate*.1,mode+' abrupt deployment');
  assert(bend>.005,mode+' missing cloth impulse');
  assert(cancel?top>0&&top<1:top===1,mode+' incorrect range');
  assert(old<1e-5,mode+' did not close');
  assert(fold<30&&twist<31,mode+' sharp fold');
  assert(knot<.75&&tip<3.8,mode+' abrupt displacement');
}
const modes=['idle','walk','stop','vault','bank','cancel','reopen'];
for(const mode of modes)for(const detail of [false,true]){
  series(mode,detail,1);
  if(all&&['idle','bank'].includes(mode))series(mode,detail,0);
}
console.log('Checked',samples,'posed scarf meshes during flight transitions at',rate,'Hz.');
