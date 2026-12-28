'use strict';
// Take a single settled balance portrait. The game directory is read-only.
// node studio/posed/sample.cjs . [seconds]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{chromium}=require('playwright');
const source=path.resolve(process.argv[2]||path.join(__dirname,'../..'),'journey');
const cache=path.join(__dirname,'cache');
fs.mkdirSync(cache,{recursive:true});
const code=name=>path.join(source,name+'.js');
const files=['drawing','skyway','footwork','leap','control','acting','rig','face','features','locks','motion','traveler',
  'trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'];
const digest=()=>Object.fromEntries([...files,'render'].map(name=>[name,
  createHash('sha256').update(fs.readFileSync(code(name))).digest('hex')]));
const version=digest();
global.window=global;
for(const name of files)require(code(name));
assert.equal(new Uint8Array(new Uint16Array([1]).buffer)[0],1);
// The stance is authored in character space. The lake bank is sampled in
// world space, with the same stage transform and height query as the game.
const valley=buildValley();
const {x:X,z:Z,yaw,footing}=snowOutfitStage(valley);
const cs=Math.cos(yaw),sn=Math.sin(yaw);
const stage={x:X,y:valley.height(X,Z),z:Z,yaw};
const terrain=(x,z)=>valley.height(X+x*cs-z*sn,Z+x*sn+z*cs)-stage.y;
assert([stage.x,stage.y,stage.z,yaw,footing.x,footing.z].every(Number.isFinite));
// A local zero datum removes world translation only. The pose solver
// receives the actual two bank gradients on camera.footing below.
const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
const p=ctrl.p,actor=createSnowActing();
p.x=p.y=p.z=0;p.yaw=yaw;p.acting=actor.pose;assert(actor.set('soft'));actor.reset();
const motion=createTravelerMotion(p),tick=Math.round(60*Number(process.argv[3]||.85));
// Look towards the same front camera as ?view=outfit&look=balance.
// Keep the actor's lake heading until after the shared wind simulation.
const cameraAngle=-3*Math.PI/180;
const lakeView={angle:cameraAngle,distance:3.185,eye:1.17,aim:.971,
  pan:-.06-.086*Math.cos(cameraAngle),lens:1.382};
const gaze={carry:true,portrait:true,viewer:-1.14*Math.sin(cameraAngle)};
assert(Number.isInteger(tick)&&tick>=1&&tick<=3600);
for(let i=0;i<tick;i++){
  ctrl.step(1/60,{});
  actor.tick(1/60,{...gaze,walk:p.move,run:p.steps.run,
    air:p.steps.air,jump:p.steps.jump,flight:p.flying});
  motion.tick(1/60);
}
assert(p.grounded&&p.y===0&&Math.abs(p.yaw-yaw)<1e-8);
gaze.lookX=p.acting.gazeX;
gaze.lookY=p.acting.gazeY;
const g=artist(),S={},camera={balance:1,footing};
g.onSection((name,i)=>S[name]=i);
const originalHand=global.drawSnowHand;
global.drawSnowHand=(...args)=>{
  const key=args[1]<0?'rightHand':'leftHand';
  g.sink.section(key);
  originalHand(...args); // Keep the carrying pose's additional grip angle.
  g.sink.section(key+'End');
};
// Blender receives local geometry: do not rotate the already local bank twice.
drawTraveler(g.local(0,.003,0,0),p.phase,p.move,tick/60,0,p.flying,0,{
  lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,acting:p.acting,motion:p.motion,
  camera,flight:p.flying,grounded:p.grounded,detail:true});
const {data,surface}=g.build(),n=data.length/6;
assert(camera.crown&&Number.isInteger(n/3));
S.end=n/3;
const xyz=new Float32Array(n*3),paint=new Uint8Array(n*3),kind=new Uint8Array(n);
const knit={scale:.375,offset:[0,0],corners:0},wool={scale:.375,offset:[3,10],corners:0};
for(let i=0;i<n;i++){
  const k=kind[i]=surface[4*i+3],cloth=k===17?knit:k===18?wool:null;
  for(let j=0;j<3;j++){
    const v=data[6*i+3+j];
    assert(Number.isFinite(v));
    xyz[3*i+j]=data[6*i+j];
    if(cloth&&j){
      const offset=cloth.offset[j-1],uv=(v-data[6*i+3]-offset)/cloth.scale;
      assert(uv>=-.0001&&uv<=1.0001);
      paint[3*i+j]=paint[3*i]+offset;
    }else paint[3*i+j]=Math.round(v);
  }
  if(cloth)cloth.corners++;
}
assert(xyz.every(Number.isFinite)&&knit.corners&&wool.corners);
for(const side of ['right','left']){
  let start=S[side+'Boot'];
  S[side+'Instep']=start;
  while(kind[3*start]===17)start++;
  S[side+'Flat']=start;
}
S.rightSleeve=S.neckEnd;S.leftSleeve=S.rightHandEnd;
// No hardcoded bag vertex count. Any number of gussets, handles, clasps or
// trims between the final palm and the coat collar belong to this object.
S.bag=S.leftHandEnd;
const keys=['rightLeg','rightShorts','rightInstep','rightFlat','leftLeg','leftShorts',
  'leftInstep','leftFlat','hips','top','neck','rightSleeve','rightHand','leftSleeve',
  'leftHand','bag','cape','scarf','tail','face','hair','end'];
