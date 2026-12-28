'use strict';
// node test/boots.cjs [--fps 120] [--all] [--grade .13] [--strict]
// --dense separately shifts each turn/stop and reversal through a full
// stride, one frame at a time. Combine --all --dense for both sweeps.
// Scan the actual rendered boots. Only add labels to the local probe and
// stop after both legs have emitted their triangles. Never write game files.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {values:o}=parseArgs({options:{
  source:{type:'string',default:path.resolve(__dirname,'..')},
  fps:{type:'string'},grade:{type:'string',default:'0'},cases:{type:'string'},
  all:{type:'boolean'},dense:{type:'boolean'},strict:{type:'boolean'},json:{type:'string'}
}});
const root=path.resolve(o.source),grade=Number(o.grade);
const rates=o.fps?o.fps.split(',').map(Number):o.all||o.dense?[60,120]:[60];
assert.ok(rates.every(h=>Number.isInteger(h)&&h>=24&&h<=480)&&Math.abs(grade)<=.35);
const {intersects}=require(path.join(root,'test/intersections.cjs'));
const {min,max,hypot,cos,sin,round,abs,PI}=Math;
const load=name=>path.join(root,'journey',name+'.js');
global.window=global;
for(const part of ['drawing','skyway','footwork','leap','control'])require(load(part));
const text=fs.readFileSync(load('traveler'),'utf8');
const src=text.replace('const foot=g.local(X,lift,Z,angle);',
    '$&probe(s,g.p(...heel),foot.yaw,tilt);')
  .replace(/shell\(foot,\s*\d+,/g,'g.sink.section?.(s<0?"rightFoot":"leftFoot");$&')
  .replace('const pelvis=g.local(sway,bob,sit,hipTurn);','return knees;$&');
assert.equal((src.match(/"rightFoot"/g)||[]).length,2,'Refresh the two foot-shell labels');
assert.ok(src.includes('probe(s,g.p(...heel)')&&src.includes('return knees;const pelvis='),
  'Refresh the ankle and pelvis probe locations');
const boots=[{},{}],g=artist(),parts={};
Function('probe',src)((s,origin,yaw,tilt)=>{
  const b=boots[s<0?0:1];b.origin=origin;b.c=cos(yaw);b.s=sin(yaw);b.tilt=tilt;
});
g.onSection((label,n)=>{
  if(label.endsWith('Foot')){
    const name=label.slice(0,-4);
    label=name+(parts[name+'Sole']===undefined?'Sole':'Heel');
  }
  parts[label]=n*18;
});
const height=(x,z)=>grade*(37-z);
const mm=x=>round(x*1e6)/1e3;
const rnd=x=>round(x*1e5)/1e5;
const names=['right','left'];
// Every rendered position is in world coordinates. An affine ground plane
// attains minimum separation from a triangle at one of its three corners.
function range(data,l,r,label){
  assert.ok(r>l&&l%18===0&&r%18===0,'Missing or empty '+label+' section');
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(let j=l;j<r;j+=6){
    const u=data[j],v=data[j+1],w=data[j+2];
    x=min(x,u);y=min(y,v);z=min(z,w);X=max(X,u);Y=max(Y,v);Z=max(Z,w);
  }
  return {x,y,z,X,Y,Z,l,r,label};
}
function measure(data,i,end){
  const name=names[i],b=boots[i],a=parts[name+'Boot'],m=parts[name+'Sole'],h=parts[name+'Heel'];
  const ranges=[range(data,a,m,'shaft'),range(data,m,h,'sole'),range(data,h,end,'heel')];
  const [x,y,z]=b.origin,st=sin(b.tilt),ct=cos(b.tilt);
  let sole=Infinity,toe=Infinity,heel=Infinity,low=Infinity;
  for(let j=a;j<end;j+=6){
    const u=data[j],v=data[j+1],w=data[j+2],dy=v-height(u,w);
    low=min(low,dy);
    if(j<m)continue;
    sole=min(sole,dy);
    if(j>=h)heel=min(heel,dy);
    else if((v-y)*st+((w-z)*b.c-(u-x)*b.s)*ct<-.10)toe=min(toe,dy);
  }
  assert.ok(Number.isFinite(low+heel+toe+sole),'Invalid boot geometry');
  return {ranges,sole,toe,heel,low,tilt:b.tilt};
}
// The soles, heels and shafts are disjoint index ranges. Compare their
// geometry as emitted, including collars and hardware. Box overlap alone
// does not count. Use the scene's non-coplanar triangle crossings.
const touches=(a,b)=>a.x<=b.X&&a.X>=b.x&&a.y<=b.Y&&a.Y>=b.y&&a.z<=b.Z&&a.Z>=b.z;
function blocks(data,box){
  if(box.groups)return box.groups;
  const groups=[];
  for(let j=box.l;j<box.r;j+=18*24)groups.push(range(data,j,min(j+18*24,box.r),box.label));
  return box.groups=groups;
}
function triangles(data,box){
  if(box.faces)return box.faces;
  const faces=[];
  for(let j=box.l;j<box.r;j+=18){
    const a=data.subarray(j,j+3),b=data.subarray(j+6,j+9),c=data.subarray(j+12,j+15);
    faces.push({a,b,c,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
      y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])});
  }
  return box.faces=faces;
}
function crossings(data,left,right){
  const by={};let pairs=0;
  for(const a of left)for(const b of right){
    if(!touches(a,b))continue;
    let hits=0;
    for(const u of blocks(data,a))for(const v of blocks(data,b)){
      if(!touches(u,v))continue;
      for(const p of triangles(data,u)){
        if(!touches(p,v))continue;
        for(const q of triangles(data,v))if(intersects(p,q))hits++;
      }
    }
    if(hits){by[a.label+'/'+b.label]=hits;pairs+=hits;}
  }
  return {pairs,by};
}
const walk={forward:1},run={forward:1,sprint:true},back={forward:-1,sprint:true};
const idle={};
const modes={
  rest:[.55,()=>idle],
  walk:[2.4,t=>t<1.86?walk:idle],
  sprint:[2.4,t=>t<1.86?run:idle],
  jump:[1.6,t=>({jump:t>=.25&&t<.36})],
  strideJump:[2.5,t=>({...walk,jump:t>=.92&&t<1.04})],
  runJump:[2.65,t=>t<2.16?{...run,jump:t>=.92&&t<1.04}:idle],
  turnJump:[2.45,t=>({...run,jump:t>=.92&&t<1.04,right:t>1&&t<1.78?-1:0})],
  turn:[3.4,t=>({...walk,right:Math.sign(sin(t*3.24))})],
  sprintTurn:[3.4,t=>({...run,right:Math.sign(sin(t*3.24))})],
  slalom:[3.4,t=>({...run,right:sin(t*6.48)})],
  brake:[2.45,t=>t<.49?walk:t<1.54?run:idle],
  hairDemo:[4,t=>t<3.4?{sprint:true,forward:+(t>=.23&&t<1.2||t>=1.63&&(t<2.1||t>=2.6)),right:t>=1.63&&t<2.97?-1:0}:idle],
  reverse:[2.45,t=>t<1.15?run:back],
  reenter:[2.45,t=>t<1.15?run:t<1.171?idle:back]
};
const selected=o.cases?o.cases.split(','):Object.keys(modes);
const rows=[];
function perform(hz,name,pattern,frames,mark=0,phase=0){
  const ctrl=createTravelerControl({height,blocked:()=>false,garden:{distance:()=>100}});
  const row={hz,name,phase,frames:0,feet:0,support:0,under:0,over6:0,crossed:0,soleCross:0,shaftCross:0,
    periods:0,longestMs:0,slipMm:0,roll:{heel:0,flat:0,toe:0},peaks:{}};
  let streak=0,prev=[],lastFrame=-2;
  for(let n=0;n<frames;n++){
    const t=n/hz,p=ctrl.step(1/hz,pattern(t+1e-8,n));if(n<mark)continue;
    for(const name in parts)delete parts[name];
    g.reset();
    drawTraveler(g.local(p.x,p.y,p.z,p.yaw),p.phase,p.move,(n+1)/hz,0,false,0,p);
    const {data}=g.build(),feet=p.steps.feet;
    const pair=[measure(data,0,parts.leftLeg),measure(data,1,data.length)];
    row.frames++;
    const pose=()=>({frame:n+1,at:rnd((n+1)/hz),grounded:p.grounded,body:[p.x,p.y,p.z].map(rnd),yaw:rnd(p.yaw),
      feet:feet.map((f,i)=>({name:names[i],support:!!f.support,rollDeg:rnd(pair[i].tilt*180/PI),
        foot:[f.X,height(f.X,f.Z),f.Z].map(rnd),pitch:rnd(f.tilt),swing:rnd(f.progress),
        lowMm:mm(pair[i].low),soleMm:mm(pair[i].sole),toeMm:mm(pair[i].toe),heelMm:mm(pair[i].heel)}))});
    function record(id,value,direction=1,detail={}){
      const old=row.peaks[id];
      if(!old||direction*(value-old.value)>0)row.peaks[id]={value,...detail,...pose()};
    }
    for(let i=0;i<2;i++){
      const f=feet[i],shoe=pair[i],tag={foot:names[i]};
      row.feet++;
      record('ground',mm(shoe.low),-1,tag);record('toe',mm(shoe.toe),-1,tag);record('heel',mm(shoe.heel),-1,tag);
      if(shoe.low<-.0001)row.under++;
      if(f.support&&p.grounded){
        row.support++;
        const role=shoe.tilt>.09?'toe':shoe.tilt<-.04?'heel':'flat';
        row.roll[role]++;
        record('supportMin',mm(shoe.sole),-1,tag);record('supportMax',mm(shoe.sole),1,tag);
        record(role+'Min',mm(shoe.sole),-1,tag);record(role+'Max',mm(shoe.sole),1,tag);
        if(shoe.sole>.006)row.over6++;
        if(prev[i]?.support)row.slipMm=max(row.slipMm,mm(hypot(f.X-prev[i].X,f.Z-prev[i].Z)));
      }
      prev[i]={X:f.X,Z:f.Z,support:f.support&&p.grounded};
    }
    const hit=crossings(data,pair[0].ranges,pair[1].ranges);
    if(hit.pairs){
      row.crossed++;
      if(lastFrame!==n-1){row.periods++;streak=0;}
      lastFrame=n;streak++;
      if(rnd(1000*streak/hz)>row.longestMs){
        row.longestMs=rnd(1000*streak/hz);
        row.interval={firstFrame:n+2-streak,lastFrame:n+1};
      }
      if(Object.keys(hit.by).some(k=>k!=='shaft/shaft'))row.soleCross++;
      if(hit.by['shaft/shaft'])row.shaftCross++;
      record('collision',hit.pairs,1,{by:hit.by});
    }
  }
  const p=row.peaks;
  console.log(hz,name,phase,'frames',row.frames,'min',p.ground.value,'support',p.supportMin?.value,p.supportMax?.value,
    'mm, under',row.under,'above6',row.over6,'crossed',row.crossed,'sole',row.soleCross,'shaft',row.shaftCross,
    'max pairs',p.collision?.value||0,'at',p.collision?.at||'-','s');
  rows.push(row);
}
for(const hz of rates){
  for(const name of selected){
    assert.ok(modes[name],'Unknown case '+name);
    if(o.dense&&!o.all)continue;
    const [seconds,pattern]=modes[name];
    perform(hz,name,pattern,round(hz*seconds));
  }
  if(o.all)for(const action of ['brake','reverse','reenter']){
    if(!selected.includes(action))continue;
    const phases=8;
    for(let i=0;i<phases;i++){
      const lead=hz+round(.612*hz*i/phases);
      perform(hz,action+'Phase',(t,n)=>n<lead?run:action==='brake'||action==='reenter'&&n-lead+1<.021*hz?idle:back,
        lead+round(hz*.80),lead,i+1);
    }
  }
  if(o.dense){
    if(selected.includes('turn'))for(let n=0;n<=Math.ceil(.93*hz);n++){
      const lead=hz+n;
      perform(hz,'turnStop',(t,j)=>j>=lead?idle:j>=lead-.14*hz?{right:1}:walk,
        lead+round(hz*.83),lead-round(hz*.14),n);
    }
    for(const action of ['reverse','reenter'])if(selected.includes(action)){
      for(let n=0;n<=Math.ceil(.612*hz);n++){
        const lead=hz+n;
        perform(hz,action+'Sweep',(t,j)=>j<lead?run:action==='reenter'&&j-lead+1<.021*hz?idle:back,
          lead+round(hz*.63),lead,n+1);
      }
    }
  }
}
const totals={};
for(const k of ['frames','feet','support','under','over6','crossed','soleCross','shaftCross','periods'])
  totals[k]=rows.reduce((n,r)=>n+r[k],0);
for(const k of ['slipMm','longestMs'])totals[k]=max(...rows.map(r=>r[k]));
console.log(JSON.stringify({grade,totals}));
if(o.json)fs.writeFileSync(o.json,JSON.stringify({grade,totals,rows},null,2));
if(o.strict){
  assert.ok(totals.frames>0&&totals.support>0,'No contacts checked');
  assert.equal(totals.slipMm,0,'Supporting foot moved horizontally');
  assert.equal(totals.under,0,'Snow crossed by more than 0.1 mm');
  assert.equal(totals.over6,0,'Loaded sole above the snow by more than 6 mm');
  assert.equal(totals.crossed,0,'Right and left boot triangles crossed');
}
