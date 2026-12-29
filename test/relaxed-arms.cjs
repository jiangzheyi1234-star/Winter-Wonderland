'use strict';
// node test/relaxed-arms.cjs [--source <checkout>] [--report] [--samples 24] [--per-coat]
// --report measures older poses without applying the relaxed-hand art targets.
// Coordinates and left/right refer to the actor, not the projected silhouette.
const assert=require('node:assert/strict'),path=require('node:path');
const {values:o}=require('node:util').parseArgs({options:{
  source:{type:'string',default:path.resolve(__dirname,'..')},report:{type:'boolean'},
  samples:{type:'string',default:'12'},'per-coat':{type:'boolean'}
}});
const samples=Number(o.samples);
assert(Number.isInteger(samples)&&samples>0);
global.window=global;
for(const file of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
  'wool-cache','oat-cache','wool-body','wool-sleeve','motion','traveler','trees','town','citadel','isles',
  'starfir','festival','snow','shore','icegarden','valley'])require(path.resolve(o.source,'journey',file+'.js'));
const {footing}=snowOutfitStage(buildValley()),g=artist(),rig=snowWardrobeRig;
const {abs,min,max,hypot}=Math,deg=180/Math.PI,round=x=>Math.round(x*100)/100;
const delta=(a,b)=>b.map((v,i)=>v-a[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const length=v=>hypot(...v);
const cosine=(a,b)=>max(-1,min(1,dot(a,b)/length(a)/length(b)));
const angle=(a,b)=>deg*Math.acos(cosine(a,b));

// The detailed hand is drawn separately from the VRM body. Check its input
// frame and rendered extent, not just the positions of the hidden finger bones.
const hands=new Map(),drawHand=window.drawSnowHand;
window.drawSnowHand=function(q,side,elbow,wrist,dir,...rest){
  const w=q.p(...wrist),aim=q.p(...wrist.map((v,i)=>v+dir[i]));
  const add=q.sink.add,points=new Set();
  let bottom=Infinity;
  q.sink.add=(a,b,c,...args)=>{
    bottom=min(bottom,a[1],b[1],c[1]);
    points.add(a).add(b).add(c);
    add(a,b,c,...args);
  };
  try{drawHand(q,side,elbow,wrist,dir,...rest)}
  finally{q.sink.add=add}
  // Use the lowest 5 mm of the rendered fingers as a visible tip proxy.
  const tips=[...points].filter(p=>p[1]<=bottom+.005);
  const tip=[0,1,2].map(i=>tips.reduce((sum,p)=>sum+p[i],0)/tips.length);
  hands.set(side,{elbow:q.p(...elbow),wrist:w,dir:delta(w,aim),bottom,tip});
};

const rows=new Map(),issues=new Map();
let count=0,maxDifference=0;
function check(label,key,x,lo,hi){
  assert(Number.isFinite(x),label+' non-finite '+key);
  if((x<lo||x>hi)&&!issues.has(key))issues.set(key,label+' '+key+' '+round(x)+' outside ['+lo+', '+hi+']');
}
function measure(a,side,group,label){
  const j=name=>a[side+name];
  const shoulder=j('UpperArm'),elbow=j('LowerArm'),wrist=j('Hand'),knuckle=j('MiddleProximal');
  const across=delta(a.leftUpperArm,a.rightUpperArm);across[1]=0;
  const sign=Math.sign(shoulder[0]-a.upperChest[0]),hand=hands.get(sign);
  const lateral=v=>sign*dot(v,across)/length(across);
  const lean=v=>deg*Math.asin(sign*cosine(v,across));
  const arm=delta(shoulder,elbow),fore=delta(elbow,wrist),palm=delta(wrist,knuckle);
  assert(hand&&Number.isFinite(hand.bottom),label+' missing visible hand');
  assert(abs(length(arm)-rig.armLength)<.00001&&abs(length(fore)-rig.forearmLength)<.00001,label+' changed arm length');
  assert(length(delta(elbow,hand.elbow))<.00001&&length(delta(wrist,hand.wrist))<.00001,label+' detached hand');
  assert(angle(palm,hand.dir)<.05,label+' visible palm axis differs from the middle knuckle');
  assert(arm[1]<0&&fore[1]<0&&palm[1]<0&&hand.bottom<wrist[1],label+' inverted resting chain');
  // Zero flexion means a straight link. Positive lateral angles and offsets
  // point away from the body on both sides. These limits describe this pose.
  const values={upperOut:lean(arm),elbowBend:angle(arm,fore),foreOut:lean(fore),palmOut:lean(palm),
    wristBend:angle(fore,palm),sideBend:abs(lean(fore)-lean(palm)),
    wristOutMm:1000*lateral(delta(shoulder,wrist)),tipOutMm:1000*lateral(delta(wrist,hand.tip)),
    handDropMm:1000*(wrist[1]-hand.bottom)};
  check(label,'upperOut',values.upperOut,-3,16);
  check(label,'elbowBend',values.elbowBend,4,40);
  check(label,'wristBend',values.wristBend,0,15);
  check(label,'sideBend',values.sideBend,0,10);
  check(label,'wristOutMm',values.wristOutMm,-15,85);
  check(label,'handDropMm',values.handDropMm,95,210);
  if(!rows.has(group))rows.set(group,{});
  const row=rows.get(group);
  for(const [key,x] of Object.entries(values)){
    assert(Number.isFinite(x),label+' missing '+key);
    const [lo,hi]=row[key]||[Infinity,-Infinity];
    row[key]=[min(lo,x),max(hi,x)];
  }
  count++;
  return values.wristBend;
}
for(const pocket of [false,true]){
  const mode=pocket?'pocket':'front',actor=createSnowActing();
  actor.set('soft');actor.reset({fitting:true});
  let tick=0;
  for(let i=0;i<samples;i++){
    const t=i*12/samples;
    for(;tick<Math.round(t*60);tick++)actor.tick(1/60,{portrait:true,fitting:true});
    for(const {id:coat} of snowWardrobe.items.coat)for(const detail of [true,false]){
      const camera={outfit:true,balance:0,pocket,footing};
      const label=[mode,coat,t,detail?'fine':'light'].join(' ');
      snowWardrobe.wear({coat,pants:'tights',shoes:'bow',scarf:'berry'});
      g.reset();hands.clear();
      drawTraveler(g.local(0,0,0),0,0,t,0,false,0,{camera,detail,acting:actor.pose,grounded:true});
      const a=rig.anchors(),free=pocket?['right']:['left','right'];
      assert.equal(hands.size,free.length,label+' visible hand count');
      const bends=free.map(side=>measure(a,side,[mode,side,...(o['per-coat']?[coat]:[])].join('/'),label+' '+side));
      if(!pocket){
        const diff=abs(bends[0]-bends[1]);
        maxDifference=max(maxDifference,diff);check(label,'bilateralWristDifference',diff,0,6);
      }
    }
  }
}
for(const [group,ranges] of rows){
  console.log(JSON.stringify({group,...Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,v.map(round)]))}));
}
console.log(JSON.stringify({hands:count,maxWristDifference:round(maxDifference),outsideTargets:[...issues.values()]}));
if(!o.report)assert.equal(issues.size,0,'Resting arm targets missed. See ranges above.');
