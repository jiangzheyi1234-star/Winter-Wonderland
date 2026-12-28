'use strict';
// Offline capture. All files are confined to this folder and its cache.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{createHash}=require('node:crypto');
const src=path.resolve(process.argv[2]||path.join(__dirname,'../..'),'journey');
const dst=path.join(__dirname,'cache');
fs.mkdirSync(dst,{recursive:true});
const files=['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'];
const code=n=>path.join(src,n+'.js');
const digest=()=>Object.fromEntries([...files,'render'].map(n=>[n,createHash('sha256').update(fs.readFileSync(code(n))).digest('hex')]));
const version=digest();
global.window=global;
for(const n of files)require(code(n));
assert.equal(new Uint8Array(new Uint16Array([1]).buffer)[0],1);
const save=(name,a)=>fs.writeFileSync(path.join(dst,name),Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const fps=48,N=100,dt=1/(2*fps),press=13;
// The game carries two material coordinates in the channel differences.
// Preserve the original floats in palette.f32. The animated table holds
// the changing yarn colour, without the sub-byte UV offsets.
const knit={kind:17,scale:.375,offset:[0,0],corners:0,maxUVDrift:0};
const wool={kind:18,scale:.375,offset:[3,10],corners:0,maxUVDrift:0};
// Same unsigned byte texture as the WebGL renderer, before mip filtering.
const yarn=new Uint8Array(256*256);
let seed=127;
for(let i=0;i<yarn.length;i++)yarn[i]=(seed=Math.imul(seed,1664525)+1013904223)>>>24;
save('grain.u8',yarn);
const env={height:()=>0,blocked:()=>false,garden:{distance:()=>100}};
const ctrl=createTravelerControl(env),p=ctrl.p,actor=createSnowActing();
p.acting=actor.pose;
// Use the game's still-air setting to isolate the movement of the jump.
// An ambient gust during recovery would mask its slow recoil.
const motion=createTravelerMotion(p,{windScale:0});
const g=artist(),frames=[];
let t=0,sections,tipStart,tipEnd,base,live,control,passive,headFrame,hands;
const locks=snowLocks,paintFace=drawSnowFace;
// The outer fall over the right shoulder (j=-2). The underlayer has overlapping seeds, so
// also check the side, knot count, highlight and tessellation of the brush.
const strand={seed:10,guide:19,pinRow:4,tipRow:11,steps:3,facets:12};
const chosen=([rows,side,,,lit,seed,steps])=>side===1&&seed===strand.seed&&
  rows.length===strand.tipRow+1&&!!lit&&steps===strand.steps;
const capture=rows=>[rows[strand.pinRow].slice(0,3),rows.at(-1).slice(0,3)];
global.drawSnowFace=(h,...args)=>{headFrame=h;return paintFace(h,...args)};
const drawHand=global.drawSnowHand;
if(drawHand)global.drawSnowHand=(q,side,elbow,wrist,dir,glide,grip,fan)=>{
  const key=side<0?'right':'left';
  assert(!hands[key]);
  const cuff=wrist.map((x,i)=>x+.078*(x-elbow[i]));
  const point=local=>{const [x,y,z]=q.p(...local);return [x,y+p.y,z]};
  hands[key]={wrist:point(wrist),cuff:point(cuff),grip,fan};
  g.sink.section(key+'Hand');
  drawHand(q,side,elbow,wrist,dir,glide,grip,fan);
  g.sink.section(key+'HandEnd');
};
function wristRings(xyz){
  const rings={};
  for(const side of Object.keys(hands)){
    const start=sections[side+'Hand']*3,stop=sections[side+'HandEnd']*3;
    const key=i=>xyz[i*3]+','+xyz[i*3+1]+','+xyz[i*3+2];
    // Intersect the emitted hand and cuff, not the visual skin colour.
    // The last two sleeve rows are an 18-sided band with 36 triangles.
    const edge=new Map(),pairs=new Map();
    for(let j=start-36*3;j<start;j++)edge.set(key(j),j);
    for(let j=start;j<stop;j++){
      const k=edge.get(key(j));
      if(k!==undefined)pairs.set(k,j);
    }
    assert.equal(pairs.size,18,'Wrist ring '+side);
    rings[side]=[...pairs];
  }
  return rings;
}
global.snowLocks=opts=>{
  // Three simultaneous readings. An angular control keeps the moving coat,
  // while the passive control removes compression and geometric support.
  // Both preserve head pose and gravity. Remove the offline Cloth bend
  // from the control so measured lag includes this new impulse.
  const layers=opts.motion.layers.map(row=>new Float64Array(row.length));
  const fixed={...opts.motion,layers,guides:null,bakedHair:0};
  function reference(motion,head=opts.h){
    let pair;
    locks({...opts,h:head,motion,fringe(){},line(){},brush(...args){
      if(chosen(args)){assert(!pair);pair=capture(args[0]);}
    }});
    assert(pair);
    return pair;
  }
  control=reference(fixed);
  // Keep the same gravity basis. Removing compression alone still
  // leaves the forearm sweeping through the passive guide on landing.
  assert(opts.h.support?.arms?.length===2&&opts.h.support.pelvis);
  passive=reference({...fixed,compression:0},{...opts.h,support:null});
  locks({...opts,brush(...args){
    if(!chosen(args))return opts.brush(...args);
    assert(!live);live=capture(args[0]);
    g.sink.section('tipStart');
    opts.brush(...args);
    g.sink.section('tipEnd');
  }});
};
g.onSection((name,index)=>{
  if(name==='tipStart')tipStart=index;
  else if(name==='tipEnd')tipEnd=index;
  else sections[name]=index;
});
function simulate(jump){
  t+=dt;
  ctrl.step(dt,{jump});
  actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,portrait:false,viewer:0,
    near:false,flight:p.flying,spell:0,calm:false});
  motion.tick(dt);
}
const position=fs.openSync(path.join(dst,'points.f32'),'w');
const paint=fs.openSync(path.join(dst,'paint.u8'),'w');
const sample=(f)=>{
  sections={};hands={};tipStart=tipEnd=live=control=passive=headFrame=null;g.reset();
  const camera={},before=structuredClone(p.motion);
  // Sample in root space, preserving the original three millimetre offset.
  // The root's travel is keyed on a separate transform in Blender.
  const hero=g.local(0,.003,0,p.yaw);
  drawTraveler(hero,p.phase,p.grounded?p.move:p.flying?.15:.56,t,0,p.flying,0,{
    lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,acting:p.acting,motion:p.motion,
    camera,flight:p.flying,grounded:p.grounded,detail:true});
  assert.deepEqual(p.motion,before);
  const {data,surface}=g.build(),n=data.length/6;
  sections.end=n/3;
  if(!Number.isInteger(sections.cape))sections.cape=sections.scarf;
  const xyz=new Float32Array(n*3),color=new Uint8Array(n*3),kind=new Uint8Array(n);
  for(let i=0;i<n;i++){
    kind[i]=surface[i*4+3];
    for(let k=0;k<3;k++){
      const u=i*3+k,j=i*6+k;
      xyz[u]=data[j];color[u]=Math.round(data[j+3]);
    }
    const fabric=kind[i]===knit.kind?knit:kind[i]===wool.kind?wool:null;
    if(fabric){
      if(!baseUV)fabric.corners++;
      const j=i*6+3;
      for(let k=1;k<=2;k++){
        const bias=fabric.offset[k-1],t=(data[j+k]-data[j]-bias)/fabric.scale;
        assert(t>=-.0001&&t<=1.0001,'Invalid UV for fabric '+fabric.kind+' at '+f);
        if(baseUV){
          fabric.maxUVDrift=Math.max(fabric.maxUVDrift,Math.abs(t-(baseUV[j+k]-baseUV[j]-bias)/fabric.scale));
          assert(fabric.maxUVDrift<.0001,'Sliding UV for fabric '+fabric.kind+' at '+f);
        }
        assert(color[i*3]+bias<=255);
        color[i*3+k]=color[i*3]+bias;
      }
    }
  }
  assert(xyz.every(Number.isFinite));
  assert(tipStart>sections.hair&&tipEnd<sections.end&&camera.crown&&headFrame);
  assert.equal(tipEnd-tipStart,strand.tipRow*strand.steps*strand.facets*2);
  assert.deepEqual(live[0],control[0],'moving anchor');
  assert.deepEqual(live[0],passive[0],'moving passive anchor');
  // The brush contour is asymmetric except for the opposite pair 0, 9.
  // Their midpoint recovers the exact axis of either ring in world space.
  const ring=k=>Array.from({length:12},(_,i)=>(tipStart+(k*strand.steps-1)*24)*3+i*6+1);
  const corners=ring(strand.tipRow),pinCorners=ring(strand.pinRow);
  const midpoint=c=>[0,1,2].map(j=>(xyz[c[0]*3+j]+xyz[c[9]*3+j])*.5);
  const tip=midpoint(corners),pin=midpoint(pinCorners);
  assert(corners.every(i=>Math.hypot(...tip.map((v,k)=>v-xyz[i*3+k]))<.0002),'Wrong tip ring');
  for(const [i,point] of [pin,tip].entries()){
    const projected=headFrame.p(...live[i]);
    assert(Math.hypot(...point.map((x,j)=>x-projected[j]))<1e-6,'Wrong strand or ring');
  }
  // Measure before head inclination. The game attenuates the rotation
  // below the nape, so a rigid inverse of a world-space ray is not valid.
  const ray=pair=>pair[1].map((v,i)=>(v-pair[0][i])*headFrame.s);
  const local=ray(live),reference=ray(control),baseline=ray(passive)[2];
  const wrists=base?.wrists||wristRings(xyz);
  if(drawHand)assert.deepEqual(Object.keys(hands).sort(),['left','right']);
  for(const [side,pairs] of Object.entries(wrists)){
    const centre=[0,p.y,0];
    for(const [i,j] of pairs)for(let k=0;k<3;k++){
      assert(Math.abs(xyz[i*3+k]-xyz[j*3+k])<1.e-6,'Cuff gap '+side+' at '+f);
      centre[k]+=xyz[j*3+k]/pairs.length;
    }
    assert(Math.hypot(...centre.map((x,k)=>x-hands[side].cuff[k]))<1.e-6,'Wrist '+side+' at '+f);
  }
  if(!base){
    base={sections,kind,corners,pinCorners,wrists,scale:headFrame.s};
    save('kind.u8',kind);save('palette.f32',data);
  }else{
    assert.deepEqual(sections,base.sections,'topology changed at frame '+f);
    assert.deepEqual(corners,base.corners);
    assert.deepEqual(pinCorners,base.pinCorners);
    assert.equal(headFrame.s,base.scale);
    assert(Buffer.from(kind.buffer).equals(Buffer.from(base.kind.buffer)),'material layout changed at '+f);
    for(let i=0;i<n;i++)if(kind[i]===16){
      for(let k=0;k<3;k++)assert.equal(data[i*6+3+k],baseUV[i*6+3+k],'UV changed at '+f);
    }
  }
  if(!baseUV)baseUV=data.slice();
  // The soles are the lowest points of the body section.
  let sole=Infinity;
  for(let i=1;i<sections.cape*9;i+=3)sole=Math.min(sole,xyz[i]);
  const pnt=a=>[a[0],a[1]+p.y,a[2]];
  const head=pnt(camera.crown),end=pnt(tip);
  const jump=p.steps.jump;
  frames.push({f,t,sec:(f-1)/fps,root:p.y,sole:sole+p.y,compression:p.land,grounded:p.grounded,head,pin:pnt(pin),tip:end,
    local,reference,baseline,hands,back:local[2],lag:local[2]-reference[2],response:local[2]-baseline,
    bakedHair:p.motion.bakedHair,bakedScarf:p.motion.bakedScarf,
    airflow:{...p.motion.airflow},pressure:p.motion.compression,tipHeight:end[1]-head[1],
    vy:jump?.vy||0,age:jump?.age||0,tuck:jump?.tuck||0,
    load:jump?.load||0,swing:jump?.swing||0,wind:p.motion.wind,pose:{...p.acting}});
  fs.writeSync(position,Buffer.from(xyz.buffer));
  fs.writeSync(paint,Buffer.from(color.buffer));
};
const prerollSeconds=2;
let baseUV;
try{
  // Hold the dressed idle for two seconds at 96 Hz before taking frame 1.
  // Keep this phase explicit: even in still air a breath can shift the
  // first sub-millimetre extremum of the unloaded comparison strand.
  for(let i=0;i<prerollSeconds*fps*2;i++)simulate(false);
  assert(p.grounded&&Math.abs(t-prerollSeconds)<1e-10);
  for(let f=1;f<=N;f++){
    if(f>1)for(let i=0;i<2;i++)simulate(f>=press&&f<press+7);
    sample(f);
  }
}finally{fs.closeSync(position);fs.closeSync(paint)}
assert.deepEqual(digest(),version,'source changed during capture');
const peak=(key,lo=1,hi=N,sign=1)=>frames.slice(lo-1,hi).reduce((v,r)=>r[key]*sign>v[key]*sign?r:v).f;
const apex=peak('root'),contact=frames.find(r=>r.f>apex&&r.grounded).f;
const takeoff=frames.find(r=>r.f>=press&&r.sole>.025).f;
const load=peak('compression',press,takeoff),land=peak('compression',contact,contact+13);
// Only mark a turning point if the samples on BOTH sides reverse direction.
// In particular a search-window boundary is never a valid recoil by itself.
function turning(key,after,sign){
  const r=frames.find((r,i)=>r.f>after&&i>0&&i<N-1&&
    sign*(r[key]-frames[i-1][key])>0&&sign*(r[key]-frames[i+1][key])>0);
  assert(r,'No reversal of '+key+' after frame '+after);
  return r.f;
}
const rise=turning('back',apex,1),low=turning('back',land,-1),settle=turning('back',low,1);
// The joint rebound and the landing contact are distinct physical events.
// Check angular inertia against touch-down, combined deflection against
// the visible mesh, and shoulder lift against the measured load.
assert(rise>apex&&rise<low&&low>land&&settle>low+2);
function extrema(key){
  const rise=turning(key,apex,1),low=turning(key,land,-1);
  const settle=turning(key,low,1);
  assert(rise<low&&settle>low+2);
  return {rise,low,settle};
}
const inertial=extrema('lag'),response=extrema('response');
const pressure=peak('pressure',contact,land+6);
assert(Math.abs(inertial.rise-contact)<=2&&Math.abs(rise-land)<=2);
assert(Math.abs(pressure-land)<=2&&frames[pressure-1].pressure>.9);
assert(inertial.rise<=rise&&inertial.low<=low&&Math.abs(settle-inertial.settle)<=2);
for(const [key,frame] of Object.entries({rise,low,settle})){
  assert(Math.abs(response[key]-frame)<=2,'Ambient motion dominated '+key);
}
assert(frames[rise-1].back-frames[low-1].back>.015&&frames[settle-1].back-frames[low-1].back>.005);
const markers={press,load,takeoff,apex,rise,contact,land,low,settle,end:N};
assert(contact>apex&&apex>takeoff&&frames.at(-1).grounded&&frames[apex-1].root>1);
// Subdivide only at actual full-triangle boundaries supplied by the draw
// stream. A shoe or a trouser leg can change its tessellation between takes.
const s=base.sections;
const lower=['rightLeg','rightShorts','rightBoot','leftLeg','leftShorts','leftBoot','hips'];
if('rightShorts' in s||'leftShorts' in s){
  assert(lower.every((key,i)=>Number.isInteger(s[key])&&(!i||s[key]>s[lower[i-1]])),'Invalid leg/shorts/shoe order');
}
// The game's historical shoe boundary also contains the fabric covering
// the instep. Split the two at the first non-jersey triangle so that editing
// the bow or the sole never edits the tights in the wardrobe file.
for(const side of ['right','left']){
  const start=s[side+'Boot'],stop=side==='right'?s.leftLeg:s.hips;
  if(!Number.isInteger(start)||!Number.isInteger(stop))continue;
  let tr=start;
  while(tr<stop&&base.kind[tr*3]===knit.kind)tr++;
  assert(tr<stop,'No flat after the instep on the '+side);
  if(tr>start)s[side+'Instep']=start;
  s[side+'Flat']=tr;
  const shoe=base.kind.subarray(tr*3,stop*3);
  assert(shoe.includes(19)&&shoe.includes(20)&&!shoe.includes(17),'Missing leather or cap on '+side);
}
const sleeves=['neckEnd'];
if(drawHand){
  assert(s.neckEnd<s.rightHand&&s.rightHandEnd<s.leftHand&&s.leftHandEnd===s.cape);
  s.rightSleeve=s.neckEnd;s.leftSleeve=s.rightHandEnd;
  sleeves.splice(0,1,'rightSleeve','rightHand','leftSleeve','leftHand');
}
const bodyKeys=['rightLeg','rightShorts','rightInstep','rightFlat','leftLeg','leftShorts','leftInstep','leftFlat',
    'hips','top','neck',...sleeves]
  .filter(name=>Number.isInteger(s[name])&&s[name]>=s.coat&&s[name]<s.cape)
  .sort((a,b)=>s[a]-s[b]);
