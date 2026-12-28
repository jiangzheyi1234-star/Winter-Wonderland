'use strict';
// Windless tests exercise the movement of the anchor separately from
// the weather. Test the same posed ribbon and tassels as the game.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion']){
  require('../journey/'+part+'.js');
}
const {atan2,hypot,abs,min,max,PI}=Math,deg=180/PI;
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
const length=(a,b)=>hypot(...diff(a,b));
const slope=([x,y,z])=>deg*atan2(hypot(x,z),-y);
let centre,hem,edgeTilt,fringe;
function inspect(spine,n,at){
  const foot=spine[n],above=spine[Math.round(.6*n)];
  centre=diff(foot,above);
  hem=diff(foot,spine[0]);
  const slopeAt=w=>slope(diff(at(1,w),at(.604,w)));
  edgeTilt=max(slopeAt(-1),slopeAt(1));
  fringe=[];
}
inspect.yarn=(knot,tip)=>fringe.push(length(knot,tip));
const source=fs.readFileSync(require.resolve('../journey/traveler.js'),'utf8');
Function('inspect',source
  .replace("q.sink.section?.('tail');",'inspect(spine,N,at);')
  .replace('q.beam(root,knot,','inspect.yarn(knot,tip);q.beam(root,knot,')
  .replace("mesh.sink.section?.('face');",'return;'))(inspect);
const g=artist();
g.sink.add=g.sink.flat=()=>{};
const rate=process.argv.includes('--all')?120:60,dt=1/rate;
function sample(mode){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const actor=createSnowActing(),p=ctrl.p;
  const carry=mode==='carry',stop=mode==='stop';
  const camera=carry?{balance:1,footing:{x:-.10872,z:-.19177}}:undefined;
  actor.set('soft');actor.reset();p.acting=actor.pose;
  if(carry)p.yaw=3.92;
  const motion=createTravelerMotion(p,{windScale:0});
  let tilt=0,edge=0,drop=Infinity,lag=0,overshoot=0,widest=0,yarns;
  for(let i=1;i<=rate*5;i++){
    const t=i*dt;
    ctrl.step(dt,{forward:stop&&t<=2?1:0,sprint:stop});
    actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying,
      carry,portrait:mode==='portrait',viewer:0});
    motion.tick(dt);
    assert.equal(p.motion.airflow.worldX**2+p.motion.airflow.worldZ**2,0,'test requires still ambient air');
    drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,
      {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,grounded:p.grounded,detail:false,
        motion:p.motion,acting:p.acting,camera});
    assert.equal(fringe.length,15);
    if(!yarns)yarns=fringe;
    for(const [j,len] of fringe.entries()){
      assert(abs(len-yarns[j])<1e-6,'stretching tassel '+j+' in '+mode);
    }
    if(stop&&abs(t-2.35)<dt*.5)lag=deg*atan2(centre[2],-centre[1]);
    if(stop&&t>2.7&&t<3.5)overshoot=min(overshoot,deg*atan2(centre[2],-centre[1]));
    if(!stop||t>=4.25){
      tilt=max(tilt,slope(centre));edge=max(edge,edgeTilt);drop=min(drop,-hem[1]);
      widest=max(widest,hypot(hem[0],hem[2]));
    }
  }
  const fmt=x=>x.toFixed(3);
  console.log(mode,'drop (m)',fmt(drop),'horizontal (m)',fmt(widest),
    'lower centre and edge from vertical (deg)',fmt(tilt),fmt(edge),
    stop?'after braking (deg) '+fmt(lag)+' to '+fmt(overshoot):'');
  assert(tilt<.65&&edge<1.5,'free cloth must hang vertically in '+mode);
  assert(drop>.76&&widest<.21,'scarf hangs too far away from the arm in '+mode);
  if(stop){
    assert(lag>12&&lag<46,'cloth should continue moving briefly after the stop');
    assert(overshoot<-.7&&overshoot>-10,'missing damped return after the stop');
  }
}
for(const mode of ['rest','portrait','carry','stop'])sample(mode);
