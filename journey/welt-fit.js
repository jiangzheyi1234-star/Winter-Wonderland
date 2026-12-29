// Local, quasi-static pocket loading. Units are metres in the pelvis frame.
// project() adapts XPBD::solve_DistanceConstraint from PositionBasedDynamics.
// Copyright (c) 2015-present, PositionBasedDynamics contributors. MIT.
// See THIRD_PARTY_NOTICES.md for the full notice.
(()=>{
  'use strict';
  const {sqrt,PI,min,max,floor}=Math;
  const N=13,mid=6,stepA=.164;
  const links=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x;
    // Warp, weft, bias and two-step bend resistance. The time interval
    // belongs to a single virtual fitting step, never a display frame.
    for(const [u,v,stiffness] of [[1,0,24500],[0,1,35600],[1,1,13800],[-1,1,13800],[2,0,3200],[0,2,4100]]){
      if(x+u<0||x+u>=N||y+v>=N)continue;
      links.push([i,i+u+N*v,3600/stiffness]);
    }
  }
  function project(p,i,j,wi,wj,rest,alpha,lambda){
    const x=p[i]-p[j],y=p[i+1]-p[j+1],z=p[i+2]-p[j+2];
    const d=sqrt(x*x+y*y+z*z),K=wi+wj+alpha;
    if(d<=1e-6||K<=1e-6)return lambda;
    const delta=-(d-rest+alpha*lambda)/K;
    const a=wi*delta/d,b=wj*delta/d;
    p[i]+=a*x;p[i+1]+=a*y;p[i+2]+=a*z;
    p[j]-=b*x;p[j+1]-=b*y;p[j+2]-=b*z;
    return lambda+delta;
  }
  // Resample the animated pattern, not the render mesh. Identical solves
  // for reflection, low detail, and the first frame after a wardrobe swap.
  window.fitSnowPocket=function(plain,opening,shoulder,cropped){
    const [a0,v0]=opening(.48,0);
    // Land exactly on the free edge for every cut. Continue the last
    // displacement through the turned hem instead of snapping it to zero.
    const stepV=(1-v0)/(N-1-mid);
    const original=new Float64Array(N*N*3),w=new Float64Array(N*N);
    const lambda=new Float64Array(links.length),length=new Float64Array(links.length);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const a=a0+(x-mid)*stepA,v=v0+(y-mid)*stepV,i=y*N+x;
      original.set(plain(a,min(v,1)),3*i);
      // Stitch the perimeter into the unmodified coat. Keep the hem free.
      w[i]=min(1,x*.5,(N-1-x)*.5,y*.5);
    }
    const p=original.slice(),center=3*(N*mid+mid);
    const reach=Math.hypot(shoulder[0]-p[center],shoulder[1]-p[center+1],shoulder[2]-p[center+2]);
    // At full extension the wrist can carry less weight on the pocket.
    const load=(cropped?.68:1)*max(.36,min(1,(.506-reach)/.077));
    for(let y=mid-1;y<=mid+1;y++){
      const i=y*N+mid,k=3*i,force=load*(y===mid?1:.78);
      p[k]-=.006*force;p[k+1]-=.016*force;p[k+2]-=.006*force;
      w[i]=0;
    }
    for(let k=0;k<links.length;k++){
      const [a,b]=links[k],i=3*a,j=3*b;
      length[k]=Math.hypot(original[i]-original[j],original[i+1]-original[j+1],original[i+2]-original[j+2]);
    }
    for(let pass=0;pass<7;pass++)for(let n=0;n<links.length;n++){
      const k=pass%2?n:links.length-n-1,[i,j,alpha]=links[k];
      lambda[k]=project(p,3*i,3*j,w[i],w[j],length[k],alpha,lambda[k]);
    }
    for(let i=0;i<p.length;i++)p[i]-=original[i];
    return function loaded(a,v,...args){
      const pt=plain(a,v,...args);
      const x=mid+((a-a0+3*PI)%(2*PI)-PI)/stepA,y=mid+(v-v0)/stepV;
      if(x<=0||x>=N-1||y<=0)return pt;
      const left=floor(x),top=min(N-2,floor(y)),u=x-left,t=min(1,y-top);
      for(let i=0;i<3;i++){
        const j=(top*N+left)*3+i,k=j+3*N;
        pt[i]+=(p[j]*(1-u)+p[j+3]*u)*(1-t)+(p[k]*(1-u)+p[k+3]*u)*t;
      }
      return pt;
    };
  };
})();
