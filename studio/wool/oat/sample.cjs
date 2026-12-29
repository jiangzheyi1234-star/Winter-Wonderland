'use strict';
// node sample.cjs <output folder> <unmodified 初霁 project> [--ash-control]
// Instrument the public draw functions in memory. No runtime code is rewritten.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const target=path.resolve(process.argv[2]),base=path.resolve(process.argv[3],'journey');
fs.mkdirSync(target,{recursive:true});
const modules=['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'];
const file=n=>path.join(base,n+'.js');
const digest=()=>Object.fromEntries(modules.map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(file(n))).digest('hex')]));
const version=digest();
global.window=global;
// Load motion.js in its browser mode, with no old wool-cache or runtime
// solvers in scope. Keep the real controller, poses and deployment timing.
for(const n of modules.slice(0,-2))require(file(n));
Function('window','module','require',fs.readFileSync(file('motion'),'utf8'))(global,undefined,undefined);
for(const key of ['createWoolBody','createWoolSleeves','snowWoolFields','snowOatFields'])assert.equal(global[key],undefined);
const coat=process.argv.includes('--ash-control')?'ash':'oat';
const zero=Object.freeze([0,0,0]);
// A null body would select a legacy swing approximation in wrapCoat.
const noResponse={sample:()=>zero};
const fps=60,dt=1/fps;
const spec=[['idle',0],['walk',72],['run',162],['brake',252],['restart',348],['jump',426],['glide',522]];
const count=630;
const samples=spec.map(([name,start],i)=>({name,start,event:start,end:spec[i+1]?.[1]??count}));
const body={cols:24,rows:[-.636,-.561,-.512,-.446,-.384,-.323,-.264,-.207,-.157,-.1,-.05,0,.058,.12,.19,.26,.32,.405,.485,.565,.64,.70,.75,.80,.875,.929,1]};
const sleeve={cols:12,rows:[-1.164,-1.066,-.985,-.86,-.744,-.618,-.529,-.435,-.36,-.244,-.11,-.029,.054,.168,.252,.346,.4,.488,.562,.635,.743,.766]};
const parts={body,right:sleeve,left:sleeve};
const vertices=Object.values(parts).reduce((n,p)=>n+p.rows.length*p.cols,0);
const frames=[],positions=new Float32Array(vertices*3*count);
let frame,cursor=0;
function surface(g,at,knees,cut,cloth){
 assert.equal(cut.id,coat);assert.equal(cloth,noResponse);
 frame.yaw.body=g.yaw;
 frame.legs=knees.map(({hip,knee})=>[g.p(...hip),g.p(...knee)]);
 frame.body=body.rows.map(v=>Array.from({length:body.cols},(_,i)=>g.p(...at(2*Math.PI*i/body.cols,v,v===1?-.004:0))));
}
function arm(q,s,shoulder,elbow,wrist){
 assert.equal(q.cut.id,coat);
 const id=s<0?'right':'left';
 frame.yaw[id]=q.yaw;
 frame.arms[id]=[shoulder,elbow,wrist].map(p=>q.p(...p));
 frame[id]=[];
}
function row(q,s,a,ring,N){
 if(!sleeve.rows.includes(a))return;
 // Equal angle sampling of the real 28-sided game sweep, with a periodic
 // cubic interpolation where a sample falls between its pattern vertices.
 frame[s<0?'right':'left'].push(Array.from({length:sleeve.cols},(_,i)=>{
  const u=i*N/sleeve.cols,j=Math.floor(u),t=u-j;
  const [a,b,c,d]=[-1,0,1,2].map(k=>ring[(j+k+N)%N]);
  return q.p(...b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))));
 }));
}
let code=fs.readFileSync(file('traveler'),'utf8');
function at(needle,add){
 assert.equal(code.split(needle).length,2,'Check 初霁 landmarks: '+needle);
 code=code.replace(needle,()=>add+needle);
}
// Capture the real, unprojected panels. Leave knee/body kinematics in
// place, but never stack fitWool or the previous cloth offsets onto Cloth.
at('const wool=material(g,\'melton\'),rows=', 'watch.surface(g,rawSurface,knees,cut,cloth);return;');
at('const net=s>0?fabric?.left:fabric?.right;', 'if(fabric)throw Error("nonzero sleeve drive"); watch.arm(q,s,shoulder,elbow,wrist);');
at('const join=a+.568+', 'if(i===N)watch.row(q,s,a,ring,N);');
at('const arms=both.map(s=>plan(q,s,false));','return;');
Function('watch',code)({surface,arm,row});
assert.equal(snowWardrobe.wear({coat,scarf:'none'}).coat,coat);
const cut=snowWardrobe.items.coat.find(item=>item.id===coat);
if(coat==='oat')assert(cut.cream&&cut.short===.055&&cut.room===.006);
const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>99}});
const p=ctrl.p,g=artist(),actor=createSnowActing();actor.set('auto');p.acting=actor.pose;
const motion=createTravelerMotion(p,{windScale:0}),z0=p.z;
g.sink.add=g.sink.flat=()=>{};
for(let n=0;n<count;n++){
 const sample=samples.find(s=>n>=s.start&&n<s.end),id=sample.name;
 const moving=!['idle','brake'].includes(id);
 if(n===522)assert(ctrl.fly());
 ctrl.step(dt,{forward:moving?1:0,sprint:moving&&id!=='walk'&&id!=='glide',jump:n===426});
 actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
 motion.tick(dt);
 assert(Math.abs(p.yaw)<1e-6);
 frame={yaw:{},root:[p.x,p.y,p.z-z0],speed:p.speed,phase:p.phase,beat:p.steps?.phase??p.phase,
  move:p.move,run:p.steps.run,grounded:p.grounded,flight:p.flying,deploy:p.motion.deploy||0,arms:{}};
 g.reset();
 assert(!p.motion.woolSleeves&&!p.motion.woolBody);
 drawTraveler(g.local(0,.003,0,p.yaw),p.phase,p.grounded?p.move:p.flying?.15:.56,(n+1)*dt,0,p.flying,0,
    {...p,detail:true,motion:{...p.motion,woolBody:noResponse}});
 assert(frame.yaw.left===frame.yaw.right&&Number.isFinite(frame.yaw.body));
 for(const [name,part] of Object.entries(parts)){
  assert.equal(frame[name]?.length,part.rows.length,name);
  for(const ring of frame[name]){
   assert.equal(ring.length,part.cols);
   for(const point of ring){
    assert(point.length===3&&point.every(Number.isFinite));positions.set(point,cursor);cursor+=3;
   }
  }
  delete frame[name];
 }
 frames.push(frame);
}
assert.equal(cursor,positions.length);assert.deepEqual(digest(),version);
assert(frames[154].speed>1.6&&frames[245].speed>4.5&&frames[340].speed<.001);
assert(frames[446].root[1]>.9&&frames[512].grounded&&frames.at(-1).speed>11.95);
const data={version,cut,fps,samples,count,vertices,parts,frames,axes:['left','up','back'],units:'m',
 input:{source:'初霁',runtimeWool:false,clothCache:false,fitWool:false,legacySwing:false}};
fs.writeFileSync(path.join(target,'target.f32'),Buffer.from(positions.buffer));
fs.writeFileSync(path.join(target,'target.json'),JSON.stringify(data,(_,x)=>typeof x==='number'?+x.toFixed(8):x));
for(const s of samples)console.log(s,frames[s.end-1].speed.toFixed(2),'m/s');
console.log('vertices per frame',vertices,'total frames',count);
