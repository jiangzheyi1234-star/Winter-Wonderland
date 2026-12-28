'use strict';
// Run with node test/jump.cjs. Sample the production controller, the boot
// contacts and the final posed mesh without a browser or a recorded clip.
const assert=require('node:assert/strict');
global.window=global;
for(const part of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','traveler']){
  require('../journey/'+part+'.js');
}
const {sleeve}=require('../journey/traveler.js');
const {min,max,abs,hypot,round,cos}=Math;
const control=(height=()=>0,blocked=()=>false)=>createTravelerControl({
  height,blocked,garden:{distance:()=>99}
});
const walk={forward:1},run={...walk,sprint:true};
const heights=[];
assert.deepEqual(snowLeap.modes,['Stand','Stride','Sprint']);
assert.equal(snowLeap.fields.length,27);
// Check the actual Blender tracks, including all subframes of each action.
// The root always follows the level and must begin and end at neutral.
for(const speed of [0,.82,1.64,3.08,4.52]){
  const take=snowLeap.select(speed);
  for(let i=0;i<=132;i++){
    const t=i/120,l=i<90?-1:t-.75;
    const pose=snowLeap.sample(take,t,l,0,false);
    assert.ok(snowLeap.fields.every(k=>Number.isFinite(pose[k])),'invalid pose sample');
    assert.ok(pose.frontElbow>.33&&pose.rearElbow>.33,'locked elbow');
    if(i===0||i===132){
      for(const key of ['drop','sit','shift','lean','hip','twist','blend','sight','chin','brace','exhale']){
        assert.ok(abs(pose[key])<1e-6,'unsettled '+key);
      }
    }
  }
}
// Compare the downstroke of the centre of mass, not the time of the
// lowest key in isolation. The rising collision body contributes too.
const peaks=[{},walk,run].map(input=>{
  const c=control(),hz=240;
  for(let i=0;i<hz;i++)c.step(1/hz,input);
  let load=0,time=0,minVelocity=0,last=0;
  for(let i=0;i<120;i++){
    const p=c.step(1/hz,{...input,jump:i===0}),height=p.y-p.land;
    const j=p.steps.jump;
    assert.ok(j.keys&&j.keys.tuck===j.tuck,'F-curve not driving the pose');
    if(-height>load){load=-height;time=(i+1)/hz}
    minVelocity=min(minVelocity,hz*(height-last));last=height;
  }
  assert.ok(minVelocity>-2.55,'impulsive downstroke');
  return {load,time};
});
assert.ok(peaks[0].time>=.07&&peaks[0].time>peaks[1].time&&peaks[1].time>peaks[2].time);
assert.ok(peaks[0].load>peaks[1].load&&peaks[1].load>peaks[2].load);
function takeoff(hz,input){
  const c=control(),dt=1/hz,label=hz+' Hz '+(input.sprint?'run':input.forward?'walk':'stand');
  for(let i=0;i<hz;i++)c.step(dt,input);
  let apex=0,landing=0,load=0,sink=0,spring=0,hang=0,reach=0,steps=0,old;
  for(let i=1;i<=round(1.35*hz);i++){
    const t=i*dt,p=c.step(dt,{...input,jump:true}),g=p.steps,j=g.jump;
    assert.ok(i>1||!p.grounded,label+' jump input delayed');
    assert.ok(p.y>=0&&Number.isFinite(p.y+p.land),label+' ground penetration');
    if(!p.grounded){
      assert.ok(!landing&&j&&j.land<0,label+' held jump retriggered');
      assert.ok(g.feet.every(f=>!f.support),label+' airborne support');
      load=max(load,p.land-p.y);
      apex=max(apex,p.y);
      const front=g.feet.find(f=>f.s===j.lead),back=g.feet.find(f=>f!==front);
      if(j.tuck>.94){
        hang++;
        assert.ok(front.y>back.y+.047&&front.z<back.z-.18,label+' missing knee lead');
      }
      if(j.vy<0&&j.catch>.98){
        reach++;
        assert.ok(g.feet.every(f=>abs(f.y)<.01),label+' boot still tucked at contact');
      }
      for(const [k,f] of g.feet.entries()){
        assert.ok([f.x,f.y,f.z,f.tilt,f.yaw,f.X,f.Z].every(Number.isFinite));
        assert.ok(p.y+f.y>=-1e-5,label+' boot below snow');
        if(old)assert.ok(hypot(f.x-old[k].x,f.y-old[k].y,f.z-old[k].z)<dt*10,label+' foot snapped');
      }
      old=g.feet.map(f=>({...f}));
    }else{
      if(!landing){
        landing=t;
        assert.ok(g.feet.some(f=>f.support),label+' landing missed both feet');
      }
      sink=max(sink,p.land);spring=min(spring,p.land);
      steps+=g.contacts.splice(0).length;
    }
  }
  assert.ok(load>.031&&apex>1.30&&apex<1.34,label+' takeoff or height');
  const take=snowLeap.select(input.sprint?4.52:input.forward?1.64:0);
  const contact=take.push+take.launch/take.gravity+Math.sqrt(2*1.32/take.gravity);
  assert.ok(landing>=contact-1e-6&&landing<contact+dt&&hang&&reach,label+' flight timing');
  assert.ok(sink>.09&&sink<.12&&spring<-.009,label+' missing weight absorption');
  assert.ok(abs(c.p.land)<.0001&&!c.p.steps.jump,label+' unfinished recovery');
  assert.ok(input.forward?steps>=2:c.p.steps.feet.every(f=>f.support),label+' failed to resume gait');
  heights.push(apex);
}
for(const hz of [24,30,60,90,120,144,240])for(const input of [{},walk,run])takeoff(hz,input);
assert.ok(max(...heights)-min(...heights)<.006,'launch energy depends on refresh rate');

