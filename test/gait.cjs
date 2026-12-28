'use strict';
// Run with node test/gait.cjs. Exercise the production controller and contact
// solver without a renderer. Open ground isolates locomotion from collision.
const assert = require('node:assert/strict');
global.window = global;
for (const script of ['skyway', 'footwork','leap','control']) require('../journey/' + script + '.js');

const { abs, atan2, cos, hypot, max, min, PI, round, sin } = Math;
const angle = a => atan2(sin(a), cos(a));
const dist = (a,b) => hypot(a.x-b.x, a.z-b.z);
const mean = a => a.reduce((x,y)=>x+y,0) / a.length;
const W = {forward:1}, D = {right:1}, A = {right:-1}, dash = {...A,sprint:true};
function exercise(hz, slope=0) {
  const env = {
    height:(x,z)=>slope*(37-z), blocked:()=>false,
    garden:{distance:(x,z)=>hypot(x-34,z+6)}
  };
  const ctrl = createTravelerControl(env), {p,rig} = ctrl;
  const dt = 1/hz;
  let previous, label, stationary = 0, minGap = Infinity;
  function check(condition, message) {
    assert.ok(condition, hz+' Hz '+label+' '+message);
  }
  function play(name, seconds, input={}) {
    const samples = [];
    for (let n=1; n<=round(hz*seconds); n++) {
      label = name+' frame '+n;
      const x=p.x, z=p.z;
      check(ctrl.step(dt,input)===p,'controller changed player reference');
      const cam=ctrl.camera(600), g=p.steps;
      check(g && g.feet.length===2,'absent foot solver');
      const {walk,run,heave,sway,air}=g;
      check([p.x,p.y,p.z,p.yaw,p.phase,p.lean,p.bank,p.land,p.speed,
             cam.x,cam.y,cam.z,cam.yaw,cam.pitch,cam.focal,heave,sway,air].every(Number.isFinite),'non-finite state');
      check(abs(p.speed-hypot(p.x-x,p.z-z)*hz)<1e-6,'velocity differs from actual travel');
      check(abs(cam.yaw-rig.yaw)<1e-6 && cam.focal>0,'camera drifted from orbit');
      check(walk>=0 && walk<=1 && run>=0 && run<=1 && air>=0 && air<=1,'invalid blend');
      check(abs(heave)<.14 && abs(sway)<.06 && abs(p.bank)<.12,'unnatural weight shift');
      if (previous) {
        check(abs(angle(p.yaw-previous.yaw))<13*dt,'facing snapped');
        check(abs(heave-previous.heave)<2.5*dt && abs(sway-previous.sway)<1.5*dt,'pelvis jumped');
        check(hypot(cam.x-previous.cam.x,cam.y-previous.cam.y,cam.z-previous.cam.z)<14*dt,'camera jumped');
      }
      const feet=g.feet.map(f=>({...f}));
      if (p.grounded) {
        check(abs(env.height(p.x,p.z)-p.y)<1e-7,'missed floor');
        const c=cos(p.yaw), s=sin(p.yaw);
        for (const [i,f] of feet.entries()) {
          const old=previous?.feet[i];
          check([f.X,f.Z,f.yaw,f.tilt,f.x,f.y,f.z].every(Number.isFinite),'invalid foot');
          check(hypot(f.x,f.z)<.98 && f.height>=-1e-6 && f.height<.45,'unreachable foot');
          check(hypot(p.x+c*f.x-s*f.z-f.X,p.z+s*f.x+c*f.z-f.Z)<1e-7,'foot transform mismatch');
          if (!f.support) continue;
          check(abs(p.y+f.y-env.height(f.X,f.Z))<1e-6,'supported sole left terrain');
          if (previous?.ground && old.support) {
            check(hypot(f.X-old.X,f.Z-old.Z)<1e-7,'support slid');
            stationary++;
          }
        }
        // Check both stance and swing. A fixed support can still have the
        // other foot pass through it during a rapid change of heading.
        const [a,b]=feet, separation=hypot(a.X-b.X,a.y-b.y,a.Z-b.Z);
        check(separation>.12,'boots crossed at '+separation.toFixed(3)+' m');
        minGap=min(minGap,separation);
      }
      const hits=g.contacts.splice(0);
      for (const hit of hits) {
        const f=feet.find(f=>f.s===hit.side);
        check(f?.support && hypot(hit.x-f.X,hit.z-f.Z)<1e-7,'contact event not at supporting foot');
      }
      previous={x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,phase:p.phase,ground:p.grounded,
                heave,sway,walk,run,air,feet,hits,cam};
      samples.push(previous);
    }
    return samples;
  }
  function steady(frames, running) {
    const a=frames.slice(hz), hits=a.flatMap(f=>f.hits);
    check(hits.length>=4,'too few steps');
    const lengths=hits.slice(1).map((v,i)=>{
      check(v.side!==hits[i].side,'successive landings on the same side');
      return dist(v,hits[i]);
    });
    check(lengths.every(x=>running ? x>1.05 && x<1.7 : x>.5 && x<.95),'step length');
    check(max(...lengths)-min(...lengths)<.045,'uneven left/right steps');
    check(a.every((f,i)=>!i || f.phase>a[i-1].phase),'phase stalled or restarted');
    check(a.every(f=>running ? f.speed>3.6 && f.speed<5.6 : f.speed>1.2 && f.speed<2.1),'ground speed');
    check(a.some(f=>f.sway>.005) && a.some(f=>f.sway<-.005),'no transfer of weight between feet');
    check(max(...a.map(f=>f.heave))-min(...a.map(f=>f.heave))>.018,'pelvis frozen');
    check(a.some(f=>f.feet.every(v=>!v.support))===running,'flight phase');
    if (!running) check(a.some(f=>f.feet.every(v=>v.support)),'no double support during walk');
    return mean(lengths);
  }
  function rest(samples) {
    const f=samples.at(-1);
    check(f.ground && f.feet.every(v=>v.support),'unfinished stop');
    check(f.speed<.002 && f.walk<.004 && f.run<.004,'continued movement after braking');
    check(abs(f.sway)+abs(f.heave)<.002,'pelvis did not settle');
    check(dist(f,samples.at(-round(hz*.25)))<.002,'creeping at rest');
  }

  rest(play('idle',.25));
  const walk=play('walk',3.4,W);
  check(walk[0].speed>0 && walk[0].speed<walk.at(-1).speed*.5,'no acceleration');
  const step=steady(walk,false);
  const right=play('turn right',1,D);
  check(abs(angle(p.yaw-PI/2))<.01 && p.x>1,'quarter turn');
  const reverse=play('reverse',1.2,A);
  check(abs(angle(p.yaw+PI/2))<.01 && p.x<right.at(-1).x-.7,'failed to reverse');
  let backward=0;
  for(const [i,f] of reverse.entries()){
    const last=reverse[i-1] || right.at(-1);
    backward+=max(0, -(f.x-last.x)*sin(f.yaw)+(f.z-last.z)*cos(f.yaw));
  }
  check(backward<.085,'backward travel during pivot');
  const run=play('sprint',3.4,dash);
  const stride=steady(run,true);
  const braking=play('brake',1.2);
  const coast=dist(run.at(-1),braking.at(-1));
  check(coast>.08 && coast<.48,'braking distance');
  rest(braking);

  play('restart',.8,W);
  const jumped=play('jump',1.5,{...W,jump:true});
  const clearances=jumped.map(f=>f.y-env.height(f.x,f.z));
  const apex=max(...clearances);
  check(apex>.95 && apex<1.65,'jump height');
  const landing=jumped.findIndex(f=>f.ground);
  check(landing>hz*.48 && landing<hz*.85,'landing timing');
  check(jumped.slice(landing).every(f=>f.ground),'held jump retriggered');
  check(jumped.slice(landing).some(f=>f.hits.length),'did not resume stepping');
  rest(play('land and stop',1.2));
  check(stationary>hz*6,'too few samples of steady contact');
  // Vary the frame of the reversal so that either foot can be bearing weight.
  if (!slope) for (const sprint of [false,true]) {
    for (const duration of [1,1.2,1.4,1.6,1.8,2]) {
      check(ctrl.home(),'failed to reset controller');
      previous=null;
      play('idle',.1);
      play('forward',1.2,{...W,sprint});
      play('turn',duration,{...D,sprint});
      play('reverse after '+duration+' s at '+(sprint?'run':'walk'),1.2,{...A,sprint});
      rest(play('emergency stop',.9));
    }
  }
  return {hz,slope,step,stride,coast,apex,minGap,stationary};
}

