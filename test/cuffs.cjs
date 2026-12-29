'use strict';
// node test/cuffs.cjs [--samples 4] [--extra] [--report] [--source <checkout>]
// Read the finished sleeve after fitWool, including the lining and visible
// hand. Positive coverage means the centre of row 33 extends past the seam.
const assert=require('node:assert/strict'),path=require('node:path');
const {intersects}=require('./intersections.cjs');
const {values:o}=require('node:util').parseArgs({options:{
  source:{type:'string',default:path.resolve(__dirname,'..')},samples:{type:'string',default:'4'},
  extra:{type:'boolean'},report:{type:'boolean'}
}});
const samples=Number(o.samples);
assert(Number.isInteger(samples)&&samples>0);
global.window=global;
for(const file of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
  'wool-cache','oat-cache','wool-body','wool-sleeve','motion','traveler','trees','town','citadel','isles',
  'starfir','festival','snow','shore','icegarden','valley'])require(path.resolve(o.source,'journey',file+'.js'));
const {footing}=snowOutfitStage(buildValley()),g=artist(),marks={},hands=[];
const {min,max,hypot}=Math,mm=x=>Math.round(x*1e5)/100;
const drawHand=window.drawSnowHand,drawFace=window.drawSnowFace;
let head;
window.drawSnowFace=(h,...args)=>{head=h;return drawFace(h,...args)};
g.onSection((name,n)=>marks[name]=n);
window.drawSnowHand=function(q,s,elbow,wrist,...rest){
  const a=q.p(...elbow),axis=q.p(...wrist).map((x,i)=>x-a[i]);
  q.sink.section('handStart');
  drawHand(q,s,elbow,wrist,...rest);
  q.sink.section('handEnd');
  hands.push({s,axis,start:marks.handStart,end:marks.handEnd});
};
function triangle(data,i){
  const j=i*18,a=data.subarray(j,j+3),b=data.subarray(j+6,j+9),c=data.subarray(j+12,j+15);
  return {i,a,b,c,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
}
const hits={handWool:0,handKnit:0,knitWool:0},examples=new Map();
function check(label,kind,A,B){
  const low=A.reduce((y,f)=>min(y,f.y),Infinity),high=A.reduce((y,f)=>max(y,f.Y),-Infinity);
  const sorted=B.filter(f=>f.Y>=low&&f.y<=high).sort((a,b)=>a.y-b.y);
  for(const a of A)for(const b of sorted){
    if(b.y>a.Y)break;
    if(b.Y<a.y||b.x>a.X||b.X<a.x||b.z>a.Z||b.Z<a.z)continue;
    if(intersects(a,b)){
      const key=label+'/'+kind;
      if(examples.size<10&&!examples.has(key))examples.set(key,{label,kind,first:a.i-A[0].i,second:b.i-B[0].i});
      hits[kind]++;
    }
  }
}
function inspect({data,surface},{s,axis,start,end},label){
  const wool=i=>surface[i*12+3]===18;
  const range=(i,j)=>Array.from({length:j-i},(_,k)=>triangle(data,i+k));
  let knit=start,shell;
  while(knit>marks.neckEnd&&!wool(knit-1))knit--;
  shell=knit;
  while(shell>marks.neckEnd&&wool(shell-1))shell--;
  assert.equal(knit-shell,37*56,label+' missing outer shell');
  assert(start>knit&&end>start,label+' missing knit or hand');
  const outer=range(shell,knit),lining=range(knit,start),skin=range(start,end);
  const panel=head.support.q.panels[s<0?0:1][33].ring;
  const lip=Array.from({length:28},(_,i)=>outer[33*56+i*2].a);
  assert(lip.every((v,i)=>v.every((x,k)=>x===Math.fround(panel[i][k]))),label+' drawn cuff differs from fitted panel');
  // Match only the shared seam vertices. Both sleeve length and the hand
  // frame can change, so neither a wrist offset nor a screen pixel is fixed.
  const rim=lining.slice(-36).flatMap(t=>[t.a,t.b,t.c]);
  const edges=new Set(rim.map(v=>v.join())),x=new Set(rim.map(v=>v[0])),seam=new Map();
  for(const t of skin)for(const v of [t.a,t.b,t.c]){
    if(!x.has(v[0]))continue;
    const key=v.join();
    if(edges.has(key))seam.set(key,v);
  }
  assert.equal(seam.size,18,label+' opened wrist seam');
  const project=v=>axis.reduce((sum,x,i)=>sum+x*v[i],0)/hypot(...axis);
  const mean=points=>points.reduce((sum,v)=>sum+project(v),0)/points.length;
  check(label,'handWool',skin,outer);
  check(label,'handKnit',skin,lining);
  check(label,'knitWool',lining,outer);
  return mean(lip)-mean([...seam.values()]);
}
let missing=0,frames=0,count=0;
for(const mode of o.extra?['front','pocket','rest','carry']:['front','pocket']){
  const pocket=mode==='pocket',carry=mode==='carry',fitting=mode!=='rest';
  for(const {id:coat} of snowWardrobe.items.coat){
    if((carry||!fitting)&&coat!=='ash')continue;
    snowWardrobe.wear({coat,pants:'tights',shoes:'bow',scarf:'berry'});
    const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
    const p=ctrl.p,actor=createSnowActing(),coverage=[],before={...hits};
    actor.set('soft');actor.reset({fitting});p.acting=actor.pose;
    const motion=createTravelerMotion(p);
    let tick=0;
    for(let i=0;i<samples;i++){
      const t=.85+i*(carry?24:12)/samples;
      for(;tick<Math.round(t*60);tick++){
        ctrl.step(1/60,{});actor.tick(1/60,{portrait:fitting,fitting,carry});motion.tick(1/60);
      }
      for(const detail of [true,false]){
        const label=[mode,coat,t,detail?'fine':'light'].join('/');
        const camera=fitting?{outfit:true,pocket,balance:Number(carry),footing}:null;
        hands.length=0;g.reset();head=null;
        drawTraveler(g.local(0,.003,0),p.phase,p.move,t,0,false,0,{...p,detail,camera});
        assert.deepEqual(hands.map(x=>x.s),pocket?[1]:[-1,1],label+' visible hand count');
        const mesh=g.build();frames++;
        for(const hand of hands){
          const d=inspect(mesh,hand,label+'/'+hand.s);
          coverage.push(d);count++;
          if(fitting&&!carry&&!(d>0))missing++;
        }
      }
    }
    const pairs=Object.fromEntries(Object.keys(hits).map(k=>[k,hits[k]-before[k]]));
    console.log(JSON.stringify({mode,coat,coverageMm:[mm(min(...coverage)),mm(max(...coverage))],pairs}));
  }
}
console.log(JSON.stringify({frames,hands:count,missing,hits,examples:[...examples.values()]}));
if(!o.report){
  assert.equal(missing,0,'Exposed wrist in a free fitting-room sleeve');
  assert(Object.values(hits).every(x=>x===0),'Cuff collision. See examples above.');
}
