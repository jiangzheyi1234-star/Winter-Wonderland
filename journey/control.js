// Third-person orbit and ground / flight controller. Distances in metres.
window.createTravelerControl = function createTravelerControl(env) {
  'use strict';
  const {min,max,hypot,sin,cos,abs,atan2,exp,PI}=Math;
  const clamp=(x,a,b)=>max(a,min(b,x));
  const p={x:0,y:0,z:37,yaw:0,phase:0,move:0,speed:0,flying:false,grounded:true};
  const rig={yaw:0,tilt:.286,distance:6.65};
  const radius=.34, height=1.82;
  let vx=0,vy=0,vz=0,jumpHeld=false,grace=0,buffered=0;
  let arm=rig.distance,elapsed=0,lift=0;
  // The field's wall footprints handle the ground. These raised solids let
  // us walk under open roofs and land on them from above without tunneling.
  const spires=[
    [0,90.95,6.5,27.7,41.5],[7.75,84.7,2.62,21.62,31.8],
    [15.9,80.3,3.86,20.1,32.4],[24.3,90,4.18,13.6,24.4],
    [28.76,76.1,3.28,12.4,21.95],[8.02,52.45,2.93,16.17,25.17],
    [16.45,52.33,3.80,12.47,21.93],[28.85,54.94,3.34,10.36,18.76]
  ];
  function overhead(x,z,r,lo,hi) {
    if (hi<3.7) return false;
    const a=abs(x),d=-z;
    if (a<34+r&&d>46-r&&d<99+r) {
      if (a<8.66+r && d>47.62-r && d<85+r) {
        const roof=d<51+r?18.66:16.48;
        if (lo<roof && hi>(d<51+r?8.3:10.73)) return true;
        if (lo<11.6 && hi>5.93 && a<3.65+r && abs(d-65.8)<3.65+r) return true;
      }
      if (lo<9.4&&hi>4.62&&abs(a-23.28)<4.77+r&&abs(d-53)<1+r) return true;
      if (hi>7.6) for (let i=0;i<spires.length;i++) {
        const tower=spires[i],dx=a-tower[0],dz=d-tower[1];
        if (abs(dx)>9 || abs(dz)>9 || lo>tower[4]) continue;
        const t=clamp((lo-tower[3])/(tower[4]-tower[3]),0,1);
        const reach=tower[2]*(hi>tower[3]-.8?1.22*(1-t):1.02)+r;
        if (dx*dx+dz*dz<reach*reach) return true;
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
    p.x=x; p.y=y; p.z=z;
    p.speed=p.phase=p.move=0; p.grounded=true; p.flying=false;
    vx=vy=vz=grace=buffered=lift=elapsed=0;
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
    rig.yaw=0;rig.tilt=.286;rig.distance=6.65;p.yaw=0;
    return place(0,37);
  }
  function turn(dx,dy) {
    if (Number.isFinite(dx)) rig.yaw+=dx;
    if (Number.isFinite(dy)) rig.tilt=clamp(rig.tilt+dy,-.36,1.23);
  }
  function zoom(delta) {
    if (Number.isFinite(delta)) rig.distance=clamp(rig.distance+delta,2.8,14);
  }
  function fly() {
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
    const f=input.forward||0, r=input.right||0, s=sin(rig.yaw),c=cos(rig.yaw);
    const boost=Number.isFinite(input.boost)?clamp(input.boost,0,3):1;
    const base=p.flying?(input.sprint?18:12):(input.sprint?9:5);
    const speed=base*boost/max(1,hypot(f,r));
    const tx=(s*f+c*r)*speed,tz=(s*r-c*f)*speed;
    const ty=(Number(!!input.jump)-Number(!!input.down))*(input.sprint?13:8);
    if (input.jump&&!jumpHeld&&!p.flying) buffered=.14;
    jumpHeld=!!input.jump;
    const x=p.x,z=p.z;
    // Substeps are shorter than the thinnest railing even at top speed.
    const n=Math.ceil(dt*max(90,9*max(abs(vx),abs(vz),abs(tx),abs(tz),abs(vy))));
    for(let i=0;i<n;i++) integrate(dt/n,tx,tz,ty);
    const traveled=hypot(p.x-x,p.z-z);
    p.phase+=traveled*(input.sprint ? 1.91 : 2.56);
    p.speed=traveled/dt;
    p.move+=(min(1,p.speed/4)*(p.flying ? .25 : 1)-p.move)*(1-exp(-dt*14));
    if (p.move<.0001) p.move=0;
    if (f||r) {
      const angle=atan2(tx,-tz)-p.yaw;
      p.yaw+=atan2(sin(angle),cos(angle))*(1-exp(-dt*15));
    }
    return p;
  }
  // Sweep a small eye volume down the camera boom. Snap inward when a wall
  // appears, but ease outward when it clears, preventing repeated clipping.
  function sweep(base,x,y,z,distance) {
    const n=Math.ceil(distance/.17);
    for (let i=1;i<=n;i++) {
      const t=distance*i/n;
      const X=p.x+t*x,Y=base+t*y,Z=p.z+t*z;
      if (Y<env.height(X,Z)+.28 ||
          env.blocked(X,Z,.15,Y-.12,t>1) ||
          overhead(X,Z,.17,Y-.14,Y+.14)) {
        return max(0,distance*(i-1)/n-.04);
      }
    }
    return distance;
  }
  function camera(focal) {
    const yaw=rig.yaw,tilt=rig.tilt;
    const dx=-sin(yaw)*cos(tilt),dz=cos(yaw)*cos(tilt),dy=sin(tilt);
    const pivot=p.y+1.08;
    const nominal=sweep(pivot,dx,dy,dz,rig.distance);
    // Raise the pivot smoothly above the hood if backed right up to a wall.
    // Base the lift on the original sweep so lifting cannot trigger a loop.
    const target=clamp((2.55-nominal)/2.1,0,1);
    const gain=1-exp(-elapsed*10);
    lift=max(target,lift+(target-lift)*gain);
    if (abs(lift-target)<.0001) lift=target;
    // A ceiling may be immediately above the avatar after ascending indoors.
    // In that case keep the pivot under it even when the boom collapses.
    let base=pivot+lift*1.08;
    while (base>pivot && overhead(p.x,p.z,.17,base-.14,base+.14)) {
      base=max(pivot,base-.09);
    }
    let limit=lift?min(nominal,sweep(base,dx,dy,dz,nominal)):nominal;
    if (limit<.001) limit=0;
    arm=min(limit,arm+(limit-arm)*gain);
    if (limit-arm<.0001) arm=limit;
    elapsed=0;
    return {x:p.x+arm*dx,y:base+arm*dy,z:p.z+arm*dz,
      yaw,pitch:-tilt+.22-.15*lift,focal};
  }
  home();
  return {p,rig,step,camera,turn,zoom,home,place,fly};
};
