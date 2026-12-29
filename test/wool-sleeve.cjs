'use strict';
// Compare the settled, loaded and released sleeve, then check the actual
// rendered wool against itself and its cuff lining under movement.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {intersects}=require('./intersections.cjs');
const {max,min,hypot,abs,sin,round}=Math;
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','wool-cache','wool-body','wool-sleeve','motion'])
  require('../journey/'+part+'.js');
const all=process.argv.includes('--all');
function delta(a,b){
  let d=0;
  for(let i=0;i<a.length;i+=3)d=max(d,hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]));
  return d;
}
const mm=d=>round(d*1e5)/100;
function pulse(rate){
  const p={x:0,y:0,z:0,yaw:0,motion:{airflow:{side:0,back:0}},steps:{}};
  const mesh=p.motion.woolSleeves=createWoolSleeves(p);
  const steps=n=>{for(let i=0;i<n;i++)mesh.tick(1/rate)};
  steps(2*rate);
  const rest=mesh.left.slice();
  assert(delta(rest,new Float64Array(rest.length))>.0005,'gravity');
  p.motion.airflow.back=.93;
  steps(rate);
  const load=mesh.left.slice();
  p.motion.airflow.back=0;
  steps(1);
  const carry=delta(mesh.left,rest);
  steps(2*rate);
  assert(carry>.002&&delta(mesh.left,rest)<.00025,'inertia or damping');
  assert(delta(load,rest)>.004,'no load response');
  assert.equal(mesh.left.length,144);
  const frozen=structuredClone(p.motion);
  assert.deepEqual(frozen.woolSleeves,mesh);
  mesh.reset();
  assert(mesh.left.every(x=>!x)&&mesh.right.every(x=>!x));
  return load;
}
const high=pulse(120);
for(const fps of [24,30,60])assert(delta(high,pulse(fps))<.00015,'substep error at '+fps+' Hz');

const g=artist(),parts=[[],[]],problems=[];
let current,lining=false;
const probe={start(s){current=parts[s<0?0:1];current.length=0;lining=false},
  lining(){lining=true},end(){current=null}};
const source=fs.readFileSync(require.resolve('../journey/traveler.js'),'utf8');
const start=source.indexOf('  function woolSleeve('),end=source.indexOf('  // Align the wrist',start);
assert(start>0&&end>start);
const body=source.slice(start,end).replace('deploy=+deploy','probe.start(s);deploy=+deploy')
  .replace('const {u,v,w,r,h,l,phase}=window.snowWristBasis','probe.lining();const {u,v,w,r,h,l,phase}=window.snowWristBasis')
  .replace(/}\s*$/,'probe.end();}\n');
Function('probe',(source.slice(0,start)+body+source.slice(end)).replace('if(balance)winterBag(q);','return;'))(probe);
if(process.env.WINTER_COAT){
  snowWardrobe.wear({coat:process.env.WINTER_COAT,scarf:process.env.WINTER_SCARF});
  assert.equal(snowWardrobe.current().coat,process.env.WINTER_COAT);
}
function face(a,b,c){
  if(!current)return;
  current.push({a,b,c,lining,i:current.length,
    x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),
    z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])});
}
g.sink.add=face;
g.sink.flat=(a,b,c,d)=>{face(a,b,c);if(d)face(a,c,d)};
let count=0,peak=0,bias=0,moved=0;
function inspect(triangles,label){
  assert(triangles.length>1800&&triangles.some(f=>f.lining),label+' missing cuff');
  const order=triangles.slice().sort((a,b)=>a.y-b.y);
  count++;
  for(let i=0;i<order.length;i++){
    const f=order[i];
    for(let j=i+1;j<order.length&&order[j].y<=f.Y;j++){
      const b=order[j];
      if(b.x>f.X||f.x>b.X||b.z>f.Z||f.z>b.Z)continue;
      if(f.a===b.a||f.a===b.b||f.a===b.c||f.b===b.a||f.b===b.b||f.b===b.c||f.c===b.a||f.c===b.b||f.c===b.c)continue;
      if(intersects(f,b)){
        problems.push([label,f.lining?'knit':'wool',f.i,b.lining?'knit':'wool',b.i]);
        return;
      }
    }
  }
}
function play(mode,rate){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing(),held=mode==='carry';
  if(held)p.camera={balance:1,footing:{x:-.10872,z:-.19177}};
  actor.set('soft');actor.reset();p.acting=actor.pose;
  const motion=createTravelerMotion(p),mesh=p.motion.woolSleeves;
  assert(mesh,'motion driver must load the wool sleeves');
  assert.equal(typeof mesh.reference,'function','Blender sleeve track missing');
  const samples=all?56:12;
  let i=0;
  for(let j=0;j<samples;j++){
    const t=.09+j*(held?24:3.52)/samples;
    while(i<round(t*rate)){
      const age=i/rate;
      if(mode==='flight'&&[round(.47*rate),round(.75*rate),round(.93*rate),round(1.75*rate)].includes(i))ctrl.fly();
      const turn=mode==='turnJump'||mode==='pivot';
      ctrl.step(1/rate,{forward:held||mode==='rest'||mode==='pivot'||mode==='stop'&&age>1.46?0:1,
        right:turn?Math.sign(sin(age*4.44)):mode==='swing'?sin(age*6.48):0,
        sprint:mode!=='walk'&&!held,jump:turn&&age%1.26<.18});
      actor.tick(1/rate,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying,carry:held});
      motion.tick(1/rate);i++;
    }
    for(const net of [mesh.left,mesh.right]){
      assert(net.every(Number.isFinite)&&net.slice(0,24).every(x=>x===0),'invalid pin');
      for(let k=24;k<net.length;k+=3)peak=max(peak,hypot(net[k],net[k+1],net[k+2]));
    }
    bias=max(bias,delta(mesh.left,mesh.right));
    const draw=motion=>drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,{...p,detail:j%2===0,motion});
    const before=structuredClone({left:mesh.left,right:mesh.right});
    draw(p.motion);
    for(const [side,faces] of parts.entries())inspect(faces,mode+'/'+rate+'/'+i+'/'+side);
    assert.deepEqual(mesh.left,before.left);assert.deepEqual(mesh.right,before.right);
    if(j%5===0){
      const arm=parts[0].map(f=>f.a);
      draw({...p.motion,woolSleeves:null});
      assert.equal(arm.length,parts[0].length);
      for(let k=0;k<arm.length;k++)moved=max(moved,delta(arm[k],parts[0][k].a));
    }
  }
}
for(const fps of all?[30,60,120]:[60])for(const mode of ['rest','walk','swing','stop','turnJump','pivot','flight','carry'])play(mode,fps);
console.log(JSON.stringify({sleeves:count,peakMm:mm(peak),sideDifferenceMm:mm(bias),meshTravelMm:mm(moved),
  collisions:problems.length,examples:problems.slice(0,8)}));
assert(peak<.080&&bias>.005&&moved>.003&&moved<.045,'sleeve response outside fitting envelope');
assert.equal(problems.length,0,'sleeve self-contact');
