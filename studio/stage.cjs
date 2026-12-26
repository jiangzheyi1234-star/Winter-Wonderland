// Serialize the *actual* runtime geometry in a compact, temporary vertex stream.
// No renderer or DOM required. A metre is shared by the game and Blender.
'use strict';
const fs=require('node:fs'),path=require('node:path');
global.window=global;
global.alpineDome=true;
for(const part of ['drawing','trees','town','citadel','isles','starfir','festival','snow','icegarden','valley','spirits','traveler','snowpath','royalfriends','crown','treads','skyway','footwork','control','trails','moonwings','lanterns','sleigh','field'])require('../journey/'+part+'.js');
global.drawBlenderShore=()=>{}; // native editable objects are already in shore.blend
const out=path.join(__dirname,'build');
fs.mkdirSync(out,{recursive:true});
const env=buildValley(),src=env.garden;
global.winterMusic={chime(){}};
global.localStorage={getItem(){return JSON.stringify({x:src.x,z:src.z,yaw:src.yaw})},setItem(){}};
const ctrl=createTravelerControl(env),p=ctrl.p,field=createField(env,ctrl,()=>{}),b=field.buddy;
fs.writeFileSync(path.join(out,'frame.json'),JSON.stringify(src));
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
// The first shot is a gentle push-in. The second shows the actual foot
// solver at work, sampled on twos for the 24 fps animation timeline.
const poses=[],g=artist(),fox=artist(),hz=120;
let tick=0;
function take(frame){
 while(tick<Math.round((frame-1)*hz/24)){
   const at=tick*24/hz+1;
   if(at>=97)ctrl.rig.tracking=true;
   ctrl.step(1/hz,{forward:at>106&&at<237?1:0,sprint:at>178&&at<220});
   field.tick(1/hz,1.52+(++tick)/hz);
 }
 const time=1.52+tick/hz,i=poses.length;
 g.reset();fox.reset();
 drawTraveler(g.local(p.x,p.y+.003,p.z,p.yaw),p.phase,p.move,time,0,false,0,
    {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,grounded:p.grounded,detail:true});
 drawSpirit(fox.local(b.x,b.y+.024,b.z,b.angle,.69),0,time,b.move,true,b);
 write('hero'+i,g.build());write('fox'+i,fox.build());
 poses.push({frame,hero:[p.x,p.y,p.z],fox:[b.x,b.y,b.z],speed:p.speed});
}
for(let frame=1;frame<=97;frame+=4)take(frame);
for(let frame=98;frame<=264;frame+=2)take(frame);
fs.writeFileSync(path.join(out,'takes.json'),JSON.stringify(poses));
for(const fd of Object.values(opened))fs.closeSync(fd);
for(const prefix of ['hero','fox']){
 const sizes=poses.map((_,i)=>fs.statSync(path.join(out,prefix+i+'.bin')).size/84);
 console.log(prefix,[...new Set(sizes)],'triangles');
}

