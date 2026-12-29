'use strict';
// node test/pose.cjs [source-dir] [--detail both|fine|low] [--strict] [--cycle 6] [--flat]
// --cycle samples the entire 24-second balance cycle at the given rate.
// Single-foot portrait above the actual lake bank. Reuse balance.cjs landmark conventions
// and approximate segment masses (de Leva 1996, doi:10.1016/0021-9290(95)00178-6).
// Body COM only: clothing, bag mass and contact forces are unknown.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {intersects}=require('./intersections.cjs');
const {values:o,positionals}=require('node:util').parseArgs({allowPositionals:true,options:{
  source:{type:'string'},detail:{type:'string',default:'both'},strict:{type:'boolean'},flat:{type:'boolean'},cycle:{type:'string'}
}});
const hz=Number(o.cycle||0);
if(o.cycle!=null)assert(hz>=1&&60%hz===0,'--cycle should divide 60 Hz');
const log=hz?()=>{}:console.log;
const root=path.resolve(o.source||positionals[0]||path.join(__dirname,'..'));
assert(positionals.length<=1&&!(positionals[0]&&o.source));
assert(['both','fine','low'].includes(o.detail),'Expected --detail both|fine|low');
const {abs,min,max,hypot}=Math,sides=['R','L'],which=s=>s>0?'L':'R';
const mix=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t),dist=(a,b)=>hypot(...a.map((v,i)=>v-b[i]));
const mm=x=>(x*1000).toFixed(2),file=n=>path.join(root,'journey',n+'.js');
global.window=global;
for(const n of ['drawing','skyway','footwork','leap','control','acting','rig','face','features','locks','motion'])require(file(n));

// Read the real posed meshes in memory. Both sleeve() and carry() send
// their final anchors to woolSleeve(). Stop the sleeve at the hand call.
const g=artist();
let b,feet,groups,part,waist;
const probe={
  leg(g,s,hip,knee,ankle,foot){
    const side=which(s);
    for(const [key,p] of Object.entries({hip,knee,ankle}))b[side+key]=g.p(...p);
    feet[side]={foot,sole:[],heel:[]};
  },
  ring(g,N,i,ring){
    if(i>1)return;
    for(const f of Object.values(feet))if(f.foot===g)(N===16?f.heel:f.sole).push(...ring);
  },
  arm(g,s,shoulder,elbow,wrist,held){
    assert(held,'Expected both arms in carry pose');
    const side=which(s);part=side+'sleeve';
    for(const [key,p] of Object.entries({shoulder,elbow,wrist}))b[side+key]=g.p(...p);
  },
  coat(g,surface){
    waist=max(...Array.from({length:64},(_,i)=>g.p(...surface(i*Math.PI/32,0))[1]));
    b.chest=g.p(...surface(0,-.323));
  },
  section(name){part=name},
  head(h,q){
    b.head=h.p(0,1.714,.004);b.neck=q.p(0,1.495,0);
    b.Leye=h.p(.045,1.72,-.1);b.Reye=h.p(-.045,1.72,-.1);
  }
};
const drawHand=window.drawSnowHand;
window.drawSnowHand=(g,s,elbow,wrist,dir,...args)=>{
  part=which(s)+'hand';
  b[part]=g.p(...wrist.map((v,i)=>v+.076*dir[i]/hypot(...dir)));
  try{return drawHand(g,s,elbow,wrist,dir,...args)}finally{part=null}
};
let code=fs.readFileSync(file('traveler'),'utf8');
function at(anchor,hook){
  assert.equal(code.split(anchor).length,2,'Refresh anchor '+anchor);
  code=code.replace(anchor,hook+anchor);
}
at('if(prev)band(g,prev,ring,g.p(x,y,z),col);','observe.ring(g,N,i,ring);');
at("for(const {ring,tone} of shellRows){",'observe.coat(g,surface);');
at('const grip=[[',"observe.section('grip');");
at("mesh.sink.section?.('face');",'observe.head(h,q);return;');
for(const [name,hook] of [['winterLeg','observe.leg(g,s,hip,knee,heel,foot);'],
                          ['winterBag',"observe.section('bag');"],
                          ['woolSleeve','observe.arm(q,s,shoulder,elbow,wrist,held);']]){
  const re=new RegExp('function '+name+'\\([^)]*\\)\\s*\\{','g');
  assert.equal((code.match(re)||[]).length,1,'Refresh '+name);code=code.replace(re,'$&'+hook);
}
Function('observe',code)(probe);
if(process.env.WINTER_COAT){
  snowWardrobe.wear({coat:process.env.WINTER_COAT});
  assert.equal(snowWardrobe.current().coat,process.env.WINTER_COAT);
}
if(!o.flat)for(const n of ['trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])require(file(n));
const env=o.flat?{height:()=>0}:buildValley();
const {x:X,z:Z,yaw,footing}=snowOutfitStage(env);
const ct=Math.cos(yaw),st=Math.sin(yaw),zero=env.height(X,Z);
const clearance=([x,y,z])=>y+zero-env.height(X+x*ct-z*st,Z+x*st+z*ct);
log('Bank slopes',footing.x.toFixed(5),footing.z.toFixed(5));
g.sink.section=probe.section;
g.sink.add=(a,b,c)=>{
  const list=groups[part];if(!list)return;
  const y=min(a[1],b[1],c[1]);if(part==='top'&&y>waist+1e-6)return;
  list.push({a,b,c,y,Y:max(a[1],b[1],c[1]),x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])});
};
g.sink.flat=(a,b,c,d)=>{g.sink.add(a,b,c);if(d)g.sink.add(a,c,d)};

