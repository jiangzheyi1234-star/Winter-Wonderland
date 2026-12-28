'use strict';
// Intersect the real posed locks, flyaways and wing surfaces in world space.
// node test/glider-hair.cjs [--all] [--fps 120] [--calm]
const assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {intersects}=require('./intersections.cjs');
const {values:opts}=parseArgs({options:{
  fps:{type:'string',default:'60'},all:{type:'boolean'},calm:{type:'boolean'}
}});
const fps=Number(opts.fps),dt=1/fps;
assert(Number.isInteger(fps)&&fps>=24&&fps<=240);
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'])
  require('../journey/'+part+'.js');

const {sin,floor,min,max,round}=Math,g=artist(),sections={};
g.onSection((name,start)=>sections[name]=start);
function triangle(d,i){
  const a=d.subarray(i,i+3),b=d.subarray(i+6,i+9),c=d.subarray(i+12,i+15);
  return {a,b,c,last:-1,
    x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),
    z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
}
function cells(f,visit){
  for(let x=floor(f.x*20);x<=floor(f.X*20);x++)
    for(let y=floor(f.y*20);y<=floor(f.Y*20);y++)
      for(let z=floor(f.z*20);z<=floor(f.Z*20);z++)visit((x*512+y)*512+z);
}
let open=0,unfolding=0,folding=0,peak=0,poses=0;
function inspect(p,t,detail,mode){
  // Translate and turn both meshes together. Using the hair's world-space
  // depth directly would appear to work only at the valley origin.
  g.reset();
  const hero=g.local(p.x+4.35,p.y+2.46,p.z-28.46,p.yaw+.71);
  const deploy=p.motion.deploy,tag=mode+' '+(detail?'fine':'low')+' at '+t.toFixed(4)+' s';
  drawTraveler(hero,p.phase,p.grounded?p.move:p.flying?.15:.56,t,0,p.flying,0,
    {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,grounded:p.grounded,
      detail,acting:p.acting,motion:p.motion,flight:p.flying});
  hero.sink.section('wing');
  drawGlider(hero,t,deploy);
  const {data}=g.build(),hair=sections.hair*18,wing=sections.wing*18;
  assert(hair>0&&wing-hair>18*500&&wing<=data.length,tag+' missing hair');
  poses++;
  if(deploy===0)assert.equal(wing,data.length,tag+' wing at rest');
  if(deploy===1){
    assert(data.length-wing>18*1000,tag+' missing deployed wing');
    open++;
  }
  if(wing===data.length)return;
  if(deploy<1){if(p.flying)unfolding++;else folding++;}
  const grid=new Map();
  let ymin=Infinity,ymax=-Infinity;
  for(let i=wing;i<data.length;i+=18){
    const f=triangle(data,i);
    ymin=min(ymin,f.y);ymax=max(ymax,f.Y);
    cells(f,key=>{
      const bucket=grid.get(key);
      if(bucket)bucket.push(f);else grid.set(key,[f]);
    });
  }
  assert(Number.isFinite(ymin+ymax),tag+' invalid wing');
  let nearby=0;
  for(let i=hair;i<wing;i+=18){
    if(min(data[i+1],data[i+7],data[i+13])>ymax||max(data[i+1],data[i+7],data[i+13])<ymin)continue;
    const a=triangle(data,i);
    cells(a,key=>{
      const bucket=grid.get(key);
      if(!bucket)return;
      for(const f of bucket){
        if(f.last===i)continue;
        f.last=i;nearby++;
        if(intersects(a,f))assert.fail(tag+' wing through lock '+JSON.stringify({
          deploy,hair:(i-hair)/18,point:Array.from(a.a),wing:Array.from(f.a)
        }));
      }
    });
  }
  peak=max(peak,nearby);
}
for(const mode of ['hover','flight','bank','turn','leap','reopen']){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();
  p.acting=actor.pose;actor.set('soft');
  const motion=createTravelerMotion(p,opts.calm?{windScale:0}:undefined);
  const input={forward:mode==='hover'?0:1,sprint:mode!=='hover'&&mode!=='flight'};
  const toggles=(mode==='reopen'?[.35,.59,.79,1.4,2.12]:mode==='leap'?[.55]:[.05]).map(t=>round(t*fps));
  const stride=max(1,round(fps/(opts.all?20:5)));
  for(let tick=0;tick<round(fps*(opts.all?5.4:2.7));tick++){
    if(toggles.includes(tick))ctrl.fly();
    input.jump=mode==='leap'&&tick*dt>.28&&tick*dt<.41;
    if(mode==='bank')input.right=sin(tick*dt*6.48);
    if(mode==='turn')input.right=Math.sign(sin(tick*dt*3.24));
    ctrl.step(dt,input);
    actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
    motion.tick(dt);
    if(tick%stride&&!toggles.includes(tick)&&!toggles.includes(tick-1))continue;
    for(const detail of [true,false])inspect(p,(tick+1)*dt,detail,mode);
  }
}
assert(open>0&&unfolding>0&&folding>0&&peak>0,'Expected both moving wings and fully open flight');
console.log('Verified wing and hair in',poses,'poses at',fps,'Hz, including',unfolding,'opening,',open,'open and',folding,'folding.');
