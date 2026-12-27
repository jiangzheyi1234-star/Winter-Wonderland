'use strict';
// Check the completed posed meshes, including turns in both directions.
// The knot must meet the collar. The free end must miss hair, cape and arms.
const assert=require('node:assert/strict');
const {intersects}=require('./intersections.cjs');
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','control','rig','face','features','locks','traveler']){
  require('../journey/'+part+'.js');
}
const {min,max,floor,sin}=Math;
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
  drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,false,0,{lean:p.lean,bank:p.bank,land:p.land,
    steps:p.steps,grounded:p.grounded,detail,acting});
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
  assert(!touches(hair,data.length/18),when+' hair collision');
}
const all=process.argv.includes('--all');
let poses=0;
for(const detail of [true,false]){
  for(const mode of ['rest','portrait','walk','run','turn','dart','veer','swerve']){
    const env={height:()=>0,blocked:()=>false,garden:{distance:()=>100}};
    const ctrl=createTravelerControl(env),actor=createSnowActing(),p=ctrl.p;
    actor.set('soft');
    const turning=['turn','dart','veer','swerve'].includes(mode);
    const input={forward:mode==='rest'||mode==='portrait'?0:1,sprint:['run','dart','swerve'].includes(mode)};
    const samples=all?(turning?72:96):8;
    let tick=0;
    for(let j=0;j<samples;j++){
      const t=.35+j*7.45/samples;
      while(tick<Math.round(t*120)){
        if(turning)input.right=mode==='turn'||mode==='dart'?Math.sign(sin(tick*.027)):sin(tick*.054);
        ctrl.step(1/120,input);
        actor.tick(1/120,{walk:p.steps.walk,run:p.steps.run,portrait:mode==='portrait',viewer:.0934});
        tick++;
      }
      check(p,actor.pose,t,detail,mode+' '+(detail?'close':'far')+' at '+t.toFixed(4)+'s');
      poses++;
    }
  }
}
console.log('Verified scarf attachment and clearance in',poses,'poses at both detail settings.');
