'use strict';
// node test/humanoid.cjs — exercise the complete draw, including the face and both hands.
const assert=require('node:assert/strict');
global.window=global;
for(const n of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
  'motion','traveler','trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])
  require('../journey/'+n+'.js');
const {footing}=snowOutfitStage(buildValley());
const rig=snowWardrobeRig,{bones,positions,indices,parts,joints,weights}=snowBaseBody;
const id=Object.fromEntries(bones.map((b,i)=>[b.human,i])),g=artist(),marks={},neck=[];
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dist=(a,b)=>Math.hypot(...sub(a,b));
const transform=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
for(let i=3*parts.body.first;i<3*(parts.body.first+parts.body.count);i+=3){
  const tri=indices.subarray(i,i+3);
  if(tri.every(v=>positions[3*v+1]>=1.291&&Math.abs(positions[3*v])<=.082))neck.push(...tri);
}
assert(neck.length>0);
const paintFace=drawSnowFace;
let face,poses=0,neckError=0,skinError=0,chainError=0;
window.drawSnowFace=(h,...args)=>{face=h;return paintFace(h,...args)};
g.onSection((name,n)=>{marks[name]=n});
function check(p,mode,detail){
  const label=[mode,snowWardrobe.current().coat,detail?'fine':'low'].join(' ');
  const camera=['front','pocket','carry'].includes(mode)?
    {outfit:true,pocket:mode==='pocket',balance:Number(mode==='carry'),footing}:null;
  g.reset();face=null;
  // For the second pass translate, turn and scale the mesh. Model-space
  // coordinates must remain independent of both quality and world transform.
  const root=detail?g.local(0,0,0):g.local(41.16,-.35,73.28,3.27,1.37);
  drawTraveler(root,p.phase,p.move,1.1,0,p.flying,0,{...p,camera,detail});
  const {data}=g.build(),palette=rig.palette.map(m=>m.slice());
  assert(face&&marks.neck+neck.length/3<=marks.neckEnd&&marks.hair>marks.face,label);
  const a=rig.anchors(),body=rig.body();
  assert(palette.every((m,i)=>m.every((v,k)=>v===rig.palette[i][k])),label+' incomplete pose before readback');
  assert.equal(Object.keys(a).length,54);
  assert.equal(body.length,positions.length);
  assert(data.every(Number.isFinite)&&body.every(Number.isFinite)&&Object.values(a).flat().every(Number.isFinite),label);
  // Re-evaluate the four influences independently, including covered skin.
  for(let i=0;i<body.length;i++){
    const v=Math.floor(i/3),j=3*v,r=i%3;
    let sum=0;
    for(let k=4*v;k<4*v+4;k++){
      const m=palette[joints[k]];
      sum+=weights[k]*(m[r]*positions[j]+m[4+r]*positions[j+1]+m[8+r]*positions[j+2]+m[12+r]);
    }
    skinError=Math.max(skinError,Math.abs(sum-body[i]));
  }
  assert(skinError<3e-7,label+' skin palette');
  for(let i=0;i<neck.length;i++){
    const j=3*neck[i],k=18*marks.neck+6*i;
    neckError=Math.max(neckError,dist(root.p(body[j],body[j+1],body[j+2]),data.subarray(k,k+3)));
  }
  assert(neckError<.000008,label+' rendered neck differs from skin');
  const origin=face.p(0,1.666,.009),up=sub(face.p(0,1.70,.009),origin);
  const axis=sub(root.p(...transform(palette[id.head],[0,1,0])),root.p(...transform(palette[id.head],[0,0,0])));
  assert(dist(root.p(...a.head),origin)<.000002,label+' head pivot');
  assert(up.reduce((s,x,i)=>s+x*axis[i],0)/(Math.hypot(...up)*Math.hypot(...axis))>.99999,label+' head tilt');
  const eye=sub(root.p(...a.rightEye),root.p(...a.leftEye)),right=sub(face.p(.1,1.666,.009),origin);
  assert(eye.reduce((s,x,i)=>s+x*right[i],0)/(Math.hypot(...eye)*Math.hypot(...right))>.999,label+' head yaw');
  function link(from,to,length,tolerance=.000002){
    const gap=dist(transform(palette[id[from]],bones[id[to]].p),a[to]);
    chainError=Math.max(chainError,gap);
    assert(gap<.000002,label+' disconnected '+to);
    if(length)assert(Math.abs(dist(a[from],a[to])-length)<tolerance,label+' length of '+to);
  }
  link('hips','spine');link('spine','chest');link('chest','upperChest');
  link('upperChest','neck');link('neck','head');
  for(const s of ['left','right']){
    const lock=mode==='carry'?.006:mode==='pocket'&&s==='left'?.002:undefined;
    link('hips',s+'UpperLeg');link('upperChest',s+'Shoulder');
    link(s+'UpperLeg',s+'LowerLeg',rig.thigh);link(s+'LowerLeg',s+'Foot',rig.shin);
    link(s+'Foot',s+'Toes');link(s+'Shoulder',s+'UpperArm');
    link(s+'UpperArm',s+'LowerArm',rig.armLength,lock);link(s+'LowerArm',s+'Hand',rig.forearmLength,lock);
    for(const f of ['Thumb','Index','Middle','Ring','Little']){
      link(s+'Hand',s+f+'Proximal');link(s+f+'Proximal',s+f+'Intermediate');link(s+f+'Intermediate',s+f+'Distal');
    }
  }
  poses++;
  return body.slice();
}
for(const mode of ['rest','portrait','front','pocket','carry','walk','run','leap','flight']){
  const fitting=['front','pocket','carry'].includes(mode);
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();p.acting=actor.pose;actor.set('soft');actor.reset({fitting});
  const motion=createTravelerMotion(p),active=['walk','run','leap','flight'].includes(mode);
  for(let i=0;i<132;i++){
    if(mode==='flight'&&i===40)ctrl.fly();
    ctrl.step(1/120,{forward:active?1:0,sprint:active&&mode!=='walk',jump:mode==='leap'&&i>95&&i<120});
    actor.tick(1/120,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying,
      portrait:mode==='portrait'||fitting,fitting,carry:mode==='carry'});
    motion.tick(1/120);
  }
  if(mode==='leap')assert(!p.grounded);
  if(mode==='flight')assert(p.flying);
  for(const [coat,pants,shoes,scarf] of [['ash','tights','bow','berry'],['oat','taupe','lace','fjord'],
    ['flight','wide','chelsea','none'],['flight','denim','loafer','berry']]){
    const set={coat,pants,shoes,scarf};
    assert.deepEqual(snowWardrobe.wear(set),set);
    const fine=check(p,mode,true),low=check(p,mode,false);
    assert(fine.every((v,i)=>Math.abs(v-low[i])<.000003),mode+' changed skin with transform or detail');
  }
}
console.log(JSON.stringify({poses,neckError,skinError,chainError}));
