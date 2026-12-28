// Three-dimensional guide curves in head space, in metres. Layers share a gust,
// with progressively more time lag and lift toward the tips. No screen-space
// offset: the same silhouette is used in profile, in a mirror and in Blender.
'use strict';
// Integrate once per simulation step. A mirror, an extra pass for a portrait
// and the two mesh densities must all see the same set of bend angles.
window.createSnowHairMotion=function createSnowHairMotion(){
  const {min,max,abs,sin,cos,ceil,atan2}=Math;
  const bounded=(v,b)=>min(b,max(-b,Number.isFinite(v)?v:0));
  const rate=(a,b,h)=>atan2(sin(a-b),cos(a-b))/h;
  const trim=v=>v>0?max(0,v-.09):min(0,v+.09);
  // Each row contains [lift, crosswind, trailing angle, twist] at the
  // scalp, upper third, middle and tip. Frequencies differ with weight.
  const scales=[.84,1.04,.94,1.19];
  const pose={active:false,flow:null,layers:scales.map(()=>new Float64Array(16))};
  const chains=scales.map(scale=>({
    angle:new Float64Array(16),speed:new Float64Array(16),
    freq:[0,27*scale,19*scale,14*scale]
  }));
  const limit=[.34,.32,.30,.43],damping=[0,.65,.49,.41];
  // One chain per guide, independent of drawing order and LOD. The first
  // eight grow from the exposed temple, then two banks of nine at the
  // nape and four loose wisps at each ear. Lengths are in metres.
  const lengths=[.56,.73,.76,.55,.75,.73,.64,.58,
    .66,.71,.77,.75,.72,.75,.69,.65,.68,
    .71,.79,.82,.88,.83,.86,.82,.78,.69,
    .416,.503,.591,.678,.517,.588,.66,.731];
  const guides=pose.guides=lengths.map(()=>new Float64Array(24));
  const chainsLong=lengths.map((length,id)=>{
    const seed=id*2.39996323+.41,loose=id<8||id>=26;
    const scale=Math.sqrt(.68/length)*(1+.186*cos(seed)+(loose?.05:-.09));
    return {angle:new Float64Array(24),speed:new Float64Array(24),wake:new Float64Array(6),
      spin:0,side:0,push:0,response:.024+.086*(1-cos(seed)),
      inertia:1.22*(1-.71*cos(seed)),scale,exposed:id<8?1:id<17?.43:id<26?.78:.94,
      spread:sin(seed),weight:cos(1.73*seed),bank:id<8?id:id<26?8+(id-8)%9:17+id-26};
  });
  // The four channels describe bending in the wind, lateral sway, drag
  // behind the head and torsion. The scalp samples stay fixed at zero.
  // Each free joint receives a smaller share of the direct acceleration
  // and a larger share of torque from its parent. Drag follows local
  // angular speed, so a rapid turn cannot drive an undamped tail whip.
  const target=new Float64Array(4);
  function longHair(count,h,drive,kick,air){
    let moving=false;
    const slip=pose.flow||0;
    for(let id=0;id<chainsLong.length;id++){
      const {angle,speed,wake,scale,spread,weight,exposed,bank}=chainsLong[id];
      const out=guides[id];
      const gust=air?air[bank]*exposed:0;
      const eddy=air?air[(bank+7)%air.length]*exposed:0;
      const strand=chainsLong[id];
      const response=1-Math.exp(-h*count/strand.response);
      strand.spin+=response*(drive[3]-strand.spin);
      strand.side+=kick[1];strand.push+=kick[2];
      const sideKick=strand.side*response,backKick=strand.push*response;
      strand.side-=sideKick;strand.push-=backKick;
      // A curled lock presents an oblique face to the air. Part of
      // the turn lifts it; an adjacent fold presents the opposite face.
      const banked=.46*exposed*(weight*strand.spin+spread*(wake[5]-slip));
      target[0]=banked+drive[0]*((id<8?1.48:1.17)+.086*spread)+.12*gust+.045*eddy;
      target[1]=.49*banked+drive[1]*(1-.09*weight)+.151*gust+.057*eddy;
      target[2]=drive[2]*(1+.16*weight)+.064*eddy;
      target[3]=strand.spin*(.94+.119*spread)+.067*eddy-.041*gust;
      wake[0]=slip;
      for(let step=0;step<count;step++)for(let i=5;i>=1;i--){
        const u=i*.2,w=(36-20*u)*scale;
        const direct=i===1?1:.37-.21*u;
        const spring=w*w*h,friction=(1.58-.5*u+.07*weight)*w;
        const drag=h/(h+(.008+.018*u)*strand.inertia/scale);
        wake[i]+=(wake[i-1]-wake[i])*drag;
        for(let a=0;a<4;a++){
          const k=4*i+a,v=speed[k];
          const aim=direct*target[a]+(1-direct)*angle[k-4];
          const impulse=a===0?1.58*kick[0]:a===1?sideKick:a===2?1.83*backKick:0;
          const force=impulse*(.19+.81*direct)/count;
          speed[k]=v*(1-h*(friction+1.18*abs(v)))+spring*(aim-angle[k])+force;
          angle[k]+=h*speed[k];
        }
      }
      for(let i=1;i<=5;i++){
        const u=i*.2,reach=u*(1.73-.73*u),lag=wake[i]-slip;
        for(let a=0;a<4;a++){
          const k=4*i+a,trail=a===2?1.04*lag:a===1?-.19*lag:0;
          const x=angle[k],r=x/limit[a];
          out[k]=reach*(x/Math.sqrt(1+r*r)+trail/Math.sqrt(1+4*trail*trail));
          if(abs(x)>.000015||abs(speed[k])>.00024)moving=true;
        }
      }
    }
    return moving;
  }
  let px,py,pz,lastYaw,lastLook,lastPitch,lastRoll,clock,flow,flowRate;
  function settle(){
    for(const c of chains){c.angle.fill(0);c.speed.fill(0)}
    for(const c of chainsLong){
      c.angle.fill(0);c.speed.fill(0);c.wake.fill(0);
      c.spin=c.side=c.push=0;
    }
    for(const row of guides)row.fill(0);
    for(const row of pose.layers)row.fill(0);
    pose.active=false;
  }
  function reset(){
    px=py=pz=clock=flow=flowRate=0;
    lastYaw=lastLook=lastPitch=lastRoll=undefined;
    pose.flow=null;settle();
  }
  function tick(dt,input={}){
    if(!(dt>0&&Number.isFinite(dt)))return pose;
    dt=min(.25,dt);clock+=dt;
    const {grounded,flying}=input;
    const vx=bounded(input.vx,26),vy=grounded&&!flying?0:bounded(input.vy,16),vz=bounded(input.vz,26);
    const yaw=Number.isFinite(input.yaw)?input.yaw:0;
    const look=bounded(input.headYaw,1.6),pitch=bounded(input.headPitch,1.3),roll=bounded(input.headRoll,1.3);
    const spin=bounded(rate(yaw,lastYaw??yaw,dt),10);
    const turn=Number.isFinite(input.turn) ? .72*spin+.28*bounded(input.turn,9) : spin;
    const glance=trim(bounded(rate(look,lastLook??look,dt),4));
    const nod=trim(bounded(rate(pitch,lastPitch??pitch,dt),3));
    const bank=trim(bounded(rate(roll,lastRoll??roll,dt),3));
    // Difference world velocities before rotating into head space. Merely
    // turning in place must not create a fictitious lateral launch.
    const c=cos(yaw+look),s=sin(yaw+look),dx=vx-px,dz=vz-pz;
    const side=c*vx+s*vz,back=c*vz-s*vx;
    const kick=[-.48*bounded(vy-py,10),-.49*bounded(c*dx+s*dz,7),
      -.52*bounded(c*dz-s*dx,7),0];
    px=vx;py=vy;pz=vz;lastYaw=yaw;lastLook=look;lastPitch=pitch;lastRoll=roll;
    // Reuse the ambient gust at the roots. Movement exposes the hanging
    // layers to it; at rest the original painted breeze remains unchanged.
    const walk=max(0,bounded(input.walk,1)),run=max(0,bounded(input.run,1));
    const deployed=input.deploy??(flying?1:0);
    const exposure=deployed+(1-deployed)*(.47*walk+.53*run);
    const gust=.57*sin(1.66*clock)+.27*sin(2.71*clock)+.16*sin(.82*clock);
    const wind=bounded(input.wind,8)+exposure*gust*1.44;
    const drive=[-.023*vy-1.21*bounded(input.land,.11)+.061*deployed+.014*wind,
      -.025*side+.048*wind+.078*bank,-.014*back+.093*nod,-.074*turn-.129*glance];
    const count=ceil(dt*240-1e-9)||1,h=dt/count;
    // Ease the changing flow separately from the initial acceleration.
    if(Number.isFinite(input.flow)){
      const target=max(0,min(1,input.flow));
      for(let i=0;i<count;i++){
        flowRate+=h*(225*(target-flow)-24*flowRate);
        flow+=h*flowRate;
      }
      if(abs(flow-target)<1e-5&&abs(flowRate)<1e-4){flow=target;flowRate=0}
      pose.flow=max(0,min(1,flow));
    }else pose.flow=null;
    if(!pose.active&&!drive.some(Boolean)&&!kick.some(Boolean)&&!input.air?.some(Boolean)&&!pose.flow)return pose;
    // A short impulse acts directly on every layer. Air resistance and
    // restoring torque then travel down the chain, allowing a free rebound.
    let moving=longHair(count,h,drive,kick,input.air);
    for(let j=0;j<chains.length;j++){
      const {angle,speed,freq}=chains[j],out=pose.layers[j];
      for(let step=0;step<count;step++)for(let i=3;i>=1;i--){
        const w=freq[i],spring=w*w*h,drag=1-2*damping[i]*w*h;
        const direct=i===1?1:i===2?.22:.11;
        for(let a=0;a<4;a++){
          const k=4*i+a;
          const target=drive[a]*direct+angle[k-4]*(1-direct);
          speed[k]=drag*speed[k]+spring*(target-angle[k])+kick[a]*(.27+.73*direct)/count;
          angle[k]+=speed[k]*h;
        }
      }
      for(let k=4;k<16;k++){
        const a=angle[k],r=a/limit[k%4];
        out[k]=a/Math.sqrt(1+r*r);
        if(abs(a)>.000015||abs(speed[k])>.00024)moving=true;
      }
    }
    if(moving)pose.active=true;
    else settle();
    return pose;
  }
  reset();
  return {reset,tick,pose};
};

