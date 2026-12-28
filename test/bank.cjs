'use strict';
// Point-mass load estimate for the one-foot "balance" camera on its actual bank.
// Run: node test/bank.cjs [source-dir] [--strict] [--detail fine|low]
//      [--out name.json] [--trace]  (JSON to stdout unless --out is given).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {values:o,positionals}=require('node:util').parseArgs({allowPositionals:true,options:{
  source:{type:'string'},out:{type:'string'},trace:{type:'boolean'},
  strict:{type:'boolean'},detail:{type:'string',default:'fine'}
}});
assert(positionals.length<=1&&!(o.source&&positionals.length));
assert(['fine','low'].includes(o.detail));
if(o.out)assert(/^[A-Za-z0-9][A-Za-z0-9._-]*\.json$/.test(o.out),'Use a local JSON filename');
const root=path.resolve(o.source||positionals[0]||path.join(__dirname,'..'));
const file=n=>path.join(root,'journey',n+'.js');
const {min,max,hypot,abs}=Math,gravity=9.80665,hz=60,first=51,steps=24*hz;
const mix=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t);
const diff=(a,b)=>a.map((v,i)=>v-b[i]),dist=(a,b)=>hypot(...diff(a,b));
const zero=()=>[0,0,0],side=s=>s>0?'L':'R',sides=['R','L'];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>a.map(v=>v/hypot(...a));
const cross3=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
const decimal=(v,k=5)=>+v.toFixed(k),mm=v=>decimal(v*1000,4),xyz=v=>v.map(mm);
const digest=chunks=>require('node:crypto').createHash('sha256').update(chunks).digest('hex');
global.window=global;
const deps=['drawing','skyway','footwork','leap','control','acting','rig','face','features','locks','motion'];
for(const n of deps)require(file(n));
const raw=fs.readFileSync(file('traveler'),'utf8');
const stamp={traveler:digest(raw),acting:digest(fs.readFileSync(file('acting'))),rig:digest(fs.readFileSync(file('rig')))};

