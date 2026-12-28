'use strict';
// Inspect the geometry sent to the renderer, not a copy of the gait equations.
// node test/balance.cjs [source-dir] [--fps 120] [--seconds 5] [--json balance.json] [--csv frames.csv]
// --strict checks geometry and contact invariants. --require-motion also
// rejects locked bone/torso axes. --full generates the unabridged mesh.
// Walk and run start from a settled stand. All distances refer to level ground.
// A mass-weighted reconstruction is a proxy, not a measured center of pressure.
// Segment masses approx. de Leva 1996, doi:10.1016/0021-9290(95)00178-6.
// The character's head, hands, feet and costume are stylized. Their centers
// use local landmarks rather than pretending to be clinical measurements.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {values:o,positionals}=parseArgs({allowPositionals:true,options:{
  source:{type:'string'},fps:{type:'string',default:'120'},seconds:{type:'string',default:'5'},
  json:{type:'string'},csv:{type:'string'},strict:{type:'boolean'},full:{type:'boolean'},'require-motion':{type:'boolean'}
}});
const root=path.resolve(o.source||positionals[0]||path.join(__dirname,'..')),fps=+o.fps,seconds=+o.seconds;
assert(positionals.length<=1&&!(positionals[0]&&o.source));
assert(Number.isInteger(fps)&&fps>=24&&fps<=480&&seconds>=3&&seconds<=60);
global.window=global;
const file=n=>path.join(root,'journey',n+'.js');
for(const n of ['drawing','skyway','footwork','leap','control','acting','rig','face','features','locks','motion'])require(file(n));
const {min,max,abs,round,sin,cos,hypot,atan2,sqrt,PI}=Math;
const deg=180/PI,tau=2*PI,mm=1000,dt=1/fps,substeps=Math.ceil(dt*60-1e-7);
const sides=['R','L'],mean=a=>a.reduce((v,b)=>v+b,0)/a.length;
const span=a=>max(...a)-min(...a),std=a=>{const m=mean(a);return sqrt(mean(a.map(v=>(v-m)**2)))};
const q=(x,k=2)=>x==null?null:+x.toFixed(k);
const mix=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const length=(a,b)=>hypot(...sub(a,b));
const low=pts=>min(...pts.map(v=>v[1]));
const link=(a,b)=>({yaw:deg*atan2(b[2]-a[2],b[0]-a[0]),roll:deg*atan2(b[1]-a[1],hypot(b[2]-a[2],b[0]-a[0]))});
function corr(a,b){
  const u=mean(a),v=mean(b),s=std(a)*std(b);
  return s<1e-11?null:q(mean(a.map((x,k)=>(x-u)*(b[k]-v)))/s,4);
}
let body,feet;
const collect={
  leg(g,s,hip,knee,ankle,foot){
    const k=s>0?1:0;
    for(const [name,p] of Object.entries({hip,knee,ankle}))body[sides[k]+name]=g.p(...p);
    feet[k]={foot,sole:[],heel:[]};
  },
  arm(g,s,shoulder,elbow,wrist){
    const side=sides[s>0?1:0];
    for(const [name,p] of Object.entries({shoulder,elbow,wrist}))body[side+name]=g.p(...p);
  },
  ring(g,N,i,ring){
    const f=feet.find(f=>f?.foot===g);
    if(f&&i<2)(N===16?f.heel:f.sole).push(...ring);
  },
  chest(g,surface){
    // Read a middle coat row on either side as a separate visible marker
    // pair. Its motion need not match the neck or sleeve anchors.
    body.coatR=g.p(...surface(1.5*PI,-.323));
    body.coatL=g.p(...surface(.5*PI,-.323));
    body.sternum=mix(body.coatL,body.coatR);
  },
  head(h,q){
    body.chest=q.p(0,1.351,0);body.neck=q.p(0,1.495,0);
    body.head=h.p(0,1.714,.004);body.gaze=h.p(0,1.718,-.106);
    body.headR=h.p(-.062,1.718,.003);body.headL=h.p(.062,1.718,.003);
    body.crown=h.p(0,1.881,.009);
  }
};
const hand=window.drawSnowHand;
if(hand)window.drawSnowHand=function(g,s,elbow,wrist,dir,...rest){
  const side=sides[s>0?1:0];
  body[side+'hand']=g.p(...wrist.map((v,i)=>v+.076*dir[i]/hypot(...dir)));
  if(o.full)hand(g,s,elbow,wrist,dir,...rest);
};
// All probes are injected into an in-memory string. A changed anchor fails
// visibly. --full keeps all original mesh work to verify the fast path.
let code=fs.readFileSync(file('traveler'),'utf8');
function before(anchor,probe){
  assert.equal(code.split(anchor).length,2,'Refresh probe at '+anchor);
  code=code.replace(anchor,probe+anchor);
}
function entry(name,probe){
  const re=new RegExp('function '+name+'\\([^)]*\\)\\s*\\{','g');
  assert.equal((code.match(re)||[]).length,1,'Refresh entry probe '+name);
  code=code.replace(re,'$&'+probe);
}
entry('winterLeg','observe.leg(g,s,hip,knee,heel,foot);'+(o.full?'':'return;'));
entry('woolSleeve','observe.arm(q,s,shoulder,elbow,wrist);'+(o.full?'':'return;'));
before("const wool=material(g,'melton'),rows=",'observe.chest(g,surface);'+(o.full?'':'return;'));
before('if(prev)band(g,prev,ring,g.p(x,y,z),col);','observe.ring(g,N,i,ring);');
before("mesh.sink.section?.('face');",'observe.head(h,q);'+(o.full?'':'return;'));
if(!o.full)for(const name of ['cape','winterScarf']){
  const pattern=new RegExp('function '+name+'\\([^)]*\\)\\s*\\{');
  assert(pattern.test(code),name);code=code.replace(pattern,'$&return;');
}
Function('observe',code)(collect);
const g=artist();
if(!o.full){g.sink.add=()=>{};g.sink.flat=()=>{}}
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
function reconstruct(p,t){
  body={};feet=[];g.reset();
  const cam={};
  // Same local transform as field.js. Keep X lateral and -Z forward.
  drawTraveler(g.local(p.x,p.y+.003,p.z,p.yaw),p.phase,p.move,t,0,p.flying,0,
    {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,acting:p.acting,motion:p.motion,camera:cam,
     flight:p.flying,grounded:p.grounded,detail:true});
  assert(abs(p.yaw)<1e-6,'Only straight, flat-ground scenes are supported');
  const b=body;
  b.pelvis=mix(b.Rhip,b.Lhip);b.shoulders=mix(b.Rshoulder,b.Lshoulder);
  const mass=[0,0,0];let total=0;
  function add(weight,point){total+=weight;for(let i=0;i<3;i++)mass[i]+=weight*point[i]}
  add(6.68,b.head);
  // Center the trunk on its measured chest/hip axis. Approximate the
  // suprasternal notch by the base of the neck.
  add(42.57,mix(b.neck,b.pelvis,.4151));
  const load=[],shoe=[];
  for(let k=0;k<2;k++){
    const side=sides[k],f=feet[k],step=p.steps.feet[k],j=name=>b[side+name];
    assert(f.sole.length>=32&&f.heel.length>=16,'Unrecognized shoe mesh');
    const toe=f.sole.reduce((a,v)=>a[2]<v[2]?a:v),heel=f.heel.reduce((a,v)=>a[2]>v[2]?a:v);
    b[side+'toe']=toe;b[side+'heel']=heel;
    const center=mix(heel,toe);
    b[side+'shoe']=center;
    if(!j('hand'))b[side+'hand']=mix(j('elbow'),j('wrist'),1.28);
    add(2.55,mix(j('shoulder'),j('elbow'),.5754));
    add(1.38,mix(j('elbow'),j('wrist'),.4559));
    add(.56,j('hand'));
    add(14.78,mix(j('hip'),j('knee'),.3612));
    add(4.81,mix(j('knee'),j('ankle'),.4416));
    add(1.29,mix(center,j('ankle'),.33));
    const ground=min(low(f.sole),low(f.heel));
    // The model has a 7 mm forefoot/heel relief. A 9 mm band covers both
    // nominal support rings when flat. No pressure or ground force is inferred.
    const planted=!!step.support;
    if(planted)for(const v of [...f.sole,...f.heel])if(v[1]<=ground+.009)load.push(v);
    shoe.push({planted,ground,heel:low(f.heel),forefoot:low(f.sole),center,
      anchor:[step.X,0,step.Z],tilt:step.tilt});
  }
  assert(abs(total-100)<.02);
  b.com=mass.map(c=>c/total);
  const support=shoe.filter(x=>x.planted),count=support.length;
  const sign=count===1?(shoe[1].planted?1:-1):0;
  const hip=link(b.Rhip,b.Lhip),shoulder=link(b.Rshoulder,b.Lshoulder),head=link(b.headR,b.headL),coat=link(b.coatR,b.coatL);
  const forward=sub(b.gaze,b.head);
  const sample={t,speed:p.speed,phase:p.steps.phase,body:b,shoe,count,sign,
    hipYaw:hip.yaw,hipRoll:hip.roll,shoulderYaw:shoulder.yaw,shoulderRoll:shoulder.roll,
    coatRoll:coat.roll,coatYaw:coat.yaw,coatRelativeRoll:shoulder.roll-coat.roll,
    thighDz:(b.Lknee[2]-b.Lhip[2])-(b.Rknee[2]-b.Rhip[2]),
    armDz:(b.Lelbow[2]-b.Lshoulder[2])-(b.Relbow[2]-b.Rshoulder[2]),
    headYaw:head.yaw,headRoll:head.roll,headPitch:deg*atan2(forward[1],hypot(forward[0],forward[2])),
    hipDy:b.Lhip[1]-b.Rhip[1],shoulderDy:b.Lshoulder[1]-b.Rshoulder[1],
    hipDz:b.Lhip[2]-b.Rhip[2],shoulderDz:b.Lshoulder[2]-b.Rshoulder[2],
    kneeDz:b.Lknee[2]-b.Rknee[2],wristDz:b.Lwrist[2]-b.Rwrist[2],
    ankleDz:b.Lankle[2]-b.Rankle[2],lean:deg*atan2(b.pelvis[2]-b.shoulders[2],b.shoulders[1]-b.pelvis[1]),
    baseMargin:count?signedMargin(hull(load),b.com):null,rootX:p.x,rootZ:p.z};
  for(const name of ['pelvis','chest','sternum','shoulders','head','com']){
    sample[name+'X']=b[name][0]-p.x;sample[name+'Y']=b[name][1];sample[name+'Z']=b[name][2]-p.z;
  }
  if(sign){
    sample.lateralGap=sign*(support[0].center[0]-b.com[0]);
    sample.forwardGap=support[0].center[2]-b.com[2];
  }
  assert(Object.values(b).every(pt=>pt.length===3&&pt.every(Number.isFinite)),'Non-finite landmark');
  return sample;
}
function take(mode){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,acting=createSnowActing(),motion=createTravelerMotion(p);
  p.acting=acting.pose;acting.set('auto');
  const seq=[],start=round(1.1*fps),end=round((seconds+1.75)*fps);
  for(let i=-start;i<=end;i++){
    const input=i<=0||mode==='stand'?{}:{forward:1,sprint:mode==='run'};
    // game.js subdivides long frames into steps no longer than 1/60 s.
    for(let n=0;n<substeps;n++){
      const step=dt/substeps;
      ctrl.step(step,input);
      acting.tick(step,{portrait:false,viewer:0,walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
      motion.tick(step);
    }
    if(i>=0)seq.push(reconstruct(p,(i+start)*dt));
  }
  for(let i=0;i<seq.length;i++)seq[i].t=i*dt;
  return seq;
}
function summarize(seq,mode){
  const moving=mode!=='stand',start=round(1.75*fps),frames=seq.slice(start);
  const events=[];let slip=0,maxGap=-Infinity,lowest=Infinity;
  for(let n=1;n<seq.length;n++)for(let k=0;k<2;k++){
    const a=seq[n-1].shoe[k],f=seq[n].shoe[k];
    if(a.planted&&f.planted)slip=max(slip,length(a.anchor,f.anchor));
    if(f.planted){maxGap=max(maxGap,f.ground);lowest=min(lowest,f.ground)}
    if(a.planted===f.planted)continue;
    events.push({i:n,k,t:seq[n].t,side:sides[k],kind:f.planted?'contact':'lift',
      edge:f.heel+.002<f.forefoot?'heel':f.forefoot+.002<f.heel?'forefoot':'flat',
      soleGap:mm*f.ground,lead:(seq[n].body.com[2]-f.center[2])*mm,
      across:(f.center[0]-seq[n].body.com[0])*(k?1:-1)*mm,anchor:f.anchor});
  }
  const strikes=events.filter(e=>e.kind==='contact'),steady=strikes.filter(e=>e.i>=start);
  const swaps=steady.slice(1).map((e,k)=>({duration:e.t-steady[k].t,
    length:steady[k].anchor[2]-e.anchor[2],width:abs(e.anchor[0]-steady[k].anchor[0]),
    alternating:e.side!==steady[k].side}));
  if(moving)assert(steady.length>=4,'Not enough measured footfalls for '+mode);
  const cycles=[];
  for(let j=2;j<steady.length;j++)if(steady[j].k===0&&steady[j-2].k===0)cycles.push(seq.slice(steady[j-2].i,steady[j].i));
  if(moving)assert(cycles.length,'No complete steady right stride in '+mode);
  const strides=cycles.flat(),sample=strides.length?strides:frames;
  const one=sample.filter(v=>v.count===1);
  const series=key=>sample.map(row=>row[key]);
  const mmpp=key=>q(mm*span(series(key))),avg=key=>q(mean(series(key))),range=key=>q(span(series(key)),3);
  const match=(x,y)=>corr(series(x),series(y));
  const share=n=>q(100*sample.filter(v=>v.count===n).length/sample.length);
  const meanKey=(a,k,f=1)=>a.length?q(f*mean(a.map(v=>v[k]))):null;
  const classifies=key=>one.length?q(100*one.filter(v=>v.sign*v[key]>0).length/one.length,1):null;
  const flags=[],faults=[];
  // A fitted fundamental is referenced to measured right foot contact,
  // not phase from the renderer. Phase is undefined for a frozen signal.
  function harmonic(key){
    if(!strides.length)return null;
    let x=0,y=0;
    for(const a of cycles){
      const mu=mean(a.map(row=>row[key]));
      for(let j=0;j<a.length;j++){
        const v=a[j][key]-mu;
        x+=v*cos(tau*j/a.length);y+=v*sin(tau*j/a.length);
      }
    }
    return hypot(x,y)/strides.length<1e-6?null:atan2(y,x);
  }
  const delay=(k,j)=>{
    const a=harmonic(k),b=harmonic(j);if(a==null||b==null)return null;
    const angle=b-a-PI;
    return q(atan2(sin(angle),cos(angle))*deg,2);
  };
  const levels={};
  for(const k of ['com','pelvis','chest','sternum','shoulders','head']){
    levels[k]={lateralMm:mmpp(k+'X'),verticalMm:mmpp(k+'Y'),depthMm:mmpp(k+'Z'),
      meanYmm:q(mm*mean(series(k+'Y'))),meanXmm:q(mm*mean(series(k+'X')))};
  }
  const support={doublePct:share(2),singlePct:share(1),flightPct:share(0),
    maxAnchorSlipMm:q(1000*slip,5),plantedSoleGapMm:[q(mm*lowest),q(mm*maxGap)]};
  if(moving){
    const singleStart=[];
    for(let j=1;j<sample.length;j++)if(sample[j].sign&&sample[j].sign!==sample[j-1].sign)singleStart.push(sample[j]);
    Object.assign(support,{comOnSupportSidePct:classifies('comX'),
      meanComToSupportSideMm:one.length?q(mm*mean(one.map(v=>v.sign*v.comX))):null,
      meanAxisGapMm:meanKey(one,'lateralGap',1000),entryAxisGapMm:meanKey(singleStart,'lateralGap',1000),
      foreAftMm:one.length?[q(mm*min(...one.map(v=>v.forwardGap))),q(mm*max(...one.map(v=>v.forwardGap)))]:null});
  }else{
    const margins=series('baseMargin');assert(margins.every(Number.isFinite),'No standing support hull');
    const ratio=sample.map(v=>(v.body.com[0]-v.shoe[0].center[0])/(v.shoe[1].center[0]-v.shoe[0].center[0]));
    support.minStaticMarginMm=q(mm*min(...margins));
    support.lateralPositionFromRightPct=q(mean(ratio)*100);
    const b=sample[0].body;
    support.stanceWidthMm=q(mm*abs(b.Lshoe[0]-b.Rshoe[0]));
    support.staggerMm=q(mm*abs(b.Lshoe[2]-b.Rshoe[2]));
    support.proportions={crownMm:q(mm*b.crown[1]),shoulderSpanMm:q(mm*length(b.Rshoulder,b.Lshoulder)),
      hipSpanMm:q(mm*length(b.Rhip,b.Lhip)),legLengthMm:q(mm*(length(b.Lhip,b.Lknee)+length(b.Lknee,b.Lankle))),
      armLengthMm:q(mm*(length(b.Lshoulder,b.Lelbow)+length(b.Lelbow,b.Lwrist)))};
    if(min(...margins)<0)faults.push('Static COM projection outside shoe hull');
  }
  const angles={hipYawDeg:range('hipYaw'),shoulderYawDeg:range('shoulderYaw'),
    hipRollDeg:range('hipRoll'),shoulderRollDeg:range('shoulderRoll'),
    meanHipRollDeg:q(mean(series('hipRoll')),3),meanShoulderRollDeg:q(mean(series('shoulderRoll')),3),
    coatRollDeg:range('coatRoll'),coatYawDeg:range('coatYaw'),shoulderVsCoatRollDeg:range('coatRelativeRoll'),
    coatLiftVsPelvisMm:q(mm*span(sample.map(v=>v.sternumY-v.pelvisY)),3),
    shoulderLiftVsPelvisMm:q(mm*span(sample.map(v=>v.shouldersY-v.pelvisY)),3),
    shoulderHipVerticalCorr:match('pelvisY','shouldersY'),headHipVerticalCorr:match('pelvisY','headY'),
    armThighCorr:match('thighDz','armDz'),armThighOppositionLagDeg:delay('thighDz','armDz'),
    hipHeightDiffMm:mmpp('hipDy'),shoulderHeightDiffMm:mmpp('shoulderDy'),
    hipDepthDiffMm:mmpp('hipDz'),shoulderDepthDiffMm:mmpp('shoulderDz'),
    meanLeanDeg:avg('lean'),leanDeg:range('lean'),
    depthCorr:match('hipDz','shoulderDz'),heightCorr:match('hipDy','shoulderDy'),
    depthOppositionLagDeg:delay('hipDz','shoulderDz'),heightOppositionLagDeg:delay('hipDy','shoulderDy'),
    wristAnkleCorr:match('wristDz','ankleDz'),armLegOppositionLagDeg:delay('ankleDz','wristDz'),
    leftWristTravelMm:q(mm*span(sample.map(v=>v.body.Lwrist[2]-v.body.Lshoulder[2]))),
    rightWristTravelMm:q(mm*span(sample.map(v=>v.body.Rwrist[2]-v.body.Rshoulder[2]))),
    headYawDeg:range('headYaw'),headRollDeg:range('headRoll'),headPitchDeg:range('headPitch'),
    headVerticalRatio:levels.pelvis.verticalMm>1?q(levels.head.verticalMm/levels.pelvis.verticalMm,3):null,
    chestPelvisLateralCorr:match('chestX','pelvisX'),meanShiftOfChestMm:q(mm*mean(sample.map(v=>v.chestX-v.pelvisX))),
    chestLateralVsHipsMm:q(mm*span(sample.map(v=>v.chestX-v.pelvisX)))};
  const timing={speed:q(mean(series('speed')),3),events:steady.length,
    completeStrides:cycles.length,firstLiftMs:null,firstTouchMs:null};
  if(moving){
    const firstLift=events.find(e=>e.kind==='lift'),firstTouch=strikes[0];
    const strike=steady[0],release=events.find(e=>e.i>strike.i&&e.k===strike.k&&e.kind==='lift');
    // Distinguish solver timestamps from a visibly rising or descending
    // shoe. Use the same shoe's own neutral ground clearance plus 1.5 mm.
    const foot=firstTouch.k,limit=seq[0].shoe[foot].ground+.0015;
    const touchSlice=seq.slice(0,firstTouch.i+1);
    const visibleLift=touchSlice.find(v=>v.shoe[foot].ground>limit);
    const visibleContact=visibleLift&&seq.find(v=>v.t>visibleLift.t&&v.shoe[foot].ground<=limit);
    const switches=steady.slice(1,-1).map(c=>{
      const lift=events.filter(e=>e.kind==='lift'&&e.k!==c.k).reduce((a,e)=>!a||abs(e.t-c.t)<abs(a.t-c.t)?e:a,null);
      return lift?1000*(lift.t-c.t):null;
    }).filter(Number.isFinite);
    const info=e=>({tMs:q(e.t*1000),side:e.side,kind:e.kind,shoeGapMm:q(e.soleGap),leadMm:q(e.lead),lateralMm:q(e.across)});
    Object.assign(timing,{firstLiftMs:q(1000*firstLift.t),firstTouchMs:q(1000*firstTouch.t),
      firstTouchSide:firstTouch.side,firstTouchPatch:firstTouch.edge,
      firstVisibleLiftMs:visibleLift?q(visibleLift.t*1000):null,
      firstVisibleContactMs:visibleContact?q(visibleContact.t*1000):null,
      transferOverlapMs:switches.length?q(mean(switches)):null,
      armLegOppositionLagMs:angles.armLegOppositionLagDeg==null?null:q(angles.armLegOppositionLagDeg/360*mean(cycles.map(c=>c.length*dt))*1000),
      early:events.slice(0,6).map(info),stanceMs:release?q(1000*(release.t-strike.t)):null,
      cadence:q(60/mean(swaps.map(e=>e.duration))),stepMs:meanKey(swaps,'duration',1000),
      stepJitterMs:q(std(swaps.map(e=>e.duration))*1000),stepLengthMm:meanKey(swaps,'length',1000),
      strideMs:q(1000*mean(cycles.map(c=>c.length*dt))),stepWidthMm:meanKey(swaps,'width',1000),
      strikeLeadMm:meanKey(steady,'lead'),strikeEdgeCounts:Object.fromEntries(['heel','flat','forefoot'].map(k=>[k,steady.filter(e=>e.edge===k).length]))});
    if(swaps.some(e=>!e.alternating))faults.push('Repeated same-side touchdown during steady motion');
    if(angles.hipRollDeg<.05)flags.push('Pelvic height difference is effectively fixed');
    if(angles.shoulderRollDeg<.05)flags.push('Shoulder height difference is effectively fixed');
    if(angles.shoulderLiftVsPelvisMm<.05)flags.push('Shoulder midpoint is vertically locked to pelvis');
    if(angles.coatRollDeg<.05)flags.push('Visible chest row stays level');
    if(angles.chestLateralVsHipsMm<.5)flags.push('Chest follows the pelvis laterally as one block');
    if(angles.wristAnkleCorr>0)flags.push('Wrist and same-side ankle swing together');
    if(angles.armThighCorr>0)flags.push('Upper arm and same-side thigh swing together');
    if(!one.length)faults.push('No single support');
  }
  if(slip>1e-6)faults.push('Planted solver anchor moved');
  if(lowest<-.001||maxGap>.020)faults.push('Loaded shoe misses ground band');
  if(!moving&&support.doublePct<100)faults.push('Standing pose lifts a foot');
  return {timing,support,levels,angles,flags,faults};
}
function stringifyRow(mode,v){
  const data={mode,t:v.t,speed:v.speed,phase:v.phase,rootX:v.rootX,rootZ:v.rootZ};
  for(const [key,xyz] of Object.entries(v.body))for(let j=0;j<3;j++)data[key+'XYZ'[j]]=xyz[j];
  for(let i=0;i<2;i++){
    const f=v.shoe[i],side=sides[i];data[side+'Support']=+f.planted;
    data[side+'ForefootY']=f.forefoot;data[side+'HeelY']=f.heel;
  }
  for(const k of ['hipYaw','hipRoll','shoulderYaw','shoulderRoll','headYaw','headPitch','headRoll','baseMargin'])data[k]=v[k];
  return data;
}
const result={root,fps,seconds,simulationHz:fps*substeps,conventions:'Flat ground. +X is character left, -Z forward. Excursions peak-to-peak. Null means undefined. Lateral position and support offsets are geometric proxies, never load fractions. First events are contact solver transitions. Positive transfer overlap means double support, negative means flight. Positive opposition lag indicates the upper signal is late. Chest is the torso frame, sternum uses the visible coat row. Dynamic COM outside a shoe is not a fault.'};
const output=[];let header;
for(const mode of ['stand','walk','run']){
  const seq=take(mode);result[mode]=summarize(seq,mode);
  if(o.csv)for(const v of seq){
    const row=stringifyRow(mode,v);
    if(!header){header=Object.keys(row);output.push(header.join(','))}
    output.push(header.map(k=>typeof row[k]==='number'?q(row[k],7):row[k]).join(','));
  }
}
if(o.json)fs.writeFileSync(o.json,JSON.stringify(result,null,2)+'\n');
if(o.csv)fs.writeFileSync(o.csv,output.join('\n')+'\n');
console.log(JSON.stringify(result,null,2));
if(o['require-motion'])for(const mode of ['walk','run'])assert.deepEqual(result[mode].flags,[],mode+' visible articulation');
if(o.strict)for(const mode of ['stand','walk','run'])assert.deepEqual(result[mode].faults,[],mode+' support/geometry invariants');