const samples=[60,90,120].map(hz=>exercise(hz));
for (const k of ['step','stride','coast','apex']) {
  const values=samples.map(s=>s[k]);
  assert.ok(max(...values)-min(...values)<.04,k+' depends on frame rate');
}
samples.push(exercise(60,.06));
for(const s of samples){
  console.log(s.hz+' Hz, '+round(s.slope*100)+'% grade: walk '+s.step.toFixed(3)+' m, sprint '+
    s.stride.toFixed(3)+' m, braking '+s.coast.toFixed(3)+' m, jump '+s.apex.toFixed(3)+
    ' m, '+s.stationary+' fixed contact samples, minimum boot separation '+s.minGap.toFixed(3)+' m.');
}

// Rapid re-presses must not reset the arm swing or drag a boot across the
// stationary leg in one display frame. Include a turn across the angle seam.
for (const hz of [60,90,120]) {
  const env={height:()=>0,blocked:()=>false,garden:{distance:()=>99}};
  const sequences=[
    [[W,1.36],[{},.11],[W,1],[{},.084],[W,.4],[{},.18],[W,.89],[{},.6]],
    [[W,1.3],[A,1],[D,1.2],[{forward:-1},.94],[W,2.8],[{},.84]],
    [[W,.9],[{forward:1,jump:true},.77],[W,.43],[{},.55]]
  ];
  for(const sequence of sequences){
    const c=createTravelerControl(env),p=c.p;
    const arms=v=>v.walk*(1-v.air)*cos(v.phase-.126);
    c.step(1/hz);
    let last=structuredClone(p.steps);
    for(const [input,time] of sequence){
      for(let i=0;i<round(time*hz);i++){
        c.step(1/hz,input);
        const v=p.steps;
        assert.ok(abs(arms(v)-arms(last))*hz<18,'arm jump on restart at '+hz);
        for(const [j,f] of v.feet.entries()){
          const o=last.feet[j];
          if(v.air>.05||last.air>.05)continue;
          assert.ok(abs(angle(f.A-o.A))*hz<35,'boot angle snapped at '+hz);
          assert.ok(hypot(f.X-o.X,f.Z-o.Z,f.height-o.height)*hz<10.2,'step discontinuity at '+hz);
        }
        last=structuredClone(v);
      }
    }
  }
}
console.log('Verified rapid restarts, turning through 180 degrees and resuming after jump.');
