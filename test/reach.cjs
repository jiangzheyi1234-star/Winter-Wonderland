'use strict';
// node test/reach.cjs [--all]. Test the posed leg before generating triangles. The
// footwork targets alone miss overextension caused by the pelvis and boot roll.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
global.window=global;
for(const part of ['drawing','skyway','footwork','leap','control'])require('../journey/'+part+'.js');
const source=fs.readFileSync(path.join(__dirname,'../journey/traveler.js'),'utf8')
  .replace("g.sink.section?.(s<0?'rightLeg':'leftLeg');",
    "return {hip:g.p(...hip),knee:g.p(...knee),ankle:g.p(...heel)};")
  .replace('const pelvis=g.local(sway,bob,sit,hipTurn);',
    'return knees;const pelvis=g.local(sway,bob,sit,hipTurn);');
assert.ok(source.includes('ankle:g.p(...heel)')&&source.includes('return knees;const pelvis='),
  'Update the test probes after changing the leg or pelvis solver');
Function(source)();
const {max,min,hypot,abs,round,ceil}=Math;
const d=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const g=artist().local(0,0,0);
const maxLength=.452+.448; // The thigh and shin lengths in traveler.js.
const totals={cases:0,samples:0,over:0,planted:0,slip:0,air:0,reach:0};
const seen=new Set();
function check(hz,mode,grade=0,delay=.063,sprint=true){
  const run={forward:1,sprint};
  const dt=1/hz,wait=mode==='reverse'?max(0,ceil(delay*hz-1e-9)-1):0;
  const id=[hz,mode,grade,wait,sprint].join('/');
  if(seen.has(id))return;
  seen.add(id);
  const label=hz+(sprint?' Hz ':' Hz walking ')+mode+' grade '+grade+(mode==='reverse'?
    ' after '+ +(delay*1000).toFixed(2)+' ms ('+wait+' neutral frames)':'');
  let reach=0,slip=0,hips=0,hip3=0,ankle=0,knee=0,air=0,gap=Infinity,planted=0;
  let samples=0,over=0,peak='';
  // Shift the release across a whole stride, sampling both lead legs.
  for(let phase=0;phase<=ceil((sprint?.612:.93)*hz);phase++){
    const c=createTravelerControl({height:(x,z)=>grade*(37-z),blocked:()=>false,garden:{distance:()=>99}});
    const n=hz+phase;
    let prev,hang=0;
    for(let frame=1;frame<=n+round(.85*hz);frame++){
      const t=(frame-n)*dt;
      let input=t<=0?run:{};
      if(mode==='turn'&&t>-.14&&t<=0)input={right:1,sprint};
      if(mode==='resume'&&t>=.04)input=run;
      if(mode==='reverse'&&frame>n+wait)input={forward:-1,sprint};
      if(mode==='jump'&&t>=.08)input={jump:true};
      const p=c.step(dt,input);
      // Include half a walking stride before the release. Waiting for
      // support before lowering the pelvis used to produce a one-frame dip.
      if(t<(sprint?0:-.55))continue;
      const legs=drawTraveler(g.local(p.x,p.y,p.z,p.yaw),p.phase,p.move,(frame-hz)*dt,0,false,0,p);
      const feet=p.steps.feet;
      if(p.grounded){
        const [a,b]=feet;
        gap=min(gap,hypot(a.X-b.X,a.Z-b.Z,a.height-b.height));
        hang=a.support||b.support?0:hang+dt;
        air=max(air,hang);
      }else hang=0;
      for(let i=0;i<2;i++){
        const leg=legs[i],f=feet[i],o=prev?.[i];
        leg.support=f.support;leg.X=f.X;leg.Z=f.Z;
        if(!o)continue;
        const length=d(leg.hip,leg.ankle);
        samples++;
        if(length>maxLength)over++;
        if(length>reach){
          reach=length;
          peak='phase '+phase+', frame '+(frame-n)+', leg '+i+(leg.support?' supporting':' swinging');
        }
        hips=max(hips,hz*abs(leg.hip[1]-o.hip[1]));
        hip3=max(hip3,hz*d(leg.hip,o.hip));
        ankle=max(ankle,hz*d(leg.ankle,o.ankle));
        knee=max(knee,hz*d(leg.knee,o.knee));
        if(leg.support&&o.support){
          slip=max(slip,hypot(leg.X-o.X,leg.Z-o.Z));
          planted++;
        }
      }
      prev=legs;
    }
    if(mode==='stop'||mode==='turn'){
      assert.ok(prev.every(f=>f.support)&&c.p.speed<.002,label+' failed to settle at phase '+phase);
    }
  }
  const straight=mode==='stop'&&!grade,pivot=mode==='reverse';
  console.log(label+', hip to ankle '+reach.toFixed(5)+' m, '+samples+' leg samples, '+
    over+' overlength, hip vertical / total '+hips.toFixed(3)+' / '+hip3.toFixed(3)+
    ' m/s, knee '+knee.toFixed(3)+' m/s, ankle '+ankle.toFixed(3)+' m/s, '+planted+
    ' locked contacts, slip '+(slip*1000).toFixed(4)+' mm, max unsupported '+(air*1000).toFixed(2)+' ms');
  totals.cases++;
  totals.samples+=samples;totals.over+=over;totals.planted+=planted;
  totals.slip=max(totals.slip,slip);totals.air=max(totals.air,air);totals.reach=max(totals.reach,reach);
  assert.ok(planted>0&&slip<1e-7,label+' supporting foot slid '+slip+' m');
  assert.ok(samples>0&&over===0&&reach<=maxLength,label+' leg span '+reach+' at '+peak);
  assert.ok(gap>.12,label+' boots crossed '+gap);
  assert.ok(air<(pivot&&!wait?.11:.15),label+' hung above the ground '+air);
  assert.ok(hips<(straight?2.8:mode==='jump'?10:pivot?5.6:7),label+' vertical hip speed '+hips);
  assert.ok(hip3<(mode==='jump'?10:pivot?6.5:8),label+' total hip speed '+hip3);
  assert.ok(ankle<(straight?6.6:mode==='turn'?9:14.5),label+' ankle snap '+ankle);
  assert.ok(knee<(straight?8:pivot?14.5:17.5),label+' knee snap '+knee);
}
for(const hz of [60,120]){
  for(const mode of ['stop','turn','resume','reverse','jump'])check(hz,mode);
  for(const grade of [-.13,.13])check(hz,'stop',grade);
  // An immediate reversal lengthened the previous stance. A 21 ms gap
  // could instead strand the next swing behind the planted boot.
  for(const delay of [0,.021])check(hz,'reverse',0,delay);
}
check(120,'reverse',0,.036);
check(60,'reverse',0,.225);
check(60,'reverse',0,.242);
if(process.argv.includes('--all')){
  // Traverse every possible count of neutral frames up to a quarter
  // second. Cases already covered by the named checks above run once.
  for(const hz of [60,120]){
    for(let n=0;n<=round(.25*hz);n++)check(hz,'reverse',0,(n+.5)/hz);
  }
  for(const hz of [30,45,72,90,100,144,165,180,240]){
    check(hz,'stop',.13);check(hz,'reverse');
  }
}
for(const hz of [60,120]){
  for(const mode of ['stop','jump'])check(hz,mode,0,.063,false);
  if(process.argv.includes('--all')){
    for(const mode of ['turn','reverse','resume'])check(hz,mode,0,.063,false);
    for(const mode of ['stop','jump'])for(const slope of [-.13,-.06,.06,.13]){
      check(hz,mode,slope,.063,false);
    }
  }
}
console.log(totals.cases+' cases, '+totals.samples+' leg samples, '+totals.over+
  ' overlength, maximum span '+totals.reach.toFixed(6)+' m, '+totals.planted+
  ' locked contacts, maximum slip '+(1000*totals.slip).toFixed(4)+
  ' mm, longest unsupported interval '+(1000*totals.air).toFixed(2)+' ms');
