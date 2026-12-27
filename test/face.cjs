'use strict';
// node test/face.cjs. Head-space geometry in mm, no browser or canvas.
const assert=require('node:assert/strict');
global.window=global;
for(const script of ['drawing','acting','rig','face'])require('../journey/'+script+'.js');
const {base,current,data,shapes,deform,lo,hi,idle}=snowFaceRig;
const {eyes,mouth,low}=data,rims=[...eyes,mouth].flat();
const modes=['auto','soft','joy','awe','shy','sad','focus'];
const input={portrait:true},actor=createSnowActing();
const max=Math.max,abs=Math.abs;
const gap=([a,b],i=a.length>>1)=>current[3*a[i]+1]-current[3*b[i]+1];
const distance=(a,b)=>Math.hypot(current[a*3]-current[b*3],current[a*3+1]-current[b*3+1],current[a*3+2]-current[b*3+2]);
const edge=(a,b)=>Math.min(a,b)*base.length+max(a,b);
let peakSeam=0,peakClosure=0,peakMotion=0,peakCoupling=0,minArea=1,frames=0;
const midpoint=[];

// Low resolution retains the actual eyelid and lip contours. In the dense
// mesh one additional point lies along each edge of the same opening.
assert.ok(low>0&&low*3<base.length);
assert.equal(eyes.length,2);
for(const [a,b] of [...eyes,mouth]){
  assert.equal(a.length,b.length);
  assert.equal(a[0],b[0]);assert.equal(a.at(-1),b.at(-1));
  assert.ok(a.length>4&&a.length%2===1);
  for(const i of [...a,...b])assert.ok(Number.isInteger(i)&&i>=0&&i<low);
}
for(const [name,curve] of Object.entries(shapes)){
  assert.equal(curve.length%4,0,name);
  for(let i=0;i<curve.length;i+=4){
    assert.ok(curve[i]>=0&&curve[i]*3<base.length,name);
    // The reduced mesh stops accumulating the curve at the first high ID.
    if(i)assert.ok(curve[i]>curve[i-4],name+' indices are not sorted');
  }
}
for(const tri of [lo,hi]){
  const count=tri===lo?low:base.length/3,edges=new Map(),rim=Array.from({length:count},()=>[]);
  assert.equal(tri.length%3,0);
  for(let j=0;j<tri.length;j+=3)for(let k=0;k<3;k++){
    const a=tri[j+k],b=tri[j+(k+1)%3],key=edge(a,b);
    assert.ok(a<count&&b<count&&a!==b,'invalid skin triangle');
    edges.set(key,1+(edges.get(key)||0));
  }
  for(const [key,n] of edges){
    assert.ok(n<=2,'nonmanifold skin edge');
    if(n!==1)continue;
    const a=Math.floor(key/base.length),b=key%base.length;
    rim[a].push(b);rim[b].push(a);
  }
  for(const row of rims)for(let j=1;j<row.length;j++){
    const a=row[j-1],b=row[j];
    if(tri===lo)assert.equal(edges.get(edge(a,b)),1,'unattached aperture');
    else{
      const mid=rim[a].filter(q=>rim[b].includes(q));
      assert.equal(mid.length,1,'missing subdivided rim');midpoint.push([a,b,mid[0]]);
    }
  }
}
function boundaries(p,label){
  for(const [a,b,m] of midpoint){
    const d=k=>current[3*m+k]-.5*(current[3*a+k]+current[3*b+k]);
    const error=Math.hypot(d(0),d(1),d(2));
    peakSeam=max(peakSeam,error);
    assert.ok(error<.1,label+' split along subdivided rim '+m);
  }
  for(let side=0;side<2;side++){
    const eye=eyes[side],[top,bottom]=eye,blink=side?p.blinkR:p.blinkL;
    for(let k=1;k<top.length-1;k++){
      const opening=gap(eye,k);
      assert.ok(opening>=-.025&&opening<35,label+' inverted eyelid '+side+'/'+k);
      if(blink>.999){
        const d=distance(top[k],bottom[k]);
        peakClosure=max(peakClosure,d);
        assert.ok(d<.15,label+' eyelid does not meet '+side+'/'+k);
      }
    }
    if(blink<.01)assert.ok(gap(eye)>8,label+' stuck closed eye');
  }
  for(let k=1;k<mouth[0].length-1;k++){
    const opening=gap(mouth,k);
    assert.ok(opening>=-.025&&opening<35,label+' inverted or stretched lip '+k+' '+opening);
  }
}