window.snowLocks=function snowLocks({t,m,stride,detail,brush,fringe,line,ink,inner,shadow,brown,chestnut,light,edge,motion,h}){
  const {sin,cos,abs,PI,min,max}=Math;
  m=motion?.flow??m;
  const layersInMotion=motion?.active||motion?.flow>0||motion?.nape>0?motion.layers:null;
  // Evaluate contact in the actual torso frame. Head roll, head turn and
  // the tilt of the upper body need not agree. In particular the returning
  // sleeve should push only the tips that are about to brush it.
  const support=h?.support;
  const seams=[];
  if(support)for(const {shoulder,elbow,wrist} of support.arms){
    const seam=(a,b,end)=>{
      const dx=(b[0]-a[0])*end,dy=(b[1]-a[1])*end,dz=(b[2]-a[2])*end;
      seams.push({a,dx,dy,dz,d:1/(dx*dx+dy*dy+.00035)});
    };
    seam(shoulder,elbow,1);seam(elbow,wrist,.74);
  }
  function glanceOffCoat(a,b){
    if(b[1]>1.68)return;
    const {q,pelvis}=support,P=h.p(b[0],b[1],b[2]);
    const X=P[0]-q.x,Z=P[2]-q.z,d=1/(q.s*q.s);
    const x=(X*q.a+Z*q.b)*d,y=(P[1]-q.y)/q.s,z=(Z*q.a-X*q.b)*d;
    const level=ease((1.59-y)*8);
    // Smooth shoulder and back profile. A small margin allows for the
    // ribbon's depth and the spline between neighbouring guide knots.
    let boundary=.163-.036*ease((abs(x)-.06)*6)+.016*coat;
    if(pelvis){
      const X=P[0]-pelvis.x,Z=P[2]-pelvis.z,inv=1/(pelvis.s*pelvis.s);
      const side=(X*pelvis.a+Z*pelvis.b)*inv,depth=(Z*pelvis.a-X*pelvis.b)*inv;
      // As a turn compresses the cloth, carry the contact region up to
      // the shoulder blades before the guide tip meets the lower panel.
      const height=(P[1]-pelvis.y)/pelvis.s,lap=ease((1.44+.15*coat*velocity-height)*3.72);
      // The broad back pleats hang free of the waist below the shoulder blades.
      const drape=.026*ease((1.28-height)*5);
      const lower=.181+drape+.019*coat+.025*velocity-.035*ease((abs(side)-.083)*6);
      boundary+=lap*(lower+z-depth-boundary);
    }
    for(const {a,dx,dy,dz,d} of seams){
      // Maximise the depth of the rounded sleeve in the plane of
      // the guide. A backswing exposes the elbow behind the shoulder.
      const t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy+.079*dz)*d));
      const u=x-a[0]-t*dx,v=y-a[1]-t*dy;
      const r2=u*u+v*v;
      boundary=max(boundary,a[2]+dz*t+.116-r2*(4+92*r2));
    }
    const delta=boundary-z;
    if(delta<=-.03||!level)return;
    const gap=level*(delta>.03?delta:(delta+.03)**2/.12);
    // Change the tangent on its sphere of fixed radius. The soft cap
    // distributes a deep contact along the next few links instead of
    // folding back a single knot or changing the cut length.
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const len=Math.hypot(dx,dy,dz),room=min(.55*len,.91*len-dz);
    if(room<1e-7)return;
    const next=dz+room*Math.tanh(1.12*gap*q.s/(h.s*room));
    const k=Math.sqrt(max(0,(len*len-next*next)/max(1e-18,dx*dx+dy*dy)));
    b[0]=a[0]+k*dx;b[1]=a[1]+k*dy;b[2]=a[2]+next;
  }
  // Draw the long lengths in between the two wing hinges. As each tip
  // drops clear of the spars it can fan out and follow the breeze again.
  // Both the armature and the camera can turn relative to the head.
  function glideClear(a,b){
    const root=support.hero;
    if(!root)return;
    const p=h.p(b[0],b[1],b[2]),y=(p[1]-root.y)/root.s;
    if(y>1.664)return;
    const X=p[0]-root.x,Z=p[2]-root.z,inv=1/(root.s*root.s);
    const z=(Z*root.a-X*root.b)*inv;
    if(z<.01)return;
    const x=(X*root.a+Z*root.b)*inv,force=ease(motion.deploy/.18);
    const gather=force*ease((1.671-y)/.223)*ease((z-.01)/.088)*(1-.94*ease((1.36-y)/.22));
    const fan=.82*force*ease((1.415-y)/.20)*Math.tanh(x/.053);
    // Rotate the link without stretching it. Keep the preceding knot
    // and the animated direction of the strand as the starting point.
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
    const u=dx-len*(1.08*gather*Math.tanh(x/.15)-fan);
    const v=dy-len*.51*gather,w=dz-len*.3825*gather*Math.tanh((z-.19)/.05);
    const k=len/max(.000001,Math.hypot(u,v,w));
    b[0]=a[0]+k*u;b[1]=a[1]+k*v;b[2]=a[2]+k*w;
  }
  // Carry the original segment vectors through rotations, starting at
  // the fixed root. Never integrate here or write back to the simulation.
  function release(rows,root,lane,gain,rear=false,start=0,anchor=null,clearance=0,fold=0){
    if(!layersInMotion&&!support)return;
    const angles=layersInMotion&&motion.guides?.[lane],n=rows.length-1;
    // A branch may start between the edge and centre of the parent lock.
    // Carry that short offset round with the parent before bending its tip.
    const pin=anchor||rows[root];
    let x=pin[0],y=pin[1],z=pin[2];
    for(let i=root+1;i<=n;i++){
      const p=i?rows[i-1]:anchor,b=rows[i],dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
      x=b[0];y=b[1];z=b[2];
      const u=start+(1-start)*(i-root-.5)/(n-root);
      let lift=0,side=0,trail=0,twist=0;
      if(angles){
        const k=min(4,Math.floor(5*u)),j=4*k,l=(k+1-5*u)*gain,r=(5*u-k)*gain;
        lift=l*angles[j]+r*angles[j+4];side=l*angles[j+1]+r*angles[j+5];
        trail=l*angles[j+2]+r*angles[j+6];twist=l*angles[j+3]+r*angles[j+7];
      }
      // At rest, dissolve out of the opening pose as the first gust
      // arrives. The heavier banks and flyaways keep their opening phase.
      if(layersInMotion&&(!angles||motion.follow<1)){
        const family=lane<17?lane:lane<26?lane+1:lane<30?lane-1:lane+1;
        const source=layersInMotion[family%4],a=min(2,Math.floor(3*u)),b=4*a;
        const p=(a+1-3*u)*gain,q=(3*u-a)*gain,s=angles?motion.follow:0;
        lift=lift*s+(p*source[b]+q*source[b+4])*(1-s);
        side=side*s+(p*source[b+1]+q*source[b+5])*(1-s);
        trail=trail*s+(p*source[b+2]+q*source[b+6])*(1-s);
        twist=twist*s+(p*source[b+3]+q*source[b+7])*(1-s);
      }
      // Keep the collar clear. The loose silhouette bends in the plane
      // of the wind, while the nape rolls back over the shoulders.
      const free=rear?min(1,max(0,(1.62-y)*3.9)):1;
      // The ends hanging straight down have little horizontal lever arm.
      // A rotation around the skull alone would leave them almost rigid on
      // a sharp turn. Let the lower section swing across the back as well.
      const sweep=rear?free*u:0;
      const a=rear?free*(side+.13*lift)+sweep*(.38*side-.61*twist):lift+.31*side;
      const yaw=rear?fold+(.8*free+.41*sweep)*twist:twist+trail-.18*side;
      const X=dx*cos(a)-dy*sin(a),Y=dy*cos(a)+dx*sin(a);
      const Z=dz*cos(yaw)+X*sin(yaw);
      b[0]=p[0]+X*cos(yaw)-dz*sin(yaw);
      // Preserve the gap above the sleeve while the lower ends catch
      // up to a turn. The correction rolls off below the shoulder.
      const guard=lane<12?max(0,1-3*abs(y-1.49)):
        lane>=26?max(0,1-2.9*abs(y-1.4)):max(0,1-5*abs(y-1.47));
      // The landing crouch brings the shoulders in front of the roots.
      // Deflect the free length along the cloth until her back straightens.
      const contact=coat*(rear?.17*guard+free*max(0,.03-downZ):
        .43*u*ease((1.72-y)*6)*ease((.49-z)*4.12));
      // The offline strip is pinned at the nape. Let the free length
      // follow it, with the lighter layers flexing slightly more. Rotate
      // before the shoulder projection, preserving every link length.
      const cloth=rear?(motion?.bakedHair||0)*free*u*(.99+.12*cos(lane*2.41)):0;
      const pitch=(rear?-(free+.64*sweep)*(trail+.75*lift)-clearance*guard-cloth:
        -clearance*u-.78*trail-(2.84-2.16*u)*lift)-contact;
      b[1]=p[1]+Y*cos(pitch)-Z*sin(pitch);
      b[2]=p[2]+Z*cos(pitch)+Y*sin(pitch);
      if(support)glanceOffCoat(p,b);
      if(support&&motion?.deploy>0)glideClear(p,b);
    }
  }
  const auburn='#79545a',low='#463343',cool='#433345',umber='#342636';
  const wind=(a,v=0)=>stir*(.57*sin(1.66*t-3.7*a+v)+.27*sin(2.71*t-5.82*a+v*1.73)
    +.16*sin(.82*t-1.31*a-.35*v));
  // Gravity in head space. A tilted head rotates the roots, while the
  // lengths below the ear gradually return towards world vertical.
  const ease=x=>{const u=min(1,max(0,x));return u*u*(3-2*u)};
  let downX=0,downZ=0;
  if(h?.p){
    const O=h.p(0,1.64,0),X=h.p(1,1.64,0),Z=h.p(0,1.64,1);
    const scale=Math.hypot(X[0]-O[0],X[1]-O[1],X[2]-O[2])||1;
    downX=max(-.4,min(.4,(O[1]-X[1])/scale));
    downZ=max(-.10,min(.15,(O[1]-Z[1])/scale));
  }
  const weather=motion?.airflow;
  // Models exported without a live controller get the same calm start.
  const pulse=weather?.gust??ease((sin(.98*t-1.7)-.29)/.71);
  const lateral=motion?.crosswind??weather?.side??(.062*ease(t*2)+.31*pulse);
  const draft=motion?.tailwind??weather?.back??m;
  // A breeze from behind presses the layers against the coat. The
  // opposing wind has room to lift them clear. The velocity fallback is
  // for poses exported without an air field.
  const slip=weather?max(-.12,min(1,draft*1.1)):min(1,max(0,m));
  const stir=min(1,2.1*(abs(lateral)+abs(slip))+.18*pulse);
  // Fine strands relax with their parent guide. In a lull the brush
  // strokes keep their own curl without an independent clock-driven sway.
  const rippleAt=(phase,rate)=>sin(phase)*(1-stir)+stir*sin(phase+rate*t);
  const air=.15+.44*pulse+.08*wind(.24);
  const flicker=.33+.32*pulse+.35*m;
  // Controls below are in millimetres, measured from the chin looking at
  // the model head-on. Depth is positive towards the nose. The hairline
  // sweeps across the forehead, then folds over the ear under the clasp.
  const gust=1.1+9.8*lateral+flicker*5.8*wind(.12)+1.74*stride+1.9*m;
  const deep='#3d2d3d',mahogany='#50394a',umberLight='#674450';
  const layers=[
    // The two large root shapes sit below all the transparent gaps.
    [[16,294,47,9,6],[-15,289,96,39,12],[-52,259,118,49,13],[-76,211,104,41,10],[-94,175,84,24,8],[-113,133,64,0,0]],
    [[12,295,52,10,6],[47,282,96,43,12],[78,247,95,48,10],[93,206,86,35,12],[111,173,47,21,6],[124,153,19,0,0]],
    // Long side part, shorter centre locks and their narrow split tips.
    [[19,291,83,10,5],[-19,273,128,38,11],[-53,240,136,43,11],[-81,192,117,24,7],[-104,152,100,10,4],[-123,129,77,0,0]],
    [[23,284,102,7,5],[-14,252,146,27,8],[-47,211,144,23,7],[-60,179,136,11,4],[-78,150,123,4,2],[-86,134,115,0,0]],
    [[19,272,106,8,4],[-6,246,149,17,7],[-39,214,155,13,5],[-51,184,142,6.9,3],[-52,159,133,3.1,1.7],[-47,140,126,0,0]],
    [[17,271,113,5,4],[6,247,148,11,4.5],[-6,208,155,10,4],[-22,180,147,5.7,2.4],[-24,153,137,2.1,1],[-8,137,125,0,0]],
    [[16,279,90,7,5],[18,257,140,10,5],[19,215,153,8.1,4.7],[14,175,151,4.6,2.8],[4,147,140,1.94,1.16],[-10,136,131,0,0]],
    [[16,277,106,4,2],[26,246,143,4.2,2.4],[31,211,146,3.1,1.6],[30,183,141,2.2,1.2],[24,158,131,.76,.39],[16,145,124,0,0]],
    [[17,282,106,6,3],[38,252,141,16,5.2],[48,220,138,10,4.5],[49,196,132,6.7,2.8],[46,171,123,2.5,1.45],[38,154,119,0,0]],
    [[17,291,94,7,3],[49,267,129,26,7],[64,232,126,20,6],[77,204,113,10,4],[89,178,96,4,1.5],[96,160,84,0,0]],
    // A continuous sweep towards the ear makes the profile readable.
    [[14,301,68,6,5],[55,286,97,34,10],[85,250,100,31,10],[100,213,87,24,8],[116,184,60,16,5],[129,158,12,0,0]],
    [[23,263,126,6,3.5],[54,234,130,15,5],[76,215,118,14,5],[98,195,101,11,4.6],[116,181,77,8,3],[131,172,32,0,0]],
    [[46,239,132,4,2],[69,211,124,8,3],[87,184,107,7,3],[103,163,82,5.8,3],[114,159,61,4,2],[125,162,38,0,0]],
    [[58,236,125,4,2],[83,204,111,5,2.6],[94,180,100,4,2],[99,160,92,2.4,1.2],[98,140,88,.78,.51],[92,118,92,0,0]]
  ];
  const tones=[deep,deep,brown,chestnut,mahogany,brown,chestnut,brown,chestnut,brown,brown,mahogany,chestnut,brown];
  const strand=(r,k=1)=>[-r[0]*.001,1.588+r[1]*.001,-r[2]*.001,r[3]*k*.001,(r[4]??r[3])*k*.001];
  // The top of the part lifts gently, the middle fringe stays light and
  // the short strands end just below the brows. Keep the root shapes
  // wide only where they actually need to cover the back of the skull.
  const cap=([x,y,z,w,d])=>{
    const a=min(1,max(0,(y-192)/115)),b=a*a*(3-2*a);
    return [x-(x<0?11:2)*b,y+21*b,z,w,d];
  };
  for(let i=0;i<layers.length;i++){
    const roots=layers[i].map(cap),amp=i<2||i>9?.13:i===2?.67:i===6?.84:.75;
    for(let j=2;j<roots.length;j++){
      const f=(j-1)/4,a=f*f*amp;
      if(i>=4&&i<=9){
        const tilt=[-3,0,1,-7,-7,2][i-4];
        roots[j][0]+=tilt*f;
        roots[j][1]-=[12,15,11,16,9,14][i-4]*f;
        roots[j][3]*=[.73,.75,.78,.42,.64,.73][i-4];
        roots[j][4]*=.72;
      }
      roots[j][0]-=a*(gust+3.1*wind(f*.52,.38*i)+1.79*rippleAt(-i,2.43));
      roots[j][1]+=a*(4*air+1.96*wind(f,.23*i)+2.1*m);
      roots[j][2]+=a*(1.6+3.3*air+1.46*rippleAt(.89*i-f,1.74));
      if(layersInMotion&&i>1&&i<10){
        // Short fringe, in millimetres. It can lift and slide along the
        // forehead, never move in towards the eye or below its old tip.
        const q=layersInMotion[i%2?3:1],lift=q[4],side=q[5],twist=q[7];
        roots[j][0]+=a*(13*twist-21*side+6*lift);
        roots[j][1]+=a*max(0,12*lift);
        roots[j][2]+=a*(7*abs(lift)+4*abs(side));
      }
    }
    fringe(roots.map(r=>strand(r)),tones[i],i%3?low:deep,i===2||i===10?edge:i%3?light:null,i+11);
    if(!detail||i<2||i===10||i===11)continue;
    // A fine broken secondary stroke peels off the tip of individual locks.
    const sign=i<6?-1:i===7?-1:1;
    line(roots.slice(1).map(([x,y,z,w],j)=>{
      const split=j===4?sign*(4.7+1.9*wind(.2,.5*i)):0;
      return strand([x+sign*w*(.78+.27*sin(j*1.48+i))+split,
        y+(j===4?4.7*cos(.7*i):0),z+1.3+(j===2?4:0),[.085,.59,.51,.41,.038][j]]);
    }),i===4?low:inner,6);
  }
  const sketch=(col,pts,n=6)=>{if(detail)line(pts.map(r=>strand(cap(r))),col,n)};
  // Soft flyaways over the part and loose contours, in front of the fringe.
  // Broad curves roll from the part over the loose side. Keeping the
  // start of each strand under the preceding fold avoids little flat caps.
  const sweepLeft=(pts,main,under,j)=>fringe(pts.map(r=>strand(cap(r))),main,under,null,80+j);
  sweepLeft([[23,272,92,3,2],[7,289,107,17,7],[-33,270,138,27,8],[-70,225,133,26,6],
    [-105-gust*.3,179,108,22,6],[-124-gust*.8,138,85,16,4.6],[-134-gust,85,64,7,2],
    [-170-gust*2,44+8*air,29,0,0]],brown,deep,0);
  sweepLeft([[16,285,87,2,1.4],[-8,302,79,20,6],[-60,278,107,32,10],[-99,227,100,31,9],
    [-131-gust*.47,189,80,20,7],[-162-gust*1.21,161,58,10,4],
    [-191-gust*1.89,142+6*air,37,4.4,1.3],[-225-gust*2.5,119+17*air,4,0,0]],chestnut,low,1);
  sweepLeft([[19,292,86,3,2],[46,293,98,17,5],[77,268,111,20,7],[99,235,105,19,4.5],
    [105,199,97,8,3],[117,183,78,0,0]],brown,shadow,2);
  // A softly raised root and a hair-thin division above it keep the
  // part visible between the sweeping bangs at a three-quarter angle.
  sweepLeft([[18,286,96,3,2],[2,302,89,10,4],[-32,298,100,16,5],[-71,268,113,14,5],
    [-101,229,108,8,3],[-124-gust*.5,201,92,0,0]],brown,deep,3);
  sweepLeft([[15,297,69,1.6,1],[25,310,65,4,2],[26,320,58,4.1,2],[13,325,63,2.8,1.1],
    [-11,320,72,1.4,.65],[-37,307,74,0,0]],chestnut,low,4);
  sketch('#a16a5e',[[52,293,108,.1],[74,276,117,1.8],[96,247,111,.93],[111,225,90,.13]]);
  sketch(inner,[[-123,177,76,.054],[-95,245,121,.53],[-41,295,115,.5],[5,308,91,.46],[15,295,84,.11]]);
  sketch(inner,[[13,282,112,.13],[-9,282,138,.61],[-53,243,151,.73],[-96,192,126,.47],
    [-124-gust,136,98,.21],[-130-gust*1.4,102,75,.04]]);
  sketch(ink,[[6,298,101,.07],[-53,274,132,.59],[-101,219,116,.64],[-138-gust,183,88,.43],
    [-179-gust*1.7,156+5*air,65,.46],[-209-gust*2.55,123+11*air,25,.29],[-221-gust*3,85+16*air,2,.04]]);
  sketch('#c18468',[[-60,281,116,.07],[-98,231,115,1.15],[-130-gust*.62,198,95,.93],
    [-167-gust,164+4*air,69,.52],[-191-gust*2,150+10*air,46,.06]]);
  sketch(ink,[[13,292,106,.1],[42,296,115,.56],[76,270,120,.7],[101,233,108,.22]]);
  sketch('#bc7a61',[[20,312,61,.04],[54,306,76,1.25],[87,280,90,1.04],[106,252,90,.14]]);
  sketch(ink,[[-29,303,83,.05],[-2,321,42,.48],[22,324,47,.72],[32,312,56,.74],[20,288,98,.21]]);
  sketch(inner,[[-15,312,68,.16],[12,326,55,.38],[21,312,75,.57],[19,288,105,.18]]);
  sketch(brown,[[-107,231,80,.06],[-70,282,84,.34],[-24,311,62,.43],[13,314,43,.58],[27,298,74,.11]]);
  sketch(ink,[[18,294,83,.11],[34,311,76,.48],[66,297,75,.45],[101,263,76,.05]]);
  sketch(inner,[[11,290,111,.13],[-12,251,150,.61],[-32,201,160,.53],[-44-gust*.44,161,146,.34],[-38-gust*.78,138,133,.03]]);
  sketch(inner,[[17,263,135,.06],[11,226,156,.46],[2,190,157,.43],[-12-gust*.63,157,147,.36],[-24-gust,139,127,.04]]);
  sketch(low,[[10,263,135,.14],[6,226,156,.56],[5,184,157,.49],[-5-gust*.49,152,148,.37],
    [-22-gust*.78,132+1.8*air,139,.053]]);
  sketch(deep,[[19,249,147,.1],[23,217,157,.53],[23,176,152,.46],[18-gust*.34,153,146,.32],
    [5-gust*.75,134+2*air,136,.042]]);
  sketch(inner,[[-42,239,153,.06],[-50,193,148,.61],[-49-gust*.33,162,142,.54],
    [-36-gust*.7,141,139,.41],[-25-gust*.9,137+2*air,135,.051]]);
  sketch(inner,[[40,249,143,.14],[55,222,139,.38],[62,184,130,.48],[58-gust*.35,159,120,.1]]);
  sketch(inner,[[46,248,139,.07],[62,225,128,.46],[79,194,117,.48],[83,156,101,.38],[80-gust*.21,140,98,.04]]);
  sketch(deep,[[33,258,144,.05],[76,225,126,.72],[103,200,104,.64],[122,190,69,.23]]);
  sketch(umberLight,[[-33,251,154,.1],[-60,220,145,.64],[-76,188,128,.13]]);
  sketch(inner,[[-51,232,142,.1],[-76,190,134,.54],[-90-gust*.46,144,115,.46],
    [-86-gust*.89,116,104,.32],[-74-gust,104,103,.06]]);
  // The viewer's left side is loose. The other side leaves the entire
  // ear and eyelid in silhouette, with just two light tendrils on the cheek.
  for(const s of [-1,1]){
    const free=s<0?1:.33;
    const breeze=(.33+.67*air)*free;
    const a=gust*free,b=(6+26*lateral+13*wind(.41,s*.14)*flicker+6*stride+7*m)*free;
    const f=(33*wind(.78,.14*s)*flicker+19*stride+16*m)*free;
    const c=31*breeze+f;
    function drapeSide(points,tone,hi,id){
      fringe(points.map(([x,y,z,w,d])=>strand(cap([x*s,y,z,w,d]))),tone,low,hi,id);
    }
    // Roots and nape sit behind the ear. Only the free side touches the face.
    if(s>0){
      drapeSide([[20,310,5,12,6],[84,278,21,42,11],[117,226,29,33,10],[136,177,13,23,8],
        [137,134,-36,17,7],[124-b*.15,94,-74,12,5],[103-b*.18,41,-87,11,4],[78-c*.3,-21,-138,0,0]],brown,null,3);
      drapeSide([[95,222,91,1,.8],[115,197,92,4,2],[128,167,69,6,3],
        [134,145,54,9,3.7],[131,119,37,12,4.1],[121,100,32,8,2.8],[116,89,17,0,0]],'#684954',light,49);
      sketch('#805350',[[115,188,81,.1],[134,175,80,.65],[153,160,48,.82],[152,148,38,.55],[143,140,32,.13]]);
      sketch(inner,[[131,164,81,.06],[146,141,54,.61],[145,114,49,.57],[134,101,47,.48],[120,99,25,.06]]);
      drapeSide([[52,279,68,5,3],[97,247,67,30,10],[126,212,49,22,8],[146,165,22,12,5],
        [154-a*.51,133,4,7,3],[144-b*.19,104,-12,4,1.5],[122-b*.23,77,-28,0,0]],chestnut,null,32);
    }else{
      drapeSide([[20,310,5,12,6],[86,282,17,49,12],[120,229,20,43,11],[136,169,9,32,10],
      [141,113,-28,29,9],[143-s*.32*b,56,-60,31,10],[150-s*b,5,-95,22,6],[149-s*c,-62,-150,0,0]],brown,light,2+s);
      drapeSide([[52,279,68,5,3],[99,249,67,32,10],[127,214,55,29,9],[142,156,18,15,5],
      [145-s*a,113,-13,12,4],[151-s*.41*b,68,-59,7,2.4],[155-s*b,35,-102,0,0]],chestnut,null,31+s);
    }
    if(s<0){
      drapeSide([[2,299,55,12,6],[72,269,91,43,11],[107,226,84,39,12],[122,176,74,30,9],
        [124+.5*a,124,64,24,8],[133+b*.63,64,60,21,7],[157+b*1.26,25,29,17,6],
        [168+c*.91,2+m*28,-17-43*m,9,3],[167+c,-37+f*.49+48*m,-68-99*m,0,0]],mahogany,edge,35);
      drapeSide([[46,263,114,7,4],[92,215,103,26,8],[107,175,99,18,6],[112+a*.48,135,72,16,5],
        [114+.47*b,87,67,9,3],[118+.84*b,62,80,4,2],[137+c*.4,34+3*air,77,0,0]],brown,null,36);
      drapeSide([[87,202,95,5,2.5],[101,159,86,9,3],[98+.29*a,132,79,6.4,2.7],[101+.27*a,100,88,4.5,2],
        [118+b*.29,70,106,4,1.64],[127+c*.32,48+7*air,128,2.3,1],[113+c*.39,21+12*air,144,0,0]],chestnut,null,40);
      // A single lock arcs over the scarf. Nothing swings through the eye.
      drapeSide([[123,182,65,2,1],[136+a*.4,99,68,7,3],[151+b*.4,53,92,5,2.5],
        [147+c*.36,19+4*air,132-43*m,4,2.2],[129+f*.39,-8+7*air,154-51*m,2.5,1.2],
        [108+f*.31,-20+7*air,169-59*m,1.15,.72],[94+c*.41,-19+7*air,174-65*m,0,0]],brown,light,42);
      sketch(low,[[-121,146,82,.1],[-143-a*.48,93,113,.48],[-151-b*.24,40,119-44*m,.66],
        [-147-c*.27,8+2*air,142-48*m,.58],[-125-f*.44,-12+air*4,162-61*m,.47],[-107-f*.37,-18+air*5,167-65*m,.36],
        [-93-f*.36,-33+7*air,170-69*m,.23],[-96-c*.3,-39+7*air,170-73*m,.04]]);
      sketch('#805252',[[-135,129,73,.06],[-139-a*.31,85,105,.65],[-134-b*.25,40,120-45*m,.83],
        [-116-c*.34,4,140-58*m,.66],[-98-c*.4,-15+6*air,165-60*m,.49],[-75-c*.5,-28+8*air,172-68*m,.08]]);
      sketch(ink,[[-84,193,112,.05],[-94,150,105,.53],[-88-a*.21,124,105,.53],
        [-76-b*.28,100,115,.46],[-54-.19*b,94+3*air,127,.05]]);
      sketch(inner,[[-105,168,90,.06],[-99-a*.18,125,107,.7],[-90-b*.21,91,121,.7],
        [-69-c*.2,65,118,.52],[-64-c*.28,43,111,.42],[-73-c*.33,30+5*air,102,.04]]);
      sketch(low,[[-101,145,106,.08],[-87-a*.25,117,114,.62],[-71-b*.24,107,121,.36],
        [-58-b*.26,111+air,135,.05]]);
      sketch(inner,[[-106,145,91,.07],[-102-a*.49,102,96,.59],[-120-.38*b,66,120,.62],
        [-135-c*.4,33+6*air,141,.41],[-122-c*.54,8+8*air,152,.08]]);
      sketch(deep,[[-102,202,90,.05],[-142-.4*b,134,74,.52],[-153-b,75,39,.54],
        [-142-c*.97,28,-24,.37],[-172-c,-8+f*.54,-69,.03]]);
    }else{
      // Three curls separate the pinned side from the shadow at the nape.
      // Their roots are behind the ear. Moving air carries the loose ends
      // around the collar, while the pin keeps the temple in place.
      const tip=.28*f+.38*b,back=.76*m;
      drapeSide([[109,147,20,5,2.5],[125,113,4,10,4],[116,82,2,10,4],
        [106-b*.16,45,-1-6*back,9,3.6],[92-tip*.38,22,-8-12*back,6,2.5],
        [72-tip*.53,10,-6-17*back,2,1],[61-tip*.7,16,-3-21*back,0,0]],mahogany,light,46);
      drapeSide([[112,145,12,4,1.8],[112,95,5,8,3],[97,56,14,7,2.6],
        [79-b*.19,32,25-5*back,4,1.92],[69-tip*.31,7,37-10*back,2,1.14],
        [71-tip*.58,-11+2*air,61-21*back,1,.46],[77-tip*.74,-18+3*air,78-33*back,0,0]],chestnut,null,47);
      drapeSide([[123,120,12,4,2],[115,91,13,6.8,2.8],[114-b*.23,66,23,5,2.4],
        [116-b*.29,40,34-5*back,4.1,1.93],[110-tip*.46,17,53-11*back,3.3,1.54],
        [93-tip*.61,-5+air,76-19*back,1.64,.79],[73-tip*.8,-11+3*air,90-25*back,0,0]],chestnut,edge,48);
      sketch('#976459',[[112,92,16,.04],[99,57,24,.67],[75-b*.24,25,48-4*back,.49],
        [70-tip*.46,0,73-12*back,.48],[73-tip*.69,-14+2*air,84-16*back,.08]]);
      sketch(inner,[[119,125,7,.11],[113,92,19,.77],[117-b*.19,62,16,.63],
        [126-b*.32,37,19,.52],[120-tip*.23,19,19,.54],[107-tip*.56,8,20,.38],[98-tip*.72,6,21,.06]]);
      sketch(auburn,[[122,127,6,.11],[119,90,21,.46],[119-b*.23,63,26,.84],
        [121-b*.37,41,39,.76],[115-tip*.38,18,58,.47],[94-tip*.6,-4+air,76,.15]]);
      // This side is caught by the pin. Two finer pieces come loose
      // in front of the ear; the lower one trails down along the cheek.
      drapeSide([[65,231,120,2,1],[88,186,106,6.2,2.5],[95,155,92,4.35,2.2],
        [93-a*.44,129,85,2.8,1.42],[85-b*.28,102,97,1.2,.74],[75-b*.31,83+2*air,105,0,0]],brown,null,43);
      drapeSide([[93,198,94,1,1],[102,170,81,3.9,1.5],[100,140,70,2.72,1.5],
        [94-a*.24,113,75,1.67,.85],[85-b*.21,87,89,1.17,.61],
        [72-c*.18,62,102,.64,.39],[65+f*.17,45+2*air,110,0,0]],mahogany,null,44);
      sketch(inner,[[92,163,96,.06],[91,129,94,.57],[82-b*.26,96,105,.56],
        [68-c*.28,68+3*air,109,.48],[60-c*.26,46+4*air,105,.38],[62-c*.2,37+2*air,102,.054]]);
      sketch(deep,[[91,169,99,.05],[96,132,90,.52],[89-b*.25,104,95,.45],
        [78-c*.3,85+3*air,102,.35],[65-c*.33,80+3*air,112,.04]]);
      sketch(low,[[128,190,48,.1],[151+a*.23,159,34,.72],[155+b*.29,123,27,.59],
        [139+c*.27,91,31,.64],[128+c*.29,62,39,.51],[134+c*.22,46+4*air,48,.21]]);
      sketch(low,[[121,215,74,.03],[145+b*.21,165,47,.64],[132+a*.31,122,15,.49],
        [128+b*.53,82,18,.31],[149+f*.47,58+2*air,12,.09]]);
      sketch(brown,[[120,116,-13,.09],[115-b*.32,94,-31,.37],[127+c*.32,66,-29,.62],
        [142+c*.31,43,-30,.67],[144+f*.37,22+air*3,-26,.61],[134+f*.46,9+air*4,-24,.52],
        [113+f*.45,-3+5*air,-23,.08]]);
    }
  }
  // A denser inner fall stays close to the neck. The outer layer has more
  // surface area in the wind. Speed carries it back rather than stretching it.
  const velocity=min(1,max(m,0)),up=.087*velocity+.037*velocity*velocity;
  // Only the low, sheltered lengths brush the gathered coat. Air carries
  // these same knots free of its back when the traveller is moving.
  const coat=(motion?.compression||0)*(1-velocity);
  // The sleeve sweeps back under the windward locks as the elbow rises.
  // Before the running slipstream (.41 + .47) catches up, the curled
  // ends need extra room. Rotate the free joints, not the roots.
  const sleeve=velocity*(motion?.elbow||0),wake=sleeve*max(0,.88-velocity);
  stride=motion?.gaitLag??stride;
  const cross=1-.51*velocity;
  // Air passes along the back; the upper part stays over the coat.
  // Tips catch much more of a gust, but no permanent horizontal offset.
  function flutter(u,k,seed,lift){
    const v=wind(k,.51*u+.16*seed);
    const second=sin(2.29*t-6.35*k+1.62*seed);
    const reach=ease(k),loose=.35+.32*lift;
    const side=(.76*lateral+.057*v+.036*second*stir)*loose;
    const ripple=.009*sin(6.2*k-1.74*t+.86*seed)*k*stir;
    return [reach*(side+.038*stride+.45*downX)+ripple,
      k*k*(up+.12*side*side+.013*second*stir)+.009*k*v,
      k*(.407*slip+.022*v+.016*k*second*stir)+.34*reach*downZ];
  }
  // The wind field describes the directions in which strands want to
  // move. Rebuild their centre lines with the original length of each segment.
  // One pass over adjacent tangents distributes the bend of a gust over a
  // few knots, so a tip cannot stretch or fold back on its neighbour.
  function settle(guide,root,lengths,weight){
    const n=guide.length-1,tangent=[];
    for(let i=root;i<=n;i++){
      const a=guide[i-1],b=guide[i];
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
      // A knot may momentarily reach its neighbour. A finite rest
      // length keeps the heading continuous through that crossing.
      const distance=Math.hypot(x,y,z),base=lengths[i-root-1]||distance;
      const d=1/Math.max(.00001,.31*distance+.69*base);
      tangent.push([x*d,y*d,z*d]);
    }
    let previous=tangent[0];
    for(let i=root+1;i<=n;i++){
      const j=i-root,v=j/(n-root);
      const a=tangent[j-1],b=tangent[j],c=tangent[Math.min(j+1,n-root)];
      const smooth=.119+.079*v,drag=.076+.202*v;
      const d=1-smooth*2;
      const x=d*b[0]+smooth*(a[0]+c[0])+drag*previous[0];
      const y=d*b[1]+smooth*(a[1]+c[1])+drag*previous[1]-weight*v*v;
      const z=d*b[2]+smooth*(a[2]+c[2])+drag*previous[2];
      // Near the end, large gusts can aim a segment back towards its
      // parent. Add a smooth restoring component along the last tangent.
      const dot=x*previous[0]+y*previous[1]+z*previous[2];
      const bend=.98*Math.hypot(x,y,z)-dot;
      const torque=.5*(Math.sqrt(bend*bend+.0025)+bend);
      const tx=x+torque*previous[0],ty=y+torque*previous[1],tz=z+torque*previous[2];
      const k=1/Math.max(.00001,Math.hypot(tx,ty,tz));
      const before=guide[i-1],p=guide[i],len=lengths[j-1];
      previous=[tx*k,ty*k,tz*k];
      for(let axis=0;axis<3;axis++)p[axis]=before[axis]+previous[axis]*len;
    }
  }
  function drape(guide,u,seed,lift){
    const lengths=[];
    for(let i=guide.length-1;i>4;i--){
      const a=guide[i-1],b=guide[i];
      lengths[i-5]=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*1.035;
      const k=(i-4)/(guide.length-5),f=flutter(u,k,seed,lift);
      // Split the last third of the curtain. Each curl has its own
      // handedness and starts tapering at a slightly different height.
      const curl=ease((k-.48)*1.92),phase=2.41*seed-.37;
      // Preserve the collar's arc and the cut length. The back drops
      // vertically past the shoulder blade, with a slight return into
      // the small of the back. The outer layer rides over the inner one.
      const fall=ease((k-.24)*2.38),outer=guide.length===12;
      const depth=(outer?.301:.264)-.017*u*u-.016*curl;
      f[2]+=fall*(depth-b[2])+.019*curl*cos(phase+4.7*k)+.017*(1-curl)*max(0,-u);
      f[0]+=curl*(.026*sin(phase+5.8*k)+.016*cos(phase+10.2*k)-(outer?.043+.011*sin(phase):0)*k**3);
      b[3]*=1-curl*(.38+.22*cos(phase+.91));
      b[4]*=1-curl*.32;
      for(let n=0;n<3;n++)b[n]+=f[n];
    }
    settle(guide,4,lengths,.273-.129*velocity);
  }
  // Eight individually sculpted locks, measured in the same head space
  // as the fringe. The small inverted arcs at their ends leave room for
  // bits of sky between the larger masses, even when viewed in profile.
  const loose=[
    [[-70.6,246.7,53,7],[-108.7,209,54,14],[-150.2,176.7,45,17.1],[-197.4,155.4,21,11.6],
     [-248,141.5,-2,6.1],[-289.5,135.7,-23,4.8],[-330.3,147.6,-37,3.3],[-372.9,160.5,-51,2.4],
     [-415.4,167.1,-62,5.2],[-455.7,162.4,-66,10.8],[-495.6,150.8,-72,9.8],[-522,136.1,-88,4.4],
     [-543.6,123,-103,1.8],[-552.9,114.8,-108,0]],
    [[-82.8,215.4,38,17],[-130,170.4,24,27],[-180,129.2,6,36.2],[-229.9,100.9,-17,34.5],
     [-297.2,78.5,-44,25.7],[-365,59.9,-65,21.8],[-441.7,66.6,-79,14.7],[-519.9,71.3,-95,11.4],
     [-583.9,66.9,-92,8.9],[-628.6,54.4,-90,9.8],[-660.2,32.5,-94,7.7],[-681.7,9.2,-118,3.9],
     [-684.9,-9.8,-145,1.2],[-680.6,-13.1,-157,0]],
    [[-88.5,225.9,22,7],[-131.9,174.4,15,25],[-180.1,132.2,-5,39.3],[-241.8,91.9,-28,42.7],
     [-308.9,61.7,-56,37.1],[-373.1,52.9,-76,24],[-446.1,39.6,-87,25.3],[-499.7,17.9,-91,20.1],
     [-543.6,-8.6,-94,13.8],[-590.4,-45.6,-100,14.9],[-618.1,-101.7,-127,9.6],[-624.8,-141.2,-152,3.2],
     [-624.2,-168.5,-172,0]],
    [[-82.3,208.7,6,8],[-142.3,173.6,-2,17],[-220.3,144.1,-27,14.1],[-289,125,-47,8.1],
     [-352.3,97.6,-64,7.2],[-403.4,63.4,-78,10.3],[-439.1,29.8,-85,11.3],[-481.7,-8.8,-123,6.3],
     [-509,-49.4,-143,0]],
    [[-94.6,213.9,-23,10],[-148.9,160.7,-38,34.1],[-196.3,104.5,-67,48.5],[-250,43.9,-93,48.1],
     [-331.8,-12.9,-122,41.5],[-402.9,-38.1,-140,32.6],[-470,-67.6,-149,30.7],[-537.8,-103.2,-150,29.7],
     [-580.6,-151.9,-147,19.2],[-608.8,-204.4,-158,11.8],[-620.6,-256.1,-170,0]],
    [[-109.6,246.1,-52,20],[-142,164.7,-75,28.1],[-184.4,94.3,-113,39.5],[-230.4,37.8,-154,48.2],
     [-291.4,-38.5,-193,53.1],[-359.4,-97.7,-221,47.3],[-427.6,-140.9,-223,38],[-486.7,-178.5,-214,31.8],
     [-527.2,-240,-226,23.6],[-525.7,-304.4,-228,0]],
    [[-75.1,247.6,-6,8],[-140.5,196.5,-16,24],[-193.3,153.3,-30,24.1],[-253.3,121.4,-61,21.3],
     [-330.5,87,-85,25.6],[-403.5,63.9,-102,23.7],[-452.4,56.5,-109,15.6],[-508.9,26.3,-116,10.4],
     [-541.9,-18.2,-116,6.7],[-542.8,-67.7,-98,3.3],[-526,-87.5,-90,1.8],[-513,-85.3,-89,0]],
    [[-121.7,161,50,3],[-157.9,131.4,45,12],[-199.4,101.7,27,17.1],[-268.3,78.5,11,17.2],
     [-342.3,73.3,-1,13.3],[-416.5,70.9,-13,7.4],[-477.8,55.9,-23,9.5],[-522.3,40.5,-23,9.3],
     [-558.4,12.6,-23,9],[-580.7,-15.8,-39,6.3],[-600.8,-37.6,-74,3.4],[-603.9,-60,-100,0]]
  ];
  // Follow the comb direction out of the part, then hang under gravity.
  // Project a soft arc behind the shoulder instead of forcing every lock
  // into the same flat plane. Rebuild with the exact cut length.
  function hang(dx,dy,dz,u,j,p,liftOverCollar=0){
    const len=Math.hypot(dx,dy,dz);
    if(len<1e-8)return [0,0,0];
    const q=1/len,phase=j*1.331;
    const free=ease((u+.02)*2.33);
    const root=.80-.39*free;
    const bow=sin(phase+u*5.7+.33*stir*sin(.92*t+phase));
    const ridge=stir*sin(phase*.73+u*7.44-t*1.56);
    const lag=wind(u,phase*.18);
    const force=.19+.81*free,loose=(j===0||j===7?1.25:1)-.10*cos(phase);
    const tucked=max(0,1-.46*abs(j-5));
    const curl=ease((u-.59)*2.45)*(.18*sin(phase+u*7)+.11*cos(phase*1.71+u*4.82));
    const x=(1-free)*.66+.061+.13*bow+.22*(dx*q-.62)+.06*sin(phase)
      -.21*tucked*(1-.52*free)+curl
      +force*(downX+.9*lateral*loose+(.046+.081*pulse)*lag+.048*ridge+.028*stride);
    const y=-.54-.46*free+.10*bow+.29*(dy*q+.4)+
      force*(.18*slip+.19*lateral*lateral+.045*ridge);
    // Each lock starts at a different point across the hairline.
    // Let it round the shoulder until it clears the same scarf, then let
    // gravity take over. A fixed fraction here would pull the shorter
    // pieces through the sleeve and leave the longer ones in mid-air.
    const rest=ease((p[2]+.32*len-.161-.018*cos(phase))*6.35);
    const fall=rest+(ease((u-.35)*2.33)-rest)*max(0,slip)*.71;
    const roll=.32+.91*ease(u*3.2);
    const z=(roll+liftOverCollar+.13*dz*q-.21*tucked)*(1-fall)
      +.115*sin(phase+u*5.2)-.041*fall+.84*slip*root+.019*lag
      +force*(.65*downZ+.08*ridge);
    const k=len/Math.hypot(x,y,z);
    return [x*k,y*k,z*k];
  }
  const falls=[];
  const colorsWind=[mahogany,brown,'#453440',low,'#4c3848','#503a43','#503b44','#574048'];
  for(let j=0;j<loose.length;j++){
    if(!detail&&(j===0||j===3||j===7))continue;
    const base=loose[j],n=base.length-1,phase=j*1.331;
    const r=[strand(base[0],1)];
    r[0][4]*=.34;
    // Rebuild each tangent at its cut length before applying inertia.
    for(let i=1;i<=n;i++){
      const [x,y,z,w]=base[i],a=base[i-1],p=r[i-1],u=(i-.5)/n;
      const dx=(a[0]-x)*.001,dy=(y-a[1])*.001,dz=(a[2]-z)*.001;
      const q=hang(dx,dy,dz,u,j,p),width=w*(.73+.13*sin(phase+u*2));
      r.push([p[0]+q[0],p[1]+q[1],p[2]+q[2],width*.001,width*(.00022+.000038*cos(phase+6*u))]);
    }
    release(r,1,j,.88+.09*cos(phase),false,0,null,j===5?.46*wake:0);
    falls[j]=r;
    fringe(r,colorsWind[j],j===5?'#533b47':j===4||j===6?low:deep,null,64+j);
    if(!detail)continue;
    const filament=r.map(([x,y,z,w],i)=>{
      const u=i/n,s=sin(PI*u),d=.005+.012*rippleAt(phase+5.2*u,-.78);
      return [x+(.028*u*u+.36*w)*cross,y+.64*w+s*d+.024*u*u,
        z-.0034-.28*w+.026*velocity*u,(.00039+.000092*(j%3))*(.06+s**.55)];
    });
    if(j!==3&&j!==6)line(filament,j===0||j===7?'#b97f67':j%2?inner:low,5);
    if(j===1||j===6){
      const arc=r.map(([x,y,z,w],i)=>{
        const u=i/n,p=sin(PI*u),k=(1-.75*velocity);
        const lift=p*(.017+.027*rippleAt(phase+4.77*u,-.9))*k;
        const reach=.018*u**3+.022*p*rippleAt(5.11*u+phase*.53,-.87);
        return [x+reach*k+.48*w,y+.72*w+lift-.028*u**4,z-.45*w-.008*p,
          .00004+.00056*p**.52];
      });
      line(arc,j===1?'#885e59':deep,5);
    }
  }
  // Secondary turns. Each separation grows from a specific knot in a
  // parent tress, staying attached to it as it changes direction. At the
  // temples they grow from the scalp instead, with a much smaller sway.
  const turns=[
    [[9.4,269.1,109,1],[-17.3,279.9,127,14],[-52.2,257.6,142,25],[-89.5,239.1,134,23.1],
     [-131.6,212.8,108,21.1],[-170.9,174.8,94,17.1],[-190,142.9,70,7.9],[-184.2,116.7,33,0]],
    [[12.6,301.3,96,4],[-16.1,313.3,104,9],[-56.5,299.1,108,14],[-104.4,267.6,115,15],
     [-137.5,232.4,112,12],[-175.9,203.7,90,8.5],[-223.9,174.9,56,5.6],[-257.4,147,14,1.6],
     [-270.3,122.3,-17,0]],
    [[-88.7,246.3,101,0.1],[-124.2,218.7,115,1.6],[-158.7,200.4,121,2.7],[-211,185.6,99,2.2],
     [-254.5,165.3,78,1.7],[-281.7,154.7,45,0.9],[-297.1,141.4,13,0]],
    [[-413.2,167.5,-62,1],[-436.2,162.8,-68,6.9],[-459.6,153,-77,11.6],[-471.3,132,-87,9],
     [-474.4,112.8,-95,3.8],[-472,99.8,-114,0]],
    [[-221.5,147.5,-33,1],[-269.5,136.6,-41,7],[-310.1,130.5,-66,8],[-347.6,118.4,-80,8.4],
     [-371.6,100.7,-78,8.8],[-390.9,73.5,-76,4.3],[-400.1,54.9,-88,0]],
    [[-200.8,83.3,35,2],[-281.4,65.9,33,7.7],[-364.9,62.4,27,8.5],[-438.5,55.5,9,8.1],
     [-516.6,31.3,-9,7.1],[-563.3,5.9,-20,5.4],[-580.5,-16.5,-40,3.2],[-585.7,-33.9,-68,0]],
    [[-247,70.7,13,2],[-337.6,41.7,-1,15.3],[-463.6,13.6,-34,30],[-549.4,-20.4,-63,24.2],
     [-605.5,-65.6,-79,14.8],[-638.5,-121.8,-108,5],[-658.7,-162.7,-153,0]],
    [[-215.2,102.9,-68,4.1],[-282.8,32.7,-80,19.6],[-361.2,-1.4,-100,23.8],[-437.5,-20.5,-115,13.5],
     [-476.6,-53.5,-124,10.4],[-489.9,-84.1,-144,7],[-517.2,-108.6,-185,0]],
    [[-314.4,-10.5,-115,2.1],[-384.1,-53.2,-134,26],[-412.5,-95.4,-123,27.2],[-457.9,-145.7,-116,18.9],
     [-455.8,-194.9,-106,11.6],[-427.6,-224.1,-111,3.2],[-403.5,-238.9,-127,0]],
    [[95.7,225.4,110,1],[117.4,206.5,99,8.1],[132.8,184,80,6.9],[149.6,166.7,53,3.6],
     [150.4,152.5,44,1.8],[144.3,141.1,42,0]],
    [[138.8,162.9,22,0.5],[140.8,146,19,4],[139.4,127.3,4,5],[131.4,111,0,4],
     [116.1,103.3,-13,1.6],[115.2,100.7,-24,0]],
    [[116.9,111.7,-47,1],[118.7,78.2,-39,5.5],[118.3,46.9,-31,6.5],[109.6,21.7,-33,3.9],
     [91.7,-2,-21,1.2],[73.7,-14.2,-11,0]]
  ];
  const join=[null,null,null,[0,8],[0,3],[1,3],[2,3],[4,2],[4,4],null,null,null];
  const tone=[brown,'#544049','#c99073',brown,low,mahogany,'#4d3943',inner,low,chestnut,brown,mahogany];
  for(let j=0;j<turns.length;j++){
    if(!detail&&j!==0&&j!==1&&j!==6)continue;
    const [parent,k]=join[j]||[],rows=turns[j],anchor=falls[parent]?.[k];
    const r=[],n=rows.length-1,phase=j*.92;
    const upper=j<3,lower=j>8;
    const twist=velocity*(upper?.61:lower?.23:.89);
    const first=rows[0];
    let start;
    if(anchor){
      const src=loose[parent][k];
      const dx=src[0]-first[0],dz=src[2]-first[2];
      start=[anchor[0]+(dx*cos(twist)-dz*sin(twist))*.001,
        anchor[1]+(first[1]-src[1])*.001,anchor[2]+(dx*sin(twist)+dz*cos(twist))*.001];
    }else start=[-first[0]*.001,1.588+first[1]*.001,-first[2]*.001];
    r.push([...start,first[3]*.001,first[3]*.00024]);
    for(let i=1;i<=n;i++){
      const u=(i-.5)/n,p=r[i-1],a=rows[i-1],b=rows[i];
      const dx=(a[0]-b[0])*.001,dy=(b[1]-a[1])*.001,dz=(a[2]-b[2])*.001;
      const sway=(upper?.113:lower?.169:.154)*wind(u+.2,phase)*u
        -(upper?.59:0)*ease((u-.29)*1.55)*(1-.43*slip);
      const curve=twist*(upper?u**1.7:1)+.052*rippleAt(phase-4.2*u,1.61)*u;
      if(anchor){
        const z=(k+u*(falls[parent].length-1-k))/(falls[parent].length-1);
        const q=hang(dx,dy,dz,z,parent+.47,p);
        r.push([p[0]+q[0],p[1]+q[1],p[2]+q[2],b[3]*.00077,b[3]*.00022]);
        continue;
      }
      const x=dx*cos(sway)-dy*sin(sway);
      r.push([p[0]+x*cos(curve)-dz*sin(curve),p[1]+dx*sin(sway)+dy*cos(sway),
        p[2]+dz*cos(curve)+x*sin(curve),b[3]*.001,b[3]*(upper?.00024:.00031)]);
    }
    if(anchor){
      // At a sprint the inward hook of the lowest curl can catch the
      // returning sleeve. Lead it aft as the arm swing grows.
      const clearance=j===8?.58*velocity*velocity+.11*sleeve+2.28*wake:0;
      release(r,-1,parent,.88,false,k/(falls[parent].length-1),anchor,clearance);
    }else if(upper)release(r,2,j,.25+.11*j);
    fringe(r,tone[j],j===2?'#bf7969':anchor?cool:inner,j===1||j===3||j===9?edge:null,90+j);
    if(detail&&(j===0||j===1||j===4||j===6||j===8||j===11)){
      const accent=r.map(([x,y,z,w],i)=>{
        const u=i/n,p=sin(PI*u),a=phase-4.5*u;
        return [x+(.38+.78*p)*w+.012*p*rippleAt(a,1.43),y+w*.42+.011*p*rippleAt(a+PI/2,1.43),z-.38*w-.004*p,
          .000047+.00054*p];
      });
      line(accent,j===1?'#d89c75':j===6?'#b17661':inner,6);
    }
  }
  // Broken lines in the light. Each one has its own nib pressure
  // and is carried by a root or by the parent curl as it turns.
  if(detail){
    const strokes=[
      [[12.6,286.4,115,.1],[23.8,300.6,112,1.6],[22.3,324.2,102,1.55],[1.2,341.6,87,1.2],
       [-38.8,337,90,.78],[-76.6,315.3,97,.7],[-103.6,289.6,109,.45],[-123.9,270.2,114,.03]],
      [[-21,334.3,68,.1],[-52,323.3,84,.65],[-95.3,285.2,112,.85],[-147.8,266.1,92,.69],
       [-189.9,240.6,84,.52],[-225.9,209.6,78,.37],[-236.4,178.7,73,.25],[-229.2,154.9,70,.06]],
      [[-113.3,234,128,.1],[-161.7,196.7,125,1.13],[-212.9,185,97,.67],[-259.1,183,69,.4],
       [-295.7,187.8,37,.45],[-338.9,188.6,5,.72],[-370,179.6,-18,.79],[-394.9,163.1,-41,.17]],
      [[-122.6,181,115,.11],[-150.5,126.1,113,.55],[-207.7,102,72,.76],[-294.2,80.1,59,.67],
       [-372.4,80.6,23,.51],[-439,89.9,-7,.73],[-509.2,78.7,-41,.63],[-567.5,47.4,-73,.06]],
      [[-147.1,121.6,69,.07],[-201,87.8,53,.58],[-277,66.4,41,.85],[-371.9,60.8,21,1.03],
       [-458.9,33.3,0,1],[-518.6,-5.7,-19,.71],[-530.3,-42.4,-24,.47],[-529.2,-61.7,-30,.05]],
      [[-343.8,69.2,-32,.1],[-412.9,70.5,-43,.88],[-484.8,76.8,-55,.92],[-563.1,93.5,-70,1.03],
       [-613.7,91.6,-87,.82],[-647.9,75.1,-90,.84],[-674.2,54.6,-105,.58],[-677.5,36.3,-108,.07]],
      [[-267.5,26.6,-32,.08],[-310.6,-8.5,-17,.57],[-353.5,-10,-12,.76],[-422.5,14.5,-19,.75],
       [-460.6,17.4,-28,.84],[-489.2,-6.7,-30,.58],[-505.1,-51.6,-50,.56],[-498.3,-79.9,-64,.46],
       [-477.2,-92.3,-76,.08]],
      [[-326.6,-25.8,-72,.1],[-380.5,-51.9,-64,.8],[-424.4,-95.6,-61,.73],[-496.7,-116.9,-88,.52],
       [-551.3,-132.6,-103,.61],[-609.5,-165.5,-126,.5],[-649.7,-217.9,-137,.36],[-667.2,-265.9,-158,.06]],
      [[-351.9,70.7,-28,.1],[-430.2,79,-55,1.1],[-530.3,96.5,-73,.81],[-590.6,94.3,-82,.77],
       [-645.1,70.5,-91,1.09],[-680.2,35.3,-103,.83],[-694.5,6.4,-114,.08]],
      [[-86.4,167.3,106,.27],[-111.2,117.7,127,.78],[-129.6,80.1,126,.66],[-131,24.1,176,.52],
       [-118.8,-4.3,188,.62],[-107.3,-19.5,189,.59],[-107.2,-33.2,179,.46],[-116.2,-41,163,.35],
       [-135.6,-44.5,151,.07]],
      [[-104.5,146.9,97,.11],[-131.8,105.7,132,.61],[-176.1,76.2,106,.47],[-207.7,31.3,93,.51],
       [-217.7,-10.3,72,.35],[-209.3,-29.2,59,.03]]
    ];
    const hooks=[null,null,null,null,null,[1,5],[2,4],[4,4],[1,5],null,null];
    const tint=[inner,'#935e52','#da9871','#9e6555','#946252',inner,'#785052',
      '#584050','#d28e6c','#69404a','#694653'];
    for(let j=0;j<strokes.length;j++){
      const rows=strokes[j],n=rows.length-1;
      const [parent,k]=hooks[j]||[],start=falls[parent]?.[k];
      const carry=velocity*(j===0?0:j===9?.41:j<3?.55:.89);
      const guide=[];
      for(let i=0;i<=n;i++){
        const [x,y,z,width]=rows[i],u=i/n;
        const node=strand([x,y,z,width]);
        const a=i?rows[i-1]:start?loose[parent][k]:null;
        if(a){
          const p=i?guide[i-1]:start,lag=j===0?.009:j===1?.051:.127;
          const dx=(a[0]-x)*.001,dy=(y-a[1])*.001,dz=(a[2]-z)*.001;
          const collar=j===10?.16*(motion?.collar||0):0;
          const tilt=lag*(.37+.63*u)*wind(.92*u,.347*j)+collar;
          if(start||j===2||j===3||j===4){
            const z=start?(k+u*(falls[parent].length-1-k))/(falls[parent].length-1):u;
            const v=hang(dx,dy,dz,z,start?parent+.23:j===2?.21:j===3?.86:1.78,p,j===3?.39:0);
            node[0]=p[0]+v[0];node[1]=p[1]+v[1];node[2]=p[2]+v[2];
            guide.push(node);continue;
          }
          const side=dx*cos(tilt)-dy*sin(tilt);
          const phi=carry*min(1,u*1.51)+.36*tilt;
          node[0]=p[0]+side*cos(phi)-dz*sin(phi);
          node[1]=p[1]+dx*sin(tilt)+dy*cos(tilt);
          node[2]=p[2]+side*sin(phi)+dz*cos(phi);
        }
        guide.push(node);
      }
      if(start)release(guide,-1,parent,.93,false,k/(falls[parent].length-1),start);
      else if(j>0&&j<5)release(guide,1,j,j===1?.24:j===2?.52:.86);
      line(guide,tint[j],7);
    }
  }
  // A fixed ring count is used in each layer, including near the scalp.
  // This makes the animated geometry suitable for morph targets.
  function dressCrown(r,u){
    // Pin the swept side behind the ear, then turn it towards the nape.
    // The back starts on the skull; the part lies above it.
    const tucked=max(0,-u);
    for(let i=0;i<=4;i++){
      r[i][1]+=[.018,.017,.011,.005,0][i];
      r[i][0]+=[.005,.005,.002,.009,.026][i]*tucked;
      r[i][3]*=1-tucked*[0,0,.05,.11,.18][i];
    }
    r[4][0]+=.004*tucked;
    r[5][0]+=.047*tucked;
    r[6][0]+=.028*tucked;
    r[7][0]+=.016*tucked;
    // The inner lock must clear the sleeve even when the head tilts.
    r[5][2]+=.065*tucked;
    r[6][2]+=.077*tucked;
    r[7][2]+=.052*tucked;
  }
  const lengths=[1.102,1.047,.958,.989,1.015,.987,1.053,1.112,1.09];
  for(let j=-4;j<=4;j++){
    const u=j/4,v=u*u,ang=u*1.491,end=lengths[j+4];
    const x=.135*sin(ang),z=.021+.154*cos(ang);
    const under=[[.02+.01*u,1.9,.021,.012,.006],[x*.57+.003,1.879-.019*v,z*.58,.051,.015],
      [x*.89,1.832-.015*v,z*.855,.049,.015],[x,1.769,z,.045,.013],
      [x,1.674,z+.004,.041,.013],[.154*u,1.582,.199-.098*v,.044,.014],
      [.184*u-.008,1.46-.009*v,.263-.081*v,.048,.017],
      [.193*u-.014,1.31+.036*v,.296-.068*v,.048,.016],
      [.191*u+.008,end+.149,.314-.048*v,.036,.014],
      [.172*u+.017*cos(j*3.3),end+.074,.335-.026*v,.02,.008],
      [.182*u-.027*sin(j*3.17+.4),end,.348-.021*v,0,0]];
    dressCrown(under,u);
    drape(under,u,.46*j,.65+.12*u);
    // As the pelvis settles, let the inner locks ride over the small
    // of the back. At running speed the air already lifts these ends.
    const tucked=max(0,-2*u-1);
    const space=Math.hypot(.16*tucked*(motion?.nape||0),
      .314*min(1,max(0,-2*u))*(motion?.collar||0));
    const back=.19*max(0,min(1,1.6*(u+1),1.5-2*u))+.125*max(0,1-2*abs(u-.25));
    const clearance=max(0,2*u-1)*(.14*velocity+.61*wake)+.29*tucked*(motion?.shoulder||0)
      +space*(1-.79*velocity)+back*coat;
    release(under,4,j+12,.73+.10*u,true,0,null,clearance);
    brush(under,1,j%2?shadow:low,inner,null,j+6,2);
  }
  const outerEnd=[1.076,.982,.995,.872,.913,.897,.963,.936,1.103];
  const colors=[cool,brown,shadow,chestnut,brown,low,chestnut,brown,low];
  for(let j=-4;j<=4;j++){
    const u=j/4,v=u*u,angle=u*1.43,x=.147*sin(angle),z=.028+.166*cos(angle);
    const end=outerEnd[j+4],offset=.022*cos(2.42*j),s=j<0?-1:1;
    const outer=[[.018+.018*u,1.905-.006*v,-.023+.022*v,.011,.005],
      [.015+.051*u,1.906-.012*v,.041,.033,.011],
      [.014+x*.72,1.872-.024*v,.139-.086*v,.046,.014],
      [x+.004,1.789,z,.044,.012],[x*.969,1.695,z+.003,.045,.013],
      [.157*u-.005,1.574,.235-.106*v,.045,.016],
      [.184*u-.022,1.432-.016*u,.294-.083*v,.05,.014],
      [.205*u-.035+offset*.44,1.311-.016*u,.343-.06*v,.047,.014],
      [.227*u-.039+offset,1.158+(end-.914)*.6,.373-.041*v,.039,.012],
      [.238*u-.035+offset,end+.127,.391-.026*v,.022,.009],
      [.234*u-.008+offset,end+.058,.4-.021*v,.01,.004],
      [.249*u+.019+offset,end,.392-.022*v,0,0]];
    dressCrown(outer,u);
    drape(outer,u,j,.95+.38*v+.13*sin(j*1.28));
    // The crosswind carries the outer layer across the back. The other
    // edge just skims the raised sleeve on a fast turn.
    const clearance=.245*coat*max(0,min(1,2*u+2.5,.25-3*u))+.085*sleeve*max(0,4*u-3);
    release(outer,4,j+21,.91+.11*v,true,0,null,clearance);
    brush(outer,1,colors[j+4],j%2?low:inner,light,j+12,detail?3:2);
    if(detail){
      // A fine highlight rides the ridge. Its tip separates in silhouette.
      const dart=outer.slice(3).map(([x,y,z,w,d],i)=>{
        const k=i/8,split=ease((k-.48)*1.92),phase=1.87*j;
        return [x+s*(.32*w+.034*split*rippleAt(4.63*k+phase,-.81)),y-split*(.017+.027*cos(j*2.4)),
          z+d+.004*k,(.00116+.0015*split)*(.04+sin(k*PI)**.72)];
      });
      line(dart,j%2?inner:umber,3);
      if(j%2===0){
        // Fine underfold. Its base follows the main lock exactly, then it
        // turns away from the tip with a softer, slightly warmer edge.
        const filament=outer.slice(5).map(([x,y,z,w,d],i)=>{
          const f=i/6,a=ease(f),phase=2.1*j;
          const gap=.022*rippleAt(phase+4.84*f,.73)+.029*cos(1.74*j+3.76*f);
          return [x-.51*s*w+a*gap,y+.038*a*rippleAt(phase*.26+j,.19),
            z+.83*d+.011*a,(.0017+.0029*sin(f*PI))*(.03+sin(f*PI))];
        });
        line(filament,j%4?mahogany:low,4);
      }
      if(abs(j)===4||j===1||j===-2){
        const wing=outer.slice(2).map(([x,y,z,w,d],i)=>{
          const k=i/9,reach=Math.min(1,k*3.15);
          return [x+s*((1.11*reach-.34)*w+.038*sin(PI*k)*reach+k*.018*wind(k,j)),y+.018*k,
            z+.62*d*reach+.023*k,.00096*(.09+.91*sin(k*PI)**.55)];
        });
        line(wing,shadow,4);
      }
    }
  }
  // Wisps peel away at the temples in two distinct arcs. The crosswind
  // enters from the same side as the scarf. Some of the ends turn back.
  for(const s of [-1,1]){
    for(let j=0;j<(detail?4:2);j++){
      const k=j/3,seed=j*2.18+s*.54;
      const u=wind(.4,seed*.14),v=wind(.74,seed*.17),w=wind(1,seed*.14);
      const near=s>0;
      const lift=near?.068+.031*k:.027+.016*k;
      const sweep=.026+.84*lateral;
      const plane=.033*j;
      const dx=f=>cross*sweep*f;
      const locks=[[.105*s,1.843,.059+.49*plane,.012,.006],
        [.143*s,1.76-.032*k,.055+.69*plane,.022-.007*k,.008],
        [s*(.163+.019*k)+dx(.008+.012*u),1.662-.018*k,.066+plane,.016-.006*k,.007],
        [s*(.184+.012*k)+dx(.036+.029*u),1.59-.065*k+lift*.39*u,.116+.73*plane+.063*m,.015-.006*k,.006],
        [s*(.205+.032*k)+dx(.083+.047*v),1.518-.131*k+lift*.6*(.35*u+.65*v)+.046*m,.185+.64*plane+.136*m,.012-.004*k,.005],
        [s*(.214+.058*k)+dx(.139+.074*v),1.46-.184*k+lift*.83*v+.075*m,.209+.66*plane+.205*m,.009-.004*k,.004],
        [s*(.218+.051*k)+dx(.192+.089*(.41*v+.59*w)),1.41-.235*k+lift*(.39*v+.61*w)+.121*m,.249+.52*plane+.261*m,.004-.002*k,.003],
        [s*(.229+.052*k)+dx(.243+.099*w+.024*stride),1.368-.293*k+lift*w+.153*m,.281+.52*plane+.302*m,0,0]];
      // A loose curl across the scarf. Avoid near-coincident guide points
      // even when the current is opposing a sharp turn.
      for(let i=3;i<locks.length;i++){
        const q=(i-2)/5;
        if(s<0)locks[i][0]+=.036*sin(PI*q)+.027*stir*cos(2.14*k+t-.74*q)*q;
        locks[i][1]+=stir*(s>0?.052:.031)*q*sin(4.9*q+seed-.96*t);
      }
      if(j>=2){
        for(let i=2;i<locks.length;i++){
          locks[i][0]+=.019*sin(.83*i+seed)*((i-2)/6);
          locks[i][1]+=.024*cos(.83*i+seed);
          locks[i][3]*=.48;locks[i][4]*=.46;
        }
      }
      // The exposed locks catch more air than the heavier underlayer.
      // Deflect upward along the current, especially at the outside tips.
      const catchWind=(s>0?1:.39)*(.32*pulse+.126*sin(1.66*t-.54*j-.92)+.10*sin(2.33*t+1.19*j-.81));
      for(let i=3;i<locks.length;i++){
        const a=(i-2)/5,reach=a*a*(3.-2.*a);
        locks[i][0]+=reach*(stir*cross*(.07*catchWind+.017*sin(seed-.91*t))+.31*downX);
        locks[i][2]+=.116*sin(PI*a)*a-(.034+.037*k)*reach+.21*(slip-m)*reach;
        locks[i][1]+=stir*cross*(.18*catchWind*reach-.028*a*cos(.96*t-2.45*a+seed));
      }
      if(!near){
        for(let i=1;i<locks.length;i++){
          const a=min(1,(i-1)*.61);
          locks[i][0]+=.013+.056*a;
          locks[i][3]*=.7;
          locks[i][4]*=.71;
        }
      }
      const length=near?.517+.214*k:.416+.262*k;
      settle(locks,2,[.19,.223,.221,.197,.169].map(w=>w*length),.102);
      // On the scarf side, curl the trailing edge in behind the
      // cloth. The opposite side follows the coat through a landing.
      const clearance=near?.072*k*k*velocity:
        .312*k*k*(motion?.collar||0)*(1-.6*velocity)+k*(.104+.105*k*k)*coat;
      release(locks,2,26+j+(s>0?4:0),.96-.05*k,true,0,null,clearance,
        near?.169*k*k*velocity:0);
      brush(locks,1,j%2?brown:shadow,inner,j===0?light:null,24+j+s,4);
      if(detail){
        const fly=locks.map(([x,y,z,r],i)=>{
          const k=i/7,reach=min(1,k*3.3);
          return [x+s*((1.15*reach-.51)*r+.016*reach*sin(k*PI))+.019*k*wind(k,j),
            y+.018*reach*sin(6*k+seed),z-.009,.00088*(.04+.96*sin(k*PI)**.56)];
        });
        line(fly,j%2?shadow:inner,6);
      }
    }
  }
};
