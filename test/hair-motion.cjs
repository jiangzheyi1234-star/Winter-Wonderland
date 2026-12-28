'use strict';
// node test/hair-motion.cjs. The same sculpted curves feed WebGL and Blender.
// Freeze drawing time for impulse tests, then exercise the full live breeze.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/locks.js');
const {min,max,abs,hypot,sin,cos,exp,PI}=Math;
function guides(motion,detail=true,t=0,m=0,stride=0){
  const back=[],fringe={},all=[];
  const line=rows=>all.push(rows);
  snowLocks({t,m,stride,detail,motion,line,
    brush:rows=>{back.push(rows);line(rows)},
    fringe:(rows,c,d,h,id)=>{fringe[id]=rows;line(rows)}});
  return {back,fringe,all};
}
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const rest=guides(),tip=x=>x.fringe[65].at(-1);
const origin=tip(rest);
const h=createSnowHairMotion(),pose=h.pose;
for(let i=0;i<60;i++)h.tick(1/60,{grounded:true});
assert.deepEqual(guides(pose),rest,'changing the original still pose');
for(const dt of [0,-1,NaN,Infinity])h.tick(dt,{vy:7.9,turn:4});
assert.deepEqual(guides(pose),rest);
h.tick(1/60,{vy:7.9});
const snapshot=structuredClone(pose),first=guides(pose);
guides(pose,false);
assert.deepEqual(guides(pose),first,'extra render advanced the motion');
assert.deepEqual(pose,snapshot,'drawing modified the simulation');
h.reset();
assert.equal(h.pose,pose);
assert.deepEqual(guides(pose),rest,'reset left a hidden impulse');

// A brief gust passes through the three free joints at different times.
// The heavier layers take longer, recoil, and return to rest independently.
const peaks=[0,0,0],times=[0,0,0];
assert.equal(pose.guides.length,34);
const strongest=pose.guides.map(()=>Array(5).fill(0));
const peakAt=structuredClone(strongest);
let counter=0,separation=0;
for(let i=0;i<480;i++){
  h.tick(1/120,{wind:i<8?3:0});
  for(const [j,g] of pose.guides.entries()){
    assert.ok(g.subarray(0,4).every(x=>x===0),'unfixed scalp');
    for(let k=0;k<5;k++)if(g[k*4+5]>strongest[j][k]){
      strongest[j][k]=g[k*4+5];peakAt[j][k]=i/120;
    }
  }
  const a=pose.layers[0];
  for(let k=0;k<3;k++){
    const v=a[5+4*k];
    if(v>peaks[k]){peaks[k]=v;times[k]=i/120}
  }
  counter=min(counter,a[13]);
  separation=max(separation,abs(a[13]-pose.layers[3][13]));
}
assert.ok(times[0]+.035<times[1]&&times[1]+.045<times[2],'no tip lag');
assert.ok(counter<-.002&&separation>.01,'no independent rebound');
const arrivals=peakAt.map(row=>row[4]);
for(const row of peakAt)for(let i=1;i<row.length;i++)
  assert.ok(row[i]>row[i-1],'gust failed to travel along a lock');
assert.ok(max(...arrivals)-min(...arrivals)>.15,'all locks share one response');
assert.ok(pose.guides.every(g=>g.every(x=>x===0)),'residual torque after gust');
console.log('34 lock peaks',Math.round(1000*min(...arrivals)),'to',Math.round(1000*max(...arrivals)),'ms.');
assert.equal(pose.active,false);
assert.deepEqual(guides(pose),rest);
console.log('Gust peaks',times.map(t=>Math.round(1000*t)).join(' / '),'ms.');

