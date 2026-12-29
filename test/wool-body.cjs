// Exercise the clothing driver with the actual input and secondary-motion
// controller. The game draws twice over ice. Reading the field must be pure.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const n of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'])require('../journey/'+n+'.js');
const {hypot,abs,PI,max}=Math;
function exercise(fps){
  const c=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>99}});
  const p=c.p,m=createTravelerMotion(p,{windScale:0}),dt=1/fps;
  const b=p.motion.woolBody,s=p.motion.woolSleeves;
  assert.equal(b.displacement.length,24*14*3);
  assert.equal(s.left.length,6*8*3);assert.equal(s.right.length,6*8*3);
  const delta=(a,b)=>hypot(...a.map((v,i)=>v-b[i]));
  const record={fps,rest:0,walk:0,run:0,brake:0,jump:0,glide:0,recovery:0};
  let ticks=0,ref=0,jump=false,glide=false,rest=[],recovered=[];
  const drive=(name,time,cmd)=>{
    for(let i=0;i<Math.round(time*fps);i++){
      const input=typeof cmd==='function'?cmd(i):cmd;
      c.step(dt,input);m.tick(dt);ticks++;
      if(!p.grounded)jump=true;
      if(p.motion.deploy>.95)glide=true;
      assert(b.displacement.every(Number.isFinite)&&s.left.every(Number.isFinite)&&s.right.every(Number.isFinite));
      for(let j=0;j<8;j++){
        const a=j*.785398-1.4;
        const u=Array.from(b.sample(a,.814));
        assert(delta(u,b.sample(a-2*PI,.814))<1e-9);
        assert(delta(u,b.sample(a+2*PI,.814))<1e-9);
        assert.equal(hypot(...b.sample(a,1.463)),0);
        assert(abs(u[0])<=.022001&&abs(u[1])<=.010001&&abs(u[2])<=.022001);
        record[name]=max(record[name],hypot(...u)*1000);
        ref=max(ref,hypot(...s.reference(.766,a,j%2===0?1:-1))*1000);
      }
      if(i===0||i===Math.round(time*fps)-1){
        const saved=structuredClone(p.motion);
        for(const detail of [true,false]){
          const g=artist();
          drawTraveler(g.local(0,0,0),p.phase,p.move,ticks/fps,0,p.flying,0,{...p,detail});
          assert(g.build().data.every(Number.isFinite));
        }
        assert.deepEqual(p.motion,saved);
      }
    }
  };
  drive('rest',1.5,{});rest=Array.from(b.displacement);
  drive('walk',1.5,{forward:1});drive('run',1.5,{forward:1,sprint:true});
  drive('brake',1,{});drive('run',1,{forward:1,sprint:true});
  drive('jump',1.3,i=>({forward:1,sprint:true,jump:i===0}));
  drive('glide',1.2,i=>{if(i===0)p.flying=true;return {forward:1}});
  p.flying=false;
  drive('recovery',4,{});recovered=Array.from(b.displacement);
  const tailError=1000*max(...rest.map((x,i)=>abs(x-recovered[i])));
  assert(jump&&glide);assert(ref>.5);assert(record.run>record.rest+1);
  assert(record.jump>record.rest+1);assert(record.glide>record.rest+1);
  assert(tailError<1,'failed to settle '+tailError);
  m.reset();assert(b.displacement.every(x=>x===0));
  console.log(JSON.stringify({...record,tailError,ref,ticks}));
}
for(const fps of [30,60,120,144])exercise(fps);
