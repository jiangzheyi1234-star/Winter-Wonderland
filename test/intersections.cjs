'use strict';
const {abs}=Math;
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
module.exports={pierces,intersects};
