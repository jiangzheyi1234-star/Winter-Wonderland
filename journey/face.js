// VRoid beta Base_Female (CC0) with a new sculpt, mobile LOD and moving lids.
// The mesh, the eyes and the strokes share the head transform in every view.
(()=>{
  'use strict';
  const {sin,cos,PI,min,max,abs,round}=Math;
  const data=window.snowFaceData;
  const array=(s,Type=Int16Array)=>{
    const b=Uint8Array.from(atob(s),a=>a.charCodeAt(0));
    if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)
      for(let i=0;i<b.length;i+=2){const v=b[i];b[i]=b[i+1];b[i+1]=v}
    return new Type(b.buffer);
  };
  const base=Float32Array.from(array(data.points),v=>v*.01);
  const current=base.slice(),hi=array(data.detail,Uint16Array),lo=array(data.tri,Uint16Array);
  const shapes=Object.fromEntries(Object.entries(data.curves).map(([name,s])=>[name,array(s)]));
  const mix=(x,y,t)=>x+(y-x)*t;
  const unit=x=>min(1,max(0,x));
  const clamp=(x,l,h)=>min(h,max(l,x));
  const sample=(x,y)=>[x*255/1024,y*255/1024,0];
  const ink=Array.from({length:12},(_,i)=>sample(986,41+56*i));
  // Each pinna has the same island. Include the subdivided edge points
  // by following the connected patch so no ear lines land on a cheek.
  const pinna=new Uint8Array(base.length/3);
  pinna.fill(1,data.low-192,data.low);
  for(let k=0;k<2;k++)for(let j=0;j<hi.length;j+=3){
    const a=hi[j],b=hi[j+1],c=hi[j+2];
    if(pinna[a]||pinna[b]||pinna[c])pinna[a]=pinna[b]=pinna[c]=1;
  }
  const uv=Array.from({length:base.length/3},(_,i)=>{
    const x=base[3*i],y=base[3*i+1],z=base[3*i+2];
    if(pinna[i]){
      const u=abs(x-4.95-.046*(y-126)),v=y+.046*x+1.32*Math.sign(x);
      return sample(39+2.96*(u-82)+.79*(z+62),73+(102.4-v)*1.76);
    }
    // Bend the bottom of the chart underneath the jaw. In strict profile
    // the cool pigment then follows the throat instead of the cheek.
    const underside=unit((z+92)/39)*unit((82-y)/40);
    return sample(458-(3.55+.72*underside)*x,max(157,696-3.44*y*(1-.79*underside)));
  });
  const world=uv.map(()=>[0,0,0]);
  const loc=i=>[current[3*i],current[3*i+1],current[3*i+2]];
  const idle={smile:.3,joy:.09,surprise:0,shy:0,focus:0,blush:.18,open:.018,sad:0,gazeX:0,gazeY:0,blinkL:0,blinkR:0};
  function deform(p,detail=true){
    const n=detail?base.length:data.low*3;
    current.set(base.subarray(0,n));
    function add(name,weight,perEye=false){
      if(abs(weight)<.0001)return;
      const a=shapes[name],w=.001*weight;
      for(let j=0;j<a.length;j+=4){
        const i=a[j]*3;
        if(i>=n)break;
        // Shut just this lid. The shared bridge fades between left and
        // right weights, so a wink never opens the other eye wider.
        const k=perEye?w*(1-mix(p.blinkR,p.blinkL,unit(.5+.05*base[i]))):w;
        current[i]+=k*a[j+1];current[i+1]+=k*a[j+2];current[i+2]+=k*a[j+3];
      }
    }
    const {joy,smile,sad,shy,surprise,focus,open,blinkL,blinkR}=p;
    const laughing=unit((joy-.18)*1.32);
    // A squint and a widened eye pull against each other at the inner
    // corner. External controls can drive both beyond the actor's range.
    const eyeWeight=max(1,focus+surprise);
    add('EYE_Fun',.19+.7*smile+.04*joy+.18*shy,true);
    add('EYE_Angry',.83*focus/eyeWeight,true);
    add('EYE_Sorrow',.72*sad+.16*shy,true);
    add('EYE_Surprised',.85*surprise/eyeWeight,true);
    add('EYE_Spread',.39*surprise/eyeWeight,true);
    add('EYE_Close_R',blinkL*(1-laughing));add('EYE_Joy_R',blinkL*laughing);
    add('EYE_Close_L',blinkR*(1-laughing));add('EYE_Joy_L',blinkR*laughing);
    // Separate the corners from the opening of the jaw. The round vowel
    // softens the exhale of surprise without widening the smile.
    // Laughter stretches the corners while surprise rounds them. The actor
    // blends these within one unit, but independent controls can exceed it.
    // Share only the mouth weights so the gaze and lids keep their timing.
    const total=max(1,joy+surprise),mouthJoy=joy/total,mouthAwe=surprise/total;
    const laugh=unit((open-.051)*1.08+.185*mouthJoy)*mouthJoy;
    // The acting presets reach about .58. Cap the corner pull at .66 to
    // leave room for a separately driven jaw and never invert the smile.
    add('MTH_Fun',clamp(.91*smile*(1-laugh*1.36),0,.66));
    add('MTH_Joy',laugh);
    add('MTH_Angry',focus*.14);
    add('MTH_Sorrow',sad*.47);
    add('MTH_U',mouthAwe*.54);
    add('MTH_O',mouthAwe*open*.72);
    add('MTH_A',max(0,open-.065)*(1-mouthJoy)*(1-mouthAwe)*.84);
    // With the near-neutral corners too far apart, a smile looks fixed.
    // A small downward gaze lifts one cheek first.
    for(let i=0;i<n;i+=3){
      const x=current[i],y=base[i+1],a=abs(x);
      if(y<91&&base[i+2]<-87){
        const cheek=unit(1-abs(a-53)*.023)*unit(1-abs(y-90)*.016);
        current[i+1]+=cheek*(2.4*joy+.94*shy);
        current[i+2]-=cheek*joy*1.75;
        if(y<52)current[i+1]-=unit((52-y)/43)*(3.7*open+1.1*joy);
        if(y<74){
          const lip=x-base[data.mouth[0][8]*3],falloff=unit((52-abs(lip))*.05);
          current[i+1]+=unit(1-abs(y-50)/24)*lip*falloff*(.027*shy+.016*joy-.007*smile);
        }
      }
    }
    return n;
  }
  // Curved pen strokes. The centre and nib width are in head coordinates.
  // Every tapered end is genuine geometry, including in rear and side views.
  function bezier(points,t){
    const a=(1-t)**3,b=3*t*(1-t)**2,c=3*t*t*(1-t),d=t*t*t;
    return points[0].map((v,i)=>a*v+b*points[1][i]+c*points[2][i]+d*points[3][i]);
  }
  function spline(points,f){
    const u=unit(f)*(points.length-1),j=min(points.length-2,Math.floor(u)),t=u-j;
    const a=points[max(0,j-1)],b=points[j],c=points[j+1],d=points[min(points.length-1,j+2)];
    return b.map((v,i)=>v+.5*t*(c[i]-a[i]+t*(2*a[i]-5*v+4*c[i]-d[i]+t*(3*(v-c[i])+d[i]-a[i]))));
  }
  const chart=(s,x,y)=>sample((s>0?185:537)-s*(x-52.55)*5,863-(y-127+.046*s*x)*5);
  const eyeUV=data.eyes.map(([up,down],i)=>up.map((v,k)=>[v,down[k]].map(index=>
      chart(i?-1:1,abs(base[index*3]),base[index*3+1]))));
  function paint(h,detail,p=idle){
    const n=deform(p,detail),tri=detail?hi:lo;
    const g=h.mat('paint'),send=h.sink.add;
    function vertex(x,y,z){
      return h.p(x*.001,1.588+y*.001,z*.001);
    }
    for(let i=0,j=0;i<n;i+=3,j++){
      const x=current[i]*.001,y=1.588+current[i+1]*.001,z=current[i+2]*.001;
      if(g.brushPoint)g.brushPoint(x,y,z,world[j]);
      else world[j]=vertex(current[i],current[i+1],current[i+2]);
    }
    for(let i=0;i<tri.length;i+=3){
      const a=tri[i],b=tri[i+1],c=tri[i+2];
      send(world[a],world[b],world[c],uv[a],uv[b],uv[c],16);
    }
    function patch(a,b,c,d,A,B=A,C=A,D=A){
      send(a,b,c,A,B,C,16);
      send(a,c,d,A,C,D,16);
    }
    function pen(color,steps,fn,side=1){
      if(!detail)steps=max(3,round(steps*.48));
      let a,b;
      for(let j=0;j<=steps;j++){
        const [x,y,z,w,l=0,r=.32]=fn(j/steps);
        const k=max(.006,w)*.5;
        const c=vertex(side*(x+k*l),y+k,z),d=vertex(side*(x-k*l),y-k,z-r);
        if(j)patch(a,b,d,c,ink[color]);
        a=c;b=d;
      }
    }
    function brush(col,s,knots,steps=14){
      pen(col,steps,t=>bezier(knots,t),s);
    }
    // The neck sits behind an open seam in the head mesh. Carry a
    // tapered contour along that seam, visible only from the underside.
    const jaw=data.jaw.map(loc);
    pen(3,36,t=>{
      const [x,y,z]=spline(jaw,t),k=sin(PI*t)**.71;
      return [x+.49*(2*t-1),y-.32,z+.51,1.1*k,0,.04];
    });
    function eye(index){
      const s=index?-1:1,[upper,lower]=data.eyes[index];
      const curve=id=>{const q=loc(id);q[0]*=s;return q};
      const top=upper.map(curve),bottom=lower.map(curve);
      const closed=index?p.blinkR:p.blinkL;
      const {joy,sad,shy,surprise,focus,smile}=p;
      const degree=1-closed;
      // The sclera attaches to the actual moving aperture with a convex
      // cornea. Upper and lower lids meet exactly in both closure poses.
      let last;
      const layers=detail?6:3;
      for(let j=0;j<=12;j++){
        const row=[],a=top[j],b=bottom[j];
        const [u,v]=eyeUV[index][j];
        for(let k=0;k<=layers;k++){
          const t=k/layers,bulge=2.47*4*t*(1-t)*sin(PI*j/12)*degree;
          const pos=k===0?world[upper[j]]:k===layers?world[lower[j]]:
            vertex(s*mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)-bulge);
          const rgb=[mix(u[0],v[0],t),mix(u[1],v[1],t),0];
          row.push([pos,rgb]);
          if(j&&k){
            const A=last[k-1],B=last[k],D=row[k-1];
            patch(A[0],B[0],pos,D[0],A[1],B[1],rgb,D[1]);
          }
        }
        last=row;
      }
      // A slim waterline, a chocolate-brown lash base and one heavier wing.
      const edge=(points,t,dy,dz,w,l=0,r=.36)=>{
        const [x,y,z]=spline(points,t);return [x,y+dy,z-dz,w,l,r];
      };
      pen(6,20,t=>edge(bottom,t,.19,1.13,(.2+.71*t)*sin(PI*t)**.6*degree),s);
      pen(1,28,t=>edge(top,t,1.33,1.5,(.84+3.85*sin(PI*t*.82)**.82)*(.82+.18*degree)),s);
      pen(0,32,t=>edge(top,t,.54+.23*sin(PI*t*2.6),2.05,
        (.31+3.3*sin(PI*t*.79)**.68+.76*t)*(.66+.34*degree),-.16),s);
      const [x,y,z]=top.at(-1),a=top[9],b=top[11];
      brush(0,s,[[a[0],a[1]+.96,a[2]-2.24,2.43],[b[0]+2.31,b[1]+2,b[2]-3,5.91],
        [x+2.72,y-1.16,z-2.79,3.46],[x+9.1+1.38*s,y-.86-.55*degree-1.07*s,z+.64,0]],12);
      for(let j=0;j<3;j++){
        const q=top[8+j],dx=4.96+.81*j,dy=4.63+.27*j-.6*closed;
        brush(j===0?1:0,s,[[q[0],q[1]+.89,q[2]-1.83,.77],
          [q[0]+1,q[1]+1.43,q[2]-3.17,1.48],
          [q[0]+dx-.79,q[1]+dy-2,q[2]-2.13,.73],
          [q[0]+dx,q[1]+dy,q[2]-1.47,0]],8);
      }
      if(detail){
        const [u,v,w]=top[1];
        brush(2,s,[[u-5,v+1.9,w-3.75,0],[u-2.55,v+4.28,w-3.68,.91],
          [u+.72,v+6.23,w-3.31,.59],[u+4.77,v+7.49,w-2.51,0]],9);
        pen(2,19,t=>edge(top,.048+.746*t,4.18+3.74*sin(PI*t*.92)-closed*1.3,
          3.66,1.06*sin(PI*t)**.76),s);
        pen(6,14,t=>edge(top,.051+.42*t,4.4+2.74*t,3.12,.78*sin(PI*t)),s);
        pen(1,12,t=>edge(top,.645+.324*t,4.07+.35*sin(PI*t),3.2,.74*sin(PI*t)),s);
        pen(2,12,t=>edge(bottom,.288+.398*t,.12,1.53,.98*sin(PI*t)**.58*degree),s);
        pen(2,9,t=>edge(bottom,.737+.248*t,-.28,1.53,.67*sin(PI*t*.94)*degree),s);
        pen(8,11,t=>edge(bottom,.145+.16*t,.36,1.16,.6*sin(PI*t)*degree),s);
        pen(6,11,t=>edge(bottom,.37+.306*t,-1.16,2.4,.47*sin(PI*t)*degree),s);
        for(let j=0;j<2;j++){
          const a=bottom[9+j],v=1.45+j;
          brush(2,s,[[a[0],a[1]-.18,a[2]-1.33,.64*degree],[a[0]+.39,a[1]-.7,a[2]-1.36,degree],
            [a[0]+v*.7,a[1]-1.5,a[2]-.92,.56*degree],[a[0]+v,a[1]-1.88,a[2]-.55,0]],5);
        }
      }
      // Brows stay on the forehead when an emotion lifts the inner corner.
      const inner=161.5+sad*7+shy*3.4+surprise*6.3-focus*12.6+2*joy+s*(-1.48+shy*1.4);
      const upperY=166.0+surprise*8.9+sad*1.6-focus*5+joy*1.8-.49*s;
      const outer=153.2-sad*5.5+surprise*5.1+focus*2.8-1.35*s;
      const brow=[[19.18+4.34*s-2.41*focus,inner,-122,.12],[28.1+3.81*s,upperY+2,-121.5,5.48],
        [61.56,upperY-2.39,-113,4.26],[89.8,outer,-83.2,.06]];
      pen(3,26,t=>{
        let [x,y,z,w]=bezier(brow,t);
        return [x,y,z-2.37,w*(1.18+.08*focus),-.19];
      },s);
      if(detail)pen(0,19,t=>{
        const [x,y,z,w]=bezier(brow,.019+.928*t);return [x,y-.49*w,z-2.97,sin(PI*t)*.69];
      },s);
    }
    eye(0);eye(1);
    // The mouth has a narrow ink contour, a warm inside and a lower plane
    // for the tongue. Both corners are welded into the cheek morphs.
    const [up,down]=data.mouth;
    const gap=max(0,current[3*up[8]+1]-current[3*down[8]+1]);
    const rows=[0,.13,.42,.71,1];
    let last;
    for(let j=0;j<up.length;j++){
      const a=loc(up[j]),b=loc(down[j]),row=[],u=j/16;
      for(let k=0;k<rows.length;k++){
        const t=rows[k],point=k===0?world[up[j]]:k===4?world[down[j]]:
          vertex(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)+gap*.134*sin(PI*t)*sin(PI*u));
        const color=sample(727+277*(1-u),748+230*t);
        row.push([point,color]);
        if(last&&k){
          const A=last[k-1],B=last[k],D=row[k-1];
          patch(A[0],B[0],point,D[0],A[1],B[1],color,D[1]);
        }
      }
      last=row;
    }
    const a=up.map(loc),b=down.map(loc);
    for(const half of [0,1]){
      pen(4,15,t=>{
        const u=half?.548+t*.452:t*.446,[x,y,z]=spline(a,u);
        return [x,y+.09,z-1.04,.08+.64*sin(PI*t)**.64+.24*abs(2*u-1)];
      });
    }
    pen(5,20,t=>{
      const [x,y,z]=spline(b,t);return [x,y-.15,z-1.22,(.27+.67*min(gap*.42,1))*sin(PI*t)**.7];
    });
    if(detail){
      pen(7,13,t=>{
        const [x,y,z]=spline(b,.291+.415*t);
        return [x,y-1.46-.98*sin(PI*t),z-.83,2.05*sin(PI*t)**.81];
      });
      pen(8,9,t=>{
        const [x,y,z]=spline(b,.37+.194*t);
        return [x,y-2.19,z-1.2,.52*sin(PI*t)];
      });
    }
  }
  window.drawSnowFace=paint;
  window.snowFaceRig={deform,base,current,loc,data,hi,lo,idle,shapes};
})();