// Only the skin should keep its area through a blink. A collapsing cornea
// and the tips of ink strokes intentionally contribute zero-area triangles.
function normal(v,tri,i){
  const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2];
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
  const u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
  return [y*t-z*w,z*u-x*t,x*w-y*u];
}
const normals=new Map();
for(const tri of [lo,hi]){
  const ref=new Float64Array(tri.length);
  for(let i=0;i<tri.length;i+=3){
    const n=normal(base,tri,i),denom=n[0]*n[0]+n[1]*n[1]+n[2]*n[2];
    assert.ok(denom>1e-12,'degenerate base triangle');
    for(let j=0;j<3;j++)ref[i+j]=n[j]/denom;
  }
  normals.set(tri,ref);
}
function skin(tri,label){
  const ref=normals.get(tri);
  for(let i=0;i<tri.length;i+=3){
    const n=normal(current,tri,i);
    const ratio=ref[i]*n[0]+ref[i+1]*n[1]+ref[i+2]*n[2];
    if(!(ratio>0))assert.fail(label+' inverted skin triangle '+Array.from(tri.slice(i,i+3)));
    minArea=Math.min(minArea,ratio);
  }
}

// Render the real triangle stream. Check the order of face indices, every
// UV and the material so frame-to-frame morphs have the same topology.
const art=artist(),templates=new Map();
function mesh(p,detail,label){
  art.reset();
  drawSnowFace(art,detail,p);
  const {data:stream,surface}=art.build(),tri=detail?hi:lo;
  const template=templates.get(detail);
  if(template)assert.equal(stream.length,template.length,label+' topology changed');
  else templates.set(detail,stream.slice());
  assert.equal(stream.length%18,0);
  assert.ok(stream.length>tri.length*6,label+' missing eyes, mouth and strokes');
  assert.equal(surface.length,stream.length/6*4);
  for(let i=0,j=0;i<stream.length;i+=6,j++){
    const x=stream[i],y=stream[i+1],z=stream[i+2],u=stream[i+3],v=stream[i+4];
    if(!(abs(x)<.2&&y>1.5&&y<2&&abs(z)<.2))assert.fail(label+' invalid position '+j);
    if(!(u>=0&&v>=0&&u<=255&&v<=255&&stream[i+5]===0&&surface[j*4+3]===16))
      assert.fail(label+' invalid paint coordinates or material '+j);
    if(template&&(u!==template[i+3]||v!==template[i+4]))assert.fail(label+' UV order changed '+j);
    if(j<tri.length){
      const k=3*tri[j];
      if(abs(x-.001*current[k])>1e-6||abs(y-1.588-.001*current[k+1])>1e-6||abs(z-.001*current[k+2])>1e-6)
        assert.fail(label+' skin index mismatch '+j);
    }
  }
}
const previous=new Float32Array(base.length);
function sample(p,label,draw=false,continuous=false){
  assert.equal(deform(p,true),base.length);
  for(let i=0;i<base.length;i+=3){
    const x=current[i],y=current[i+1],z=current[i+2];
    if(!(abs(x)<200&&y>-50&&y<350&&abs(z)<200))assert.fail(label+' bad vertex '+i/3);
    if(continuous){
      const dx=x-previous[i],dy=y-previous[i+1],dz=z-previous[i+2];
      const delta=dx*dx+dy*dy+dz*dz;
      if(delta>36)assert.fail(label+' abrupt motion at vertex '+i/3);
      peakMotion=max(peakMotion,delta);
    }
  }
  boundaries(p,label);skin(hi,label);previous.set(current);
  if(draw)mesh(p,true,label);
  assert.equal(deform(p,false),low*3);
  for(let i=0;i<low*3;i++)if(previous[i]!==current[i])assert.fail(label+' LOD mismatch '+i);
  skin(lo,label);
  if(draw)mesh(p,false,label);
  frames++;
}

