// Export the *game* traveller, not a separate approximation. Run this script
// from the source checkout, then run avatar.py in Blender. No server needed.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=path.resolve(__dirname,'../build/avatar');
const sourceDir=process.env.WINTER_AVATAR_SOURCE||path.resolve(__dirname,'../../journey');
const source=name=>path.resolve(sourceDir,name+'.js');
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
// Work in the traveller's local frame. Her feet stay planted, and the
// shoulder turn, counter-tilt, scarf and free locks come from the lake take.
const bodyYaw=0,time=.85;
const lake={turn:3.855,orbit:-.082,tilt:-.047,distance:1.14,pivot:1.692,
  pan:-.091,pitch:.018,focal:.5/Math.tan(29*Math.PI/180)*1.74*1.405,lift:.003};
const viewer=-1.14*Math.sin(lake.orbit);
function perform(mode,seconds=time){
  const actor=createSnowActing();
  actor.set(mode);
  // Match the 60 Hz simulation steps of the offline web camera.
  const frames=Math.ceil(seconds/.25);
  const steps=frames*Math.ceil(seconds/frames*60-1e-7);
  for(let j=0;j<steps;j++)actor.tick(seconds/steps,{portrait:true,viewer});
  return {...actor.pose};
}
const shoulder=perform('soft');
const rest={...createSnowActing().pose,gazeX:shoulder.gazeX,headYaw:shoulder.headYaw,
  headRoll:shoulder.headRoll,headPitch:shoulder.headPitch};
const entries=[
  ['natural','自然','auto'],['soft','浅笑','soft'],['joy','欢喜','joy'],
  ['laugh','闭眼笑','joy'],['awe','惊叹','awe'],['shy','害羞','shy'],
  ['sad','低落','sad'],['focus','专注','focus'],['left','左侧闭眼','auto'],['right','右侧闭眼','auto']
];
const poses=entries.map(([id,label,mode])=>{
  const pose=mode==='auto'?{...rest}:perform(mode);
  if(id==='laugh')Object.assign(pose,perform('auto',4.35),{blinkL:1,blinkR:1});
  if(id==='left')pose.blinkL=1;
  if(id==='right')pose.blinkR=1;
  pose.portrait=shoulder.portrait;
  pose.breath=shoulder.breath;
  return {id,label,pose};
});
// In the gust the scarf lifts with the longer locks. In the lull both
// tips move inwards and the scarf hangs farther below the shoulder.
const winds=[{id:'gust',label:'拂风',time:9.8},{id:'lull',label:'回落',time:11.55}];
const person={x:0,y:0,z:0,yaw:0,phase:0,grounded:true};
const walk=footwork({height(){return 0;}},person);
walk.tick(1/120,0,0,0,0,false);
assert(person.steps.feet.every(f=>f.support&&Number.isFinite(f.x+f.y+f.z)));
function capture(pose,t){
  const g=artist(),camera={},sections={};
  g.onSection((name,start)=>{if(name!=='tail')sections[name]=start;});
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
  sections.end=count/3;
  return {pos,color,surface,crown:camera.crown,count,sections};
}
const base=capture(poses[0].pose,time);
// The tail and collar share one editable object and one wind control.
const {sections}=base;
for(let t=0;t<sections.end;t++){
  assert.equal(base.surface[12*t+3]===16,t>=sections.face&&t<sections.hair,'Unexpected face material');
}
const cuts=Object.values(sections);
assert(cuts.every((n,j)=>Number.isInteger(n)&&(!j||n>cuts[j-1])));
save('paint.f32',base.color);save('material.i8',base.surface);
save('natural.f32',base.pos);
for(const sample of [...poses.slice(1),...winds]){
  const v=capture(sample.pose||poses[0].pose,sample.time||time);
  assert.deepEqual(v.sections,sections,'Variable topology in '+sample.id);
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
  fs.writeFileSync(path.join(out,'take.json'),JSON.stringify({poses,winds,sections,crown:base.crown,time,bodyYaw,lake},null,2));
  console.log('Captured',poses.length,'expressions and',winds.length,'wind poses.',sections);
}).catch(error=>{console.error(error);process.exitCode=1;});
