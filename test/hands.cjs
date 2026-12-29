'use strict';
// Test both the actual wrist seam and non-adjacent skin triangles. Use
// test/outfit.cjs --arms for the separate hand / coat clearance pass.
const assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {intersects}=require('./intersections.cjs');
const {values:opts}=parseArgs({options:{
  samples:{type:'string',default:'24'},fps:{type:'string',default:'60'},strict:{type:'boolean'},
  modes:{type:'string',default:'front,pocket,rest,walk,run,stop,reverse,swerve,jump,leap,turnJump,glide,reach'}
}});
const samples=+opts.samples,rate=+opts.fps;
assert(Number.isInteger(samples)&&samples>0&&Number.isInteger(rate)&&rate>=12);
global.window=global;
for(const name of ['drawing','rig','footwork','skyway','leap','control'])require('../journey/'+name+'.js');
const {sleeve}=require('../journey/traveler.js');
const {min,max,hypot,abs,sin,cos,round}=Math;
const g=artist(),hands=[],cloth=[],examples=[],issues={},poses={};
let frames=0,skinCount=0,minArea=1,maxEdge=0,joined=0,grip,fan;
const tracked=window.drawSnowHand;
window.drawSnowHand=(...args)=>{grip=args[6];fan=args[7];return tracked(...args)};
function add(a,b,c,paint=false){
  const list=paint?hands:cloth;
  list.push({i:list.length,a,b,c,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])});
}
g.sink.add=(a,b,c,ca,cb,cc,tag)=>add(a,b,c,tag===14);
g.sink.flat=(a,b,c,d,color,tag)=>{add(a,b,c,tag===14);if(d)add(a,c,d,tag===14)};
const same=(a,b)=>abs(a[0]-b[0])+abs(a[1]-b[1])+abs(a[2]-b[2])<1e-8;
const touch=(p,t)=>same(p,t.a)||same(p,t.b)||same(p,t.c);
const linked=(f,t)=>touch(f.a,t)||touch(f.b,t)||touch(f.c,t);
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function check(mode,tick,side,wrist){
  assert.equal(hands.length,1022);frames++;skinCount+=hands.length;
  const positions=new Set(),low=[1e4,1e4,1e4],high=[-1e4,-1e4,-1e4];
  const errors=new Set();
  function fail(type,f,t){
    const id=mode+' '+type;
    if(errors.has(type))return;
    errors.add(type);issues[id]=(issues[id]||0)+1;
    if(issues[id]<=2)examples.push({type,mode,tick,side,grip,fan,face:f.i,other:t.i,loc:f.a});
  }
  for(const f of hands){
    const {a,b,c}=f;positions.add(a);positions.add(b);positions.add(c);
    low[0]=min(low[0],f.x);high[0]=max(high[0],f.X);low[1]=min(low[1],f.y);high[1]=max(high[1],f.Y);low[2]=min(low[2],f.z);high[2]=max(high[2],f.Z);
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
    const area=.5e6*hypot(y*w-z*v,z*u-x*w,x*v-y*u);
    minArea=min(minArea,area);
    maxEdge=max(maxEdge,dist(a,b),dist(b,c),dist(c,a));
  }
  assert.equal(positions.size,521);
  let count=0;
  // The new seam exactly meets the last 18-corner sweep, including its
  // different reference axis in flight. Ignore only edges sharing a point.
  const near=cloth.filter(f=>!(f.X<low[0]-1e-8||f.x>high[0]+1e-8||f.Y<low[1]-1e-8||f.y>high[1]+1e-8||f.Z<low[2]-1e-8||f.z>high[2]+1e-8));
  for(const v of positions)if(near.some(t=>touch(v,t)))count++;
  assert.equal(count,18,mode+' opened wrist seam');
  joined+=count;
  const sweep=high[1]-low[1]>high[0]-low[0]?
    (high[2]-low[2]>high[1]-low[1]?'z':'y'):(high[2]-low[2]>high[0]-low[0]?'z':'x');
  const end=sweep.toUpperCase(),sorted=hands.slice().sort((a,b)=>a[sweep]-b[sweep]);
  for(let i=0;i<sorted.length;i++){
    const f=sorted[i];
    for(let k=i+1;k<sorted.length&&sorted[k][sweep]<=f[end];k++){
      const t=sorted[k];
      if(f.a===t.a||f.a===t.b||f.a===t.c||f.b===t.a||f.b===t.b||f.b===t.c||f.c===t.a||f.c===t.b||f.c===t.c)continue;
      if(intersects(f,t))fail('skin',f,t);
    }
    for(const t of near)if(intersects(f,t)&&!linked(f,t))fail('sleeve',f,t);
  }
  const s=poses[mode]??={minReach:1,maxReach:0,minGrip:2,maxGrip:-1,maxFan:-1};
  let reach=0;
  for(const v of positions)reach=max(reach,dist(v,wrist));
  s.minReach=min(s.minReach,reach);s.maxReach=max(s.maxReach,reach);
  s.minGrip=min(s.minGrip,grip);s.maxGrip=max(s.maxGrip,grip);s.maxFan=max(s.maxFan,fan);
}
for(const mode of opts.modes.split(',')){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const input={forward:['rest','front','pocket','jump','reach'].includes(mode)?0:1,
    sprint:['run','swerve','leap','turnJump','stop','reverse'].includes(mode)};
  let tick=0;
  for(let j=0;j<samples;j++){
    const t=.10+j*4.83/samples;
    while(tick<round(t*rate)){
      const beat=tick*120/rate;
      if(mode==='swerve')input.right=sin(beat*.054);
      if(mode==='turnJump')input.right=Math.sign(sin(beat*.037));
      if(mode==='stop')input.forward=beat%119<58?1:0;
      if(mode==='reverse')input.forward=Math.sign(sin(beat*.053));
      if(mode==='glide'&&tick===round(.05*rate))ctrl.fly();
      input.jump=['jump','leap','turnJump','glide'].includes(mode)&&beat%151<24;
      ctrl.step(1/rate,input);tick++;
    }
    const p=ctrl.p,{walk,run,air,phase,jump}=p.steps,m=walk*(1-air);
    for(const side of mode==='pocket'?[1]:[-1,1]){
      hands.length=cloth.length=0;
      const q=g.local(0,0,0);
      q.fitting=mode==='front'||mode==='pocket';
      if(mode==='pocket')q.pocket={};
      q.settle=mode==='front'?1:0;
      const {wrist}=sleeve(q,side,cos(phase-.126)*m,m,t,p.flying,mode==='reach'?.5+.5*sin(4*t):0,
        run,jump,mode==='swerve'?.12*sin(t*5):0,mode==='rest'||q.fitting?1:0);
      check(mode,tick,side,wrist);
    }
  }
}
console.log(JSON.stringify({samples,rate,frames,skinCount,joined,minArea,maxEdge,issues,examples,poses}));
assert.ok(Number.isFinite(maxEdge)&&maxEdge<.065&&minArea>1e-5);
if(opts.strict)assert.deepEqual(issues,{});
