'use strict';
// Independent numeric test for the decoded body. No materials, renderer or DOM.
// node test/base-body.cjs [--source path/to/project]
const assert=require('node:assert/strict'),path=require('node:path');
const {values}=require('node:util').parseArgs({options:{source:{type:'string'}}});
const root=values.source?path.resolve(values.source):path.join(__dirname,'..');
global.window={};
require(path.join(root,'journey/base-body.js'));
const {bones,parts,positions:p,normals,indices,joints,weights}=window.snowBaseBody;
const n=p.length/3;
assert.ok(p instanceof Float32Array && normals instanceof Float32Array);
assert.ok(indices instanceof Uint16Array && joints instanceof Uint8Array && weights instanceof Float32Array);
assert.deepEqual([n,normals.length,indices.length,joints.length,weights.length],[4648,3*n,7732*3,4*n,4*n]);
assert.equal(bones.length,83);
assert.equal(new Set(bones.map(b=>b.name)).size,bones.length);
const idx=new Map();
for(const [i,b] of bones.entries()){
  assert.ok(Number.isInteger(b.parent)&&b.parent<i&&b.parent>=(i?0:-1),'Parent before child');
  assert.ok(b.p.length===3&&b.p.every(Number.isFinite));
  if(b.human)idx.set(b.human,i);
}
assert.equal(idx.size,54);
const pivot=name=>bones[idx.get(name)].p;
assert.ok(pivot('rightHand')[0]>.54&&pivot('leftHand')[0]<-.54);
assert.ok(pivot('head')[1]>1.38&&pivot('hips')[1]>.90);
assert.ok(pivot('rightToes')[2]<pivot('rightFoot')[2]-.1);
const xyz=(a,i)=>a.subarray(3*i,3*i+3);
let total=0,used=0;
for(const [key,faceCount] of Object.entries({body:4360,feet:844,hands:2302,scalp:226})){
  const {first,count,start,vertices}=parts[key];
  assert.deepEqual([first,count,start],[total,faceCount,used]);
  const ids=indices.subarray(3*first,3*(first+count));
  assert.ok(ids.every(i=>i>=start&&i<start+vertices));
  assert.equal(new Set(ids).size,vertices);
  total+=count;used+=vertices;
}
assert.equal(used,n);
const unique=new Map(),weld=[],edges=new Map(),influences=new Set();
let maxSumError=0;
for(let i=0;i<n;i++){
  const pt=xyz(p,i);
  assert.ok(pt.every(Number.isFinite)&&Math.abs(Math.hypot(...xyz(normals,i))-1)<1e-6);
  let sum=0;
  for(let j=i*4;j<i*4+4;j++){
    assert.ok(joints[j]<bones.length&&weights[j]>=0&&weights[j]<=1);
    if(weights[j])influences.add(joints[j]);
    sum+=weights[j];
  }
  maxSumError=Math.max(maxSumError,Math.abs(sum-1));
  const key=pt.join(',');
  if(!unique.has(key))unique.set(key,i);
  weld.push(unique.get(key));
}
assert.ok(maxSumError<1e-6);
for(const [name,j] of idx)if(!name.endsWith('Eye'))assert.ok(influences.has(j),name);
// UV cuts disappear after position welding. The only open boundary should
// be the face aperture, above the neck. Hand and foot seams are included.
for(let t=0;t<indices.length;t+=3){
  for(let k=0;k<3;k++){
    const a=weld[indices[t+k]],b=weld[indices[t+(k+1)%3]];
    assert.notEqual(a,b,'Collapsed edge');
    const edge=Math.min(a,b)*n+Math.max(a,b);
    edges.set(edge,(edges.get(edge)||0)+1);
  }
}
let open=0;
for(const [edge,count] of edges){
  if(count===2)continue;
  assert.equal(count,1,'Non-manifold seam');
  assert.ok(p[Math.floor(edge/n)*3+1]>1.36&&p[(edge%n)*3+1]>1.36,'Open body seam');
  open++;
}
assert.deepEqual([unique.size,open],[3906,38]);
// Bend one joint at a time. Every descendant inherits the same rotation
// around this pivot. Mixed weights must soften the joint; the opposite limb
// must stay at rest and coincident UV seams must stay together.
function bend(name,axis,angle,minimum){
  const active=[],id=idx.get(name),center=pivot(name),c=Math.cos(angle),s=Math.sin(angle);
  const a=(axis+1)%3,b=(axis+2)%3,out=new Float64Array(p.length);
  for(const [i,bone] of bones.entries())active.push(i===id||!!active[bone.parent]);
  let peak=0,gap=0,mixed=0,pure=0;
  for(let i=0;i<n;i++){
    const pt=xyz(p,i),q=xyz(out,i),u=pt[a]-center[a],v=pt[b]-center[b];
    let share=0;
    for(let j=i*4;j<i*4+4;j++){
      const moving=active[joints[j]],weight=weights[j];
      q[axis]+=weight*pt[axis];
      q[a]+=weight*(moving?center[a]+u*c-v*s:pt[a]);
      q[b]+=weight*(moving?center[b]+u*s+v*c:pt[b]);
      if(moving)share+=weight;
    }
    const dist=Math.hypot(q[a]-pt[a],q[b]-pt[b]);
    const target=2*Math.abs(Math.sin(angle/2))*Math.hypot(u,v)*share;
    assert.ok(Math.abs(dist-target)<1e-6,'Blending error');
    if(pt[0]*center[0]<0)assert.ok(dist<1e-6,'Moved the other side');
    if(share>.01&&share<.99)mixed++;
    if(share>.999)pure++;
    peak=Math.max(peak,dist);
    const mate=xyz(out,weld[i]);
    gap=Math.max(gap,Math.hypot(q[0]-mate[0],q[1]-mate[1],q[2]-mate[2]));
  }
  assert.ok(peak>minimum&&gap<.0001&&mixed>10&&pure>20,name+' articulation or seam');
  return {name,pure,mixed,peakMm:+(peak*1000).toFixed(3),seamMm:+(gap*1000).toFixed(4)};
}
const bends=[];
for(const side of ['left','right']){
  bends.push(bend(side+'LowerArm',1,side==='right'?1.25:-1.25,.39));
  bends.push(bend(side+'MiddleProximal',2,side==='right'?-.8:.8,.05));
  bends.push(bend(side+'LowerLeg',0,-1.05,.42));
  bends.push(bend(side+'Foot',0,.48,.06));
}
console.log(JSON.stringify({bones:bones.length,human:idx.size,vertices:n,triangles:total,
  unique:unique.size,openFaceEdges:open,maxSumError,bends}));
