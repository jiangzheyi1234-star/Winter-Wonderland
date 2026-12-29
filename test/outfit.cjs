'use strict';
// Intersect both detail levels of the wrap coat with the moving tights,
// shorts, hips and, with --arms, lower sleeves and articulated hands.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {intersects}=require('./intersections.cjs');
const {parseArgs}=require('node:util');
const {values:opts}=parseArgs({options:{
  modes:{type:'string',default:'rest,portrait,walk,run,swerve,stop,reverse,jump,leap,turnJump,flight'},
  samples:{type:'string',default:'90'},fps:{type:'string',default:'60'},strict:{type:'boolean'},
  detail:{type:'string',default:'both'},arms:{type:'boolean'}
}});
const samples=Number(opts.samples),fps=Number(opts.fps),dt=1/fps;
assert(Number.isInteger(samples)&&samples>0&&fps>=12&&fps<=480);
global.window=global;
for(const s of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','wool-cache','oat-cache','wool-body','wool-sleeve','motion'])require('../journey/'+s+'.js');
const stopAt=opts.arms?"mesh.sink.section?.('cape');":"const arms=both.map(s=>plan(q,s,false))";
const js=fs.readFileSync(path.join(__dirname,'../journey/traveler.js'),'utf8');
assert(js.includes(stopAt));
Function(js.replace(stopAt,'return;'))();
let front;
if(opts.modes.split(',').includes('front')){
  for(const s of ['trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])
    require('../journey/'+s+'.js');
  front={outfit:true,footing:snowOutfitStage(buildValley()).footing};
}
if(process.env.WINTER_COAT){
  snowWardrobe.wear({coat:process.env.WINTER_COAT});
  assert.equal(snowWardrobe.current().coat,process.env.WINTER_COAT);
}
const {min,max,sin,abs,floor,round}=Math,g=artist();
let hemRoot=1.14,section,triangles=0,stats,examples=[],weak=0;
const grid=new Map(),parts=new Map(),panels=[],lows=[];
g.sink.section=name=>{section=name;parts.set(name,triangles)};
function cells(f,callback){
  for(let x=floor(f.x*25);x<=floor(f.X*25);x++)
    for(let y=floor(f.y*25);y<=floor(f.Y*25);y++)
      for(let z=floor(f.z*25);z<=floor(f.Z*25);z++)
        if(callback((x*128+y)*128+z))return true;
  return false;
}
function add(a,b,c,ca,cb,cc,kind){
  const n=triangles++;
  if(section==='rightBoot'||section==='leftBoot'||section==='coat'||section==='neck')return;
  const y=min(a[1],b[1],c[1]),Y=max(a[1],b[1],c[1]);
  // Rows of the wool shell are spaced at most 34 mm apart at rest.
  // A high knee must not stretch a row to twice that on the far hip.
  if(section==='top'&&kind===18&&Y-y>.068)
    assert.fail('Overstretched coat panel '+(n-parts.get(section))+' spans '+round(1000*(Y-y))+' mm vertically');
  if(section==='top'&&n===parts.get(section))hemRoot=a[1]-.378;
  if(Y<.51||y>1.245)return;
  // The top of the dropped sleeve is sewn to the bodice. Only inspect
  // the part free of that junction, from the elbow down.
  if(section==='neckEnd'&&y>hemRoot)return;
  const f={a,b,c,last:-1,section,i:n-parts.get(section),x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),y,Y,
      z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
  if(section==='top')panels.push(f);else lows.push(f);
}
g.sink.add=add;
g.sink.flat=(a,b,c,d)=>{add(a,b,c);if(d)add(a,c,d)};
function test(p,t,detail,mode,tick){
  triangles=0;panels.length=lows.length=0;grid.clear();parts.clear();
  drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,{...p,detail,camera:mode==='front'?front:null});
  const {rightLeg,rightBoot,leftLeg,leftBoot,hips,top}=Object.fromEntries(parts);
  assert(rightLeg===0&&rightBoot>rightLeg&&leftLeg>rightBoot&&leftBoot>leftLeg&&hips>leftBoot&&top>hips);
  assert(lows.length>820&&panels.length>900,'No clothing captured');
  for(const f of lows)cells(f,key=>{
    const entry=grid.get(key);if(entry)entry.push(f);else grid.set(key,[f]);
  });
  const contacts=new Set();
  for(let id=0;id<panels.length;id++){
    const a=panels[id];
    cells(a,key=>{
      const list=grid.get(key);if(!list)return;
      for(const b of list){
        if(b.last===id||contacts.has(b.section))continue;
        b.last=id;
        if(!intersects(a,b))continue;
        contacts.add(b.section);
        stats[b.section]++;
        if(examples.filter(e=>e.part===b.section&&e.mode===mode).length<2)
          examples.push({part:b.section,mode,tick,detail,pos:a.a.map(n=>+n.toFixed(4)),panel:a.i,other:b.i});
      }
    });
  }
  if(contacts.size)weak++;
  stats.frames++;
}
const results={};
for(const mode of opts.modes.split(',')){
  stats={frames:0,rightLeg:0,leftLeg:0,rightShorts:0,leftShorts:0,hips:0,neckEnd:0};
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();
  p.acting=actor.pose;actor.set(mode==='front'?'soft':'auto');actor.reset({fitting:mode==='front'});
  const motion=createTravelerMotion(p);
  let tick=0;
  const input={forward:['rest','portrait','front','jump'].includes(mode)?0:1,
    sprint:['run','swerve','leap','turnJump','stop','reverse'].includes(mode)};
  for(let j=0;j<samples;j++){
    const t=.18+j*4.83/samples;
    while(tick<round(t*fps)){
      const beat=tick*120/fps;
      if(mode==='swerve')input.right=sin(beat*.054);
      if(mode==='turnJump')input.right=Math.sign(sin(beat*.037));
      if(mode==='stop')input.forward=beat%119<58?1:0;
      if(mode==='reverse')input.forward=Math.sign(sin(beat*.053));
      if(mode==='flight'&&tick===round(.05*fps))ctrl.fly();
      input.jump=['jump','leap','turnJump','flight'].includes(mode)&&beat%151<24;
      ctrl.step(dt,input);
      actor.tick(dt,{fitting:mode==='front',portrait:mode==='front'||mode==='portrait',viewer:mode==='portrait'?.0934:0,
        walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
      motion.tick(dt);tick++;
    }
    for(const detail of opts.detail==='both'?[true,false]:[opts.detail==='fine'])test(p,t,detail,mode,tick);
  }
  results[mode]=stats;
}
console.log(JSON.stringify({fps,results,contacts:weak,examples}));
if(opts.strict)assert.equal(weak,0);
