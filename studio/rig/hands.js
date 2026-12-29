// Compiled with studio/rig/hands.py. Source-space X points towards the
// fingertips, Y out of the back of the hand, Z from thumb to little finger.
((data)=>{
  'use strict';
  const {min,max,sin,cos,hypot}=Math;
  function array(s,Type=Uint8Array){
    const bytes=Uint8Array.from(atob(s),a=>a.charCodeAt(0));
    if(Type.BYTES_PER_ELEMENT===2&&new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)
      for(let j=0;j<bytes.length;j+=2){const v=bytes[j];bytes[j]=bytes[j+1];bytes[j+1]=v;}
    return new Type(bytes.buffer);
  }
  const metres=s=>Float64Array.from(array(s,Int16Array),n=>n*.00001);
  const pos=metres(data.points),pivots=metres(data.pivots),tri=array(data.faces,Uint16Array);
  const skin=array(data.skin),dye=array(data.color),n=pos.length/3;
  const colors=Array.from({length:n+18},(_,i)=>i<n?[dye[3*i],dye[3*i+1],dye[3*i+2]]:[52,51,60]);
  const blend=Float32Array.from({length:n},(_,i)=>{
    const u=min(1,max(0,(pos[3*i]-.003)/.044));return u*u*(3-2*u);
  });
  // The carried wrist bends gently at the sleeve. Start the change of
  // direction immediately and ease out by the heel of the hand.
  const carryBlend=Float32Array.from({length:n},(_,i)=>{
    const t=min(1,max(0,(pos[3*i]-.00065)/.047));return t*(2-t);
  });
  const rim=Array.from({length:18},(_,i)=>[.026*cos(i*Math.PI/9),.023*sin(i*Math.PI/9)]);
  const palette=new Float64Array(16*12);
  palette[0]=palette[5]=palette[10]=1;
  // Compose a proximal splay with local hinge rotations. Each new matrix
  // fixes its joint in the parent's posed space, so bone lengths are exact.
  function joint(index,parent,bend,splay=0){
    const i=12*index,k=12*parent,j=3*index-3,m=palette;
    const x=pivots[j],y=pivots[j+1],z=pivots[j+2];
    const c=cos(bend),s=sin(bend),u=cos(splay),v=sin(splay);
    for(let row=0;row<12;row+=4){
      const a=m[k+row],b=m[k+row+1],d=m[k+row+2],w=a*u+d*v;
      const X=w*c-b*s,Y=w*s+b*c,Z=d*u-a*v;
      m[i+row]=X;m[i+row+1]=Y;m[i+row+2]=Z;
      m[i+row+3]=m[k+row+3]+(a-X)*x+(b-Y)*y+(d-Z)*z;
    }
  }
  function chain(i,angle,splay,base){
    joint(i,0,angle*base,splay);
    joint(i+1,i,angle*.447);
    joint(i+2,i+1,angle*(.553-base));
  }
  function pose(grip,fan,rest){
    // Relax the index first; the ring and little finger retain the curl.
    chain(1,.57+1.09*grip-.46*fan-.025*rest,.006+.047*grip-.079*fan+.032*rest,.328);
    chain(4,.76+1.16*grip-.56*fan-.052*rest,.012+.012*grip-.023*fan+.006*rest,.356);
    chain(7,.91+1.14*grip-.64*fan,-.018-.011*grip+.043*fan+.010*rest,.368);
    chain(10,1.08+1.10*grip-.76*fan-.039*rest,-.007-.016*grip+.089*fan-.002*rest,.381);
    // Oppose the thumb to the palm before closing its distal joint.
    // In repose, bring the thumb pad closer to the index finger without
    // tightening the knuckles. Keep the opposition used for a grip.
    joint(13,0,.238+.207*grip-.124*fan-.068*rest,.353+.075*grip-.163*fan+.016*rest);
    joint(14,13,.073+.073*grip-.031*rest,.158+.035*grip-.084*fan+.142*rest);
    joint(15,14,.057+.054*grip+.004*rest,.143+.063*grip-.065*fan+.172*rest);
  }
  // The gathered handles rest across the middle phalanges. A single
  // running curl leaves the fingers floating below the leather. These
  // angles (radians) allow each fingertip to return behind the handle.
  function gather(side){
    const finger=(i,mcp,pip,dip,splay)=>{
      joint(i,0,mcp,splay);joint(i+1,i,pip);joint(i+2,i+1,dip);
    };
    finger(1,.692,1.15,.814,.057);
    finger(4,.919,1.35,.84,.025);
    finger(7,1.005,1.354,.85,.006);
    finger(10,1.032,1.25,.804,-.016);
    // Fold the supporting thumb across the leather, leaving clearance
    // for the other thumb as the two palms roll past one another.
    if(side>0){
      joint(13,0,.399,.406);joint(14,13,.175,.191);joint(15,14,.33,.461);
    }else{
      joint(13,0,.384,.471);joint(14,13,.28,.083);joint(15,14,.393,.394);
    }
  }
  window.drawSnowHand=function(q,side,elbow,wrist,dir,glide,grip,fan,held=false,palmTurn=0,repose=0){
    if(held)gather(side);else pose(grip,fan,repose*(.93-.12*side));
    const dx=wrist[0]-elbow[0],dy=wrist[1]-elbow[1],dz=wrist[2]-elbow[2];
    const len=hypot(dx,dy,dz),X=dx/len,Y=dy/len,Z=dz/len;
    // Same oval as the last row of the inner sleeve sweep. It uses a
    // different reference axis in flight, when the arm is almost horizontal.
    const f=glide?hypot(Y,X):hypot(Z,Y);
    let u=glide?-Y/f:0,v=glide?X/f:-Z/f,w=glide?0:Y/f;
    let r=Y*w-Z*v,h=Z*u-X*w,l=X*v-Y*u;
    const ox=wrist[0]+.078*dx,oy=wrist[1]+.078*dy,oz=wrist[2]+.078*dz;
    let ax=side*(glide?u:r),ay=side*(glide?v:h),az=side*(glide?w:l);
    let bx=glide?r:-u,by=glide?h:-v,bz=glide?l:-w;
    let phase;
    if(glide>0&&glide<1&&window.snowWristBasis){
      ({u,v,w,r,h,l,ax,ay,az,bx,by,bz,phase}=window.snowWristBasis(side,elbow,wrist,glide));
    }
    const inv=1/hypot(dir[0],dir[1],dir[2]);
    const tx=dir[0]*inv,ty=dir[1]*inv,tz=dir[2]*inv;
    let ex,ey,ez,fx,fy,fz;
    if(held){
      // Align the knuckles with the handle, independent of elbow height.
      const [x0,y0,z0]=held.rest||dir;
      const x=x0*inv,y1=y0*inv,z1=z0*inv;
      const span=hypot(y1,z1),c=cos(.053),s=sin(.053);
      const y=-z1/span,z=y1/span;
      ex=-side*s*span;ey=c*y+side*s*x*z;ez=c*z-side*s*x*y;
      fx=side*c*span;fy=s*y-side*c*x*z;fz=s*z+side*c*x*y;
      if(held.rotate){
        [ex,ey,ez]=held.rotate(ex,ey,ez);
        [fx,fy,fz]=held.rotate(fx,fy,fz);
      }
      // Untwist the wrist. Parallel transport the palm axes back to
      // the forearm, keeping only the small bend across the skin.
      const den=1+tx*X+ty*Y+tz*Z;
      const e=(ex*X+ey*Y+ez*Z)/den,k=(fx*X+fy*Y+fz*Z)/den;
      ax=ex-e*(tx+X);ay=ey-e*(ty+Y);az=ez-e*(tz+Z);
      bx=fx-k*(tx+X);by=fy-k*(ty+Y);bz=fz-k*(tz+Z);
    }else{
      // Project a transported wrist frame onto the posed palm. No twist
      // singularity as the jumping arm comes above shoulder height.
      const dot=tx*ax+ty*ay+tz*az,scale=1/Math.sqrt(max(.00001,1-dot*dot));
      ex=(ax-dot*tx)*scale;ey=(ay-dot*ty)*scale;ez=(az-dot*tz)*scale;
      fx=side*(ty*ez-tz*ey);fy=side*(tz*ex-tx*ez);fz=side*(tx*ey-ty*ex);
      // Rotate the hand around its long axis. The wrist weights below
      // carry the twist gradually from the fixed oval into the palm.
      if(palmTurn){
        const c=cos(palmTurn),s=sin(palmTurn);
        [ex,fx]=[c*ex-s*fx,s*ex+c*fx];
        [ey,fy]=[c*ey-s*fy,s*ey+c*fy];
        [ez,fz]=[c*ez-s*fz,s*ez+c*fz];
      }
    }
    const vertices=new Array(n+18),m=palette,weights=held?carryBlend:blend;
    for(let i=0,j=0;i<n;i++,j+=3){
      const x=pos[j],y=pos[j+1],z=pos[j+2];
      let a=0,b=0,c=0;
      for(let k=i*8;k<i*8+4&&skin[k+4];k++){
        const p=12*skin[k],weight=skin[k+4]/255;
        a+=weight*(x*m[p]+y*m[p+1]+z*m[p+2]+m[p+3]);
        b+=weight*(x*m[p+4]+y*m[p+5]+z*m[p+6]+m[p+7]);
        c+=weight*(x*m[p+8]+y*m[p+9]+z*m[p+10]+m[p+11]);
      }
      const mix=weights[i],rest=1-mix;
      vertices[i]=q.p(ox+mix*(a*tx+b*ex+c*fx)+rest*(a*X+b*ax+c*bx),
        oy+mix*(a*ty+b*ey+c*fy)+rest*(a*Y+b*ay+c*by),
        oz+mix*(a*tz+b*ez+c*fz)+rest*(a*Z+b*az+c*bz));
    }
    for(let i=0;i<18;i++){
      // The overhand grip turns four of the 18 cuff intervals. Start the
      // bridge there so all 18 positions still coincide with the sleeve.
      const k=glide?(side>0?i:9-i):side*(held?i:i+4);
      const phi=side*(i+4)*Math.PI/9+phase;
      const a=phase===undefined?rim[(k+36)%18]:[.026*cos(phi),.023*sin(phi)];
      vertices[n+i]=q.p(ox+u*a[0]+r*a[1],oy+v*a[0]+h*a[1],oz+w*a[0]+l*a[1]);
    }
    const sink=q.sink,forward=side>0?1:2;
    for(let j=0;j<tri.length;j+=3){
      const a=tri[j],b=tri[j+forward],c=tri[j+3-forward];
      sink.add(vertices[a],vertices[b],vertices[c],colors[a],colors[b],colors[c],q.kind);
    }
  };
})(/*SOURCE*/);