function sample(fps){
  h.reset();
  const points=[];
  for(let i=0;i<fps*2;i++){
    const t=i/fps,air=t<2/3;
    h.tick(1/fps,{vy:air?7.9-23.7*t:0,grounded:!air,land:air?0:.056*exp(-12*(t-2/3))});
    if((i+1)%(fps/12)===0)points.push(tip(guides(pose,false)));
  }
  return points;
}
const reference=sample(240),jump=reference.map(row=>row[1]-origin[1]);
assert.ok(min(...jump.slice(0,3))<-.027,'tips did not trail takeoff');
assert.ok(jump[7]>.032,'tips did not lift on descent');
assert.ok(min(...jump.slice(8,11))<-.004,'no landing recoil');
assert.ok(abs(jump.at(-1))<.0005,'unsettled after landing');
for(const [fps,bound]of [[12,.03],[24,.013],[60,.006],[120,.003]]){
  const drift=max(...sample(fps).map((r,i)=>distance(r,reference[i])));
  assert.ok(drift<bound,'jump changed at '+fps+' fps, '+drift+' m');
  console.log(fps,'fps jump, max tip error vs 240 fps',(drift*1000).toFixed(2),'mm.');
}
// A stop first carries the tips past their resting line, then settles.
h.reset();
for(let i=0;i<90;i++)h.tick(1/120,{vz:-4.52,grounded:true});
assert.ok(tip(guides(pose))[2]>origin[2]+.01);
let forward=0;
for(let i=0;i<48;i++){
  h.tick(1/120,{grounded:true});
  forward=min(forward,tip(guides(pose,false))[2]-origin[2]);
}
assert.ok(forward<-.002,'instant stop without follow-through');
h.reset();
h.tick(1/60,{flow:.821,flying:true});
assert.ok(pose.flow>0&&pose.flow<.08,'wind snapped when opening glider');
for(let i=0;i<90;i++)h.tick(1/60,{flow:.821,flying:true});
assert.ok(abs(pose.flow-.821)<.001);
h.reset();
for(let i=0;i<90;i++)h.tick(1/60,{flow:.88,vz:-4.52,grounded:true,run:1,walk:1});
const curl98=motion=>guides(motion,true,0,.88).fringe[98].at(-1);
const trail=curl98(pose)[2]-curl98(null)[2];
assert.ok(trail>.045&&trail<.11,'lowest curl failed to clear returning sleeve');
h.reset();
h.tick(1/60,{yaw:PI-.00001});
h.tick(1/60,{yaw:-PI+.00001});
assert.ok(distance(tip(guides(pose)),origin)<.001,'yaw wrap caused a whip');
for(const axis of ['headYaw','headPitch','headRoll']){
  h.reset();
  for(let i=0;i<24;i++)h.tick(1/120,{[axis]:i/120});
  const x=guides(pose);
  assert.ok(max(distance(tip(x),origin),distance(x.back[13].at(-1),rest.back[13].at(-1)))>.01,
    'missing response to '+axis);
}
// Rotate the entire trajectory by 90 degrees. In hair coordinates the
// same response must result, including acceleration during the turn.
const rotated=createSnowHairMotion();
h.reset();
for(let i=0;i<60;i++){
  const t=i/60,a={vx:sin(3*t)*4,vz:-cos(3*t)*4,yaw:t*3,turn:3};
  h.tick(1/60,a);
  rotated.tick(1/60,{...a,vx:-a.vz,vz:a.vx,yaw:a.yaw+PI/2});
  assert.ok(distance(tip(guides(pose,false)),tip(guides(rotated.pose,false)))<1e-9);
}