if(!bodyKeys.length||s[bodyKeys[0]]!==s.coat)bodyKeys.unshift('coat');
const body=bodyKeys.map((part,i)=>[part,bodyKeys[i+1]||'cape']).filter(([a,b])=>s[a]<s[b]);
assert.equal(body.reduce((total,[a,b])=>total+s[b]-s[a],0),s.cape-s.coat);
const timeline={fps,N,prerollSeconds,windScale:0,version,sections:s,body,knit,wool,wrists:base.wrists,corners:base.corners,pinCorners:base.pinCorners,
  strand:{...strand,scale:base.scale,axis:'local +Z / posterior, metres'},frames,markers,inertial,response,pressure};
fs.writeFileSync(path.join(dst,'take.json'),JSON.stringify(timeline));
console.log('Timeline',markers,base.sections);
for(const [name,i]of Object.entries(markers)){
  const r=frames[i-1];console.log(name,i,'root',r.root.toFixed(3),'sole',r.sole.toFixed(3),
    'back mm',(r.back*1000).toFixed(2),'lag mm',(r.lag*1000).toFixed(2));
}
async function atlas(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
  try{
    const page=await browser.newPage({offline:true,serviceWorkers:'block'});
    for(const n of ['rig','face','features'])await page.addScriptTag({path:code(n)});
    const {png,neutral,...layout}=await page.evaluate(poses=>{
      const order=[],tiles=[];
      for(const p of poses){
        const sheet=snowPortrait(p);
        if(sheet.serial>tiles.length){
          const draw=document.createElement('canvas');draw.width=draw.height=1024;
          draw.getContext('2d',{alpha:false}).drawImage(sheet,0,0);
          tiles.push(draw);
        }
        order.push(sheet.serial-1);
      }
      const tile=1024,cols=Math.ceil(Math.sqrt(tiles.length)),rows=Math.ceil(tiles.length/cols);
      const target=document.createElement('canvas');
      target.width=cols*tile;target.height=rows*tile;
      const ctx=target.getContext('2d',{alpha:false});
      for(let i=0;i<tiles.length;i++)ctx.drawImage(tiles[i],i%cols*tile,Math.floor(i/cols)*tile);
      return {cols,rows,tile,order,png:target.toDataURL('image/png').split(',')[1],
        neutral:tiles[order[0]].toDataURL('image/png').split(',')[1]};
    },frames.map(r=>r.pose));
    assert.equal(layout.order.length,N);assert(png.length>1024);
    fs.writeFileSync(path.join(dst,'faces.png'),Buffer.from(png,'base64'));
    fs.writeFileSync(path.join(dst,'standing.png'),Buffer.from(neutral,'base64'));
    fs.writeFileSync(path.join(dst,'atlas.json'),JSON.stringify(layout));
    assert.deepEqual(digest(),version,'source changed during painting');
    console.log('Face plates',Math.max(...layout.order)+1,'at native 1024 pixels, packed bytes',Math.round(png.length*.75));
  }finally{await browser.close()}
}
atlas().catch(err=>{console.error(err);process.exitCode=1});
