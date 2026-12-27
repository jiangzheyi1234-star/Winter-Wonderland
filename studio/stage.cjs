// Serialize the *actual* runtime geometry in a compact, temporary vertex stream.
// No renderer or DOM required. A metre is shared by the game and Blender.
'use strict';
const fs=require('node:fs'),path=require('node:path');
global.window=global;
global.alpineDome=true;
for(const part of ['drawing','trees','town','citadel','isles','starfir','festival','snow','icegarden','valley','spirits',
  'acting','rig','face','features','locks','traveler','snowpath','royalfriends','crown','treads','skyway','footwork','control',
  'trails','moonwings','lanterns','sleigh','field'])require('../journey/'+part+'.js');
const {direct,atlas,samplePose,fps,hz,length}=require('./performance.cjs'),performanceTake=direct();
global.drawBlenderShore=()=>{}; // native editable objects are already in shore.blend
const out=path.join(__dirname,'build');
fs.mkdirSync(out,{recursive:true});
const env=buildValley(),src=env.garden;
global.winterMusic={chime(){}};
global.localStorage={getItem(){return JSON.stringify({x:src.x,z:src.z,yaw:src.yaw})},setItem(){}};
const ctrl=createTravelerControl(env),p=ctrl.p,field=createField(env,ctrl,()=>{}),b=field.buddy;
b.keepEyeMesh=true;
console.log('Lake shore',src.x,src.y,src.z,src.yaw);
const opened={};
function write(name,chunk){
 const d=chunk.data,s=chunk.surface;
 const dest=opened[name]??(opened[name]=fs.openSync(path.join(out,name+'.bin'),'w'));
 // 24 bytes of xyz & sRGB and 4 bytes of SNORM + material per vertex.
 const b=Buffer.allocUnsafe(28*d.length/6);
 const floats=new Float32Array(b.buffer,b.byteOffset,b.length/4);
 for(let i=0,j=0,k=0;i<d.length;i+=6,j+=7,k+=4){
   for(let l=0;l<6;l++)floats[j+l]=d[i+l];
   for(let l=0;l<4;l++)b[(j+6)*4+l]=s[k+l];
 }
 fs.writeSync(dest,b);
}
let count=0;
for(const ch of env.shadowCasters){
 const name=ch.fir?'fir':ch.parcel?'gifts':'world';
 write(name,ch);
 count+=ch.data.length/18;
}
const gallery=env.visible({x:0,y:7,z:65,yaw:0,pitch:0,focal:122},1800,900);
const known=new Set(env.shadowCasters);
for(const ch of gallery)if(!known.has(ch)){write('details',ch);count+=ch.data.length/18}
console.log('Environment',count,'triangles');
// First shot on fours, portrait and tracking on twos with additional
// keys during fast blinks. The solver runs five ticks per film frame.
const poses=[],g=artist(),fox=artist();
// The coat, cape, scarf and flyaways share palette entries. Identify the
// cape by the traveller's own stitch colours instead of material numbers
// or fixed vertex counts. The face chart separates the scarf from the hair.
function layers(hero,time){
 const {sleeve,cape}=require('../journey/traveler.js');
 const sample=artist(),cloth=sample.mat('fabric');
 const arms=[-1,1].map(s=>sleeve(cloth,s,0,0,time,false,0,0));
 sample.reset();
 cape(cloth,time,0,0,0,false,true,arms);
 const {data}=sample.build(),end=hero.data.length/18;
 const face=[];
 for(let t=0;t<end;t++)if(hero.surface[t*12+3]===16)face.push(t);
 if(!face.length||face.at(-1)-face[0]+1!==face.length)throw Error('Expected one continuous face chart');
 search:for(let start=18;start+data.length<face[0]*18;start+=18){
   for(let j=3;j<data.length;j+=6)for(let k=0;k<3;k++)
     if(hero.data[start+j+k]!==data[j+k])continue search;
   return {coat:0,cape:start/18,scarf:(start+data.length)/18,face:face[0],hair:face.at(-1)+1,end};
 }
 throw Error('Cannot locate the embroidered cape in the traveller mesh');
}
let tick=0;
function take(frame){
 while(tick<Math.round((frame-1)*hz/fps)){
   const at=tick*fps/hz+1;
   if(at>=97)ctrl.rig.tracking=true;
   ctrl.step(1/hz,{forward:at>106&&at<237?1:0,sprint:at>178&&at<220});
   field.tick(1/hz,1.52+(++tick)/hz);
   performanceTake.advance(1+tick*fps/hz,p);
 }
 const acting=performanceTake.snapshot(frame);
 if(!samplePose(frame))return;
 const time=1.52+tick/hz,i=poses.length,camera={};
 g.reset();fox.reset();
 drawTraveler(g.local(p.x,p.y+.003,p.z,p.yaw),p.phase,p.move,time,0,false,0,
    {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,grounded:p.grounded,detail:true,acting,camera});
 drawSpirit(fox.local(b.x,b.y+.024,b.z,b.angle,.69),0,time,b.move,true,b);
 const hero=g.build();
 if(!i)fs.writeFileSync(path.join(out,'frame.json'),
   JSON.stringify({...src,sections:layers(hero,time),crown:camera.crown}));
 write('hero'+i,hero);write('fox'+i,fox.build());
 poses.push({frame,hero:[p.x,p.y,p.z],fox:[b.x,b.y,b.z],speed:p.speed});
}
for(let frame=1;frame<=length;frame++)take(frame);
const sheet=atlas(performanceTake.frames);
sheet.poseFrames=poses.map(p=>p.frame);
fs.writeFileSync(path.join(out,'expressions.json'),JSON.stringify(sheet));
fs.writeFileSync(path.join(out,'takes.json'),JSON.stringify(poses));
for(const fd of Object.values(opened))fs.closeSync(fd);
for(const prefix of ['hero','fox']){
 const sizes=poses.map((_,i)=>fs.statSync(path.join(out,prefix+i+'.bin')).size/84);
 console.log(prefix,[...new Set(sizes)],'triangles');
 const changed=sizes.findIndex(n=>n!==sizes[0]);
 if(changed>=0)throw Error(prefix+' topology changed at frame '+poses[changed].frame);
}

