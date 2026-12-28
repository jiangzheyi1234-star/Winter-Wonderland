'use strict';
// Non-invasive test of the controller, acting, hair and actual posed triangle
// stream. Run node test/clearance.cjs --samples 80 --fps 60 --strict
// Add --compare for simultaneous no-controller meshes, --strict to assert
// zero contact. An optional --source path points at another project clone.
const assert=require('node:assert/strict');
const path=require('node:path');
const {parseArgs}=require('node:util');
const {values:o}=parseArgs({options:{
  source:{type:'string',default:path.resolve(__dirname,'..')},
  acting:{type:'string',default:'soft'},
  modes:{type:'string',default:'rest,portrait,walk,run,turn,dart,veer,swerve,jump,leap,turnJump,flight'},
  samples:{type:'string',default:'10'},fps:{type:'string',default:'120'},
  detail:{type:'string',default:'both'},strict:{type:'boolean'},compare:{type:'boolean'}
}});
const samples=Number(o.samples),fps=Number(o.fps),root=path.resolve(o.source);
assert.ok(Number.isInteger(samples)&&samples>0&&fps>=12&&fps<=480);
const {intersects}=require(path.join(root,'test/intersections.cjs'));
global.window=global;
for(const s of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'])
  require(path.join(root,'journey/'+s+'.js'));
const {min,max,abs,sin,floor}=Math;
const g=artist(),sections={};
g.onSection((name,start)=>sections[name]=start);
function triangle(data,i){
  const a=data.subarray(i,i+3),b=data.subarray(i+6,i+9),c=data.subarray(i+12,i+15);
  return {a,b,c,last:-1,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
}
function cells(f,visit){
  for(let x=floor(f.x*20);x<=floor(f.X*20);x++)for(let y=floor(f.y*20);y<=floor(f.Y*20);y++)
    for(let z=floor(f.z*20);z<=floor(f.Z*20);z++)if(visit((128*x+y)*128+z))return true;
  return false;
}
function collisions(data){
  const grid=new Map(),{coat,neck,neckEnd,cape,tail,face,hair}=sections;
  assert(coat===0&&cape<tail&&tail<face&&face<hair&&data.length>hair*18);
  function insert(f,region){
    f.region=region;
    cells(f,key=>{
      const bin=grid.get(key);
      if(bin)bin.push(f);else grid.set(key,[f]);
    });
  }
  // The neck is joined to the hairline. Identify it by its own triangle
  // range so off-axis turns cannot hide contact with the middle of the coat.
  const precise=neck>coat&&neckEnd>neck&&neckEnd<cape;
  for(let i=coat*18;i<cape*18;i+=18){
    if(max(data[i+1],data[i+7],data[i+13])<.965)continue;
    if(precise?i>=neck*18&&i<neckEnd*18:max(abs(data[i]),abs(data[i+6]),abs(data[i+12]))<.123)continue;
    insert(triangle(data,i),'sleeve');
  }
  for(let i=tail*18;i<face*18;i+=18)insert(triangle(data,i),'scarf');
  const hits={};
  for(let i=hair*18;i<data.length;i+=18){
    if(min(data[i+1],data[i+7],data[i+13])>1.78)continue;
    const candidate=triangle(data,i);
    cells(candidate,key=>{
      const bin=grid.get(key);
      if(!bin)return;
      for(const f of bin){
        if(f.last===i||hits[f.region])continue;
        f.last=i;
        if(intersects(candidate,f))hits[f.region]=[candidate.x,candidate.y,candidate.z].map(n=>+n.toFixed(4));
      }
    });
    if(hits.sleeve&&hits.scarf)break;
  }
  return hits;
}
function draw(p,t,detail,motion){
  g.reset();
  drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,{
    ...p,steps:p.steps,detail,acting:p.acting,motion
  });
  const {data}=g.build();
  return collisions(data);
}
const stats={fps,samples,acting:o.acting,poses:0,motion:{sleeve:0,scarf:0},baseline:{sleeve:0,scarf:0},
  newHits:{sleeve:0,scarf:0},examples:[]};
const dt=1/fps;
for(const mode of o.modes.split(',')){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();
  p.acting=actor.pose;assert(actor.set(o.acting));
  const motion=createTravelerMotion(p);
  assert.equal(p.motion,motion.pose);
  let tick=0;
  const input={forward:mode==='rest'||mode==='portrait'||mode==='jump'?0:1,
    sprint:['run','dart','swerve','leap','turnJump'].includes(mode)};
  for(let j=0;j<samples;j++){
    const t=.18+j*4.83/samples;
    while(tick<Math.round(t*fps)){
      const beat=tick*120/fps;
      if(['turn','dart','veer','swerve'].includes(mode))
        input.right=mode==='turn'||mode==='dart'?Math.sign(sin(beat*.027)):sin(beat*.054);
      if(mode==='turnJump')input.right=Math.sign(sin(beat*.037));
      if(mode==='flight'&&tick===Math.round(.05*fps))ctrl.fly();
      input.jump=['jump','leap','turnJump','flight'].includes(mode)&&beat%151<24;
      ctrl.step(dt,input);
      actor.tick(dt,{portrait:mode==='portrait',viewer:mode==='portrait'?.0934:0,
        walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
      motion.tick(dt);
      tick++;
    }
    const snapshot=structuredClone(p.motion);
    for(const detail of o.detail==='both'?[true,false]:[o.detail==='fine']){
      const live=draw(p,t,detail,p.motion),before=o.compare?draw(p,t,detail,null):{};
      for(const region of ['sleeve','scarf']){
        if(live[region])stats.motion[region]++;
        if(before[region])stats.baseline[region]++;
        if(o.compare&&live[region]&&!before[region])stats.newHits[region]++;
        if(live[region]&&stats.examples.filter(x=>x.region===region).length<8)
          stats.examples.push({region,mode,detail,t:+t.toFixed(4),point:live[region],original:!!before[region]});
      }
      stats.poses++;
    }
    assert.deepEqual(p.motion,snapshot,'draw pass advanced physics');
  }
}
if(!o.compare){delete stats.baseline;delete stats.newHits}
console.log(JSON.stringify(stats,null,2));
if(o.strict)assert.deepEqual(stats.motion,{sleeve:0,scarf:0});
