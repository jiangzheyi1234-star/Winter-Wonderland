'use strict';
// node test/stance.cjs [--all]  (default flats, --all checks every shoe)
// Static balance at the actual lakeside fitting point, independent of the camera.
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
  'wool-cache','oat-cache','wool-body','wool-sleeve','motion','traveler','trees','town','citadel','isles',
  'starfir','festival','snow','shore','icegarden','valley'])require('../journey/'+file+'.js');
const env=buildValley(),{x:X,z:Z,yaw,footing}=snowOutfitStage(env);
const c=Math.cos(yaw),s=Math.sin(yaw),base=env.height(X,Z),g=artist(),marks={};
g.onSection((key,n)=>marks[key]=18*n);
const mm=x=>Math.round(x*1e6)/1000;
const mix=(u,v,t)=>u.map((x,i)=>x+(v[i]-x)*t);

// Segment fractions from test/balance.cjs, evaluated on the drawn rig. This
// estimates the body's gravity projection, not force, friction or bag weight.
function centre(a){
  const sum=[0,0,0];let total=0;
  function add(w,v){total+=w;v.forEach((x,i)=>sum[i]+=w*x)}
  add(6.68,a.head);
  add(42.57,mix(a.neck,mix(a.leftUpperLeg,a.rightUpperLeg,.5),.4151));
  for(const side of ['left','right']){
    const j=k=>a[side+k];
    add(2.55,mix(j('UpperArm'),j('LowerArm'),.5754));
    add(1.38,mix(j('LowerArm'),j('Hand'),.4559));
    add(.56,mix(j('LowerArm'),j('Hand'),1.28));
    add(14.78,mix(j('UpperLeg'),j('LowerLeg'),.3612));
    add(4.81,mix(j('LowerLeg'),j('Foot'),.4416));
    add(1.29,mix(j('Foot'),j('Toes'),.58));
  }
  return [sum[0]/total,sum[2]/total];
}
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function hull(points){
  const half=list=>{
    const edge=[];
    for(const p of list){
      while(edge.length>1&&cross(edge.at(-2),edge.at(-1),p)<=0)edge.pop();
      edge.push(p);
    }
    return edge.slice(0,-1);
  };
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return half(points).concat(half(points.reverse()));
}
function margin(poly,p){
  return Math.min(...poly.map((a,i)=>{
    const b=poly[(i+1)%poly.length];
    return cross(a,b,p)/Math.hypot(b[0]-a[0],b[1]-a[1]);
  }));
}
const {coat,shoes}=snowWardrobe.items;
const pairs=process.argv.includes('--all')?shoes:shoes.slice(0,1);
for(const mode of ['front','pocket','balance']){
  const balance=Number(mode==='balance'),pocket=mode==='pocket';
  let count=0,smallest=Infinity,lowest=Infinity,highest=-Infinity,drift=0;
  for(const shoe of pairs){
    const actor=createSnowActing();
    actor.set('soft');actor.reset({fitting:true});
    let fixed,tick=0;
    for(const t of [0,.85,3.6,7.15,12.7,17.2,22.6]){
      for(;tick<Math.round(t*60);tick++)
        actor.tick(1/60,{portrait:true,fitting:true,carry:!!balance});
      let reference;
      for(const cut of coat)for(const detail of [true,false]){
        const label=[mode,t,cut.id,shoe.id,detail?'fine':'light'].join(' ');
        const camera={outfit:true,balance,pocket,footing};
        snowWardrobe.wear({coat:cut.id,shoes:shoe.id,pants:'tights',scarf:'berry'});
        g.reset();
        for(const key in marks)delete marks[key];
        drawTraveler(g.local(0,.003,0),0,0,t,0,false,0,{camera,detail,acting:actor.pose,grounded:true});
        const {data}=g.build(),a=snowWardrobeRig.anchors();
        // Use real boot vertices within 3 mm of the bank, including the
        // model's 0.8 mm snow offset. Keep each foot separate for drift.
        const contacts=[];
        for(const [start,end,loaded] of [[marks.rightBoot,marks.leftLeg,!balance],[marks.leftBoot,marks.hips,true]]){
          assert(end>start,label+' missing boot');
          let low=Infinity;const near=[];
          for(let i=start;i<end;i+=6){
            const x=data[i],y=data[i+1],z=data[i+2];
            const gap=base+y-env.height(X+x*c-z*s,Z+x*s+z*c);
            low=Math.min(low,gap);
            if(gap<=.003)near.push([x,z]);
          }
          if(!loaded){assert(low>.1,label+' raised foot touches snow');continue}
          assert(low>.0005&&low<.0011,label+' sole height '+mm(low)+' mm');
          lowest=Math.min(lowest,low);highest=Math.max(highest,low);
          const patch=hull(near);
          assert(patch.length>=3,label+' missing contact area');
          contacts.push(...patch);
        }
        fixed??=contacts;
        assert.equal(contacts.length,fixed.length,label+' contact patch changed');
        contacts.forEach(([x,z],i)=>drift=Math.max(drift,Math.hypot(x-fixed[i][0],z-fixed[i][1])));
        assert(drift<.0001,label+' planted shoe drift '+mm(drift)+' mm');
        const d=margin(hull(contacts.slice()),centre(a));
        assert(d>0,label+' body outside support polygon, margin '+mm(d)+' mm');
        smallest=Math.min(smallest,d);
        reference??=a;
        for(const joint of ['head','neck','hips','leftFoot','rightFoot'])
          assert.deepEqual(a[joint],reference[joint],label+' changed '+joint+' on outfit or detail swap');
        count++;
      }
    }
  }
  console.log(JSON.stringify({mode,count,shoes:pairs.length,minMarginMm:mm(smallest),
    soleGapMm:[mm(lowest),mm(highest)],driftMm:mm(drift)}));
}
