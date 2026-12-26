'use strict';
// Test the actual animated triangles, independently of screen-space occlusion.
// The cape and both arms have one rigid parent, so work in torso space.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/drawing.js');
const {sleeve,cape}=require('../journey/traveler.js');
const {min,max,abs,PI,cos}=Math;
const g=artist(),clothing=[],arms=[],buckets=[];
const cell=.045;
let fabric;
function triangle(a,b,c){
  const t={a,b,c,
    x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),
    z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
  if(fabric){
    const index=clothing.push(t)-1;
    for(let k=Math.floor(t.y/cell);k<=Math.floor(t.Y/cell);k++)(buckets[k]??=[]).push(index);
  }else arms.push(t);
}
g.sink.add=(a,b,c)=>triangle(a,b,c);
g.sink.flat=(a,b,c,d)=>{triangle(a,b,c);if(d)triangle(a,c,d)};
// Non-coplanar, two-sided segment / triangle test. Require the segment to
// cross the plane, not just touch it with its endpoint.
function pierces(a,b,t){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const X=t.b[0]-t.a[0],Y=t.b[1]-t.a[1],Z=t.b[2]-t.a[2];
  const u=t.c[0]-t.a[0],v=t.c[1]-t.a[1],w=t.c[2]-t.a[2];
  const h=y*w-z*v,k=z*u-x*w,l=x*v-y*u;
  const det=h*X+k*Y+l*Z;
  if(abs(det)<1e-13)return false;
  const A=a[0]-t.a[0],B=a[1]-t.a[1],C=a[2]-t.a[2];
  const U=(A*h+B*k+C*l)/det;
  if(U<0||U>1)return false;
  const i=B*Z-C*Y,j=C*X-A*Z,m=A*Y-B*X;
  const V=(x*i+y*j+z*m)/det;
  if(V<0||U+V>1)return false;
  const f=(u*i+v*j+w*m)/det;
  return f>1e-7&&f<1-1e-7;
}
const through=(p,t)=>pierces(p.a,p.b,t)||pierces(p.b,p.c,t)||pierces(p.c,p.a,t);
function intersects(p,t){
  return !(t.X<p.x||p.X<t.x||t.Y<p.y||p.Y<t.y||t.Z<p.z||p.Z<t.z)&&(through(p,t)||through(t,p));
}
const plane={a:[0,0,0],b:[1,0,0],c:[0,1,0]};
assert(pierces([.2,.3,-1],[.2,.3,1],plane));
assert(!pierces([.6,.8,-1],[.6,.8,1],plane));
assert(!pierces([.2,.3,-1],[.2,.3,0],plane));
function sample(run,phase,t,detail){
  arms.length=clothing.length=buckets.length=0;
  fabric=false;
  const pair=[-1,1].map(side=>sleeve(g,side,cos(phase-.126),1,t,false,0,run));
  fabric=true;
  cape(g,t,.41+.47*run,cos(phase-.87),0,false,detail,pair);
  assert.ok(clothing.length>=2100&&arms.length>1500,'Missing garment geometry');
  const seen=new Uint32Array(clothing.length);
  for(let id=0;id<arms.length;id++){
    const f=arms[id];
    for(let k=Math.floor(f.y/cell);k<=Math.floor(f.Y/cell);k++){
      if(!buckets[k])continue;
      for(const i of buckets[k]){
        if(seen[i]===id+1)continue;
        seen[i]=id+1;
        if(intersects(f,clothing[i])){
          assert.fail('Sleeve passes through cape '+JSON.stringify({run,phase,t,detail,arm:f.a,cloth:clothing[i].a}));
        }
      }
    }
  }
}
const full=process.argv.includes('--all'),levels=full?20:4,samples=full?60:32;
for(const detail of [false,true])for(let n=0;n<=levels;n++)for(let i=0;i<samples;i++){
  // Align both extremal swings with the sample grid and vary the wind.
  const run=n/levels;
  sample(run,.126+i*2*PI/samples,full?i*1.734+run*8.31:4+i/samples/(1.1+.57*run),detail);
}
console.log('Verified arms and cape in',2*(levels+1)*samples,'poses at both detail settings.');
