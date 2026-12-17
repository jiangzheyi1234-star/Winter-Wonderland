// Feet coordinates. Cells are half-open [i,i+1); a face contact is not penetration.
window.createMotion = function (v) {
  'use strict';
  const R = .29, H = 1.78, EYE = 1.61, EPS = 1e-7;
  const { floor, min, max, hypot, sin, cos, exp } = Math;
  const clamp = (n, lo, hi) => max(lo, min(n, hi));
  const p = { x: .5, y: 5, z: 29.5, yaw: 0, pitch: .205, fly: false,
    grounded: true, eye: 5 + EYE, speed: 0 };
  let vx = 0, vy = 0, vz = 0, phase = 0, bob = 0, stair = 0;
  let grace = 0, buffered = 0, held = false;

  function blocked(x, y, z) {
    if (x < -90+R-EPS || x > 91-R+EPS || z < -104+R-EPS || z > 81-R+EPS || y < -5-EPS) return true;
    const X = floor(x+R-EPS), Z = floor(z+R-EPS), Y = min(72, floor(y+H-EPS));
    for (let i=floor(x-R+EPS); i<=X; ++i)
      for (let k=floor(z-R+EPS); k<=Z; ++k)
        for (let j=floor(y+EPS); j<=Y; ++j)
          if (v.solid(i,j,k)) return true;
    return false;
  }
  function intersects(x,y,z) {
    return x < p.x+R-EPS && x+1 > p.x-R+EPS &&
           y < p.y+H-EPS && y+1 > p.y+EPS &&
           z < p.z+R-EPS && z+1 > p.z-R+EPS;
  }

  function safeSpawn(x=.5, y=5, z=29.5) {
    // Try the intended spot, on top of low edits, then the surrounding columns.
    x=clamp(x,-90+R,91-R); z=clamp(z,-104+R,81-R); y=clamp(Math.round(y),-5,73);
    function land(a,b,d) {
      if (b < -5 || b > 73 || blocked(a,b,d) || !blocked(a,b-.01,d)) return false;
      p.x=a; p.y=b; p.z=d; p.eye=b+EYE; p.speed=0; p.grounded=!p.fly;
      vx=vy=vz=phase=bob=stair=grace=buffered=0;
      return true;
    }
    for(let h=0;h<=5;h++) if(land(x,y+h,z)) return p;
    for(let r=1;r<=5;r++) {
      for(let i=-r;i<=r;i++) for(let k=-r;k<=r;k++) {
        if(max(Math.abs(i),Math.abs(k))!==r) continue;
        for(const j of [0,1,-1,2,-2]) if(land(floor(x)+i+.5,y+j,floor(z)+k+.5)) return p;
      }
    }
    // Even a completely filled column ends at 73, and a dug-out one at -5.
    for(let h=73;h>=-5;h--) if(land(x,h,z)) return p;
    return p;
  }
  function goHome() {
    p.fly=false; p.yaw=0; p.pitch=.205; held=false;
    return safeSpawn();
  }
  function toggleFly() {
    p.fly=!p.fly;
    vy=grace=buffered=0;
    p.grounded=!p.fly && blocked(p.x,p.y-.001,p.z);
    return p.fly;
  }

  function slide(axis, delta, canClimb) {
    if (!delta) return false;
    const n=p[axis]+delta, a=axis==='x'?n:p.x, b=axis==='z'?n:p.z;
    if(!blocked(a,p.y,b)) {
      p[axis]=n;
    } else if(canClimb && !blocked(p.x,p.y+1,p.z) && !blocked(a,p.y+1,b)) {
      // The entire rise AND the destination must have headroom.
      p.y+=1; stair-=1; p[axis]=n;
      return true;
    } else {
      p[axis]=delta>0 ? floor(n+R-EPS)-R : floor(n-R+EPS)+1+R;
      if(axis==='x') vx=0;
      else vz=0;
    }
    return false;
  }

  function advance(dt, targetX, targetZ, targetY) {
    const gain = 1-exp(-dt*(p.fly?10:p.grounded?18:7));
    vx+=(targetX-vx)*gain; vz+=(targetZ-vz)*gain;
    if(p.fly) vy+=(targetY-vy)*gain;
    else {
      grace=p.grounded ? .085 : max(0,grace-dt);
      if(buffered>0 && grace>0) {
        vy=8.3; buffered=grace=0; p.grounded=false;
      }
      buffered=max(0,buffered-dt);
    }

    const x=p.x,z=p.z,walk=!p.fly && p.grounded;
    // Separate axes allow wall sliding. Never climb two levels in one diagonal substep.
    if(Math.abs(vx)>Math.abs(vz)){
      const up=slide('x',vx*dt,walk);
      slide('z',vz*dt,walk&&!up);
    } else {
      const up=slide('z',vz*dt,walk);
      slide('x',vx*dt,walk&&!up);
    }
    // Follow a descending staircase without skipping the treads. Larger drops fall.
    if(walk && !blocked(p.x,p.y-.001,p.z) && !blocked(p.x,p.y-1,p.z) &&
       blocked(p.x,p.y-1.001,p.z)){
      p.y-=1; stair+=1;
    }
    if(!p.fly) vy=max(-32,vy-24*dt);
    const y=p.y+vy*dt;
    p.grounded=false;
    if(y>78) { p.y=78; vy=0; }
    else if(blocked(p.x,y,p.z)){
      p.y=vy>0 ? floor(y+H-EPS)-H : floor(y+EPS)+1;
      p.grounded=!p.fly && vy<0;
      vy=0;
    } else p.y=y;

    const distance=hypot(p.x-x,p.z-z);
    p.speed=distance/dt;
    phase+=distance*3.5;
    bob+=((p.grounded ? min(1,p.speed/5) : 0)-bob)*(1-exp(-dt*14));
    // Only the eye eases over steps. The collision box always stays on the grid.
    stair=clamp(stair*exp(-dt*13),-1.04,1.04);
    if(stair>0 && blocked(p.x,p.y+stair,p.z)) stair=0;
    p.eye=p.y+EYE+stair+.024*bob*sin(phase);
  }

  function step(dt,controls={}) {
    if(!Number.isFinite(dt) || dt<=0) return p;
    if(blocked(p.x,p.y,p.z)) safeSpawn(p.x,p.y,p.z);
    const f=controls.forward||0, r=controls.right||0;
    const speed=p.fly ? (controls.sprint?19:10) : (controls.sprint?8.2:5.1);
    const scale=speed/max(1,hypot(f,r));
    const s=sin(p.yaw),c=cos(p.yaw);
    const vertical=(Number(!!controls.jump)-Number(!!controls.down))*(controls.sprint?15:8);
    if(controls.jump && !held && !p.fly) buffered=.13;
    held=!!controls.jump;
    // Terminal fall speed and substeps guarantee displacement below 0.4 per axis.
    dt=min(dt,.2);
    const count=Math.ceil(dt*90);
    for(let i=0;i<count;i++) advance(dt/count,(s*f+c*r)*scale,(s*r-c*f)*scale,vertical);
    return p;
  }
  return {p, step, goHome, toggleFly, intersects, safeSpawn};
};