// Sample both detail levels, including all parent-child joins. A shoulder
// envelope in unscaled head space guards the portion crossing the coat.
const parents={93:[64,8],94:[64,3],95:[65,3],96:[66,3],97:[68,2],98:[68,4]};
let stretch=0,clearance=1,maxBend=0;
function measure(rows,base,root){
  for(let i=root+1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],len=distance(a,b);
    stretch=max(stretch,abs(len-distance(base[i-1],base[i])));
    if(root>0&&i+1<rows.length){
      const c=rows[i+1],next=distance(c,b),d=distance(c,a);
      const q=(d*d-len*len-next*next)/(2*len*next);
      maxBend=max(maxBend,Math.acos(min(1,max(-1,q)))*180/PI);
    }
    if(min(a[1],b[1])>1.6||max(a[1],b[1])<1.24)continue;
    for(let k=0;k<=4;k++){
      const mix=i=>a[i]+(b[i]-a[i])*k/4;
      clearance=min(clearance,hypot(.9*(abs(mix(0))-.206),mix(1)-1.418,mix(2)-.007));
    }
  }
}
for(const detail of [false,true]){
  h.reset();
  const original=guides(null,detail),topology=original.all.map(r=>r.length);
  for(let i=0;i<360;i++){
    const t=i/60,walk=max(0,min(1,(t-.28)*5,(2.34-t)*7));
    const leap=t>.64&&t<1.32,flying=t>2.8&&t<4.3;
    const yaw=4.3*min(t,2.31),speed=flying?15:4.52*walk;
    const flow=flying?.821:.88*walk,land=t>1.32?.07*exp(-13*(t-1.32)):0;
    h.tick(1/60,{yaw,vx:speed*sin(yaw),vz:-speed*cos(yaw),turn:t<2.31?4.3:0,
      grounded:!leap&&!flying,vy:leap?7.9-23*(t-.64):flying?8*cos(5*t):0,
      walk,run:walk,flying,land,flow,headYaw:.13*sin(4*t),headRoll:.06*cos(3*t),
      headPitch:.07*sin(t*2.1),wind:.82*sin(1.37*t)+.61*cos(3.43*t)});
    const beat=.72*walk*cos(t*8.6);
    const x=guides(pose,detail,t,flow,beat),neutral=guides(null,detail,t,pose.flow,beat);
    assert.deepEqual(x.all.map(r=>r.length),topology,'changed strand count or order');
    for(const rows of x.all)for(const row of rows)assert.ok(row.every(Number.isFinite));
    for(const [j,rows] of x.back.entries()){
      assert.deepEqual(rows[0],original.back[j][0]);
      measure(rows,original.back[j],j<18?4:2);
    }
    for(const [id,rows] of Object.entries(x.fringe)){
      if(id>=13&&id<=20){
        for(const [i,r]of rows.entries()){
          const ref=neutral.fringe[id][i];
          assert.ok(r[1]>=ref[1]&&r[2]<=ref[2]&&abs(r[0]-ref[0])<.012,'fringe crossed eye line');
        }
      }
      if(id<64||id>71&&id<90)continue;
      const base=original.fringe[id],pin=parents[id];
      if(pin){
        const [parent,k]=pin;
        const link=p=>distance(p.fringe[id][0],p.fringe[parent][k]);
        assert.ok(abs(link(x)-link(original))<1e-8,'detached subcurl '+id);
      }else assert.deepEqual(rows[0],base[0],'loose root '+id);
      measure(rows,base,0);
    }
  }
}
assert.ok(stretch<1e-7,'changed long hair arc length');
assert.ok(clearance>.115,'inside shoulder envelope '+clearance);
assert.ok(maxBend<49,'kink in hanging hair '+maxBend);
for(let i=0;i<24;i++){
  h.tick(.5,{vy:1e15,vx:-1e8,vz:Infinity,turn:99,wind:1e6,yaw:i*13,headRoll:NaN,flow:.9});
  for(const layer of pose.layers)for(const v of layer)assert.ok(abs(v)<=.43);
}
console.log('720 poses, max stretch',stretch.toExponential(2),'m, shoulder radius',
  (clearance*1000).toFixed(1),'mm, max bend',maxBend.toFixed(1),'degrees.');

// Also follow the public game path. The vertical input here comes from
// the actual toe push and floor contact rather than the synthetic profile.
for(const file of ['acting','skyway','footwork','leap','control','motion'])require('../journey/'+file+'.js');
function liveJump(fps){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing(),dt=1/fps;
  p.acting=actor.pose;actor.set('soft');
  const motion=createTravelerMotion(p),y=[],wind=[];
  assert.equal(p.motion,motion.pose);
  for(let i=0;i<6*fps;i++){
    ctrl.step(dt,{jump:i<.16*fps});
    actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
    motion.tick(dt);
    wind.push(p.motion.wind);
    // Measure the simulated bend alone, without changes from the camera
    // or the authored ambient animation at different drawing times.
    if(i<fps*1.25)y.push(tip(guides(p.motion,false))[1]-origin[1]);
  }
  assert.ok(wind.slice(0,fps).every(v=>v===0),'gust changed opening composition');
  assert.ok(max(...wind)-min(...wind)>.1,'missing ambient wind');
  p.x+=40;motion.tick(dt);
  assert.deepEqual(guides(p.motion),rest,'travel to another site whipped the hair');
  return [min(...y.slice(0,fps/2)),max(...y.slice(0,.75*fps)),min(...y.slice(.75*fps))];
}
const peaksLive=liveJump(120);
assert.ok(peaksLive[0]<-.025&&peaksLive[1]>.025&&peaksLive[2]<-.01,'jump controller disconnected');
for(const fps of [24,60]){
  const x=liveJump(fps);
  assert.ok(x.every((v,i)=>abs(v-peaksLive[i])<.012),'frame-rate dependent jump peaks');
}
console.log('Live takeoff / descent / landing',peaksLive.map(v=>(v*1000).toFixed(1)).join(' / '),'mm.');