// Label faces by the dominant skin joint on at least two corners. Read
// the same packed topology as the renderer. Finger IDs are unchanged by
// reversing triangle winding for the other hand. Exclude the cuff ring.
const digits=['Index','Middle','Ring','Little','Thumb'];
function fingerFaces(){
  const code=fs.readFileSync(file('rig'),'utf8');
  const marker='// Articulated hands',hand=code.slice(code.indexOf(marker));
  assert(hand.startsWith(marker)&&hand.includes('})({'),'Refresh hand geometry reader');
  const block=hand.slice(hand.lastIndexOf('})({')+3,hand.lastIndexOf(');'));
  const data=JSON.parse(block),faces=Buffer.from(data.faces,'base64'),skin=Buffer.from(data.skin,'base64');
  const joint=i=>{
    const start=faces.readUInt16LE(2*i)*8;
    if(start>=skin.length)return -1;
    let k=0;
    for(let j=1;j<4;j++)if(skin[start+4+j]>skin[start+4+k])k=j;
    return Math.floor((skin[start+k]-1)/3);
  };
  const groups=digits.map(()=>[]);
  for(let i=0;i<faces.length/2;i+=3){
    const a=joint(i),b=joint(i+1),c=joint(i+2);
    const finger=a===b||a===c?a:b===c?b:-1;
    if(finger>=0)groups[finger].push(i/3);
  }
  assert(groups.every(g=>g.length>20),'Missing finger weights in hand rig');
  return groups;
}
const fingerIds=fingerFaces();
// Only non-neighbouring triangles can signal a folded finger or wrist.
// Keep the current bounds broad enough to include every possible pair.
function selfCrossing(hand){
  const sorted=hand.slice().sort((p,q)=>p.y-q.y);
  for(let j=0;j<sorted.length;j++){
    const p=sorted[j];
    for(let k=j+1;k<sorted.length&&sorted[k].y<=p.Y;k++){
      const q=sorted[k];
      if(p.a===q.a||p.a===q.b||p.a===q.c||p.b===q.a||p.b===q.b||p.b===q.c||
        p.c===q.a||p.c===q.b||p.c===q.c)continue;
      if(intersects(p,q))return true;
    }
  }
  return false;
}

