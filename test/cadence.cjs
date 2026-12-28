// Count opportunities to draw on synthetic displays, not hardware throughput.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window=global;
for(const name of ['drawing','acting','skyway','footwork','leap','control','locks','motion']){
  require('../journey/'+name+'.js');
}
const source=fs.readFileSync(require.resolve('../journey/game.js'),'utf8');
const gate=source.slice(source.indexOf('  let lastMotion='),source.indexOf("  for(const event of ['pointermove'"));
assert.ok(gate.includes('function tick(ms)')&&gate.includes('requestAnimationFrame(tick)'),'Update the frame probe');
// Exercise the real tick() closure. Use draw calls to record timestamps
// and drive the controller and hair through the same elapsed intervals.
const clock=Function('p','view','calm','document','panel','step','draw','resize',`
  "use strict";
  const max=Math.max,quality='auto',requestAnimationFrame=()=>{};
  let lastFrame=0,gameTime=0,now=0,slowFrames=0,reduced=false,example=-1,jumpPulse=false;
  function advance(){gameTime+=step(now)}
  ${gate}
  return (ms,jump=false,demo=-1)=>{now=ms;jumpPulse=jump;example=demo;tick(ms)};
`);
function sample(hz,{gpu=true,calm=false,walk=true,jump=false,demo=-1,slow=false}={}){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}}),p=ctrl.p;
  const motion=createTravelerMotion(p),actor=createSnowActing();
  p.acting=actor.pose;
  let stamp=0,advance=0,peak=0,air=false,touch=0,hit=jump,reduced=0;
  const offsets=[],records=[],panel={open:false},doc={hidden:false};
  function advanceClock(ms){
    const elapsed=(ms-stamp)*(slow?.0005:.001);
    stamp=ms;
    const n=Math.max(1,Math.ceil(elapsed*60-1e-7)),dt=elapsed/n;
    for(let i=0;i<n;i++){
      ctrl.step(dt,{forward:walk?1:0,sprint:walk,jump:hit});hit=false;
      advance+=dt;
      actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,portrait:false,viewer:0,calm});
      if(!calm)motion.tick(dt);
      if(air&&p.grounded&&!touch)touch=advance;
      air=!p.grounded;peak=Math.max(peak,p.y);
    }
    return elapsed;
  }
  const tick=clock(p,{gpu},calm,doc,panel,advanceClock,ms=>{
    offsets.push(ms);
    if(!calm)records.push(p.motion.guides[20][20]);
  },()=>reduced++);
  if(walk)for(let i=0;i<60;i++)ctrl.step(1/60,{forward:1,sprint:true});
  motion.reset();
  for(let i=1;i<=hz*2;i++)tick(Math.round(i*10000/hz)/10,hit,demo);
  const times=offsets.filter(t=>t>1000);
  const intervals=times.slice(1).map((t,i)=>t-times[i]);
  assert(records.every(Number.isFinite));
  assert.equal(reduced,0);
  assert(Math.abs(advance-(slow?1:2))<.041,'simulation time drift');
  if(jump){
    assert(peak>1.311&&peak<=1.321,'wrong apex at '+hz+' '+peak);
    assert(touch>.70&&touch<.83,'wrong landing at '+hz+' '+touch);
    assert(p.grounded,'still airborne after jump');
    assert(Math.max(...records)-Math.min(...records)>.20,'frozen hair at '+hz);
  }
  const draws=offsets.length;
  doc.hidden=true;tick(2200,true);doc.hidden=false;panel.open=true;tick(2400,true);
  assert.equal(draws,offsets.length,'rendered a hidden or paused scene');
  return {count:times.length,spread:Math.max(...intervals)-Math.min(...intervals),touch,peak};
}
for(const [hz,target] of [[30,30],[60,60],[75,75],[90,90],[100,100],[120,60],[144,72],[165,82.5],[180,90],[240,80],[360,90]]){
  const result=sample(hz,{jump:true});
  assert(Math.abs(result.count-target)<=.51,'missed an update at '+hz+' Hz, got '+result.count);
  assert(result.spread<.15,'irregular display intervals at '+hz+' Hz');
  const slow=sample(hz,{jump:true,walk:false,slow:true});
  assert(Math.abs(slow.count-target)<=.51,'lost hair follow-through at '+hz);
  console.log(hz+' Hz, '+result.count+' draw opportunities, normal/half-speed landing '+
    result.touch.toFixed(3)+'/'+slow.touch.toFixed(3)+' s of game time');
}
assert.equal(sample(90,{walk:false}).count,45);
assert.equal(sample(90,{walk:false,demo:1}).count,90);
assert.equal(sample(90,{calm:true}).count,45);
assert.equal(sample(90,{gpu:false}).count,30);
console.log('Verified high refresh, normal and half speed, rest, reduced motion, software and pause.');