// Weather should depend on elapsed time, even if a single video frame
// spans several gusts in different parts of the head.
function idle(fps){
  const p={x:0,y:0,z:0,yaw:0,grounded:true},motion=createTravelerMotion(p),out=[];
  for(let i=0;i<12*fps;i++){
    motion.tick(1/fps);
    if(i+1<=.85*fps){
      assert.ok(motion.pose.ambient<1e-10&&motion.pose.follow<1e-10);
      assert.equal(motion.pose.active,false,'changed still composition');
    }
    if((i+1)%(fps/12)===0)out.push(motion.pose.guides.map(r=>r[21]));
  }
  return out;
}
const calm=idle(120);
assert.ok(max(...calm.map(v=>max(...v)-min(...v)))>.12,'no local winds');
for(const [fps,limit] of [[12,.03],[24,.014],[60,.005]]){
  const drift=max(...idle(fps).map((row,i)=>max(...row.map((v,j)=>abs(calm[i][j]-v)))));
  assert.ok(drift<limit,'wind changed with the frame rate at '+fps+' fps');
}

// Alternate sprint direction with the live controller. Measure the
// resulting tips in head space. A single swinging mass would give a
// pairwise velocity cosine near 1 even with small delays in each layer.
const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
const player=ctrl.p,actor=createSnowActing(),dt=1/60;
actor.set('soft');player.acting=actor.pose;
const motion=createTravelerMotion(player),paths=[];
for(let i=0;i<360;i++){
  const t=(i+1)*dt;
  ctrl.step(dt,{forward:1,right:Math.sign(sin(4.2*t)),sprint:true});
  actor.tick(dt,{walk:player.move,run:player.steps.run,air:player.steps.air,jump:player.steps.jump,flight:player.flying});
  motion.tick(dt);
  if(i<30)continue;
  const p=player.steps,step=.72*(1-p.air)*p.walk*cos(p.phase-.87)+.224*.154*p.turn;
  const x=guides(player.motion,true,t,p.wind,step);
  const locks=Array.from({length:8},(_,j)=>x.fringe[64+j]).concat(x.back.slice(9,18));
  paths.push(locks.map(rows=>rows.at(-1).slice(0,3)));
}
const delta=q=>q.slice(1).map((v,i)=>v.map((x,k)=>(x-q[i][k])/dt));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
for(const [first,n,limit] of [[0,8,.90],[8,9,.84]]){
  const speeds=[],accelerations=[],tracks=[],similarity=[];
  for(let j=first;j<first+n;j++){
    const v=delta(paths.map(row=>row[j])),a=delta(v);
    speeds.push(...v.map(r=>hypot(...r)));
    accelerations.push(...a.map(r=>hypot(...r)));
    const u=v.flat(),norm=Math.sqrt(dot(u,u));
    const unit=u.map(x=>x/norm);
    for(const other of tracks)similarity.push(abs(dot(other,unit)));
    tracks.push(unit);
  }
  const sync=similarity.reduce((a,b)=>a+b)/similarity.length;
  const p99=v=>v.sort((a,b)=>a-b)[Math.floor(v.length*.99)];
  const speed=p99(speeds),acc=p99(accelerations);
  assert.ok(speed>.42&&speed<1.23&&acc<15,'rigid or snapping tips in turns');
  assert.ok(sync<limit,'synchronised movement in turns');
  console.log(first?'Nape':'Side','mean similarity',sync.toFixed(3),
    'p99 speed',speed.toFixed(2),'m/s and acceleration',acc.toFixed(2),'m/s².');
}
