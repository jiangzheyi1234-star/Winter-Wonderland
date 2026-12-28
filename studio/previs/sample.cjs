'use strict';
// Read the original player simulation from this project or an explicit source directory. Output is
// always local to this exporter, even when invoked from another directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
assert(fs.existsSync(path.join(root,'journey/traveler.js')), 'Usage: node studio/previs/sample.cjs [game directory]');
const file=m=>path.join(root,'journey',m+'.js');
const save=(id,data)=>fs.writeFileSync(path.join(__dirname,id+'.json'),JSON.stringify(data));
global.window=global;
for(const m of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion'])require(file(m));
const src=fs.readFileSync(file('traveler'),'utf8')
 .replace('const foot=g.local(X,lift,Z,angle);','poseMark.feet[s]={tilt,angle};const foot=g.local(X,lift,Z,angle);')
 .replace('return {shoulder,elbow,wrist,open:', 'return {shoulder,elbow,wrist,finger:wrist.map((p,i)=>p+.115*dir[i]/Math.hypot(...dir)),open:')
 .replace("mesh.sink.section?.('face');",`
    const o=poseMark;
    o.hips=pelvis.p(0,.998,0);
    o.waist=q.p(0,1.123,lean*.79);
    o.rib=q.p(0,1.277,lean*.49);
    o.shoulders=q.p(0,1.449,.006);
    o.neck=q.p(0,1.501,.006);
    o.head=h.p(0,1.618,.007);
    o.top=h.p(0,1.906,.007);
    o.gaze=h.p(0,1.714,-.123);
    for(let i=0;i<2;i++){
      const a=arms[i],l=knees[i],s=both[i];
      const v=o[s>0?'Left':'Right']={...o.feet[s],support:pose.steps.feet[i].support};
      for(const key of ['hip','knee','ankle']) v[key]=pelvis.p(...l[key]);
      for(const key of ['shoulder','elbow','wrist','finger'])v[key]=q.p(...a[key]);
    }
    // Use exactly the same wind, gait and head-space transform as hairdo.
    h.support={q,arms,pelvis};
    o.hair=captureLocks(t,wind,.72*lag+.224*turn,pose.motion,h);
    return;
 `);
assert(src.includes('poseMark.feet[s]')&&src.includes('o.hips=')&&src.includes('finger:wrist.map((p,i)=>p+.115*dir[i]/Math.hypot(...dir))'),'capture mismatch');
Function(src)();
// Bone roots stop at the pinned part of the guide. Child joints are
// sampled at authored bends instead of uniformly resampling screen space.
const chains={
  BangL:['f13',0,2,5],BangC:['f16',0,2,5],BangR:['f20',0,2,5],
  EarR:['b21',2,3,5,7],EarL:['b25',2,4,6,7],
  SailTop:['f65',0,3,6,11,13],SailMid:['f68',0,1,4,8,10],SailLow:['f69',0,1,4,7,9],
  InnerR:['b1',4,6,7,10],InnerC:['b4',4,5,7,10],InnerL:['b7',4,6,8,10],
  OuterR:['b9',4,5,7,9,11],OuterC:['b12',4,5,7,9,11],OuterL:['b17',4,5,7,8,11]
};
global.captureLocks=function(t,m,stride,motion,head){
  const curves={};let count=0;
  snowLocks({t,m,stride,motion,h:head,detail:true,brush:r=>curves['b'+count++]=r,
    fringe:(r,c,d,s,id)=>curves['f'+id]=r,line(){}});
  assert.equal(count,26);
  if(!head)return curves;
  // The guide rows are unscaled head-local controls. Sample the same
  // transform used by hairdo so the FBX rest lengths follow the avatar.
  assert(Number.isFinite(head.s)&&head.s>0,'missing head-space scale');
  bind.scale??=head.s;
  assert(Math.abs(bind.scale-head.s)<1e-8,'changing scale requires a new bind pose');
  const result={};
  for(const [name,[key,...indices]] of Object.entries(chains)){
    const rows=curves[key];
    assert.equal(indices.at(-1),rows.length-1,key);
    result[name]=indices.map(i=>head.p(rows[i][0],rows[i][1],rows[i][2]));
    assert(result[name].flat().every(Number.isFinite),key);
  }
  return result;
};
const bind={scale:null,pivot:[0,1.618,.007],chains,curves:captureLocks(0,0,0,null,null)};
console.log('Bind',Object.keys(chains).length,'hair guides,',
  Object.values(chains).reduce((n,a)=>n+a.length-2,0),'additional bones');
const g=artist(),samples=[];
for(const moving of [false,true]){
 const c=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>99}}),frames=[];
 const input=moving?{forward:1,sprint:true}:{};
 const actor=createSnowActing(),p=c.p,dt=1/60;
 assert(actor.set('auto'));p.acting=actor.pose;
 const motion=createTravelerMotion(p);
 const advance=jump=>{
   c.step(dt,{...input,jump});
   actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
   motion.tick(dt);
 };
 for(let i=0;i<60;i++)advance(false);
 const base=c.p.z;
 for(let f=1;f<=133;f++){
  advance(f===25);
  assert.equal(motion.pose,p.motion);
  const o=global.poseMark={frame:f,feet:{},floor:p.grounded,height:p.y,land:p.land,
    wind:p.motion.wind,gust:p.motion.airflow.gust,airflow:{...p.motion.airflow},pitch:p.acting.headPitch};
  g.reset();
  drawTraveler(g.local(p.x,p.y,p.z-base,p.yaw),p.phase,p.move,1+f*dt,0,p.flying,0,
    {...p,detail:true,acting:p.acting,motion:p.motion});
  delete o.feet;
  frames.push(o);samples.push(o.hair);
 }
 const name=moving?'Run':'Jump';
 save(name,frames);
 for(const range of [[25,32,1],[32,69,-1],[71,90,1]]){
   let a=frames.slice(range[0]-1,range[1]).sort((a,b)=>range[2]*(a.hips[1]-b.hips[1]))[0];
   console.log(name,a.frame,a.hips[1]);
 }
 console.log('first ground',frames.find(f=>f.frame>25&&f.floor).frame);
 assert(frames.every(f=>f.hair&&f.Left.finger&&f.Right.finger));
 assert(frames.some(f=>!f.floor)&&frames.at(-1).floor);
}
assert(bind.scale>0);
// A bone joins two non-adjacent knots. Its chord changes when the hair
// curves even though the cut length of every original link is conserved.
// Fit one rest chord per joint across both takes, preserving its direction,
// the pinned row and all short fringe lengths. The animated guides stay
// untouched. The FBX bones share this T pose and never key their scale.
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
for(const [name,[key,...knots]] of Object.entries(chains)){
  if(name.startsWith('Bang'))continue;
  const row=bind.curves[key];
  for(let j=1;j<knots.length;j++){
    const lo=knots[j-1],hi=knots[j],dir=delta(row[hi],row[lo]);
    let sum=0;
    for(const sample of samples)sum+=Math.hypot(...delta(sample[name][j],sample[name][j-1]));
    const factor=sum/(samples.length*bind.scale*Math.hypot(...dir))-1;
    assert(Number.isFinite(factor)&&Math.abs(factor)<.1,'inconsistent guide '+name);
    for(let i=lo+1;i<row.length;i++){
      const weight=Math.min(1,(i-lo)/(hi-lo));
      for(let k=0;k<3;k++)row[i][k]+=weight*dir[k]*factor;
    }
  }
}
save('Bind',bind);
console.log('Bind head-space scale',bind.scale);
