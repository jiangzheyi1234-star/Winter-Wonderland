'use strict';
// node test/wardrobe-sweep.cjs --source . [--fps 60,120] [--detail both] [--strict]
// --rapid alternates cuts every tick after the first switch. Samples always
// compare the requested target with the twin wearing that cut all along.
// Change only the coat between two ticks. A fixed-target twin gets the same
// step input, wind, acting, camera and wardrobe, beginning at frame zero.
const path=require('node:path'),assert=require('node:assert/strict');
const {values:o}=require('node:util').parseArgs({options:{
  source:{type:'string',default:path.join(__dirname,'..')},modes:{type:'string',default:'pocket,carry,run,jump,leap'},
  fps:{type:'string',default:'60'},detail:{type:'string',default:'fine'},
  offsets:{type:'string',default:'0,first,50,100,250,500,1000'},targets:{type:'string',default:'ash,oat'},
  at:{type:'string'},rapid:{type:'boolean'},trace:{type:'boolean'},strict:{type:'boolean'},quick:{type:'boolean'}
}});
const root=path.resolve(o.source);
global.window=global;
for(const n of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
   'wool-cache','oat-cache','wool-body','wool-sleeve','motion','traveler',
   'trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])
  require(path.join(root,'journey',n+'.js'));
const {intersects}=require(path.join(root,'test/intersections.cjs'));
const {footing}=snowOutfitStage(buildValley());
const {max,min,abs,sqrt,round,floor}=Math,mm=x=>round(x*1e6)/1000;
const marksEnd=Symbol('scarf');
const lod=o.detail==='both'?[true,false]:[o.detail==='fine'];
assert(['fine','both','low'].includes(o.detail));
function player(initial,mode){
  snowWardrobe.wear({coat:initial});
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();p.acting=actor.pose;actor.set('soft');actor.reset();
  const motion=createTravelerMotion(p),g=artist();
  const marks={};g.onSection((s,n)=>{marks[s]=n;if(s==='scarf')throw marksEnd;});
  const active=['walk','run','leap','swerve'].includes(mode),jump=['jump','leap'].includes(mode);
  return {
    p,advance(coat,t,dt){
      snowWardrobe.wear({coat});
      ctrl.step(dt,{forward:active?1:0,right:mode==='swerve'?Math.sin(6.48*t):0,
        sprint:active&&mode!=='walk',jump:jump&&t>.8&&t<1.});
      actor.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,carry:mode==='carry'});
      motion.tick(dt);
    },
    draw(t,detail){
      const camera=mode==='carry'?{balance:1,footing}:mode==='pocket'?{pocket:1,footing}:null;
      g.reset();
      try{drawTraveler(g.local(0,.003,0),p.phase,p.move,t,0,p.flying,0,{...p,camera,detail})}
      catch(e){if(e!==marksEnd)throw e;}
      const {data,surface}=g.build();
      assert(data.length===18*marks.scarf&&marks.neckEnd>marks.top&&marks.cape>marks.neckEnd);
      return {data,surface,m:marks,detail};
    }
  };
}
function distances(a,b){
  let peak=0;for(let i=0;i<a.length;i++)peak=max(peak,abs(a[i]-b[i]));return peak;
}
function changes(A,B){
  assert.deepEqual(A.m,B.m,'Unexpected topology change at fixed cut');
  const {top,neck,neckEnd,cape}=A.m,ub=top+66*(A.detail?64:40);
  const a=A.data,b=B.data;let sum=0,peak=0,body=0,trim=0,arms=0,count=0,k=0;
  let edge=0,strain=0,maxSpan=0,stretchAt;
  for(let i=18*top;i<18*cape;i+=6){
    if(i>=18*neck&&i<18*neckEnd)continue;
    const dx=a[i]-b[i],dy=a[i+1]-b[i+1],dz=a[i+2]-b[i+2],d=dx*dx+dy*dy+dz*dz;
    if(d>peak){peak=d;k=i;}
    sum+=d;count++;
    if(i<18*ub)body=max(body,d);else if(i<18*neck)trim=max(trim,d);else arms=max(arms,d);
    const j=i%18===12?i-12:i+6;
    if(i<18*ub)maxSpan=max(maxSpan,abs(a[i+1]-a[j+1]));
    if(A.surface[12*floor(i/18)+3]!==18)continue;
    const len=p=>sqrt((p[i]-p[j])**2+(p[i+1]-p[j+1])**2+(p[i+2]-p[j+2])**2);
    const s=len(a),base=len(b);
    if(s-base>edge){edge=s-base;stretchAt=floor(i/18)-top;}
    if(base>.01)strain=max(strain,s/base-1);
  }
  assert(Number.isFinite(sum+edge+maxSpan));
  return {rms:mm(sqrt(sum/count)),body:mm(sqrt(body)),trim:mm(sqrt(trim)),arms:mm(sqrt(arms)),
    peak:mm(sqrt(peak)),at:peak?floor(k/18)-top:null,xyz:peak?Array.from(a.subarray(k,k+3),mm):null,
    edge:mm(edge),stretchAt,pct:round(strain*1000)/10,span:mm(maxSpan)};
}
// Measure actual projected surfaces. Include waist, tights, shorts, both sleeves,
// the wrist, bag and hand in the coat test. As in wool-contact.cjs only the top
// nine sewn rows of each sleeve can enter the first ten rows of the upper yoke.
function contacts({data:D,surface,m,detail}){
  const {top,neck,neckEnd,cape,scarf}=m,width=detail?64:40;
  const wool=i=>surface[12*i+3]===18;
  const bins=new Map(),pairs=[];
  function tri(id,part,index){
    const j=id*18,a=D.subarray(j,j+3),b=D.subarray(j+6,j+9),c=D.subarray(j+12,j+15);
    return {a,b,c,id,part,index,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
      y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
  }
  function scan(a,add,query){
    for(let x=floor(27*a.x);x<=floor(27*a.X);x++)for(let y=floor(27*a.y);y<=floor(27*a.Y);y++)
      for(let z=floor(27*a.z);z<=floor(27*a.Z);z++){
        const key=(x*128+y)*128+z,bag=bins.get(key);
        if(query&&bag)for(const b of bag){
          if(b.checked===a.id)continue;b.checked=a.id;
          if(a.part===b.part)continue;
          if(a.part[0]==='S'&&b.part==='body'&&a.index<9*56&&b.index<10*width*2)continue;
          if(b.part==='collar'&&a.part[0]!=='S')continue;
          if(b.part[0]==='S'&&a.part[0]!=='S')continue;
          if(intersects(a,b))pairs.push(a.part+a.index+'/'+b.part+b.index);
        }
        if(add){if(bag)bag.push(a);else bins.set(key,[a]);}
      }
  }
  let low=Infinity;const heightLimit=D[top*18+1]-.378;
  for(let i=top;i<neck;i++){
    const f=tri(i,i-top<66*width?'body':'seam',i-top);low=min(low,f.y);
    scan(f,true,false);
  }
  for(const [start,end,name] of [['rightLeg','rightShorts','Rleg'],['rightShorts','rightBoot','Rshorts'],
    ['leftLeg','leftShorts','Lleg'],['leftShorts','leftBoot','Lshorts'],['hips','top','hips']]){
    for(let i=m[start];i<m[end];i++){
      const k=i*18;if(max(D[k+1],D[k+7],D[k+13])<low)continue;
      scan(tri(i,name,i-m[start]),false,true);
    }
  }
  for(let i=cape;i<scarf;i++)scan(tri(i,'collar',i-cape),true,false);
  let arm=0;
  for(let i=neckEnd;i<cape;){
    if(!wool(i)){
      const a=tri(i,'hand',i-neckEnd);
      if(a.y<heightLimit)scan(a,false,true);
      i++;continue;
    }
    const name=arm++?'SL':'SR',start=i;
    while(i<cape&&wool(i)){scan(tri(i,name,i-start),name==='SR',true);i++;}
    assert.equal(i-start,37*56,'Check sleeve topology');
  }
  assert.equal(arm,2,'Missing an outer sleeve');
  return pairs;
}
const same=(a,b)=>a.byteLength===b.byteLength&&
  Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const cases=o.modes.split(','),rates=o.fps.split(',').map(Number),targets=o.targets.split(',');
let pairs=0,failures=0,oldContacts=0,added=0,late=0,longest=0,over=0,unequal=0;
for(const fps of rates)for(const mode of cases)for(const target of targets){
  assert(Number.isInteger(fps)&&fps>=24&&fps<=240&&['ash','oat'].includes(target));
  assert(['pocket','carry','rest','walk','run','jump','leap','swerve'].includes(mode));
  const source=target==='oat'?'ash':'oat';
  const swap=round(fps*Number(o.at??(mode==='jump'||mode==='leap'?1.04:mode==='run'?1.14:.9)));
  const offsets=Array.from(new Set(o.offsets.split(',').map(s=>s==='first'?1:round(fps*Number(s)*.001))));
  assert(swap>=0&&offsets.every(v=>v>=0&&Number.isFinite(v)));
  const a=player(source,mode),b=player(target,mode),rows=[];
  for(let tick=0;tick<=swap+max(...offsets);tick++){
    const t=tick/fps,d=tick-swap;
    if(tick){a.advance(d<=0||o.rapid&&d%2===0?source:target,t,1/fps);b.advance(target,t,1/fps);}
    if(!offsets.includes(d))continue;
    snowWardrobe.wear({coat:target});assert.equal(snowWardrobe.coat,target);
    const field=mm(distances(a.p.motion.woolBody.displacement,b.p.motion.woolBody.displacement));
    for(const detail of lod){
      const A=a.draw(t,detail),B=b.draw(t,detail),delta=changes(A,B),r={frame:d,ms:round(d*1000/fps),detail,field,...delta};
      r.equal=same(A.data,B.data)&&same(A.surface,B.surface)&&same(a.p.motion.woolBody.displacement,b.p.motion.woolBody.displacement);
      if(!r.equal)unequal++;
      if(!o.quick){
        const P=contacts(A),Q=r.equal?P:contacts(B);r.existing=Q.length;
        if(Q.length)r.example=Q.slice(0,3);
        r.added=P.filter(x=>!Q.includes(x));oldContacts+=Q.length;added+=r.added.length;
      }
      if(r.ms>=990)late=max(late,r.peak);
      longest=max(longest,r.span);over=max(over,r.edge);
      rows.push(r);pairs++;if(r.added?.length||r.span>68)failures++;
    }
  }
  const worst=k=>rows.reduce((r,v)=>r[k]>=v[k]?r:v);
  console.log(JSON.stringify({fps,mode,swap,source,target,
    peak:worst('peak'),stretch:worst('edge').edge,stretchPct:worst('pct').pct,late:rows.at(-1).peak,
    trace:o.trace?rows:undefined}));
}
console.log(JSON.stringify({pairs,rapid:!!o.rapid,failures,unequal,oldContacts,added,maxVerticalSpanMm:longest,maxEdgeIncreaseMm:over,lateMm:late}));
if(o.strict){
  assert(!o.quick);
  assert.equal(failures,0,'New contact or overstretched coat');
  assert.equal(oldContacts,0,'Underlying outfit has collisions at these samples');
  assert.equal(unequal,0,'Stale clothing state or visible mesh difference');
}