// Match test/pose.cjs hooks. The emitted hand and flat meshes give stable
// area-weighted landmarks without depending on triangle order or count.
const g=artist();
let marks,feet,part,surfaces,shoeTriangles;
const probe={
  leg(g,s,hip,knee,ankle,foot){
    const k=side(s);
    for(const [key,p] of Object.entries({hip,knee,ankle}))marks[k+key]=g.p(...p);
    feet[k]={foot,heel:[],sole:[]};
  },
  arm(g,s,shoulder,elbow,wrist,held){
    assert(held,'Expected carry arms');
    for(const [key,p] of Object.entries({shoulder,elbow,wrist}))marks[side(s)+key]=g.p(...p);
  },
  ring(g,N,i,ring){
    if(i>1)return;
    for(const f of Object.values(feet))if(f.foot===g)(N===16?f.heel:f.sole).push(...ring);
  },
  select(name){part=surfaces[name]},
  shoe(s){part=surfaces[side(s)+'shoe']},
  head(h,q){
    marks.head=h.p(0,1.714,.004);marks.neck=q.p(0,1.495,0);marks.chest=q.p(0,1.351,0);
  }
};
const drawHand=window.drawSnowHand;
window.drawSnowHand=(m,s,elbow,wrist,dir,...rest)=>{
  marks[side(s)+'proxy']=m.p(...wrist.map((v,i)=>v+.076*dir[i]/hypot(...dir)));
  probe.select(side(s)+'hand');
  try{return drawHand(m,s,elbow,wrist,dir,...rest)}finally{part=null}
};
let src=raw;
function at(anchor,hook){
  assert.equal(src.split(anchor).length,2,'Refresh anchor '+anchor);
  src=src.replace(anchor,hook+anchor);
}
at('if(prev)band(g,prev,ring,g.p(x,y,z),col);','observe.ring(g,N,i,ring);');
at("mesh.sink.section?.('face');",'observe.head(h,q);return;');
at("const coal='#15151f',piping=","observe.select('strap');");
for(const [name,hook] of [['winterLeg','observe.leg(g,s,hip,knee,heel,foot);'],
    ['woolSleeve','observe.arm(q,s,shoulder,elbow,wrist,held);'],
    ['flats','observe.shoe(s);'],['winterBag',"observe.select('bag');"]]){
  const re=new RegExp('function '+name+'\\([^)]*\\)\\s*\\{','g');
  assert.equal((src.match(re)||[]).length,1,'Refresh '+name);src=src.replace(re,'$&'+hook);
}
Function('observe',src)(probe);
for(const n of ['trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])require(file(n));
const env=buildValley(),{x:X,z:Z,yaw,footing}=snowOutfitStage(env);
const ct=Math.cos(yaw),st=Math.sin(yaw),elevation=env.height(X,Z);
const terrain=([x,y,z])=>env.height(X+x*ct-z*st,Z+x*st+z*ct)-elevation;
const clearance=p=>p[1]-terrain(p),low=ring=>min(...ring.map(clearance));
const normal=unit([-footing.x,1,-footing.z]),U=unit([1,footing.x,0]),V=cross3(U,normal);
// Vertical projection of measured horizontal locations to the snow plane.
const down=([x,y,z])=>[x,footing.x*x+footing.z*z,z];
const uv=p=>[dot(p,U),0,dot(p,V)],onBank=p=>uv(down(p));
const fromUV=([u,_,v])=>U.map((x,i)=>x*u+V[i]*v);
const xz=p=>[mm(p[0]),mm(p[2])];
// Confirm that all three vertices of each shoe triangle lie on the
// same planar ground patch. Also sample edge and face interiors. Query
// the game height evaluator, which includes the local snow geometry.
let depths;
function inspect(foot,a,b,c){
  const observe=(x,y,z)=>{
    const h=env.height(X+x*ct-z*st,Z+x*st+z*ct)-elevation;
    foot.residual=max(foot.residual,abs(h-footing.x*x-footing.z*z));
    return y-h;
  };
  const vertex=p=>{
    let d=depths.get(p);
    if(d===undefined){d=observe(p[0],p[1],p[2]);depths.set(p,d)}
    return d;
  };
  const edge=(p,q)=>observe((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);
  const gap=min(vertex(a),vertex(b),vertex(c),edge(a,b),edge(b,c),edge(c,a),
    observe((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3));
  if(gap<0)foot.penetrating++;
  foot.low=min(foot.low,gap);
}
g.sink.section=()=>{part=null};
function accumulate(a,b,c){
  if(!part)return;
  if(shoeTriangles&&part===surfaces.Lshoe)shoeTriangles.push([a,b,c]);
  if(part===surfaces.Lshoe||part===surfaces.Rshoe)inspect(part,a,b,c);
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const area=.5*hypot(y*w-z*v,z*u-x*w,x*v-y*u);
  part.area+=area;
  for(let k=0;k<3;k++)part.sum[k]+=area*(a[k]+b[k]+c[k])/3;
  part.n++;
}
g.sink.add=accumulate;g.sink.flat=(a,b,c,d)=>{accumulate(a,b,c);if(d)accumulate(a,c,d)};
function geometry(p,t){
  marks={};feet={};part=null;surfaces={};g.reset();
  shoeTriangles=t===first/hz?[]:null;
  depths=new Map();
  for(const k of ['Rhand','Lhand','Rshoe','Lshoe','bag','strap'])surfaces[k]={area:0,sum:zero(),n:0,low:Infinity,penetrating:0,residual:0};
  drawTraveler(g.local(p.x,p.y+.003,p.z,p.yaw),p.phase,p.move,t,0,p.flying,0,
      {...p,flight:p.flying,camera:{balance:1,footing},detail:o.detail==='fine'});
  for(const [k,a] of Object.entries(surfaces)){
    assert(a.area>0,'Missing mesh '+k);marks[k]=a.sum.map(v=>v/a.area);
  }
  marks.bagAll=mix(marks.bag,marks.strap,surfaces.strap.area/(surfaces.strap.area+surfaces.bag.area));
  marks.pelvis=mix(marks.Rhip,marks.Lhip);
  for(const k of sides){
    const f=feet[k];assert(f.heel.length>=16&&f.sole.length>=32,'Missing contact rings');
    marks[k+'sole']=mix(f.heel.reduce((a,b)=>a[2]>b[2]?a:b),f.sole.reduce((a,b)=>a[2]<b[2]?a:b));
    assert(abs(dist(marks[k+'hip'],marks[k+'knee'])-.452)<1e-5&&
           abs(dist(marks[k+'knee'],marks[k+'ankle'])-.448)<1e-5,'Leg length mismatch');
  }
  assert(Object.values(marks).flat().every(Number.isFinite));
  const ground=min(low(feet.L.sole),low(feet.L.heel)),free=min(low(feet.R.sole),low(feet.R.heel));
  return {marks,ground,free,patch:feet.L.sole.concat(feet.L.heel),forefoot:low(feet.L.sole),
    heel:low(feet.L.heel),triangles:shoeTriangles,L:surfaces.Lshoe,R:surfaces.Rshoe};
}
// Exact convex hull of loaded shoe patches in the ground plane.
const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
function hull(points){
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
  const half=list=>{const out=[];for(const p of list){
    while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();
    out.push(p);
  }return out.slice(0,-1)};
  return half(sorted).concat(half(sorted.reverse()));
}
function signedMargin(poly,p){
  if(poly.length<3)return null;
  let distance=Infinity,inside=true;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[2]-a[2];
    if(cross(a,b,p)<0)inside=false;
    const w=max(0,min(1,((p[0]-a[0])*dx+(p[2]-a[2])*dz)/(dx*dx+dz*dz)));
    distance=min(distance,hypot(p[0]-a[0]-w*dx,p[2]-a[2]-w*dz));
  }
  return inside?distance:-distance;
}


// Same body fractions and longitudinal interpolation as test/pose.cjs.
// Compare the original landmarks to mesh-measured centers separately.
const weights={head:6.68,trunk:42.57};
for(const s of sides)for(const [n,w] of Object.entries({upperArm:2.55,foreArm:1.38,hand:.56,thigh:14.78,calf:4.81,foot:1.29}))weights[s+n]=w;
const massTotal=Object.values(weights).reduce((a,b)=>a+b,0);
const bodyWeights=Object.fromEntries(Object.entries(weights).map(([k,v])=>[k,v/massTotal]));
function segments(m,legacy=false){
  const a={head:m.head,trunk:mix(m.neck,m.pelvis,.4151),bag:m.bag,bagAll:m.bagAll};
  for(const s of sides){
    const point=k=>m[s+k];
    a[s+'upperArm']=mix(point('shoulder'),point('elbow'),.5754);
    a[s+'foreArm']=mix(point('elbow'),point('wrist'),.4559);
    a[s+'hand']=point(legacy?'proxy':'hand');
    a[s+'thigh']=mix(point('hip'),point('knee'),.3612);
    a[s+'calf']=mix(point('knee'),point('ankle'),.4416);
    a[s+'foot']=mix(point(legacy?'sole':'shoe'),point('ankle'),.33);
  }
  return a;
}
// ZMP of point masses, Y up. Take moments about the character's ground
// origin. n cross (M - P cross F) = 0 and n dot P = 0 give P=n cross M/(n dot F).
// No intrinsic spin moments or external forces other than gravity/contact.
function groundPoint(positions,accelerations,masses,n=normal){
  const force=zero(),com=zero(),m=zero();
  let total=0;
  for(const [k,w] of Object.entries(masses)){
    const r=positions[k],a=accelerations[k],f=[a[0]*w,(gravity+a[1])*w,a[2]*w];
    total+=w;
    for(let i=0;i<3;i++){
      const j=(i+1)%3,t=(i+2)%3;
      force[i]+=f[i];com[i]+=w*r[i];m[i]+=r[j]*f[t]-r[t]*f[j];
    }
  }
  const fn=dot(n,force);
  assert(fn>0,'No positive normal reaction');
  const point=cross3(n,m).map(v=>v/fn);
  const residual=cross3(n,diff(m,cross3(point,force)));
  assert(abs(dot(point,n))<1e-10&&hypot(...residual)<1e-10,'Moment or plane mismatch');
  return {com:com.map(x=>x/total),point,
    normalRatio:fn/(gravity*total),shearRatio:hypot(...cross3(n,force))/fn};
}
function second(points,h){
  const [u,v,r,w,z]=points,d1=(w-r)+(v-r),d2=(z-r)+(u-r);
  return [d1/(h*h),(16*d1-d2)/(12*h*h),d2/(4*h*h)];
}
function selfTest(){
  const pos={a:[.13,1.2,-.07]},mass={a:1};
  const rest=groundPoint(pos,{a:zero()},mass);
  assert(dist(rest.point,down(pos.a))<1e-12);
  const moving=groundPoint(pos,{a:[.12,.1,-.03]},mass,[0,1,0]);
  const expected=[.13-1.2*.12/(gravity+.1),0,-.07+1.2*.03/(gravity+.1)];
  assert(dist(moving.point,expected)<1e-12);
  const multi=groundPoint({a:[1,1,0],b:[-1,2,.4]},{a:zero(),b:zero()},{a:1,b:3});
  assert(dist(multi.point,down([-.5,0,.3]))<1e-12);
  const testN=unit([.13,1,-.21]),a=[.16,-.03,.2],f=[a[0],a[1]+gravity,a[2]];
  const hit=pos.a.map((v,i)=>v-f[i]*dot(testN,pos.a)/dot(testN,f));
  assert(dist(hit,groundPoint(pos,{a},mass,testN).point)<1e-12);
  assert(second([-2,-1,0,1,2].map(t=>.5*4*(t/hz)**2+2*t/hz+.3),1/hz).every(x=>abs(x-4)<1e-9));
  const square=hull([[-1,0,-1],[1,0,1],[-1,0,1],[1,0,-1]]);
  assert(abs(signedMargin(square,[.2,0,.7])-.3)<1e-12&&signedMargin(square,[2,0,0])===-1);
}
selfTest();
const frames=[],ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
const p=ctrl.p,actor=createSnowActing(),motion=createTravelerMotion(p);
p.acting=actor.pose;actor.set('soft');actor.reset();p.z=0;
for(let i=1;i<=first+steps+2;i++){
  ctrl.step(1/hz,{});
  actor.tick(1/hz,{portrait:false,viewer:0,carry:true,walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
  motion.tick(1/hz);
  if(i<first-2)continue; // Real samples beyond both boundaries. Do not wrap the facial acting.
  const f=geometry(p,i/hz);
  f.t=i/hz;f.headYaw=p.acting.headYaw;f.xy=segments(f.marks);frames.push(f);
}
assert.equal(frames.length,steps+5);
const active=frames.slice(2,-2),cal=active[0],names=Object.keys(cal.xy);
const span=(a,fmt=decimal)=>[fmt(min(...a)),fmt(max(...a))];
const drift=max(...active.map(f=>max(...f.patch.map((v,i)=>dist(v,cal.patch[i])))));

const safety=[];
function expect(ok,message){if(!ok)safety.push(message)}
expect(drift<1e-7,'Support shoe drift >= 0.1 micrometre');
expect(active.every(f=>f.ground>=0&&max(f.heel,f.forefoot)<=.001),'Heel/forefoot gap outside 0..1 mm');
expect(active.every(f=>f.free>.20),'Raised shoe gap <= 200 mm');
// The bank is planar under the support shoe. Check this on the actual
// emitted geometry, and verify that the lowest rings include the minimum.
const shoe=[...new Set(cal.triangles.flat())],clear=new Map(shoe.map(p=>[p,clearance(p)]));
const lowest=min(...clear.values()),residual=max(...shoe.map(p=>abs(terrain(p)-down(p)[1])));
expect(residual<1e-6,'Bank height varies by more than 0.001 mm from local plane');
expect(abs(lowest-cal.ground)<1e-7,'A shoe triangle lies below the sole rings');
const vertices=cal.patch.map(p=>({p,gap:clearance(p)}));
function uniqueHull(points){
  const unique=new Map();
  for(const p of points)unique.set(p[0].toFixed(10)+' '+p[2].toFixed(10),p);
  return hull([...unique.values()]);
}
// Remove only the common rendering offset. Clip each emitted triangle
// against the relative clearance plane, including edge intersections.
// A second, conservative hull keeps just the pose.cjs lower-ring vertices.
function contact(width){
  const limit=lowest+width/1000+1e-12,points=[];
  for(const tri of cal.triangles)for(let i=0;i<3;i++){
    const a=tri[i],b=tri[(i+1)%3],ha=clear.get(a),hb=clear.get(b);
    if(ha<=limit)points.push(onBank(a));
    if((ha<=limit)!==(hb<=limit))points.push(onBank(mix(a,b,(limit-ha)/(hb-ha))));
  }
  const rings=vertices.filter(v=>v.gap<=limit).map(v=>v.p);
  const clipped=uniqueHull(points),sampled=uniqueHull(rings.map(onBank));
  const area=poly=>.5*poly.reduce((sum,a,i)=>sum+cross(zero(),a,poly[(i+1)%poly.length]),0);
  expect(area(clipped)>1e-6&&area(sampled)>1e-6,'Incomplete support at '+width+' mm');
  expect(sampled.every(p=>signedMargin(clipped,p)>=-1e-7),'Ring vertices outside triangle hull');
  return {width,clipped,sampled,xzReference:uniqueHull(rings),ringCount:rings.length,
    clippedAreaCm2:decimal(area(clipped)*1e4,3),sampledAreaCm2:decimal(area(sampled)*1e4,3)};
}
const bands=[1.5,1,.6].map(contact);
const baseline=[],scenarios=[0,.01,.03].map(ratio=>({ratio,observations:[]}));
const still=Object.fromEntries(names.map(k=>[k,zero()]));
for(let j=0;j<active.length;j++){
  const i=j+2,f=frames[i],acc=[{},{},{}];
  for(const name of names){
    for(const a of acc)a[name]=[];
    for(let axis=0;axis<3;axis++){
      const values=second([-2,-1,0,1,2].map(k=>frames[i+k].xy[name][axis]),1/hz);
      values.forEach((v,n)=>acc[n][name].push(v));
    }
  }
  const manual=groundPoint(segments(f.marks,true),still,bodyWeights);
  baseline.push(signedMargin(bands[0].xzReference,manual.point));
  for(const {ratio,observations} of scenarios){
    const masses={...bodyWeights,bag:ratio},fit=groundPoint(f.xy,acc[1],masses),pt=fit.point;
    const other=groundPoint(f.xy,acc[1],{...bodyWeights,bagAll:ratio});
    const central=groundPoint(f.xy,acc[0],masses),wide=groundPoint(f.xy,acc[2],masses);
    const planePos=uv(pt),staticPos=onBank(fit.com);
    const margins=bands.map(b=>({
      clipped:signedMargin(b.clipped,planePos),sampled:signedMargin(b.sampled,planePos),
      staticClipped:signedMargin(b.clipped,staticPos),staticSampled:signedMargin(b.sampled,staticPos)}));
    observations.push({...fit,t:f.t,margins,inertial:dist(pt,down(fit.com)),
      bagSensitivity:dist(pt,other.point),stepError:dist(pt,central.point),widerError:dist(pt,wide.point)});
  }
}
const shoes={};
for(const side of sides){
  const refs=active.map(f=>f[side]);
  const negative=refs.reduce((n,t)=>n+t.penetrating,0),peak=max(...refs.map(t=>t.residual));
  expect(negative===0,side+' shoe triangle crosses snow');
  expect(peak<1e-6,side+' shoe footprint not planar');
  shoes[side]={lowestClearanceMm:span(refs.map(t=>t.low),mm),
    trianglesPerFrame:span(refs.map(t=>t.n)),triangleSamples:refs.reduce((n,t)=>n+t.n,0),
    negativeTriangleSamples:negative,maxBankPlaneErrorMm:peak*1000};
}
const marginSpecMm=15; // Keep the same art-review buffer as test/pose.cjs.
const cases=scenarios.map(({ratio,observations:v})=>{
  const bounds=(k,fmt=mm)=>span(v.map(f=>f[k]),fmt);
  const result={bagToBodyPercent:ratio*100,
    contacts:bands.map((band,i)=>{
      const boundsFor=k=>span(v.map(f=>f.margins[i][k]),mm);
      const tightest=k=>v.reduce((a,b)=>a.margins[i][k]<b.margins[i][k]?a:b);
      const worst=tightest('sampled'),cut=tightest('clipped');
      const failureCount=v.filter(f=>Object.values(f.margins[i]).some(x=>!Number.isFinite(x)||x<=marginSpecMm/1000)).length;
      expect(!failureCount,'Margin under '+marginSpecMm+' mm, bag '+ratio*100+'%, band '+band.width+' mm');
      return {relativeBandMm:band.width,staticMm:boundsFor('staticClipped'),dynamicMm:boundsFor('clipped'),
        staticRingMm:boundsFor('staticSampled'),dynamicRingMm:boundsFor('sampled'),
        failures:failureCount,tightest:{timeSec:decimal(cut.t),pointMm:xyz(cut.point),
          ringTimeSec:decimal(worst.t),ringPointMm:xyz(worst.point)}};
    }),
    staticToDynamicShiftMm:bounds('inertial'),forceNormalOverCombinedWeight:bounds('normalRatio',v=>decimal(v,7)),
    tangentialToNormalForceRatio:bounds('shearRatio',v=>decimal(v,7)),maxBagHardwareSensitivityMm:bounds('bagSensitivity')[1],
    maxThreePointVsFivePointMm:bounds('stepError')[1],maxTwoStepVsFivePointMm:bounds('widerError')[1]};
  if(o.trace)result.frames=v.map(f=>({t:decimal(f.t),centerMm:xyz(f.com),zmpMm:xyz(f.point),
    clippedMarginsMm:f.margins.map(m=>mm(m.clipped)),ringMarginsMm:f.margins.map(m=>mm(m.sampled))}));
  return result;
});
const report={
  input:{sha256:stamp,detail:o.detail,acting:'soft',carry:true,hz,frames:active.length,startSec:cal.t,endSec:active.at(-1).t},
  bank:{stage:{x:X,z:Z,yaw,elevation},gradient:footing,slopeDegrees:decimal(Math.acos(normal[1])*180/Math.PI),
    normal,viewerAxes:'Player-local +Y up; +X character left, -Z forward. Terrain at player origin is Y=0.'},
  contact:{shoes,supportFoot:'L',driftMm:mm(drift),heelGapMm:span(active.map(f=>f.heel),mm),
    forefootGapMm:span(active.map(f=>f.forefoot),mm),maxHeelVsForefootDifferenceMm:mm(max(...active.map(f=>abs(f.heel-f.forefoot)))),
    referencePoseStaticXZmm:span(baseline,mm),bands:bands.map(b=>({relativeMm:b.width,absoluteCeilingMm:mm(lowest)+b.width,
      ringVertices:b.ringCount,clippedAreaCm2:b.clippedAreaCm2,ringAreaCm2:b.sampledAreaCm2,
      clippedHullMm:b.clipped.map(p=>xyz(fromUV(p))),ringHullMm:b.sampled.map(p=>xyz(fromUV(p)))}))},
  assumptions:{
    massFractions:bodyWeights,
    landmarks:'14 body points, fractions and interpolation from test/pose.cjs. Mesh-area centroids of hands and shoes; shoe to ankle at 33%. Bag panel and lower shell area centroid. Hardware included separately for sensitivity.',
    forces:'g=9.80665 m/s^2. Five-point central acceleration with two real frames before and after each endpoint. F=sum(m*(a+g*up)), M=sum(r cross F_i) about local snow origin. ZMP=(n cross M)/(n dot F).',
    support:'Shoe vertex, edge midpoint and face center heights tested against env.height. Vertical gap bands start at the minimum sole clearance. Project the clipped triangles and the original contact-ring vertices vertically to the bank. Distances are Euclidean in the tangent plane, positive inside.',
    limits:'Animation estimate. Assumes load sharing within each relative band. No contact-pressure measurement, foot compliance, free bag swing, wind forces, separate garment mass or segment spin moments.'
  },
  cases,marginSpecMm,issues:safety
};
const json=JSON.stringify(report,null,o.trace?0:2)+'\n';
if(o.out)fs.writeFileSync(path.join(__dirname,o.out),json);else process.stdout.write(json);
if(o.strict&&safety.length){console.error(safety.join('\n'));process.exitCode=1}