// For disjoint triangles a closest pair is vertex/face or edge/edge.
// Include endpoints of the finite segments, also for degenerate faces.
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],sat=x=>max(0,min(1,x));
function faceGap2(p,{a,b,c}){
  const u=sub(b,a),v=sub(c,a),w=sub(p,a);
  const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w),den=A*C-B*B;
  const s=C*D-B*E,t=A*E-B*D;
  if(den<=1e-14*A*C||s<0||t<0||s+t>den)return Infinity;
  const d=w.map((x,i)=>x-(s*u[i]+t*v[i])/den);
  return dot(d,d);
}
function edgeGap2(a,b,c,d){
  const u=sub(b,a),v=sub(d,c),w=sub(a,c);
  const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w),den=A*C-B*B;
  let s=den>1e-14*A*C?sat((B*E-C*D)/den):0,t=C?(B*s+E)/C:0;
  if(!C||t<0||t>1){t=sat(t);s=A?sat((B*t-D)/A):0}
  const delta=w.map((x,i)=>x+s*u[i]-t*v[i]);
  return dot(delta,delta);
}
function nearest(hand,grip){
  let best=Infinity;
  for(const p of hand)for(const q of grip){
    const x=max(0,p.x-q.X,q.x-p.X),y=max(0,p.y-q.Y,q.y-p.Y),z=max(0,p.z-q.Z,q.z-p.Z);
    if(x*x+y*y+z*z>=best)continue;
    if(intersects(p,q))return 0;
    const a=[p.a,p.b,p.c],b=[q.a,q.b,q.c];
    for(let i=0;i<3;i++){
      best=min(best,faceGap2(a[i],q),faceGap2(b[i],p));
      for(let j=0;j<3;j++)best=min(best,edgeGap2(a[i],a[(i+1)%3],b[j],b[(j+1)%3]));
    }
  }
  return Math.sqrt(best);
}
// Reject disjoint batches before testing each actual pair of triangles.
function batches(list){
  if(list.boxes)return list.boxes;
  list.boxes=[];
  for(let i=0;i<list.length;i+=28){
    const tris=list.slice(i,i+28),box={tris,x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity};
    for(const p of tris){
      box.x=min(box.x,p.x);box.y=min(box.y,p.y);box.z=min(box.z,p.z);
      box.X=max(box.X,p.X);box.Y=max(box.Y,p.Y);box.Z=max(box.Z,p.Z);
    }
    list.boxes.push(box);
  }
  return list.boxes;
}
function crossings(a,b){
  let count=0;
  const other=batches(b);
  for(const u of batches(a))for(const v of other){
    if(v.X<u.x||u.X<v.x||v.Y<u.y||u.Y<v.y||v.Z<u.z||u.Z<v.z)continue;
    for(const p of u.tris)for(const q of v.tris)if(intersects(p,q))count++;
  }
  return count;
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

const stats={},anchor={};
function range(name,value){
  assert(Number.isFinite(value),name);
  const r=stats[name]??=[Infinity,-Infinity];r[0]=min(r[0],value);r[1]=max(r[1],value);
}
function check(p,detail,time){
  b={};feet={};part=null;waist=NaN;g.reset();
  groups={top:[],hips:[],leftLeg:[],rightLeg:[],leftShorts:[],rightShorts:[],Rsleeve:[],Lsleeve:[],
    Rhand:[],Lhand:[],bag:[],grip:[]};
  drawTraveler(g.local(p.x,p.y+.003,p.z,p.yaw),p.phase,p.move,time,0,p.flying,0,
    {...p,flight:p.flying,camera:{balance:1,footing},detail});
  const mass=[0,0,0],load=[],errors=[];let total=0;
  function add(w,pt){total+=w;for(let i=0;i<3;i++)mass[i]+=w*pt[i]}
  b.pelvis=mix(b.Rhip,b.Lhip);
  add(6.68,b.head);add(42.57,mix(b.neck,b.pelvis,.4151));
  log(detail?'fine':'low','(mm, R raised, L support)');
  for(const side of sides){
    const j=name=>b[side+name],{sole,heel}=feet[side];
    assert(sole.length>=32&&heel.length>=16,'Missing shoe contact rings');
    const center=mix(heel.reduce((a,v)=>a[2]>v[2]?a:v),sole.reduce((a,v)=>a[2]<v[2]?a:v));
    add(2.55,mix(j('shoulder'),j('elbow'),.5754));add(1.38,mix(j('elbow'),j('wrist'),.4559));
    add(.56,j('hand'));add(14.78,mix(j('hip'),j('knee'),.3612));
    add(4.81,mix(j('knee'),j('ankle'),.4416));add(1.29,mix(center,j('ankle'),.33));
    const thigh=dist(j('hip'),j('knee')),shin=dist(j('knee'),j('ankle'));
    const floor=ring=>min(...ring.map(clearance)),ground=min(floor(heel),floor(sole));
    // Measure against the actual world triangles, not a horizontal plane
    // through the character origin. Require both edges within one mm.
    if(side==='L'){
      if(ground<0||max(floor(heel),floor(sole))>.001)errors.push('shoe not flush with bank');
      load.push(...[...sole,...heel].filter(v=>clearance(v)<=ground+.0015));
    }else if(ground<.2)errors.push('raised shoe clips terrain');
    log(' ',side,'thigh/shin',mm(thigh),mm(shin),'heel/sole gap',mm(floor(heel)),mm(floor(sole)));
    if(hz){
      range(side+'Shoe',ground*1e3);range(side+'Thigh',thigh*1e3);range(side+'Shin',shin*1e3);
      range(side+'ToeGap',floor(sole)*1e3);range(side+'HeelGap',floor(heel)*1e3);
      if(side==='L'){
        const loaded=[...sole,...heel];anchor[detail]??=loaded;
        const drift=max(...loaded.map((v,i)=>dist(v,anchor[detail][i])));
        range('soleDrift',drift*1e3);
        if(drift>1e-7)errors.push('support shoe drift '+mm(drift));
      }
    }
  }
  b.com=mass.map(v=>v/total);
  assert(Object.values(b).every(pt=>pt.length===3&&pt.every(Number.isFinite))&&Number.isFinite(waist));
  const margin=signedMargin(hull(load),b.com);
  if(!(margin>.015))errors.push('COM margin below 15 mm');
  log('  body COM XZ',mm(b.com[0]),mm(b.com[2]),'shoe margin',margin==null?'none':mm(margin));
  const {top,Rhand,Lhand,bag,grip,...others}=groups;
  for(const [name,mesh] of Object.entries(groups))assert(mesh.length,'Missing mesh '+name);
  // The wide front panel hangs behind both straps and the bag body.
  for(const [name,mesh] of Object.entries({...others,bag,grip})){
    const count=crossings(top,mesh);
    if(count)errors.push('hem x '+name+' '+count+' triangle pairs');
  }
  log('  hem',top.length,'triangles vs hips, legs, sleeves and bag');
  const hands=crossings(Rhand,Lhand);
  if(hands)errors.push('R x L hands '+hands+' triangle pairs');
  log('  hand / hand crossings',hands);
  for(const side of sides){
    const hand=groups[side+'hand'],hits=crossings(hand,bag)+crossings(hand,grip);
    // A close thumb alone must not hide a floating grip. Check the
    // actual triangle surface of each loaded digit through the entire pose.
    if(selfCrossing(hand))errors.push(side+' hand crosses itself');
    const gaps=fingerIds.map((ids,i)=>{
      const d=nearest(ids.map(id=>hand[id]),grip);
      const key=side+digits[i];
      if(!(d>0&&d<.001))errors.push(key+' / leather gap '+mm(d)+' mm');
      if(hz)range(key+'Gap',d*1e3);
      return d;
    });
    log(' ',side,'index / middle / ring / little / thumb (mm)',gaps.map(mm).join(' '));
    const gap=nearest(hand,grip);
    if(crossings(hand,top))errors.push(side+' hand x coat hem');
    if(hits)errors.push(side+' hand x bag '+hits+' triangle pairs');
    if(!(gap<=.002))errors.push(side+' hand misses grip by '+mm(gap)+' mm');
    log(' ',side,'hand / bag crossings',hits,'grip gap',mm(gap),'mm');
    if(hz)range(side+'Grip',gap*1e3);
  }
  if(hz){
    range('margin',margin*1e3);
    b.bag=bag[0].a;
    for(const k of ['com','pelvis','chest','head','Rknee','Rankle','bag']){
      b[k].forEach((v,i)=>range(k+'XYZ'[i],v*1e3));
    }
    for(const k of ['shoulder','eye']){
      const [x,y,z]=sub(b['L'+k],b['R'+k]);range(k+'RollDeg',Math.atan2(y,hypot(x,z))*180/Math.PI);
    }
    if(errors.length)console.error(time,detail?'fine':'low',errors);
  }
  log(' ',errors.length?errors.join(', '):'OK');
  return errors;
}
const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
const p=ctrl.p,actor=createSnowActing(),motion=createTravelerMotion(p);
p.acting=actor.pose;actor.set('soft');actor.reset();p.z=0;
let count=0;
for(let i=1;i<=51+(hz?24*60:0);i++){
  ctrl.step(1/60,{});
  actor.tick(1/60,{portrait:false,viewer:0,carry:true,walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
  motion.tick(1/60);
  if(i<51||hz&&(i-51)%(60/hz))continue;
  for(const detail of [true,false]){
    if(o.detail!=='both'&&o.detail!==(detail?'fine':'low'))continue;
    count++;
    if(check(p,detail,i/60).length&&o.strict)process.exitCode=1;
  }
}
if(hz){
  console.log('24 s at',hz,'Hz,',count,'pose checks, mm except angles');
  for(const [k,[lo,hi]] of Object.entries(stats))console.log(k,lo.toFixed(4),hi.toFixed(4),'span',(hi-lo).toFixed(4));
}
