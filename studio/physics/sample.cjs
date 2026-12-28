'use strict';
// node studio/physics/sample.cjs <output directory> [game root]
// Read the controller, feet, acting, head and collar used during play.
// Instrument render frames in memory. No game file is written or patched.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const output=path.resolve(process.argv[2]||path.join(__dirname,'../build/physics'));
const base=path.resolve(process.argv[3]||path.join(__dirname,'../..'));
fs.mkdirSync(output,{recursive:true});
global.window=global;
const file=name=>path.join(base,'journey',name+'.js');
for(const m of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion'])
  require(file(m));
function cut(src,needle,replacement){
  assert.equal(src.split(needle).length,2,'sampling landmark changed: '+needle);
  return src.replace(needle,replacement);
}
let src=fs.readFileSync(file('traveler'),'utf8');
src=cut(src,'const spine=[knot],','capture.knot=q.p(...knot); return; const spine=[knot],');
src=cut(src,"mesh.sink.section?.('face');",`
   capture.torso=q.p(0,1.292,0);
   capture.hip=pelvis.p(0,.99,0);
   capture.neck=q.p(0,1.508,0);
   capture.head=h.p(0,1.73,.005);
   capture.hair=h.p(...guide[4].slice(0,3));
   capture.hairScale=h.s;
   capture.shoulders=arms.map(a=>q.p(...a.shoulder));
   capture.collarYaw=q.yaw;
   return;`);
Function(src)();
// b13 is the broad centre lock at the back. Read the actual cut length
// from its undeformed polyline. The root is row index 4, counting from 0.
const brushes=[];
snowLocks({t:0,m:0,stride:0,detail:true,brush:points=>brushes.push(points),line(){},fringe(){}});
global.guide=brushes[13];
assert.equal(guide.length,12);
const vec=(a,b)=>a.map((v,k)=>v-b[k]),norm=v=>Math.hypot(...v);
const hairCut=guide.slice(5).reduce((n,p,i)=>n+norm(vec(p.slice(0,3),guide[i+4])),0);
const mesh=artist(),fps=60,dt=1/fps,start=54,event=198;
const data={fps,units:'m s rad',axes:['left','up','back'],start,event,clips:{}};
for(const id of ['stop','jump','flight']){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>99}});
  const p=ctrl.p,actor=createSnowActing();
  assert(actor.set('auto'));p.acting=actor.pose;
  const motion=createTravelerMotion(p,{windScale:0});
  const frames=[],n=event+(id==='stop'?180:138)+1;
  const z0=p.z;
  let y0=p.y,s0=0;
  for(let i=0;i<n;i++){
    const run=i>=start&&(id!=='stop'||i<event);
    if(id==='flight'&&i===event)assert(ctrl.fly());
    ctrl.step(dt,{forward:run?1:0,sprint:run&&!(id==='flight'&&i>=event),jump:id==='jump'&&i===event});
    actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
    motion.tick(dt);
    const f=global.capture={t:i*dt,root:[p.x,p.y,p.z-z0],speed:p.speed,vy:(p.y-y0)*fps,
      forwardAccel:(p.speed-s0)*fps,grounded:p.grounded,flying:p.flying,deploy:p.motion.deploy??Number(p.flying)};
    assert(Math.abs(p.yaw)<1e-9,'straight-line experiment needs zero yaw');
    s0=p.speed;y0=p.y;
    mesh.reset();
    drawTraveler(mesh.local(...f.root,p.yaw),p.phase,p.move,i*dt,0,p.flying,0,
      {...p,detail:false,motion:p.motion,acting:p.acting});
    assert(f.hair&&f.knot&&f.head);
    data.hairLength??=hairCut*f.hairScale;
    assert(Math.abs(hairCut*f.hairScale-data.hairLength)<1e-6);
    // The first 22 cm of the scarf cross the seam of the coat. Release
    // it clear of the sleeve; keep a constant bridge, never read back the
    // game's simulated tail or hair tips into the Blender driving data.
    const [x,y,z]=f.knot,a=f.collarYaw,L=.22,dx=.178,dy=-.072,dz=Math.sqrt(L*L-dx*dx-dy*dy);
    f.scarf=[x+dx*Math.cos(a)-dz*Math.sin(a),y+dy,z+dx*Math.sin(a)+dz*Math.cos(a)];
    data.scarfLength=.858-L;
    delete f.hairScale;delete f.collarYaw;
    frames.push(f);
  }
  // Use a short symmetric low-pass filter on the local pins to soften
  // abrupt changes during take-off. Root speed, impact and
  // the airborne trajectory remain unfiltered, without a time delay.
  const kernel=[1,3,5,6,5,3,1];
  for(const f of frames)f.rawPins=[f.hair,f.scarf];
  for(let i=0;i<frames.length;i++)for(const [k,id] of ['hair','scarf'].entries()){
    const f=frames[i];
    f[id]=f.root.map((v,j)=>v+kernel.reduce((s,w,a)=>{
      const g=frames[Math.min(frames.length-1,Math.max(0,i+a-3))];
      return s+w*(g.rawPins[k][j]-g.root[j]);
    },0)/24);
  }
  const airborne=frames.findIndex((f,i)=>i>=event&&!f.grounded),landing=frames.findIndex((f,i)=>i>airborne&&f.grounded);
  if(id==='jump')assert(airborne>=event&&landing>airborne,"air "+airborne+" land "+landing);
  if(id==='flight'){
    assert(frames.at(-1).speed>11.95&&frames.at(-1).flying);
    assert(frames[event].deploy>0&&frames[event].deploy<.02&&frames.at(-1).deploy===1);
  }
  if(id==='stop')assert(frames.at(-1).speed<.001);
  const liftoff=id==="jump"?frames.findIndex((f,i)=>i>=event&&f.vy>.01):null;
  data.clips[id]={event,start,liftoff,airborne:airborne<0?null:airborne,landing:id==='jump'?landing:null,frames};
  console.log(id,n,'frames',frames[event-1].speed.toFixed(3),'m/s before event,',frames.at(-1).speed.toFixed(3),'after');
}
assert(data.hairLength>.48&&data.hairLength<.85,'invalid hair length');
console.log('Free lengths in m',data.hairLength,data.scarfLength);
fs.writeFileSync(path.join(output,'tracks.json'),JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(8):v));
