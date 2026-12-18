// Third-person orbit and ground / flight controller. Distances in metres.
window.createTravelerControl = function createTravelerControl(env) {
  'use strict';
  const {min,max,hypot,sin,cos,abs,atan2,exp,PI}=Math;
  const clamp=(x,a,b)=>max(a,min(b,x));
  const p={x:0,y:0,z:37,yaw:0,phase:0,move:0,speed:0,flying:false,grounded:true};
  const rig={yaw:0,tilt:.251,distance:5.82};
  const skyway=createSkyway(env,p,rig);
  const radius=.34, height=1.82;
  let vx=0,vy=0,vz=0,jumpHeld=false,grace=0,buffered=0;
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let arm=rig.distance,elapsed=0,lift=0,turnRate=0;
  let floorY=0,pace=0,impact=0,settled=false;
  // The field's wall footprints handle the ground. These raised solids let
  // us walk under open roofs and land on them from above without tunneling.
  const spires=env.citadelSpires||[],arcs=env.citadelArcs||[];
  // Walking uses the narrow trunks. The orbit also needs to clear the
  // overhanging layers of branches on the snowy village firs.
  const trees=(env.walls||[]).filter(w=>w.tree).map(w=>{
    const y=env.terrain(w.x,w.z);
    return {x:w.x,z:w.z,y,h:w.h-y};
  });
  const boughs=[];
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
    jumpHeld=false; arm=rig.distance;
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
    if (Number.isFinite(delta)) rig.distance=clamp(rig.distance+delta,1.14,14);
  }
  function fly() {
    skyway.cancel(true);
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
    const gain=1-exp(-dt*(p.flying?11:p.grounded?17:8));
    vx+=(tx-vx)*gain; vz+=(tz-vz)*gain;
    if (abs(vx)<.0001) vx=0;
    if (abs(vz)<.0001) vz=0;
    if (p.flying) {
      vy+=(ty-vy)*gain;
      if (abs(vy)<.0001) vy=0;
    } else {
      grace=p.grounded ? .08 : max(0,grace-dt);
      if (buffered>0 && grace>0) {
        buffered=grace=0;
        vy=7.9;p.grounded=false;
      }
      buffered=max(0,buffered-dt);
      vy=max(-25,vy-23*dt);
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
    const next=clamp(p.y+vy*dt,ground,64);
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
  }
  function step(dt,input={}) {
    if (!Number.isFinite(dt)||dt<=0) return p;
    dt=min(.25,dt); elapsed=min(.25,elapsed+dt);
    if(skyway.step(dt,input)){
      vx=vy=vz=buffered=grace=turnRate=pace=impact=0;
      p.lean=p.bank=p.land=0;floorY=p.y;jumpHeld=!!input.jump;
      return p;
    }
    const f=input.forward||0, r=input.right||0, s=sin(rig.yaw),c=cos(rig.yaw);
    const boost=Number.isFinite(input.boost)?clamp(input.boost,0,3):1;
    const base=p.flying?(input.sprint?18:12):(input.sprint?9:5);
    const speed=base*boost/max(1,hypot(f,r));
    const tx=(s*f+c*r)*speed,tz=(s*r-c*f)*speed;
    const ty=(Number(!!input.jump)-Number(!!input.down))*(input.sprint?13:8);
    if (input.jump&&!jumpHeld&&!p.flying) buffered=.14;
    jumpHeld=!!input.jump;
    const x=p.x,z=p.z,fall=vy,wasGrounded=p.grounded;
    // Substeps are shorter than the thinnest railing even at top speed.
    const n=Math.ceil(dt*max(90,9*max(abs(vx),abs(vz),abs(tx),abs(tz),abs(vy))));
    for(let i=0;i<n;i++) integrate(dt/n,tx,tz,ty);
    const traveled=hypot(p.x-x,p.z-z);
    p.phase+=traveled*(input.sprint ? 1.91 : 2.56);
    p.speed=traveled/dt;
    p.move+=(min(1,p.speed/4)*(p.flying ? .25 : 1)-p.move)*(1-exp(-dt*14));
    if (p.move<.0001) p.move=0;
    // Critically damp the facing angle, with a speed limit on reversals. A
    // short deceleration keeps the shoulders moving as the last foot settles.
    let twist=0;
    if(f||r){
      const a=atan2(tx,-tz)-p.yaw;
      const error=atan2(sin(a),cos(a));
      const rate=p.flying?14:21,decay=exp(-rate*dt);
      const speed=turnRate-rate*error;
      twist=clamp(error+(speed*dt-error)*decay,-dt*11.4,dt*11.4);
      turnRate=clamp((turnRate-rate*speed*dt)*decay,-11.4,11.4);
    }else{
      twist=turnRate*(1-exp(-dt*35))/35;
      turnRate*=exp(-dt*35);
    }
    p.yaw+=twist;
    if(!calm){
      // A planted step follows the ground immediately. The lens glides over
      // kerbs and bridge seams, without losing sight of the feet on a jump.
      const heightLag=p.flying?.29:p.grounded?.21:.45;
      floorY=p.y+clamp((floorY-p.y)*exp(-dt*(p.grounded?12:8)),-heightLag,heightLag);
      if(abs(floorY-p.y)<.0001)floorY=p.y;
      if(!wasGrounded&&p.grounded)impact=clamp((-fall-2.2)*.013,0,.09);
      p.land+=(impact-p.land)*(1-exp(-dt*26));impact*=exp(-dt*12);
      const running=clamp((p.speed-4.5)/5,0,1);
      pace+=(running-pace)*(1-exp(-dt*5.7));
      if(abs(running-pace)<.001)pace=running;
      p.lean+=((.026+.109*pace)*p.move-p.lean)*(1-exp(-dt*11));
      p.bank+=(clamp(twist/dt*.012,-.073,.073)*p.move-p.bank)*(1-exp(-dt*10));
    }else floorY=p.y;
    return p;
  }
  // Sweep an eye volume down the camera boom, including under the vaults.
  function occluded(x,y,z,t){
    for(const w of boughs){
      const h=(y-w.y)/w.h;
      if(h<.035||h>1.14)continue;
      const reach=min(.455*w.h+.28,(1.16-h)*w.h*.61+.21,t*.75);
      if((x-w.x)**2+(z-w.z)**2<reach*reach)return true;
    }
    return y<env.height(x,z)+.28||env.blocked(x,z,.15,y-.12,t>1,true)||
           overhead(x,z,.17,y-.14,y+.14);
  }
  function sweep(base,x,y,z,distance) {
    const n=Math.ceil(distance/.17);
    for (let i=1;i<=n;i++) {
      const t=distance*i/n;
      const X=p.x+t*x,Y=base+t*y,Z=p.z+t*z;
      if (occluded(X,Y,Z,t)) {
        // Refine the impact to a few millimetres so that backing toward an
        // oblique wall does not step the lens in and out in 17 cm increments.
        let lo=distance*(i-1)/n,hi=t;
        for(let j=0;j<5;j++){
          const u=(lo+hi)*.5,X=p.x+u*x,Y=base+u*y,Z=p.z+u*z;
          if(occluded(X,Y,Z,u))hi=u;
          else lo=u;
        }
        return max(0,lo-.036);
      }
    }
    return distance;
  }
  function camera(focal) {
    const yaw=rig.yaw,requested=skyway.eyeTilt(rig.tilt);
    const sx=-sin(yaw),sz=cos(yaw);
    // Zoom deliberately towards the face, independent of wall avoidance.
    const close=clamp((4.45-rig.distance)/2.9,0,1);
    const portrait=close*close*(3-2*close);
    const t=clamp((1.91-rig.distance)/.77,0,1);
    const macro=t*t*(3-2*t);
    const lag=settled?clamp(floorY-p.y,-.45,.45)*(1-portrait):0;
    const pivot=p.y+skyway.correction+1.08+.29*portrait+.322*macro+lag;
    const distance=rig.distance+.47*pace*(1-portrait);
    boughs.length=0;
    for(const w of trees){
      const d=distance+.44*w.h+.32;
      if(abs(w.x-p.x)<d&&abs(w.z-p.z)<d)boughs.push(w);
    }
    const probe=(a,d)=>sweep(pivot,sx*cos(a),sin(a),sz*cos(a),d);
    const nominal=probe(requested,distance);
    // If backed into a corner, use the vertical space above the traveller.
    // Keep the selected compass direction intact, so movement and the map
    // never swivel when a pillar crosses the orbit.
    const room=min(3.87,distance);
    const target=clamp((room-nominal)/room,0,1);
    const gain=1-exp(-elapsed*6.9);
    // The boom always respects the solid boundary, but a tapering scroll
    // past a tree or lamp must not whip the view vertically in a single frame.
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
      yaw,pitch:-tilt+(.22-.182*portrait-.02*macro)*(1-.92*lift),
      focal:focal*(1+.74*macro)*(1-.04*pace*(1-portrait)-.105*lift),macro};
    // Open a sightline to the traveler through the near side of either
    // Christmas fir. The camera and walking direction remain independent.
    if(p.y<24&&(hypot(p.x+7.55,p.z-18.6)<arm+6||hypot(p.x,p.z-60)<arm+5)){
      const stop=arm+.13;
      cam.firSight=[-dx,-dy,-dz,stop];
      cam.behindFirCut=(x,y,z)=>{
        if(y<=.138)return false;
        const u=x-cam.x,v=y-cam.y,w=z-cam.z;
        const depth=-u*dx-v*dy-w*dz;
        const width=1.58+max(0,stop-depth)*.81;
        return depth<stop&&u*u+v*v+w*w-depth*depth<width*width;
      };
    }
    return cam;
  }
  home();
  return {p,rig,skyway,step,camera,turn,zoom,home,place,fly};
};
