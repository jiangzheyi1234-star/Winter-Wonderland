// Third-person orbit and ground / flight controller. Distances in metres.
window.createTravelerControl = function createTravelerControl(env) {
  'use strict';
  const {min,max,hypot,sin,cos,abs,atan2,exp,PI}=Math;
  const clamp=(x,a,b)=>max(a,min(b,x));
  const p={x:0,y:0,z:37,yaw:0,phase:0,move:0,speed:0,flying:false,grounded:true};
  const rig={yaw:0,tilt:.251,distance:5.82};
  const skyway=createSkyway(env,p,rig), gait=footwork(env,p,()=>skyway.onIce);
  const radius=.34, height=1.82;
  let vx=0,vy=0,vz=0,jumpHeld=false,grace=0,buffered=0;
  const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
  // Take the input immediately. Build force through the toe instead of
  // teleporting from a planted foot to full upward speed in one frame.
  const pushTime=.068,pushSpeed=7.41,gravity=23;
  const leap=window.snowLeap;
  let jump=null;
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let arm=rig.distance,elapsed=0,lift=0,turnRate=0;
  let floorY=0,pace=0,impact=0,settled=false;
  // The field's wall footprints handle the ground. These raised solids let
  // us walk under open roofs and land on them from above without tunneling.
  const spires=env.citadelSpires||[],arcs=env.citadelArcs||[];
  function overhead(x,z,r,lo,hi) {
    if (hi<3.7) return false;
    const a=abs(x),d=-z;
    if (a<34+r&&d>46-r&&d<99+r) {
      if (a<8.66+r && d>47.34-r && d<85+r) {
        const front=d<51.25+r,u=max(0,a-r);
        const vault=16.31-4.99*(u/8.47)**2.07;
        const roof=front?max(vault,23.49-11.68*(u/9.06)**.6135):vault;
        const lintel=front?6.30+4.16*Math.sqrt(max(0,1-(a+r)/5.16)):10.73;
        if (lo<roof && hi>lintel) return true;
        if (lo<11.6 && hi>5.93 && a<3.65+r && abs(d-65.8)<3.65+r) return true;
      }
      if (lo<8.52&&abs(a-23.28)<4.77+r&&abs(d-53)<1+r&&
          hi>4.04+3.54*Math.sqrt(max(0,1-(abs(a-23.28)+r)/4.63))) return true;
      if (lo<21.2&&hi>8.3) for(const arc of arcs) {
        const dx=x-arc.x,dz=z-arc.z;
        if (abs(dx*arc.v-dz*arc.u)>.38+r) continue;
        const t=(dx*arc.u+dz*arc.v)/arc.len;
        if (t<0||t>1) continue;
        const curve=4*t*(1-t),bottom=arc.y+(arc.Y-arc.y)*t+arc.bend*curve;
        if (hi>bottom&&lo<bottom+arc.w+.84*(1-curve)) return true;
      }
      // The widest section in contact with the traveller can be at the
      // feet, the head, or at a projecting eave between them.
      if (hi>7.6) for (let i=0;i<spires.length;i++) {
        const tower=spires[i],dx=x-tower.x,dz=d-tower.d,dist2=dx*dx+dz*dz;
        if (dist2>(tower.r*1.17+r)**2 || lo>=tower.tip || hi<tower.base) continue;
        const profile=tower.profile;
        for(let j=1;j<profile.length;j++) {
          const p=profile[j-1],q=profile[j];
          if (q[0]<lo) continue;
          if (p[0]>hi) break;
          const y=p[1]>q[1]?max(p[0],lo):min(q[0],hi);
          const reach=p[1]+(q[1]-p[1])*(y-p[0])/(q[0]-p[0])+r;
          if (dist2<reach*reach) return true;
        }
      }
    }
    if (abs(x-20)<5.8+r && abs(z-58)<6.35+r && lo<10.6 && hi>(x<15.5+r?4.12:5.65)) return true;
    if (abs(x-74)<7+r && abs(z+2)<7+r && hi>4.82 && lo<9.17 &&
        (x-74)**2+(z+2)**2<(6.6+r)**2) return true;
    if (x< -78 && abs(z-26)<5 && hi>7.6 && lo<15.9 &&
        (x+83)**2+(z-26)**2<(3.43+r)**2) return true;
    return false;
  }
  function blocked(x,y,z) {
    return env.blocked(x,z,radius,y) || overhead(x,z,radius,y,y+height);
  }
  function reset(x,y,z) {
    skyway.cancel();
    p.x=x; p.y=y; p.z=z;
    p.speed=p.phase=p.move=0; p.grounded=true; p.flying=false;
    vx=vy=vz=grace=buffered=lift=elapsed=turnRate=pace=impact=0;
    p.lean=p.bank=p.land=0;floorY=p.y;settled=false;
    jumpHeld=false;jump=null; arm=14;gait.reset();
  }
  function place(x,z) {
    if (!Number.isFinite(x)||!Number.isFinite(z)) return false;
    for (let ring=0;ring<=12;ring++) {
      const count=ring?12*ring:1;
      for (let i=0;i<count;i++) {
        const a=2*PI*i/count,xx=x+ring*.55*sin(a),zz=z+ring*.55*cos(a);
        const y=env.height(xx,zz);
        if (Number.isFinite(y)&&!blocked(xx,y,zz)) {
          reset(xx,y,zz);
          return true;
        }
      }
    }
    return false;
  }
  function home() {
    rig.yaw=0;rig.tilt=.251;rig.distance=5.82;p.yaw=0;
    return place(0,37);
  }
  function turn(dx,dy) {
    if(dx||dy)skyway.manual();
    if (Number.isFinite(dx)) rig.yaw+=dx;
    if (Number.isFinite(dy)) rig.tilt=clamp(rig.tilt+dy,-.36,1.23);
  }
  function zoom(delta) {
    if(delta)skyway.manual();
    if (Number.isFinite(delta)) rig.distance=clamp(rig.distance+delta,rig.tracking?2.8:1.14,14);
  }
  function fly() {
    skyway.cancel(true);
    // Capture the last stride before flight clears its jump keys.
    if(!p.flying&&p.motion&&p.steps&&!p.motion.deploy){
      p.motion.launch={...p.steps,feet:p.steps.feet.map(f=>({...f})),land:p.land};
    }
    jump=null;p.land=impact=0;
    p.flying=!p.flying;
    vy=p.flying&&p.grounded?3.5:0;
    p.grounded=false;grace=buffered=0;
    return p.flying;
  }
  function slide(dx,dz) {
    const x=p.x+dx,z=p.z+dz;
    let y=p.y;
    const surface=env.height(x,z);
    if (surface>y) {
      if (surface-y>.54) return false;
      y=surface;
    } else if (p.grounded && y-surface<.54) y=surface;
    if (blocked(x,y,z)) return false;
    p.x=x;p.y=y;p.z=z;
    return true;
  }
  function integrate(dt,tx,tz,ty) {
    const gain=1-exp(-dt*(p.flying?11:p.grounded?(tx||tz?10.75:14.75):8));
    vx+=(tx-vx)*gain; vz+=(tz-vz)*gain;
    if (abs(vx)<.0001) vx=0;
    if (abs(vz)<.0001) vz=0;
    let rise;
    if (p.flying) {
      vy+=(ty-vy)*gain;
      if (abs(vy)<.0001) vy=0;
      rise=vy*dt;
    } else {
      if(jump&&jump.land>=0&&(jump.land+=dt)>=.34)jump=null;
      grace=p.grounded ? .08 : max(0,grace-dt);
      if (buffered>0 && grace>0) {
        buffered=grace=0;
        // Off a ledge there is no loading foot. Spend the whole impulse
        // immediately so the grace period also works on short platforms.
        // A buffered press can land and take off in one display frame.
        // Carry the arm balance and the weight already on the knees.
        const follow=jump&&jump.swing>0?{swing:jump.swing,brace:jump.brace,
          lead:jump.lead,load:jump.load,keys:jump.keys}:null;
        const take=leap?.select(p.speed);
        jump={age:p.grounded?0:take?.push??pushTime,land:-1,origin:p.y,initial:p.land,follow,take,
          deck:p.grounded&&p.y-env.height(p.x,p.z)>.18,ledge:!p.grounded,force:0};
        vy=p.grounded?0:7.8;p.grounded=false;
      }
      buffered=max(0,buffered-dt);
      if(jump&&jump.land<0){
        // Integrate both sides of toe-off exactly, even at low refresh rates.
        const a=jump.age,b=a+dt,take=jump.take;
        const duration=take?.push??pushTime,speed=take?.launch??pushSpeed;
        const g=take?.gravity??gravity,power=take?5:4;
        jump.age=b;
        rise=0;
        if(a<duration){
          const u=a/duration,v=min(1,b/duration);
          rise=speed*duration/power*(v**power-u**power);
          vy=speed*v**(power-1);
        }
        const free=max(0,b-max(a,duration));
        rise+=free*(vy-.5*g*free);
        vy=max(-25,vy-g*free);
      }else{
        vy=max(-25,vy-gravity*dt);
        rise=vy*dt;
      }
    }
    const dx=vx*dt,dz=vz*dt;
    if ((dx||dz)&&!slide(dx,dz)) {
      // Resolve components independently to slide around posts and doorposts.
      if (abs(dx)>abs(dz)) {
        if (dx&&!slide(dx,0)) vx=0;
        if (dz&&!slide(0,dz)) vz=0;
      } else {
        if (dz&&!slide(0,dz)) vz=0;
        if (dx&&!slide(dx,0)) vx=0;
      }
    }
    const ground=env.height(p.x,p.z);
    const from=p.y,fall=vy,next=clamp(from+rise,ground,64);
    p.grounded=false;
    if (next!==p.y&&blocked(p.x,next,p.z)) {
      // Clamp either foot or head to the first safe contact, including on a
      // high roof. Walk off its edge and gravity resumes on the next step.
      let a=p.y,b=next;
      for (let i=0;i<9;i++) {
        const mid=(a+b)*.5;
        if (blocked(p.x,mid,p.z)) b=mid; else a=mid;
      }
      p.y=a;
      p.grounded=!p.flying&&vy<0;
      vy=0;
    } else {
      p.y=next;
      if (p.y<=ground || p.y>=64) {
        p.grounded=!p.flying&&p.y<=ground;
        vy=0;
      }
    }
    if(jump&&jump.land<0&&p.grounded){
      jump.land=rise<0?dt*clamp(1-(p.y-from)/rise,0,1):0;
      jump.force=clamp(-fall/7.8,.15,1.2);
    }
  }
  function jumpPose(){
    const j=jump,t=j.age,l=j.land;
    j.vy=vy;
    // Use time to contact, not a fixed clip length. A downhill leap has
    // room to hang longer and a low roof starts the reach earlier.
    let floor=env.height(p.x,p.z);
    // A vaulted roof is a solid, not a height-field sample. Only expect
    // to land on it while there is still a support under the current path.
    if(j.deck&&vy<=0&&p.y>=j.origin&&blocked(p.x,j.origin-.01,p.z))floor=max(floor,j.origin);
    const gap=max(0,p.y-floor);
    const g=j.take?.gravity??gravity;
    const eta=(vy+Math.sqrt(vy*vy+2*g*gap))/g;
    j.catch=l>=0?1:vy>0?0:1-ease((eta-.04)/.235);
    if(j.take){
      const k=j.keys=leap.sample(j.take,t,l,eta,vy<=0);
      // Blend the actual last pose across a buffered second launch. A
      // walking step can otherwise interrupt the landing between frames.
      if(j.follow?.keys&&t<.151){
        const w=ease(t/.151);
        for(const field of leap.fields){
          if(field==='drop')continue;
          k[field]=j.follow.keys[field]*(1-w)+k[field]*w;
        }
      }
      const press=ease(t/(j.take.push*.65));
      if(j.ledge&&k.drop>0&&t<.15)k.drop=0;
      k.drop+=j.initial*(1-press);
      j.tuck=k.tuck;
      j.load=clamp(k.drop/.106,0,1);
      j.prepare=l<0?j.load:0;
      j.recover=l<0?0:ease(l/.223);
      j.swing=k.blend;
      j.brace=max(j.catch,(j.follow?.brace||0)*(1-ease(t/.166)));
      j.drive=k.drive;
      return k.drop*(l<0?1:j.force);
    }
    j.tuck=ease((t-.067)/.206)*(1-j.catch)*(1-.31*ease((t-.31)/.26));
    const press=ease(t/.042);
    j.prepare=l<0&&!j.ledge?press*(1-ease((t-.042)/.073)):0;
    j.load=l<0?j.prepare+(j.follow?.load||0)*(1-press):ease(l/.084)*(1-ease((l-.084)/.149));
    j.recover=l<0?0:ease(l/.21);
    const swing=ease((t-.025)/.141);
    j.swing=(swing+(j.follow?.swing||0)*(1-swing))*(1-j.recover);
    j.brace=max(j.catch,(j.follow?.brace||0)*(1-ease(t/.166)));
    j.drive=ease((t-.046)/.122)*(1-ease((t-.168)/.243));
    const rebound=ease((l-.181)/.067)*(1-ease((l-.248)/.092));
    return l<0?j.prepare*(.103-.037*clamp(p.speed/4.52,0,1))+j.initial*(1-press)
      :j.force*(.108*j.load-.014*rebound);
  }
  function step(dt,input={}) {
    if (!Number.isFinite(dt)||dt<=0) return p;
    dt=min(.25,dt); elapsed=min(.25,elapsed+dt);
    const priorX=p.x,priorZ=p.z,priorYaw=p.yaw,priorY=p.y;
    if(skyway.step(dt,input)){
      jump=null;
      const stair=skyway.treadPose?.(dt);
      if(stair){
        gait.reset();p.steps=stair;p.phase=stair.phase;p.move=stair.walk;
      }else{
        const dx=p.x-priorX,dz=p.z-priorZ,da=p.yaw-priorYaw;
        if(hypot(dx,dz)>dt*12+.02)gait.reset();
        gait.tick(dt,dx,dz,atan2(sin(da),cos(da)),(p.y-priorY)/dt,p.speed>.08||abs(da)>.002);
      }
      vx=vy=vz=buffered=grace=turnRate=pace=impact=0;
      p.lean=p.bank=p.land=0;floorY=p.y;jumpHeld=!!input.jump;
      return p;
    }
    const f=input.forward||0, r=input.right||0, s=sin(rig.yaw),c=cos(rig.yaw);
    const boost=Number.isFinite(input.boost)?clamp(input.boost,0,3):1;
    const base=p.flying?(input.sprint?18:12):(input.sprint?4.52:1.64);
    // Let the foot pivot before pushing off in a radically different direction.
    const wanted=(f||r)?rig.yaw+atan2(r,f):p.yaw;
    const alignment=cos(wanted-p.yaw);
    // Only a released movement control should excite the baked brake.
    // A reversal still has its own live acceleration and angular drag.
    if(p.motion)p.motion.noDrive=!(f||r);
    const drive=p.flying||!p.grounded?1:.032+.968*clamp((alignment-.069)*1.147,0,1);
    const speed=base*boost*drive/max(1,hypot(f,r));
    const tx=(s*f+c*r)*speed,tz=(s*r-c*f)*speed;
    const ty=(Number(!!input.jump)-Number(!!input.down))*(input.sprint?13:8);
    if (input.jump&&!jumpHeld&&!p.flying) buffered=.14;
    jumpHeld=!!input.jump;
    const x=p.x,z=p.z,fall=vy,wasGrounded=p.grounded;
    // Substeps are shorter than the thinnest railing even at top speed.
    const n=Math.ceil(dt*max(90,9*max(abs(vx),abs(vz),abs(tx),abs(tz),abs(vy))));
    for(let i=0;i<n;i++) integrate(dt/n,tx,tz,ty);
    const traveled=hypot(p.x-x,p.z-z);
    if(!p.grounded)p.phase+=traveled*.61;
    p.speed=traveled/dt;
    p.move+=(min(1,p.speed/1.53)*(p.flying ? .25 : 1)-p.move)*(1-exp(-dt*14));
    if (p.move<.0001) p.move=0;
    // Critically damp the facing angle, with a speed limit on reversals. A
    // short deceleration keeps the shoulders moving as the last foot settles.
    let twist=0;
    if(f||r){
      const a=atan2(tx,-tz)-p.yaw;
      const error=atan2(sin(a),cos(a));
      const rate=p.flying?14:15.5,decay=exp(-rate*dt);
      const swivel=p.flying?9.92:8.35-4.1*clamp((p.speed-1.32)/2.64,0,1);
      const speed=turnRate-rate*error;
      twist=clamp(error+(speed*dt-error)*decay,-dt*swivel,dt*swivel);
      turnRate=clamp((turnRate-rate*speed*dt)*decay,-swivel,swivel);
    }else{
      twist=turnRate*(1-exp(-dt*35))/35;
      turnRate*=exp(-dt*35);
    }
    p.yaw+=twist;
    const compression=jump?jumpPose():0;
    gait.tick(dt,p.x-x,p.z-z,twist,vy,!!(f||r),jump);
    if(p.grounded&&p.steps)p.move=p.steps.walk;
    if(!calm){
      // A planted step follows the ground immediately. The lens glides over
      // kerbs and bridge seams, without losing sight of the feet on a jump.
      const heightLag=p.flying?.29:.45;
      // Follow only part of the rise. A fixed lag makes the character dip
      // back down on screen while she is still climbing. As she lands the
      // spring damps the remaining camera travel independently of her knees.
      const offset=jump?.259*clamp(p.y-jump.origin,0,1.48)*(1-jump.recover):0;
      const damping=jump?(p.grounded?15:28):(p.grounded?8.6:7);
      const tail=(floorY-p.y+offset)*exp(-dt*damping)-offset;
      floorY=p.y+clamp(tail,-heightLag,heightLag);
      if(abs(floorY-p.y)<.0001)floorY=p.y;
      if(jump){
        p.land=compression;impact=0;
      }else{
        if(!wasGrounded&&p.grounded)impact=clamp((-fall-2.2)*.013,0,.09);
        p.land+=(impact-p.land)*(1-exp(-dt*26));impact*=exp(-dt*12);
      }
      const running=clamp((p.speed-1.96)/2.56,0,1);
      pace+=(running-pace)*(1-exp(-dt*5.7));
      if(abs(running-pace)<.001)pace=running;
      p.lean+=((.026+.109*pace)*p.move-p.lean)*(1-exp(-dt*11));
      p.bank+=(clamp(twist/dt*.012,-.073,.073)*p.move-p.bank)*(1-exp(-dt*10));
    }else floorY=p.y;
    return p;
  }
  // Sweep an eye volume down the camera boom, including under the vaults.
  function occluded(x,y,z){
    return y<env.height(x,z)+.28||env.blocked(x,z,.15,y-.12,true)||
           overhead(x,z,.17,y-.14,y+.14);
  }
  function sweep(base,x,y,z,distance) {
    const n=Math.ceil(distance/.17);
    for (let i=1;i<=n;i++) {
      const t=distance*i/n;
      const X=p.x+t*x,Y=base+t*y,Z=p.z+t*z;
      if (occluded(X,Y,Z)) {
        // Refine the impact to a few millimetres so that backing toward an
        // oblique wall does not step the lens in and out in 17 cm increments.
        let lo=distance*(i-1)/n,hi=t;
        for(let j=0;j<5;j++){
          const u=(lo+hi)*.5,X=p.x+u*x,Y=base+u*y,Z=p.z+u*z;
          if(occluded(X,Y,Z))hi=u;
          else lo=u;
        }
        return max(0,lo-.036);
      }
    }
    return distance;
  }
  // Cut to the listener's side of the conversation. This is an independent
  // lens: a post behind the player must never raise it like the orbit boom.
  function dialogueCamera(a,eyes,width,height,available){
    const base=hypot(a.x-p.x,a.z-p.z)>.08?atan2(a.x-p.x,p.z-a.z):p.yaw;
    const range=1.56,lift=.037,y=a.y+.003+eyes+lift;
    let turn=0,d=0,best=-Infinity;
    // Prefer a slight three-quarter view. Try the other shoulder and
    // shorten the shot before putting the camera against a wall.
    // Reverse the composition in the palace to open the nave behind the keeper.
    const shoulder=a.z<0?-1:1;
    for(const offset of [.265,-.265,.11,-.11,.49,-.49,0,.78,-.78,1.12,-1.12,1.59,-1.59,2.25,-2.25,PI]){
      const angle=shoulder*offset;
      const dx=-sin(base+angle),dz=cos(base+angle);
      let clear=0;
      for(let i=1;i<=13;i++){
        const u=range*i/13,x=a.x+dx*u,z=a.z+dz*u;
        if(occluded(x,y,z)||env.blocked(x,z,.23,y-.18))break;
        clear=u;
      }
      const score=clear-.31*abs(abs(angle)-.265);
      if(score>best){turn=angle;d=clear;best=score;}
      if(best===range)break;
    }
    // Leave looking room on the far side of the face. The actual dialogue
    // box determines the crop, including line wrapping on narrow phones.
    const ray=base+turn,look=clamp(turn,-.32,.32),arm=max(.62,d);
    const room=clamp(available,.38*height,.85*height);
    const depth=arm-.145,focal=depth*min(1.24*room,1.82*width);
    const pan=look*min(.26*width,.55*height);
    const cam={x:a.x-sin(ray)*arm,y,z:a.z+cos(ray)*arm,
      yaw:ray+atan2(pan,focal),pitch:-atan2(lift,depth)-atan2(height*.5-room*.395,focal),
      focal,macro:1,speaker:a,faceYaw:ray+PI-look};
    const span=hypot(arm,lift);
    return guardFirs(cam,-sin(ray)*arm/span,lift/span,cos(ray)*arm/span,span+.13);
  }
  function camera(focal) {
    const profile=!!rig.tracking,hair=profile&&rig.rehearsal==='hair';
    const side=hair?.838:rig.rehearsal==='wing'?.16:rig.rehearsal?1.85:2.113;
    const yaw=rig.yaw-(profile?side:0)+(rig.portraitTurn||0);
    const sx=-sin(yaw),sz=cos(yaw);
    // Zoom deliberately towards the face, independent of wall avoidance.
    const close=clamp((4.45-rig.distance)/2.9,0,1);
    const portrait=profile?0:close*close*(3-2*close);
    // The eastern terrace faces the high crown of the palace. Open
    // the lens gradually on approach, without changing the orbit controls.
    const around=clamp((14-env.garden.distance(p.x,p.z))/10,0,1);
    const vista=profile?0:around*around*(3-2*around)*(1-portrait);
    const requested=skyway.eyeTilt(rig.tilt)-.084*vista;
    const t=clamp((1.91-rig.distance)/.77,0,1);
    const macro=t*t*(3-2*t);
    const lag=settled?clamp(floorY-p.y,-.45,.45)*(1-portrait):0;
    const pivot=p.y+skyway.correction+(hair?1.205:rig.rehearsal==='wing'?1.113:profile?.941:1.08)+.29*portrait+.322*macro+lag*(rig.rehearsal==='wing'?.34:1);
    const distance=rig.distance+(hair?0:.24*pace*(1-portrait))+2.53*vista;
    const probe=(a,d)=>sweep(pivot,sx*cos(a),sin(a),sz*cos(a),d);
    const nominal=probe(requested,distance);
    // If backed into a corner, use the vertical space above the traveller.
    // Keep the selected compass direction intact, so movement and the map
    // never swivel when a pillar crosses the orbit.
    const room=min(3.87,distance);
    const target=clamp((room-nominal)/room,0,1);
    const gain=1-exp(-elapsed*6.9);
    // The boom always respects the solid boundary, but a tapering scroll
    // past a pillar or lamp must not whip the view vertically in a single frame.
    if(!settled)lift=target;
    else if(target>lift)lift+=min(target-lift,elapsed*3.1);
    else lift+=(target-lift)*gain;
    settled=true;
    if (abs(lift-target)<.0001) lift=target;
    const tilt=requested+(1.552-requested)*lift;
    let base=pivot;
    let limit=lift?probe(tilt,distance):nominal;
    if(limit<min(distance,1.4)){
      // When the ceiling is low, bring the pivot up to eye level while
      // leaving the face clear of the near plane.
      base+=.75*clamp(1-limit/min(distance,1.4),0,1);
      while(base>pivot&&overhead(p.x,p.z,.17,base-.14,base+.14))base=max(pivot,base-.09);
      limit=sweep(base,sx*cos(tilt),sin(tilt),sz*cos(tilt),distance);
    }
    const dx=sx*cos(tilt),dz=sz*cos(tilt),dy=sin(tilt);
    arm=min(limit,arm+(limit-arm)*gain);
    if (limit-arm<.0001) arm=limit;
    elapsed=0;
    const cam={x:p.x+arm*dx,y:base+arm*dy,z:p.z+arm*dz,
      yaw,pitch:-tilt+(.22+.006*vista-.182*portrait-.02*macro)*(1-.92*lift),
      focal:focal*(1+.74*macro)*(1-.04*pace*(1-portrait)-.105*lift-.134*vista),macro};
    if(rig.portraitTurn)cam.portraitTurn=rig.portraitTurn;
    if(profile){
      cam.pitch=-tilt;
      // Reserve headroom for the upswing and keep the boots clear of the
      // controls. Zooming in remains available for a closer hair study.
      cam.focal=focal*((hair?1.70:1.224)-.102*lift);
    }
    return guardFirs(cam,dx,dy,dz,arm+.13);
  }
  // Tree silhouettes extend well beyond the trunk. Fade just the branches
  // and ornaments between the lens and the subject.
  function guardFirs(cam,dx,dy,dz,stop){
    cam.firSight=[-dx,-dy,-dz,stop];
    cam.behindFirCut=(x,y,z)=>{
      if(y<=.138)return false;
      const u=x-cam.x,v=y-cam.y,w=z-cam.z;
      const depth=-u*dx-v*dy-w*dz;
      const width=.77+.117*max(0,depth);
      return depth<stop&&u*u+v*v+w*w-depth*depth<width*width;
    };
    return cam;
  }
  home();
  return {p,rig,skyway,step,camera,dialogueCamera,turn,zoom,home,place,fly};
};
