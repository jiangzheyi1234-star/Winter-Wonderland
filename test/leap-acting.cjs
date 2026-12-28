'use strict';
// Rehearse each take in the controller, not just on the flat Blender guide.
const assert=require('node:assert/strict');
global.window=global;
for(const script of ['drawing','skyway','footwork','leap','control','acting']){
  require('../journey/'+script+'.js');
}
const {abs,max,min}=Math;
let takes=0,worst=0;
function rehearse(input,hz,slope){
  const dt=1/hz,actor=createSnowActing();
  const ctrl=createTravelerControl({height:(x,z)=>slope*(37-z),blocked:()=>false,garden:{distance:()=>99}});
  const frames=[];
  for(let i=-hz;i<1.42*hz;i++){
    const p=ctrl.step(dt,{...input,jump:i===0});
    const j=p.steps.jump;
    const pose=actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:j,flight:p.flying});
    if(i<0)continue;
    const prev=frames.at(-1);
    for(const k of ['gazeY','headPitch','headYaw','headRoll','blinkL','blinkR','open']){
      assert.ok(Number.isFinite(pose[k]),'invalid '+k);
    }
    if(prev)worst=max(worst,abs(pose.headPitch-prev.headPitch)*hz);
    frames.push({...pose,t:(i+1)*dt,land:j?.land});
  }
  const at=t=>frames.find(f=>f.t>=t-1e-6);
  const peak=(k,sign=1,to=Infinity)=>frames.filter(f=>f.t<=to).reduce((a,b)=>a[k]*sign>b[k]*sign?a:b);
  const floor=frames.find(f=>f.land>=0).t;
  const lift=peak('gazeY',1,.3),look=peak('gazeY',-1,floor);
  const dip=peak('headPitch',-1,floor+.2),lids=peak('blinkL',1,floor+.18);
  assert(lift.gazeY>.09&&lift.t<.2,'eyes must lead the lift');
  assert(look.gazeY<-.19&&floor-look.t>.10&&floor-look.t<.31,'lost sight of landing');
  assert(dip.headPitch<-.08&&dip.t>floor+.041&&dip.t<floor+.19,'no delayed nod');
  assert(lids.blinkL>.1&&lids.blinkL<.25&&abs(lids.t-floor)<.085,'brace without closing the eyes');
  assert(at(floor+.104).open>at(floor-.065).open+.025,'missing breath at compression');
  assert(abs(at(floor+.31).headPitch)<.052,'chin did not settle');
  takes++;
  return [lift.gazeY,look.gazeY,dip.headPitch,lids.blinkL];
}
for(const input of [{},{forward:1},{forward:1,sprint:true}]){
  for(const slope of [0,.1,-.1]){
    const reference=rehearse(input,120,slope);
    for(const rate of [24,30,48,60,90,144,240]){
      const peaks=rehearse(input,rate,slope);
      peaks.forEach((v,n)=>assert(abs(v-reference[n])<.022,'different acting at '+rate));
    }
  }
}
assert(worst<2.25,'abrupt neck movement '+worst);
// No extra jump gesture in directed portraits, accessibility mode or flight.
const jump={lead:1,land:-1,keys:{sight:-.8,chin:-.16,twist:.4,brace:.7,exhale:.7,frame:30}};
for(const state of [{portrait:true},{calm:true},{flight:true},{mode:'shy'}]){
  const a=createSnowActing(),b=createSnowActing();
  if(state.mode){a.set(state.mode);b.set(state.mode);}
  for(let i=0;i<72;i++)assert.deepEqual(a.tick(1/60,state),b.tick(1/60,{...state,jump}));
}
console.log('Verified gaze, neck, breath and lid timing in',takes,'takes. Peak pitch speed',worst.toFixed(3),'rad/s.');
