// Seconds, no wall clock or camera dependency. Each actor owns its gestures.
// Screen-space gaze is right/up positive (-1..1). L is the viewer's left.
// Angles are radians: positive yaw looks left, pitch up, roll counterclockwise.
window.createSnowActing=function createSnowActing(seed){
  'use strict';
  const {min,max,sin,exp,abs}=Math;
  if(seed===undefined)seed=0x53746f77;
  const unit=x=>min(1,max(0,Number(x)||0));
  const signed=x=>min(1,max(-1,Number(x)||0));
  const ease=x=>(x=unit(x),x*x*(3-2*x));
  const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c));

  // Smile lifts the lip corners, joy raises the cheeks and curves the lower
  // lids, surprise lifts the brows and upper lids. Open is lip separation.
  // Shy, sad and focus weight the corresponding drawn features independently
  // of blush (cheek colour). All weights are unipolar, including breath
  // (0 exhaled, 1 inhaled) and blink (0 open, 1 closed).
  const rest={smile:.22,joy:.045,surprise:0,shy:0,sad:0,focus:0,open:.018,blush:.12,
    gazeX:0,gazeY:0,headYaw:0,headPitch:0,headRoll:0};
  const moods={
    soft:{...rest,smile:.42,joy:.16,blush:.35,gazeY:-.018,headRoll:.089,headPitch:.037},
    joy:{...rest,smile:.98,joy:.94,open:.34,blush:.59,headPitch:.043,headRoll:.061},
    awe:{...rest,smile:.105,surprise:.94,open:.69,blush:.21,gazeX:.11,gazeY:.27,
      headYaw:-.035,headPitch:.088,headRoll:-.017},
    shy:{...rest,smile:.49,joy:.14,shy:.96,open:.042,blush:.89,
      gazeX:-.27,gazeY:-.24,headYaw:.077,headPitch:-.081,headRoll:.077},
    sad:{...rest,smile:0,sad:.95,open:.06,blush:.095,gazeX:.065,gazeY:-.24,
      headYaw:-.02,headPitch:-.075,headRoll:-.041},
    focus:{...rest,smile:.035,focus:.93,open:.014,blush:.098,gazeY:.06,headPitch:-.038}
  };
  const keys=Object.keys(rest);
  const pose={...rest,breath:.5,blinkL:0,blinkR:0,portrait:0},target={...rest},lead={...pose};
  let mode='auto',rng,clock,breathAngle,portraitAge,spell,joyAt;
  let nextLook,lookX,lookY,nextBlink,blinkAt,lag,hold;
  function random(){
    rng=(Math.imul(1664525,rng)+1013904223)>>>0;
    return rng/4294967296;
  }
  function schedule(){
    portraitAge=-1;spell=0;lookX=lookY=0;
    nextLook=clock+1.3+random()*.6;
    nextBlink=clock+2.12+random()*1.36;
    joyAt=clock+13+random()*9;
  }
  function reset(){
    rng=seed>>>0;clock=breathAngle=lag=hold=0;blinkAt=-10;
    schedule();
    Object.assign(pose,moods[mode]||rest,{breath:.5,blinkL:0,blinkR:0,portrait:0});
    Object.assign(lead,pose);
    return pose;
  }
  function set(name){
    if(typeof name!=='string'||(name!=='auto'&&!Object.prototype.hasOwnProperty.call(moods,name)))return false;
    if(mode!==name){mode=name;schedule();}
    return true;
  }
  function towards(mood,amount){
    if(amount<=0)return;
    for(const k of keys)target[k]+=(mood[k]-target[k])*amount;
  }
  // Two damped stages give the eyes a short saccade and the head a much
  // slower follow-through. They cannot overshoot even on an abrupt cut.
  function follow(k,goal,gain){
    lead[k]+=gain*(goal-lead[k]);
    pose[k]+=gain*(lead[k]-pose[k]);
  }
  function lid(t){
    return pulse(t,0,.061,.061+hold,.21+hold);
  }
  function blink(start,duration){
    blinkAt=start;hold=duration;lag=(random()<.5?-1:1)*(.004+.006*random());
  }
  function tick(dt,input={}){
    if(!(dt>0&&Number.isFinite(dt)))return pose;
    const auto=mode==='auto',calm=!!input.calm;
    const walk=unit(input.walk),run=unit(input.run),air=unit(input.air),flight=unit(input.flight);
    const near=unit(input.near),portrait=unit(input.portrait);
    const still=(1-max(walk*.83,run,air,flight)),close=portrait*still;
    const story=auto&&!calm&&close>.5;
    const x=input.lookX==null?null:signed(input.lookX),y=input.lookY==null?null:signed(input.lookY);
    // Subdivide offline seeks too. A 24, 30 or 60 fps take uses the same
    // gesture timings and the same seeded sequence of fixations and blinks.
    const n=Math.ceil(dt*120-1e-9)||1,h=dt/n;
    const eyes=1-exp(-h*(25+24*still)),expression=1-exp(-h*15),head=1-exp(-h*9);
    const cheeks=1-exp(-h*8),lids=1-exp(-h*(calm?28:155));
    for(let i=0;i<n;i++){
      clock+=h;
      if(story){
        if(portraitAge<0){portraitAge=0;joyAt=clock+15+random()*10;}
        portraitAge+=h;
      }else portraitAge=-1;
      const t=portraitAge,opening=t>=0&&t<9.8;
      if(clock>=nextLook){
        // Fix on a point, then return to the listener. No continuous
        // oscillation of the pupils, especially while walking.
        const settle=lookX!==0||lookY!==0;
        lookX=settle?0:(random()<.5?-1:1)*(.18+.25*random());
        lookY=settle?0:random()*.36-.14;
        nextLook=clock+(settle?1.5+random()*2.7:.48+random()*.69);
      }
      if(opening){
        // The first portrait is a little scene: notice a flake, look
        // back, smile with eyes closed, glance down, then meet the lens.
        if(t>=1.01&&t-h<1.01)blink(clock-t+1.01,.028);
        if(t>=4.14&&t-h<4.14)blink(clock-t+4.14,.327);
        if(t>=8.46&&t-h<8.46)blink(clock-t+8.46,.031);
        nextBlink=clock+1.2;
      }else if(clock>=nextBlink&&(!story||clock<joyAt)){
        blink(nextBlink,.017+.028*random());
        nextBlink+=2.38+3.37*random();
      }
      if(clock>joyAt+2.2)joyAt=clock+13+random()*14;
      const later=clock-joyAt;
      if(story&&!opening&&later>=.91&&later-h<.91){
        blink(clock-later+.91,.23);nextBlink=clock+2.1+random()*1.9;
      }
      const blinkAge=clock-blinkAt;
      pose.blinkL+=lids*((calm?0:lid(blinkAge+min(0,lag)))-pose.blinkL);
      pose.blinkR+=lids*((calm?0:lid(blinkAge-max(0,lag)))-pose.blinkR);

      const base=auto?rest:moods[mode];
      Object.assign(target,base);
      let dx=0,dy=0;
      if(!calm&&!opening){
        const amount=(auto?.39+.38*close:.19)*(.08+.92*still);
        dx=lookX*amount;dy=lookY*amount;
      }
      if(auto){
        towards(moods.soft,max(portrait,near)*still);
        if(opening){
          const wonder=pulse(t,1.19,1.84,2.11,2.94);
          towards(moods.awe,.57*wonder);
          towards(moods.joy,pulse(t,2.77,3.72,4.63,5.87));
          towards(moods.shy,.82*pulse(t,5.34,6.02,6.62,7.62));
          dx=.4*pulse(t,1.1,1.26,2.18,2.34)-.112*pulse(t,5.31,5.47,6.43,6.62);
          dy=.13*pulse(t,1.1,1.26,2.18,2.34);
          target.open*=1-.61*pulse(t,4,4.24,4.65,5.04);
          target.headPitch-=.045*pulse(t,3.89,4.21,4.63,5.14);
        }else if(story)towards(moods.joy,.87*pulse(later,0,.74,1.21,2.15));
        towards(moods.focus,max(.28*walk,run,.18*flight));
        towards(moods.awe,max(.27*air,.34*flight));
        // Keep a brief cast readable even when the input lasts one frame.
        spell=max(unit(input.spell),spell-h*1.24);
        towards(moods.awe,.86*ease(spell));
      }
      // Meet a nearby viewer briefly, then break contact as the camera
      // crosses a profile. Curiosity and a bashful glance still lead.
      const contact=close*signed(input.viewer)*(1-.91*target.shy-.78*target.surprise-.48*target.sad);
      dx+=contact*(1-.74*min(1,abs(dx)*2.5));
      if(x!==null)dx=x-target.gazeX;
      if(y!==null)dy=y-target.gazeY;
      target.gazeX+=dx;target.gazeY+=dy;
      target.headYaw-=.19*dx;target.headPitch+=.096*dy;
      if(!calm){
        breathAngle+=h*(1.58+.14*walk+.89*run+.13*sin(.71*clock));
        // A slightly shorter inhale, with the chin following very little.
        target.breath=.5+.5*sin(breathAngle+.16*sin(breathAngle));
        target.headPitch+=.009*(target.breath-.5);
        target.open+=(.012+.041*run)*target.breath;
      }else target.breath=.5;
      for(const k of keys){
        const gain=k==='gazeX'||k==='gazeY'?eyes:k.startsWith('head')?head:k==='blush'?cheeks:expression;
        follow(k,target[k],gain);
      }
      follow('breath',target.breath,expression);
      // A shoulder turn follows the eyes, easing away on the first step.
      follow('portrait',calm?0:close,calm?1:1-exp(-h*(close>.5?10:16)));
    }
    return pose;
  }
  reset();
  return {pose,set,tick,reset,get mode(){return mode;}};
};