// A fresh press in the last 140 ms is remembered. Earlier ones expire.
for(const [delay,expected] of [[.64,2],[.47,1]]){
  const c=control();
  let jumps=0,age=1;
  for(let i=0;i<240;i++){
    const p=c.step(1/120,{jump:i===0||i>=delay*120});
    const next=p.steps.jump?.age??1;
    if(next<age)jumps++;
    age=next;
  }
  assert.equal(jumps,expected,'jump buffer');
  assert.ok(c.p.grounded&&!c.p.steps.jump);
}
for(const wait of [4,14]){
  const c=control((x,z)=>z<36?-4:0);
  for(let i=0;i<150&&c.p.grounded;i++)c.step(1/120,walk);
  assert.ok(!c.p.grounded);
  for(let i=0;i<wait;i++)c.step(1/120,walk);
  const y=c.p.y,p=c.step(1/120,{...walk,jump:true});
  assert.equal(p.y>y,wait===4,'ledge grace window');
}
for(const grade of [-.13,.13]){
  const terrain=(x,z)=>grade*(37-z),c=control(terrain);
  for(let i=0;i<220;i++){
    const p=c.step(1/120,{...run,jump:i===45});
    assert.ok(p.y>=terrain(p.x,p.z),'passed through slope');
    for(const f of p.steps.feet)if(f.support){
      assert.ok(abs(p.y+f.y-terrain(f.X,f.Z))<1e-6,'planted foot lost terrain');
    }
  }
  assert.ok(c.p.grounded);
}
{
  const c=control(undefined,(x,z,r,y)=>y>.39);
  let peak=0;
  for(let i=0;i<90;i++)peak=max(peak,c.step(1/90,{jump:i===1}).y);
  assert.ok(peak>.38&&peak<=.39&&c.p.grounded,'ceiling collision');
}
{
  const c=control(undefined,(x,z,r,y)=>y>=.7&&y<1);
  c.p.y=1;
  for(let i=0;i<150;i++){
    const p=c.step(1/120,{jump:i===1});
    assert.ok(p.y>=1,'fell through raised roof');
    if(i===90)assert.ok(!p.grounded&&p.steps.jump.catch>.99,'missed roof during reach');
    if(p.grounded)assert.ok(p.steps.feet.every(f=>abs(f.y)<1e-6),'boots sank into roof');
  }
}
{
  const c=control();
  c.step(1/60,{jump:true});
  assert.ok(c.fly());
  for(let i=0;i<30;i++)assert.ok(!c.step(1/60,{jump:true}).steps.jump);
  assert.ok(c.p.y>2&&!c.fly());
  for(let i=0;i<90;i++)c.step(1/60);
  assert.ok(c.p.grounded&&c.home()&&!c.step(1/60).steps.jump);
}

// Check actual boot vertices and the wrist paths at several stages. The
// camera and the rest of the world have no bearing on either measurement.
const g=artist(),sections={};
g.onSection((name,start)=>sections[name]=start);
for(const input of [{},run])for(const repeat of [false,true]){
  const c=control(),path=[];
  for(let i=0;i<120;i++)c.step(1/120,input);
  for(let i=0;i<132;i++){
    const t=i/120,p=c.step(1/120,{...input,jump:i===1||repeat&&i===78});
    const {walk,run,air,phase,jump}=p.steps,m=walk*(1-air);
    g.reset();
    const wrists=[-1,1].map(side=>sleeve(g,side,cos(phase-.126)*m,m,t,false,0,run,jump).wrist);
    if(i)for(let k=0;k<2;k++){
      const w=wrists[k],old=path[i-1][k];
      assert.ok(hypot(...w.map((a,j)=>a-old[j]))<.083,'wrist snapped');
    }
    path.push(wrists);
    if(![1,5,10,26,42,57,73,87,88,94,98,112,129].includes(i))continue;
    g.reset();
    drawTraveler(g.local(0,p.y,0),p.phase,p.move,t,0,false,0,{...p,detail:false});
    const {data}=g.build();
    let sole=Infinity;
    for(let k=1;k<sections.cape*18;k+=6)sole=min(sole,data[k]);
    assert.ok(Number.isFinite(sole)&&sole>-.004,'boot mesh below the snow');
    if(!input.forward&&(i<=9||p.grounded))assert.ok(sole<.006,'stationary boot floats');
  }
  assert.ok(abs(path[22][0][2]-path[22][1][2])>.32,'no counter-swing');
  assert.ok(abs(path[81][0][0]-path[81][1][0])>.68,'no balancing reach');
}
console.log('Standing, walking and running jumps verified at 24–240 Hz, apex',
  min(...heights).toFixed(3)+'–'+max(...heights).toFixed(3)+' m.');
// Portable pages cached before the curve script shipped must still work.
{
  const tracks=global.snowLeap;
  try{
    delete global.snowLeap;
    const c=control();
    for(let i=0;i<90;i++){
      const p=c.step(1/60,{...run,jump:i===12});
      if(i===32)assert.ok(p.y>1.2&&!p.steps.jump.keys);
      if(i===18||i===32||i===57){
        g.reset();
        drawTraveler(g.local(0,p.y,0),p.phase,p.move,i/60,0,false,0,{...p,detail:false});
        assert.ok(g.build().data.every(Number.isFinite),'invalid legacy pose');
      }
    }
    assert.ok(c.p.grounded&&!c.p.steps.jump);
  }finally{global.snowLeap=tracks}
}