// Natural sequence, with enough samples to catch the asynchronous lids.
let split=0;
for(let n=1;n<=1200;n++){
  const p=actor.tick(1/120,input),beat=[78,132,246,450,522,594,756,1128].includes(n);
  sample(p,'natural '+n,beat||n%120===0,n>1);
  split=max(split,abs(gap(eyes[0])-gap(eyes[1])));
  if(n===132||n===522)assert.ok(eyes.every(e=>abs(gap(e))<.25),'missed blink');
  if(n===246)assert.ok(gap(mouth)>4&&gap(eyes[0])>20,'wonder');
  if(n===450||n===522)assert.ok(gap(mouth)>4,'laughter');
  if(n===78||n===756||n===1128)assert.ok(gap(mouth)<2,'soft lips');
}
assert.ok(split>.25,'the eyelids never move independently');
const holds=new Map();
for(const mode of modes){
  assert.ok(actor.set(mode));
  for(let n=1;n<=120;n++)sample(actor.tick(1/120,input),mode+' '+n,n===120,true);
  holds.set(mode,{...actor.pose,blinkL:0,blinkR:0});
}
for(const [mode,p] of holds){
  sample(p,mode,true);
  const open=eyes.map(e=>gap(e)),lip=gap(mouth);
  if(mode==='awe'||mode==='joy')assert.ok(lip>7,mode+' did not open the mouth');
  if(mode==='soft'||mode==='focus'||mode==='shy')assert.ok(lip<2,mode+' did not relax the lips');
  // Include partial, mismatched and fully closed lids for every emotion.
  // Changing one lid must not remove the opposite eye's expression.
  for(const blinkL of [0,.24,.5,.76,1])for(const blinkR of [0,.24,.5,.76,1]){
    const pose={...p,blinkL,blinkR};
    sample(pose,mode+' '+blinkL+'/'+blinkR,blinkL===1||blinkR===1);
    assert.ok(abs(gap(mouth)-lip)<.05,'blinking moved the mouth');
    for(let s=0;s<2;s++){
      const expected=open[s]*(1-(s?blinkR:blinkL));
      const err=abs(gap(eyes[s])-expected);
      peakCoupling=max(peakCoupling,err);
      assert.ok(err<.2,mode+' eyelid coupling '+blinkL+'/'+blinkR+' error '+err);
    }
  }
}
// Midway poses can fold even when both endpoint targets look correct.
for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
  const joy=.18+i/20/1.32;
  sample({...idle,joy,blinkL:j/20,blinkR:1-j/20},'blink blend '+i+'/'+j);
}
let last=-1;
for(let n=0;n<=100;n++){
  const p={...idle,joy:0,smile:0,open:n/100};
  sample(p,'jaw '+n,n%25===0,n>0);
  const open=gap(mouth);
  assert.ok(open>=last-.005&&open-last<2,'jaw discontinuity '+n);
  if(n===0)assert.ok(open<1,'mouth at rest');
  if(n===100)assert.ok(open>8,'jaw failed to open');
  last=open;
}
// External blend controls may drive both expressions to full weight.
// The tear ducts close independently of the lip corner deformation.
const surprised={...holds.get('awe'),joy:59/60,blinkL:1,blinkR:1};
sample(surprised,'closed-eye surprise with laughter',true);
for(const [mode,p] of holds){
  for(const joy of [0,.5,.8,.94,1])for(const surprise of [0,.5,.8,.94,1]){
    for(const open of [0,.34,.69,.85,1]){
      sample({...p,joy,surprise,open},'mouth mix '+[mode,joy,surprise,open].join('/'));
    }
  }
}
// Walk through the onset of the limiter at a held open vowel. No snap at
// the threshold and no change to the expression data supplied by the actor.
for(let n=0;n<=100;n++){
  const p=Object.freeze({...surprised,joy:n/100});
  sample(p,'mouth crossfade '+n,false,n>0);
}
console.log('Verified',frames,'poses at both LODs,',templates.get(true).length/18,'and',templates.get(false).length/18,'painted triangles.');
console.log('Maximum seam error',peakSeam.toFixed(3),'mm, closure',peakClosure.toFixed(3),'mm, independent lids',peakCoupling.toFixed(3),'mm.');
console.log('Max displacement per 1/120 s',Math.sqrt(peakMotion).toFixed(3),'mm, minimum signed area ratio',minArea.toFixed(4)+'.');
