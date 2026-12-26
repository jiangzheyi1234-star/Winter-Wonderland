'use strict';
global.window=global;
global.winterMusic={chime(){}};
const assert=require('node:assert/strict');
require('../journey/skyway.js');
const {PI,sin,cos,min,max,hypot,abs,floor,atan2}=Math;
const count=104,rise=.24,run=58.52/count,roof=rise*count;
const curve=n=>3.65*sin(n*PI/count)**2*sin(2*n*PI/count-.5);
const stairs=Array.from({length:count},(_,i)=>({x:curve(i+.5),z:37-(i+.5)*run,yaw:atan2(curve(i+1)-curve(i),run),y:(i+1)*rise}));
function bootHeight(f,deck){
 const angle=f.A,roll=f.tilt,c=cos(roll),a=sin(roll);
 const sole=min(.002*c+.062*a,.009*c-.185*a,.024*c-.182*a);
 const advance=(roll>.091?-.182:roll<-.015?.062:-.153)*(1-c)-.116*a;
 let lowest=20;
 for(const [y,z] of [[.002,.062],[.002,.014],[.009,-.185],[.024,-.182],[.079,-.172],[.024,.07],[.079,.069]]){
   const v=advance+c*z-(y-.124)*a;
   const X=f.X-sin(angle)*v-deck.x,Z=f.Z+cos(angle)*v-deck.z;
   const back=Z*cos(deck.yaw)-X*sin(deck.yaw);
   if(back<-.349||back>.347)continue;
   const q=f.Y-deck.y+.014+y*c+z*a-sole+.0025;
   lowest=min(lowest,q);
 }
 return lowest;
}
function trial(hz,pauses=false){
 const dt=1/hz,p={x:0,z:37,y:0,grounded:true,speed:0,move:0,yaw:0,phase:0},rig={yaw:0,tilt:.25,distance:5.8};
 const skyway=createSkyway({},p,rig);
 assert.equal(skyway.treadPose(dt),null);
 skyway.toggle();
 let elapsed=0,prior=null,lastBody=0;
 for(const mode of ['steps','return']){
   let maxSlip=0,maxSpeed=0,clear=1,limit=0,maxBody=0,heel=0,stand=0,pauseClear=1;
   let events=[],paused=[],stepStart=elapsed,highest=null,contact=0,worst,fastest;
   while(skyway.mode===mode&&elapsed<120){
    skyway.step(dt,{});elapsed+=dt;
    const st=skyway.treadPose(dt),level=skyway.level;
    if(!st){
      assert.ok(level>count||!skyway.mode);prior=null;continue;
    }
    assert.equal(st.contacts.length,0);
    assert.ok(st.feet.some(f=>f.support),'no support at '+level);
    const pelvis=p.y+st.heave;
    if(prior)maxBody=max(maxBody,abs(pelvis-lastBody)*hz);
    lastBody=pelvis;
    for(const [j,f] of st.feet.entries()){
     assert.equal(f.s,j?1:-1);
     assert.ok([f.x,f.y,f.z,f.yaw,f.tilt,f.X,f.Y,f.Z].every(Number.isFinite));
     assert.ok(abs(f.x*cos(p.yaw)-f.z*sin(p.yaw)+p.x-f.X)<1e-6);
     if(f.support&&f.index>=0&&f.index<count){
       assert.ok(abs(f.Y-stairs[f.index].y)<1e-7);
       assert.ok(f.index%2===(f.s===-1?0:1)||pauses);
       if(highest!==f.index&&!(prior&&prior.feet[j].support)){
         events.push(f.index);highest=f.index;
       }
       contact++;
     }
     if(prior){
       const q=prior.feet[j],travel=hypot(f.X-q.X,f.Y-q.Y,f.Z-q.Z);
       if(f.support&&q.support)maxSlip=max(maxSlip,travel);
       if(travel*hz>maxSpeed){maxSpeed=travel*hz;fastest=[level,j,f.index,q.index];}
     }
     if(elapsed>=1.5)for(let k=max(0,floor(level)-2);k<min(count,floor(level)+3);k++){
       const clearance=bootHeight(f,stairs[k]);
       if(clearance<clear){clear=clearance;worst={level,k,j,foot:[f.X,f.Y,f.Z,f.tilt],support:f.support};}
     }
     const reach=hypot(f.x-f.s*.083-st.sway,f.z,.874+st.heave-f.y);
     if(f.support)limit=max(limit,reach);else heel=max(heel,reach);
    }
    prior=structuredClone(st);
    if(pauses&&skyway.auto&&paused.length<14&&
       (mode==='steps'?level>3.11+paused.length*5.193:level<100.96-paused.length*5.193)){
      skyway.toggle();paused.push(level);
      for(let a=0;a<hz*.62;a++){
        skyway.step(dt,{});elapsed+=dt;
        assert.equal(skyway.level,level);
        const hold=skyway.treadPose(dt);
        if(a>hz*.44)assert.ok(hold.feet.every(f=>f.support),'pause '+level);
        for(const [j,f] of hold.feet.entries()){
         const q=prior.feet[j],dist=hypot(f.X-q.X,f.Y-q.Y,f.Z-q.Z);
         if(dist*hz>maxSpeed){maxSpeed=dist*hz;fastest=[level,j,'hold'];}
         if(f.support&&q.support)maxSlip=max(maxSlip,dist);
         if(f.support)stand=max(stand,hypot(f.x-f.s*.083-hold.sway,f.z,.874+hold.heave-f.y));
         for(let k=max(0,floor(level)-2);k<min(count,floor(level)+3);k++)
           pauseClear=min(pauseClear,bootHeight(f,stairs[k]));
        }
        prior=structuredClone(hold);
      }
      lastBody=p.y+prior.heave;
      skyway.toggle();
    }
   }
   console.log(mode+' at '+hz+' Hz, '+paused.length+' pauses, '+events.length+' contacts, max stance drift '+maxSlip.toFixed(7)+' m.');
   assert.ok(clear>=0&&pauseClear>=0,'boot pierced a tread');
   assert.ok(maxSlip<.000001,'support drift');
   assert.equal(events.length,104);
   if(mode==='steps'){assert.equal(skyway.mode,'crown');assert.ok(abs(p.y-roof)<1e-6);skyway.toggle();}
   else{assert.equal(skyway.mode,'');assert.equal(p.y,0);}
 }
}
trial(60,false);trial(60,true);trial(30,false);
