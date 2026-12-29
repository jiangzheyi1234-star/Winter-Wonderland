'use strict';
// Check the completed posed meshes, including turns in both directions.
// The knot must meet the collar. The free end must miss hair, cape and arms.
const assert=require('node:assert/strict');
const {intersects}=require('./intersections.cjs');
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler']){
  require('../journey/'+part+'.js');
}
const {min,max,floor,sin}=Math;
if(process.env.WINTER_COAT){
  snowWardrobe.wear({coat:process.env.WINTER_COAT,scarf:process.env.WINTER_SCARF});
  assert.equal(snowWardrobe.current().coat,process.env.WINTER_COAT);
}
const g=artist(),sections={};
g.onSection((name,start)=>sections[name]=start);
const cell=x=>floor(x/.054),index=(x,y,z)=>(x*128+y)*128+z;
function triangle(data,i){
  const a=data.subarray(i,i+3),b=data.subarray(i+6,i+9),c=data.subarray(i+12,i+15);
  return {a,b,c,last:-1,
    x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),
    z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
}
function scan(f,visit){
  for(let x=cell(f.x);x<=cell(f.X);x++)for(let y=cell(f.y);y<=cell(f.Y);y++){
    for(let z=cell(f.z);z<=cell(f.Z);z++)if(visit(index(x,y,z)))return true;
  }
  return false;
}
function check(p,acting,t,detail,when){
  g.reset();
  drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,{lean:p.lean,bank:p.bank,land:p.land,
    steps:p.steps,grounded:p.grounded,detail,acting,motion:p.motion,camera:p.camera});
  const deploy=p.motion?.deploy??(p.flying?1:0);
  if(deploy>0){const wing=g.local(0,0,0);wing.sink.section('glider');drawGlider(wing,t,deploy);}
  const {data}=g.build(),{coat,cape,scarf,tail,face,hair}=sections;
  assert(coat===0&&cape<scarf&&scarf<tail&&tail<face&&face<hair&&hair*18<data.length,'Invalid section order');
  const grid=new Map();
  let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity,front=Infinity,back=-Infinity;
  for(let i=tail*18;i<face*18;i+=18){
    const f=triangle(data,i);
    left=min(left,f.x);right=max(right,f.X);low=min(low,f.y);high=max(high,f.Y);front=min(front,f.z);back=max(back,f.Z);
    scan(f,key=>{
      const bin=grid.get(key);
      if(bin)bin.push(f);else grid.set(key,[f]);
    });
  }
  function touches(start,end){
    for(let i=start*18;i<end*18;i+=18){
      if(max(data[i],data[i+6],data[i+12])<left||min(data[i],data[i+6],data[i+12])>right
        ||max(data[i+1],data[i+7],data[i+13])<low||min(data[i+1],data[i+7],data[i+13])>high
        ||max(data[i+2],data[i+8],data[i+14])<front||min(data[i+2],data[i+8],data[i+14])>back)continue;
      const candidate=triangle(data,i);
      if(scan(candidate,key=>{
        const bin=grid.get(key);
        if(!bin)return false;
        for(const f of bin){
          if(f.last===i)continue;
          f.last=i;
          if(intersects(candidate,f))return true;
        }
        return false;
      }))return true;
    }
    return false;
  }
  assert(touches(scarf,tail),when+' detached knot');
  assert(!touches(coat,cape),when+' coat or sleeve collision');
  assert(!touches(cape,scarf),when+' cape collision');
  assert(!touches(hair,deploy>0?sections.glider:data.length/18),when+' hair collision');
  if(deploy>0)assert(!touches(sections.glider,data.length/18),when+' glider collision');
}
module.exports={check};
if(require.main!==module)return;
const all=process.argv.includes('--all');
let poses=0;
for(const detail of [true,false]){
  for(const mode of process.argv.includes('--glider')?['flight','bank']:['rest','portrait','carry','walk','run','turn','dart','veer','swerve','jump','leap','vault','flight','bank','stop','reverse']){
    const env={height:()=>0,blocked:()=>false,garden:{distance:()=>100}};
    const ctrl=createTravelerControl(env),actor=createSnowActing(),p=ctrl.p;
    const carry=mode==='carry';
    if(carry){
      p.camera={balance:1,footing:{x:-.10872,z:-.19177}};
      p.yaw=3.92;
    }
    actor.set('soft');p.acting=actor.pose;
    if(carry)actor.reset();
    const motion=createTravelerMotion(p,process.argv.includes('--calm')?{windScale:0}:undefined);
    const turning=['turn','dart','veer','swerve','vault','bank'].includes(mode);
    const input={forward:mode==='rest'||mode==='portrait'||mode==='jump'||carry?0:1,sprint:['run','dart','swerve','vault','leap','bank','stop','reverse'].includes(mode)};
    const samples=all?(turning?72:96):8;
    function inspect(t){
      check(p,actor.pose,t,detail,mode+' '+(detail?'close':'far')+' at '+t.toFixed(4)+'s');
      poses++;
    }
    let tick=0;
    for(let j=0;j<samples;j++){
      const t=carry?.85+j*24/samples:.35+j*7.45/samples;
      while(tick<Math.round(t*120)){
        if(turning)input.right=mode==='turn'||mode==='dart'?Math.sign(sin(tick*.027)):sin(tick*.054);
        if(tick>=240&&(mode==='stop'||mode==='reverse'))input.forward=mode==='stop'?0:-1;
        if((mode==='flight'||mode==='bank')&&tick===6)ctrl.fly();
        input.jump=['jump','leap','vault','flight','bank'].includes(mode)&&tick%151<24;
        ctrl.step(1/120,input);
        actor.tick(1/120,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying,portrait:mode==='portrait',carry,viewer:carry?0:.0934});
        motion.tick(1/120);
        tick++;
        // Include the frame immediately before deploying the glider
        // and the first frames over its newly extended arm.
        if(all&&(mode==='flight'||mode==='bank')&&[6,7,12,22].includes(tick))inspect(tick/120);
      }
      inspect(t);
    }
  }
}
console.log('Verified scarf attachment and clearance in',poses,'poses at both detail settings.');
