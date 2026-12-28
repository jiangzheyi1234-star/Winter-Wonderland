// This file is a template. Blender inserts its sampled action data below.
(() => {
  'use strict';
  const score=/* ACTIONS */null;
  const {fps,strike,end,samples,fields,takes}=score;
  const {max,min,floor,sqrt}=Math;
  const clamp=x=>max(0,min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const mix=(a,b,t)=>a+(b-a)*t;
  // Choose a continuous mixture at the instant of the press. Changing
  // speed in midair steers the landing without replacing the takeoff.
  function select(speed){
    const index=speed<1.64?0:1;
    const amount=ease(index?(speed-1.64)/2.88:speed/1.64);
    const push=mix(takes[index].push,takes[index+1].push,amount);
    const gravity=23.45;
    const loss=gravity*push/5;
    const launch=sqrt(2*gravity*1.32+loss*loss)-loss;
    return {index,amount,push,launch,gravity};
  }
  // Samples come from FCurve.evaluate. The controller owns collisions.
  // Retarget only the reaching leg of the timeline to time left to land.
  function sample(take,age,land,eta,descending){
    const {index,amount}=take;
    const frame=age*fps;
    const hold=frame<=25?frame:25+6*(1-Math.exp(-(frame-25)/6));
    const f=land>=0?strike+land*fps:descending?
      mix(hold,strike-eta*fps,ease((.345-eta)/.166)):frame;
    const cursor=max(0,min(end,f))*samples;
    const i=min(end*samples-1,floor(cursor)),fraction=cursor-i;
    const a=takes[index].values,b=takes[index+1].values;
    const pose={frame:f};
    for(let k=0;k<fields.length;k++){
      const l=a[k],r=b[k];
      pose[fields[k]]=mix(mix(l[i],l[i+1],fraction),mix(r[i],r[i+1],fraction),amount)*.0001;
    }
    return pose;
  }
  window.snowLeap={select,sample,modes:takes.map(t=>t.name),fps,strike,fields};
})();
