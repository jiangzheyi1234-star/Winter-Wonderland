// A model-space VRM pose shared by the skin, garment patterns and attachments.
// The imported bind is in metres, translation only (checked by studio/rig/body.py).
// Never put camera position, world position or projection into the skin matrices.
(()=>{
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const {vec3,quat,mat4}=node?require('./gl-matrix.js'):window.glMatrix;
  if(node&&!window.snowBaseBody)require('./base-body.js');
  if(node&&!window.fitSnowPocket)require('./welt-fit.js');
  const source=window.snowBaseBody;
  const {bones,positions,indices,joints,weights,parts}=source;
  const {hypot,min,max,abs,sin,cos,PI}=Math;
  const joint=Object.fromEntries(bones.map((b,i)=>[b.human,i]).filter(([k])=>k));
  const relative=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
  const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const unit=a=>vec3.normalize(a,a);
  const dist=(a,b)=>vec3.distance(bones[a].p,bones[b].p);
  const axes=[0,1,2];
  const sides=[-1,1].map(sign=>{
    const prefix=bones[joint.leftUpperLeg].p[0]*sign>0?'left':'right';
    const [hip,knee,ankle,toe,collar,arm,elbow,wrist]=
      ['UpperLeg','LowerLeg','Foot','Toes','Shoulder','UpperArm','LowerArm','Hand'].map(n=>joint[prefix+n]);
    return {sign,hip,knee,ankle,toe,collar,arm,elbow,wrist,prefix};
  });
  // Keep the boot contact rig's reach, sharing the correction between the
  // source leg ratio and the knee height in the existing pattern blanks.
  const leg=sides[1],limbGain=.499/(dist(leg.arm,leg.elbow)+dist(leg.elbow,leg.wrist));
  const thigh=.452*.82+.18*.90*dist(leg.hip,leg.knee)/(dist(leg.hip,leg.knee)+dist(leg.knee,leg.ankle));
  const shin=.90-thigh;
  const armLength=dist(leg.arm,leg.elbow)*limbGain,forearmLength=.499-armLength;
  const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
  const local=(origin,q,v)=>{
    const root=origin||q; // Isolated arm test poses use their own local frame.
    const [x,y,z]=q.p(...v),dx=x-root.x,dz=z-root.z,k=1/(root.s*root.s);
    return [(dx*root.a+dz*root.b)*k,(y-root.y)/root.s,(dz*root.a-dx*root.b)*k];
  };
  // Solve the joint in the plane selected by the animation. The pole
  // carries the direction, the bind skeleton supplies segment lengths.
  function solve(a,c,pole,u,v,minBend){
    const axis=relative(a,c),span=max(.00001,hypot(...axis));
    vec3.scale(axis,axis,1/span);
    const reach=.5*(u*u-v*v+span*span)/span;
    const lift=Math.sqrt(max(minBend**2,u*u-reach*reach));
    const normal=vec3.scaleAndAdd([],pole,axis,-vec3.dot(pole,axis));
    if(vec3.squaredLength(normal)<1e-10)vec3.cross(normal,axis,abs(axis[2])<.98?[0,0,1]:[0,1,0]);
    return vec3.scaleAndAdd([],vec3.scaleAndAdd([],a,axis,reach),unit(normal),lift);
  }
  // Bind a garment ring to intersections of the actual skin triangles.
  // Each sample stores its barycentric attachment. At runtime the seam
  // follows the four-weight skin at all three corners, including the knee.
  function crossSection(side,f,n){
    const {hip,knee,ankle,sign}=side;
    const [x,y,z]=f<=1?mix(bones[hip].p,bones[knee].p,f):mix(bones[knee].p,bones[ankle].p,f-1);
    const segments=[];
    for(let j=parts.body.first*3;j<(parts.body.first+parts.body.count)*3;j+=3){
      const a=indices[j],b=indices[j+1],c=indices[j+2];
      const A=positions[3*a+1]>y,B=positions[3*b+1]>y,C=positions[3*c+1]>y;
      if(A===B&&B===C)continue;
      if(sign*(positions[3*a]+positions[3*b]+positions[3*c])<=0)continue;
      const cuts=[];
      for(const [i,k] of [[a,b],[b,c],[c,a]]){
        const yi=positions[3*i+1],yk=positions[3*k+1];
        if((yi>y)===(yk>y))continue;
        const t=(y-yi)/(yk-yi);
        cuts.push({i,k,t,x:positions[3*i]*(1-t)+positions[3*k]*t-x,
          z:positions[3*i+2]*(1-t)+positions[3*k+2]*t-z});
      }
      if(cuts.length===2)segments.push(cuts);
    }
    const samples=[];
    for(let j=0;j<n;j++){
      const u=cos(j*2*PI/n),v=sin(j*2*PI/n);
      let best=Infinity,link;
      for(const [p,q] of segments){
        const dx=q.x-p.x,dz=q.z-p.z,det=u*dz-v*dx;
        if(abs(det)<1e-10)continue;
        const r=(p.x*dz-p.z*dx)/det,t=(v*p.x-u*p.z)/det;
        if(t<-.00001||t>1.00001||r<=0||r>=best)continue;
        best=r;
        const m=new Map(),put=(i,w)=>m.set(3*i,(m.get(3*i)||0)+w);
        put(p.i,(1-t)*(1-p.t));put(p.k,(1-t)*p.t);put(q.i,t*(1-q.t));put(q.k,t*q.t);
        link=Array.from(m).flat();
      }
      if(!link)throw Error('Missing leg surface at station '+f+' / '+j);
      samples.push(link);
    }
    return samples;
  }

  function create(){
    const palette=bones.map(()=>mat4.create()),posed=new Float32Array(positions.length);
    const seen=new Uint8Array(bones.length),skinned=new Uint8Array(positions.length/3);
    const rings=[new Map(),new Map()];
    let root,neckBase,shoulderTurn;
    // T(target) R S(in bind-axis space) inverseBind. Neither a wider
    // shoulder nor a longer shin should inflate the girth of its mesh.
    function bind(i,child,a,b,girth=1.10,yaw=0){
      const m=palette[i],p=bones[i].p;
      const ref=child===null?[0,1,0]:relative(p,bones[child].p);
      const target=relative(a,b);
      const k=hypot(...target)/hypot(...ref)-girth;
      const rot=quat.rotationTo(quat.create(),unit(ref),unit(target));
      if(yaw){
        // Mesh.p rotates positive X toward positive Z on positive yaw.
        const spin=quat.setAxisAngle(quat.create(),target,-yaw);
        quat.multiply(rot,spin,rot);
      }
      mat4.fromQuat(m,rot);
      for(const r of axes){
        for(const c of axes)m[4*c+r]=girth*m[4*c+r]+k*ref[c]*target[r];
        m[12+r]=a[r]-(m[r]*p[0]+m[r+4]*p[1]+m[r+8]*p[2]);
      }
      seen[i]=1;
    }
    function skinVertex(i){
      if(skinned[i])return;
      const offset=3*i,x=positions[offset],y=positions[offset+1],z=positions[offset+2];
      let u=0,v=0,w=0;
      for(let j=4*i;j<4*i+4;j++){
        const weight=weights[j];if(weight===0)continue;
        const m=palette[joints[j]];
        u+=weight*(m[0]*x+m[4]*y+m[8]*z+m[12]);
        v+=weight*(m[1]*x+m[5]*y+m[9]*z+m[13]);
        w+=weight*(m[2]*x+m[6]*y+m[10]*z+m[14]);
      }
      posed[offset]=u;posed[offset+1]=v;posed[offset+2]=w;skinned[i]=1;
    }
    // At a branch, aligning only one outgoing bone loses pelvic roll
    // and separates the other two pivots. Map the two hip sockets and
    // spine base together, preserving front-to-back thickness.
    function pelvisFrame(left,right,spine,depth){
      const across=relative(left,right),rise=relative(left,spine);
      const back=vec3.scale([],unit(vec3.cross([],across,rise)),depth);
      return mat4.set(mat4.create(),...across,0,...rise,0,...back,0,...left,1);
    }
    const rest=pelvisFrame(bones[sides[0].hip].p,bones[sides[1].hip].p,bones[joint.spine].p,1);
    const pelvisInverse=mat4.invert(rest,rest);
    let spineBase,firstHip;
    function begin(mesh,pelvis){
      root=mesh;seen.fill(0);skinned.fill(0);seen[0]=1;
      spineBase=local(root,pelvis,[0,1.10,-.008]);
      firstHip=null;
    }
    function lower(s,hip,heel,yaw,roll,pole){
      const side=sides[+(s>0)];
      if(s<0)firstHip=hip;
      if(s>0&&firstHip){
        mat4.multiply(palette[joint.hips],pelvisFrame(firstHip,hip,spineBase,1.09),pelvisInverse);
        seen[joint.hips]=1;
      }
      const knee=solve(hip,heel,pole,thigh,shin,.012);
      const toe=[0,.057,-.119];roll(toe);
      const tip=plus(heel,[toe[0]*cos(yaw)-toe[2]*sin(yaw),toe[1]-.124,toe[0]*sin(yaw)+toe[2]*cos(yaw)]);
      bind(side.hip,side.knee,hip,knee,1.09,-.13*yaw);
      bind(side.knee,side.ankle,knee,heel,1.08,-.26*yaw);
      bind(side.ankle,side.toe,heel,tip,1.04);
      return knee;
    }
    function fitLeg(s,f,points,amount){
      const m=rings[+(s>0)];
      if(!m.has(f))m.set(f,crossSection(sides[+(s>0)],f,points.length));
      const ring=m.get(f);
      for(let i=0;i<points.length;i++){
        const link=ring[i],p=points[i];
        for(let k=0;k<link.length;k+=2)skinVertex(link[k]/3);
        for(let k=0;k<3;k++){
          let a=0;
          for(let j=0;j<link.length;j+=2)a+=posed[link[j]+k]*link[j+1];
          p[k]+=amount*.015*Math.tanh((a-p[k])/.015);
        }
      }
    }

    // Distribute the pelvis-to-ribcage turn over the VRM spine. These
    // coordinates join the same cloth and head frames used in closeups.
    function torso(pelvis,q){
      const a=spineBase;
      const b=local(root,q,[0,1.23,-.023]);
      const c=local(root,q,[0,1.368,-.013]);
      const d=local(root,q,[0,1.504,.009]);
      neckBase={c,d};
      const turn=q.yaw-root.yaw;
      bind(joint.spine,joint.chest,a,b,1.08,(pelvis.yaw-root.yaw+turn)*.5);
      bind(joint.chest,joint.upperChest,b,c,1.08,turn);
      shoulderTurn=turn;
    }
    // Two-link IK in chest space. A grip or pocket lies beyond the
    // knitted cuff. Solve to that contact, then step back to the wrist.
    function reachArm(shoulder,target,pole,upper=armLength,lower=forearmLength,overhang=0){
      const elbow=solve(shoulder,target,pole,upper,lower*(1+overhang),0);
      return {elbow,wrist:mix(elbow,target,1/(1+overhang))};
    }
    function arm(q,s,shoulder,elbow,wrist,lock){
      const side=sides[+(s>0)];
      if(!lock){
        // Convert authored swing directions to this body's upper/lower
        // arm lengths. Pockets and bag handles instead lock their targets.
        const U=unit(relative(shoulder,elbow)),V=unit(relative(elbow,wrist));
        vec3.scaleAndAdd(elbow,shoulder,U,armLength);
        vec3.scaleAndAdd(wrist,elbow,V,forearmLength);
      }
      const inner=vec3.transformMat4([],bones[side.collar].p,palette[joint.upperChest]);
      const a=local(root,q,shoulder),b=local(root,q,elbow),c=local(root,q,wrist);
      bind(side.collar,side.arm,inner,a,1.11);
      bind(side.arm,side.elbow,a,b,1.08);
      bind(side.elbow,side.wrist,b,c,1.07);
      mat4.copy(palette[side.wrist],palette[side.elbow]);seen[side.wrist]=1;
    }
    function hand(q,s,wrist,heading){
      const side=sides[+(s>0)],finger=joint[side.prefix+'MiddleProximal'];
      const a=local(root,q,wrist),b=local(root,q,plus(wrist,heading));
      bind(side.wrist,finger,a,vec3.scaleAndAdd([],a,unit(relative(a,b)),dist(side.wrist,finger)*1.07),1.07);
    }
    function inherit(){
      // Inverse bind has already been applied. A child without its own
      // animation receives its parent's deformation, not its position.
      for(let i=1;i<bones.length;i++)if(!seen[i])mat4.copy(palette[i],palette[bones[i].parent]);
    }
    function neck(){
      const g=root.mat('paint');
      for(const [a,b,c] of throat){
        skinVertex(a);skinVertex(b);skinVertex(c);
        const point=i=>g.p(posed[3*i],posed[3*i+1],posed[3*i+2]);
        g.sink.add(point(a),point(b),point(c),flush[a],flush[b],flush[c],g.kind);
      }
    }
    function finish(head){
      // The facial chart starts at the chin. The VRM head pivot sits
      // inside the cranium, above the open front edge of the neck mesh.
      const h=local(root,head,[0,1.666,.009]);
      // Share the height correction between the upper chest and neck so
      // the back of the collar does not stretch the last neck ring.
      const {c,d}=neckBase,mid=mix(d,mix(c,h,.612),.64);
      bind(joint.upperChest,joint.neck,c,mid,1.10,shoulderTurn);
      bind(joint.neck,joint.head,mid,h,1.10,shoulderTurn);
      const up=unit(relative(h,local(root,head,[0,1.70,.009])));
      const right=unit(relative(h,local(root,head,[.1,1.666,.009])));
      const back=unit(vec3.cross([],right,up));
      const skull=palette[joint.head];
      mat4.set(skull,...right,0,...up,0,...back,0,...h,1);
      mat4.scale(skull,skull,[.98,.98,.98]);
      mat4.translate(skull,skull,vec3.negate([],bones[joint.head].p));
      seen[joint.head]=1;
      inherit();
      // Expose a complete posed body to the modelling tools. In play only
      // the skin triangles touched by a garment or visible at the neck
      // need skinning. Covered areas are never submitted as a second mesh.
    }
    function body(){
      inherit();
      skinned.fill(0);
      for(let i=0;i<skinned.length;i++)skinVertex(i);
      return posed;
    }
    function anchors(){
      inherit();
      const map={};
      for(const [key,i] of Object.entries(joint))map[key]=vec3.transformMat4([],bones[i].p,palette[i]);
      return map;
    }
    return {begin,lower,torso,arm,reachArm,hand,neck,finish,complete:inherit,fitLeg,body,anchors,palette,thigh,shin,armLength,forearmLength};
  }
  // Skin only the uncovered neck. Keep the painted facial morphs and
  // articulated hands made from this same source in their existing passes.
  const throat=[],flush=[];
  for(let j=3*parts.body.first;j<3*(parts.body.first+parts.body.count);j+=3){
    const ids=Array.from(indices.subarray(j,j+3));
    if(ids.some(i=>positions[3*i+1]<1.291||abs(positions[3*i])>.082))continue;
    throat.push(ids);
    for(const i of ids){
      const fade=ease((positions[3*i+1]-1.35)/.051);
      const tint=10*source.normals[3*i]-9*source.normals[3*i+2];
      flush[i]=[205+tint-38*fade,150+tint-34*fade,141+tint-25*fade];
    }
  }
  window.createSnowHumanoid=create;
})();
