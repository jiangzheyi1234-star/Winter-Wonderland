// Export the *game* traveller, not a separate approximation. Run this script
// from the source checkout, then run avatar.py in Blender. No server needed.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=path.resolve(__dirname,'../build/avatar');
const source=name=>path.resolve(__dirname,'../../journey',name+'.js');
global.window=global;
for(const name of ['drawing','acting','rig','face','features','locks','footwork','traveler'])require(source(name));
assert.equal(new Uint8Array(new Uint16Array([1]).buffer)[0],1,'Little-endian host required');
fs.mkdirSync(out,{recursive:true});
function save(name,a){
  fs.writeFileSync(path.join(out,name),Buffer.from(a.buffer,a.byteOffset,a.byteLength));
}

// Head angle, lips, eyelids and eyebrow positions are sampled together.
// Freeze the portrait turn and breathing after evaluating each acting
// preset. A facial shape key must never rotate the coat or the collar.
// Rotate the planted stance as one piece, keeping belt and skirt together.
// A small counter-turn at the neck preserves the original gaze direction.
const bodyYaw=-.285;
const entries=[
  ['natural','自然','auto'],['soft','浅笑','soft'],['joy','欢喜','joy'],
  ['laugh','闭眼笑','joy'],['awe','惊叹','awe'],['shy','害羞','shy'],
  ['sad','低落','sad'],['focus','专注','focus'],['left','左侧闭眼','auto'],['right','右侧闭眼','auto']
];
const poses=entries.map(([id,label,mode])=>{
  const actor=createSnowActing();
  actor.set(mode);
  actor.reset();
  if(mode!=='auto')actor.tick(1.4,{portrait:true,calm:true,viewer:.24});
  // Natural is the resting state. Avoid the separate automatic close-up
  // vignette, which otherwise starts with "soft" as its first pose.
  const pose={...actor.pose};
  if(mode==='auto'){pose.gazeX=.18;pose.headYaw=-.036;}
  if(id==='laugh'){
    const live=createSnowActing();
    for(let j=0;j<522;j++)live.tick(1/120,{portrait:true,viewer:.24});
    Object.assign(pose,live.pose,{blinkL:1,blinkR:1});
  }
  if(id==='left')pose.blinkL=1;
  if(id==='right')pose.blinkR=1;
  pose.portrait=0;
  pose.breath=.5;
  pose.headYaw-=bodyYaw;
  pose.headRoll-=.067*bodyYaw;
  return {id,label,pose};
});
const winds=[{id:'gust',label:'拂风',time:2.42},{id:'lull',label:'回落',time:3.51}];
const time=1.42;
const person={x:0,y:0,z:0,yaw:0,phase:0,grounded:true};
const walk=footwork({height(){return 0;}},person);
walk.tick(1/120,0,0,0,0,false);
assert(person.steps.feet.every(f=>f.support&&Number.isFinite(f.x+f.y+f.z)));
function capture(pose,t){
  const g=artist(),camera={};
  drawTraveler(g.local(0,0,0,bodyYaw),person.phase,0,t,0,false,0,
    {detail:true,acting:pose,camera,grounded:true,steps:person.steps});
  const {data,surface}=g.build(),count=data.length/6;
  assert.equal(surface.length,count*4);
  assert.equal(count%3,0);
  const pos=new Float32Array(count*3),color=new Float32Array(pos.length);
  for(let a=0,b=0;a<data.length;a+=6,b+=3){
    for(let j=0;j<3;j++){pos[b+j]=data[a+j];color[b+j]=data[a+j+3];}
  }
  assert(pos.every(Number.isFinite)&&color.every(Number.isFinite));
  return {pos,color,surface,crown:camera.crown,count};
}
const base=capture(poses[0].pose,time);
// Use the garment functions exported by the game to identify the cape
// in its actual material stream. Colours and stitch counts can change.
function garments(){
  const {sleeve,cape}=require(source('traveler'));
  const g=artist(),body=g.mat('fabric');
  const arms=[-1,1].map(s=>sleeve(body,s,0,0,time,false,0,0));
  g.reset();
  cape(body,time,0,0,0,false,true,arms);
  const {data}=g.build(),n=data.length/6;
  search:for(let start=0;start+n<=base.count;start+=3){
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){
      if(base.color[(start+i)*3+j]!==data[6*i+3+j])continue search;
    }
    return {cape:start/3,scarf:(start+n)/3};
  }
  throw Error('Cape not found in the detailed traveller mesh');
}
const face=[];
for(let i=0;i<base.count;i+=3)if(base.surface[4*i+3]===16)face.push(i/3);
const sections={coat:0,...garments(),face:face[0],
  hair:face.at(-1)+1,end:base.count/3};
assert.equal(face.length,sections.hair-sections.face);
const cuts=Object.values(sections);
assert(cuts.every((n,j)=>Number.isInteger(n)&&(!j||n>cuts[j-1])));
save('paint.f32',base.color);save('material.i8',base.surface);
save('natural.f32',base.pos);
for(const sample of [...poses.slice(1),...winds]){
  const v=capture(sample.pose||poses[0].pose,sample.time||time);
  assert.equal(v.count,base.count,'Variable vertex count in '+sample.id);
  for(let i=3;i<v.surface.length;i+=4)assert.equal(v.surface[i],base.surface[i],'Material order in '+sample.id);
  const uv=a=>a.color.subarray(sections.face*9,sections.hair*9);
  assert(uv(v).every((x,i)=>x===base.color[sections.face*9+i]),'Moving face UV in '+sample.id);
  if(sample.pose){
    const body=v.pos.subarray(0,sections.face*9);
    assert(body.every((x,i)=>x===base.pos[i]),'Shoulders, scarf or feet moved in '+sample.id);
  }
  save(sample.id+'.f32',v.pos);
}
async function paint(){
  const useSystem=!!process.env.WINTER_CHROME||!fs.existsSync(chromium.executablePath());
  const browser=await chromium.launch({channel:useSystem?'chrome':undefined});
  try{
    const page=await browser.newPage({offline:true});
    for(const name of ['rig','face','features'])await page.addScriptTag({path:source(name)});
    for(const {id,pose} of poses){
      const png=await page.evaluate(p=>{
        const image=snowPortrait(p);
        if(image.width!==1024||image.height!==1024)throw Error('Invalid portrait size');
        return image.toDataURL('image/png').split(',')[1];
      },pose);
      fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(png,'base64'));
    }
  }finally{await browser.close()}
}
paint().then(()=>{
  fs.writeFileSync(path.join(out,'take.json'),JSON.stringify({poses,winds,sections,crown:base.crown,time,bodyYaw},null,2));
  console.log('Captured',poses.length,'expressions and',winds.length,'wind poses.',sections);
}).catch(error=>{console.error(error);process.exitCode=1;});
