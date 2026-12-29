'use strict';
// node test/pocket.cjs [--source .] [--samples 8] [--fps 120] [--flat] [--all]
// Use --all to include each pair of trousers and shoes, both LODs. Read the actual renderer buffers.
const assert=require('node:assert/strict'),path=require('node:path');
const {values:o}=require('node:util').parseArgs({options:{
  source:{type:'string',default:path.resolve(__dirname,'..')},flat:{type:'boolean'},all:{type:'boolean'},
  samples:{type:'string',default:'4'},fps:{type:'string',default:'120'}
}});
const root=path.resolve(o.source),samples=+o.samples,fps=+o.fps;
assert(Number.isInteger(samples)&&samples>0&&Number.isInteger(fps)&&fps>=24&&fps<=240);
const {intersects}=require(path.join(root,'test/intersections.cjs'));
global.window=global;
const load=s=>require(path.join(root,'journey',s+'.js'));
for(const s of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
  'wool-cache','oat-cache','wool-body','wool-sleeve','motion','traveler'])load(s);
if(!o.flat)for(const s of ['trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])load(s);
const env=o.flat?{height:()=>0}:buildValley();
const {x:X,z:Z,yaw,footing}=snowOutfitStage(env),cy=Math.cos(yaw),sy=Math.sin(yaw),base=env.height(X,Z);
const {min,max,floor,hypot}=Math,mm=x=>Math.round(x*1e6)/1000;
const g=artist(),marks={};
g.onSection((name,n)=>marks[name]=n);
let data,surface,label,poses=0,fittings=0;
const fit=window.fitSnowPocket;
let maxLoad=0;
window.fitSnowPocket=(pattern,opening,...rest)=>{
  const loaded=fit(pattern,opening,...rest);
  const [a,v]=opening(.48,0);
  const delta=(u,y)=>loaded(u,y).map((x,i)=>x-pattern(u,y)[i]);
  const norm=v=>Math.hypot(...v);
  const load=delta(a,v);
  assert(load[1]<-.001&&norm(load)<.03,'Missing pocket load');
  assert(norm(delta(a+.164,v))>.0001,'Load did not reach the adjacent fabric');
  assert(norm(delta(a+Math.PI,v))<1e-9,'Unexpected motion outside the patch');
  // A discontinuity just before the hem creates a hard line in the lining.
  let last=delta(a,.96);
  for(let i=1;i<=41;i++){
    const d=delta(a,.96+.001*i);
    assert(norm(d.map((x,k)=>x-last[k]))<.00035,'Discontinuous hem');
    last=d;
  }
  maxLoad=Math.max(maxLoad,norm(load));fittings++;
  return loaded;
};
const pt=(id,k=0)=>data.subarray(id*18+k*6,id*18+k*6+3);
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function triangle(id){
  const a=pt(id),b=pt(id,1),c=pt(id,2);
  return {a,b,c,id,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
}
function cells(f,visit){
  for(let x=floor(f.x*28);x<=floor(f.X*28);x++)
    for(let y=floor(f.y*28);y<=floor(f.Y*28);y++)
      for(let z=floor(f.z*28);z<=floor(f.Z*28);z++)visit((x*128+y)*128+z);
}
function compare(name,first,last,start,end,allow=null){
  const grid=new Map();
  for(let i=first;i<last;i++){
    const f=triangle(i);
    cells(f,key=>{const bin=grid.get(key);if(bin)bin.push(f);else grid.set(key,[f]);});
  }
  for(let i=start;i<end;i++){
    const a=triangle(i);
    cells(a,key=>{
      const bin=grid.get(key);if(!bin)return;
      for(const b of bin){
        if(b.last===i)continue;b.last=i;
        if(intersects(a,b)&&!allow?.(i,b.id))assert.fail(label+' '+name+' '+(i-start)+' / '+(b.id-first));
      }
    });
  }
}
let ground=Infinity,gap=0,nearest=Infinity,widest=0;
function foot(start,end){
  let low=Infinity;
  for(let j=18*start;j<18*end;j+=6){
    const x=data[j],z=data[j+2];
    low=min(low,data[j+1]+base-env.height(X+x*cy-z*sy,Z+x*sy+z*cy));
  }
  ground=min(ground,low);gap=max(gap,low);
  assert(low>.0005&&low<.0011,label+' shoe '+mm(low)+' mm');
}
function check(p,t,outfit,detail,pocket){
  label=[...Object.values(outfit),detail?'fine':'low',t].join('/');
  snowWardrobe.wear(outfit);g.reset();
  const camera={outfit:true,pocket,footing};
  drawTraveler(g.local(0,.003,0),p.phase,p.move,t,0,false,0,{...p,detail,camera});
  ({data,surface}=g.build());
  const {rightLeg,rightShorts,rightBoot,leftLeg,leftShorts,leftBoot,hips,top,neck,neckEnd,cape}=marks;
  const wool=i=>surface[12*i+3]===18;
  const shell=neckEnd,knit=shell+37*56,wrist=knit+7*36,left=wrist+6*36;
  assert(wool(shell)&&wool(knit-1)&&!wool(knit)&&wool(left)&&!wool(left-1),label+' sleeve topology');
  assert.equal(camera.soles.length,4);
  foot(rightBoot,leftLeg);foot(leftBoot,hips);
  assert(camera.soles[0][0]>camera.soles[2][0]&&camera.soles[0][2]>camera.soles[2][2],label+' crossed stance');
  compare('legs',rightLeg,rightShorts,leftLeg,leftShorts);
  // The first nine rows of each cap are sewn to the coat. Include the
  // complete inner sleeve, visible wrist, free hand and both folded welts.
  compare('right sleeve or wrist / coat',top,neck,shell+9*56,left);
  compare('left sleeve or hand / coat',top,neck,left+9*56,cape);
  compare('arms',shell,left,left,cape);
  const welt=[];
  let n=0;
  for(let i=top+(detail?64:40)*66;i<neck;i++)if(wool(i)){
    if(n>=930&&n<1254)for(let k=0;k<3;k++)welt.push(pt(i,k));
    n++;
  }
  assert.equal(n,1578,'Update lapel and pocket offsets');
  // Each of 18 wrist samples joins the rim exactly and ends under the
  // moving fold. A missing wrist or floating hand must fail this test.
  const rim=[];
  for(let i=wrist-36;i<wrist;i++)for(let k=0;k<3;k++)rim.push(pt(i,k));
  for(let j=0;j<18;j++){
    const a=pt(wrist+2*j),b=pt(left-36+2*j+1,2);
    assert(rim.some(v=>dist(v,a)===0),label+' open wrist seam');
    const d=welt.reduce((m,v)=>min(m,dist(b,v)),Infinity);
    nearest=min(nearest,d);widest=max(widest,d);
    assert(d<.02&&dist(a,b)>.012&&dist(a,b)<.106,label+' unseated hand '+mm(d));
  }
  poses++;
}
const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
const p=ctrl.p,actor=createSnowActing();p.acting=actor.pose;actor.set('soft');actor.reset({fitting:true});
const motion=createTravelerMotion(p);
let tick=0;
for(let i=0;i<samples;i++){
  const t=.85+12*i/samples;
  for(;tick<Math.round(t*fps);tick++){
    ctrl.step(1/fps,{});actor.tick(1/fps,{portrait:true,fitting:true,walk:0,run:0});motion.tick(1/fps);
  }
  const items=snowWardrobe.items;
  for(const {id:coat} of items.coat)for(const {id:scarf} of items.scarf)
    for(const {id:pants} of o.all?items.pants:items.pants.slice(0,1))
      for(const {id:shoes} of o.all?items.shoes:items.shoes.slice(0,1))
        for(const detail of [true,false])check(p,t,{coat,pants,shoes,scarf},detail,i%2?true:1);
}
assert.equal(fittings,poses,'Expected a fresh fit per pose');
console.log(JSON.stringify({poses,fittings,maxLoadMm:mm(maxLoad),fps,samples,footing,groundMm:[mm(ground),mm(gap)],weltVertexMm:[mm(nearest),mm(widest)]}));