const parts=keys.slice(0,-1).map((k,i)=>[k,keys[i+1]]);
assert.equal(S.rightLeg,0);
for(const [a,b] of parts)assert(S[a]<S[b],'Missing or empty section '+a+' before '+b);
const groups=Object.entries(S).filter(([key,pos])=>key!=='bag'&&key!=='leftHandEnd'&&pos>=S.bag&&pos<S.cape);
const wrists={};
const coord=i=>xyz[3*i]+','+xyz[3*i+1]+','+xyz[3*i+2];
// The 32-point sole comes before the leather upper. The 16-point heel
// follows the last leather triangle. Take the first two contact rings
// of each, independent of how many upper layers the cobbler adds.
// Retain the actual terrain query for every unique point of both shoes.
const shoes={};
for(const side of ['right','left']){
  const first=S[side+'Flat'],stop=side==='right'?S.leftLeg:S.hips;
  const all=new Map();
  for(let i=first*3;i<stop*3;i++)all.set(coord(i),i);
  const points=Array.from(all.values(),i=>[i,terrain(xyz[i*3],xyz[i*3+2])]);
  const unique=(lo,hi,n)=>{
    const ids=new Set();
    for(let i=lo*3;i<hi*3;i++)ids.add(all.get(coord(i)));
    assert.equal(ids.size,n,'Changed contact mesh '+side);
    return [...ids];
  };
  const shoe=kind.subarray(first*3,stop*3);
  assert(shoe.includes(19)&&shoe.includes(20)&&!shoe.includes(17),'Missing leather or cap on '+side);
  let block=stop;
  while(block>first&&kind[3*(block-1)]===kind[first*3])block--;
  assert(block>first&&kind[3*(block-1)]===19&&stop-block>=2*16&&(stop-block)%(2*16)===0,
    'Unexpected heel boundary on '+side);
  const toe=unique(first,first+2*32,64),heel=unique(block,block+2*16,32);
  const levels=new Map(points),gap=i=>xyz[3*i+1]-levels.get(i);
  const foot=Math.min(...toe.map(gap)),rear=Math.min(...heel.map(gap));
  assert(Math.min(...points.map(([i])=>gap(i)))>=0,'Shoe intersects lake bank');
  if(side==='left')assert(Math.max(Math.abs(foot-.0008),Math.abs(rear-.0008))<.00001,
    'Incorrect clearance at the planted sole');
  else assert(Math.min(foot,rear)>.2,'Right leg not raised');
  shoes[side]={toe,heel,points};
  console.log(side,'heel / toe gaps (mm)',(rear*1000).toFixed(4),(foot*1000).toFixed(4));
}
console.log('Lake bank',stage,footing);
for(const side of ['right','left']){
  const h=S[side+'Hand']*3,end=S[side+'HandEnd']*3;
  const cuff=new Map(),pairs=new Map();
  for(let i=3*S[side+'Sleeve'];i<h;i++)cuff.set(coord(i),i);
  for(let i=h;i<end;i++){const j=cuff.get(coord(i));if(j!==undefined)pairs.set(j,i)}
  assert.equal(pairs.size,18,side+' cuff');
  wrists[side]=[...pairs];
}
const grain=new Uint8Array(256*256);
let seed=127;
for(let i=0;i<grain.length;i++)grain[i]=(seed=Math.imul(seed,1664525)+1013904223)>>>24;
const save=(name,a)=>fs.writeFileSync(path.join(cache,name),Buffer.from(a.buffer,a.byteOffset,a.byteLength));
async function finish(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
  try{
    const page=await browser.newPage({offline:true,serviceWorkers:'block'});
    for(const name of ['rig','face','features'])await page.addScriptTag({path:code(name)});
    const png=await page.evaluate(pose=>snowPortrait(pose).toDataURL('image/png').split(',')[1],p.acting);
    assert(png.length>1024);
    assert.deepEqual(digest(),version,'Game source changed during capture. Run sample.cjs again.');
    fs.writeFileSync(path.join(cache,'standing.png'),Buffer.from(png,'base64'));
  }finally{await browser.close()}
  save('points.f32',xyz);save('paint.u8',paint);save('palette.f32',data);
  save('kind.u8',kind);save('grain.u8',grain);
  const take={version,seconds:tick/60,balance:1,detail:true,stage,footing,shoes,
    sections:S,parts,groups,knit,wool,wrists,gaze,lakeView,airflow:p.motion.airflow,pose:p.acting};
  fs.writeFileSync(path.join(cache,'take.json'),JSON.stringify(take));
  console.log('Balance pose',tick/60,'seconds',S.end,'triangles',parts.length,'meshes',S.cape-S.bag,'bag triangles');
}
finish().catch(e=>{console.error(e);process.exitCode=1});
