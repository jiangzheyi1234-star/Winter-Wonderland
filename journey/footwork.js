// Distances in metres. Phase is continuous across changes in speed.
// This solver owns the sole contact points in world space. Geometry is
// generated later in the traveler's own basis so the camera has no effect.
window.footwork=function footwork(env,p,raised){
  'use strict';
  const {cos,sin,PI,hypot,max,min,abs,atan2,exp}=Math;
  const tau=PI*2;
  const lim=(x,lo=0,hi=1)=>min(hi,max(lo,x));
  const ease=x=>(x=lim(x),x*x*(3-2*x));
  const angle=x=>atan2(sin(x),cos(x));
  const mix=(a,b,k)=>a+(b-a)*k;
  const feet=[{s:-1},{s:1}];
  let clock=.726,ready=false,active=false,braking=false,recovery=0;
  const stride={feet,walk:0,run:0,speed:0,turn:0,wind:0,start:0,stops:0,
    phase:0,heave:0,sway:0,distance:0,contacts:[],air:0,velocity:0};
  function reset(){
    ready=active=braking=false;clock=.726;recovery=0;
    for(const k of ['walk','run','speed','turn','wind','start','stops','phase','heave','sway','distance','air','velocity'])stride[k]=0;
    stride.contacts.length=0;p.steps=null;
  }
  // X and Z hold the stationary centre of a flat boot. Y is a contact
  // sample, not a fixed animation height. Each foot follows its own slope.
  function surface(x,z){
    if(raised?.())return p.y;
    const y=env.height(x,z);
    return lim(y,p.y-.18,p.y+.18);
  }
  function neutral(f){
    const u=f.s*.088,v=f.s*.028,c=cos(p.yaw),s=sin(p.yaw);
    return [p.x+u*c-v*s,p.z+u*s+v*c];
  }
  function plant(f,X,Z,a){
    f.X=X;f.Z=Z;f.A=a;
    f.support=true;f.height=0;f.roll=0;f.progress=0;
  }
  function land(f,X,Z,a){
    plant(f,X,Z,a);
    if(stride.walk>.18){
      stride.contacts.push({x:X,z:Z,yaw:a,side:f.s,speed:stride.speed});
      if(stride.contacts.length>8)stride.contacts.shift();
    }
  }
  function initialize(){
    for(const f of feet){
      const [x,z]=neutral(f);
      plant(f,x,z,p.yaw+f.s*.078);f.lag=0;
    }
    ready=true;clock=.726;
  }
  function lift(f,X,Z,A,duration){
    f.startX=f.X;f.startZ=f.Z;f.startA=f.A;
    f.goalX=X;f.goalZ=Z;f.goalA=A;f.duration=duration;
    f.startTilt=f.roll;f.startHeight=f.height;
    f.elapsed=0;f.support=false;f.progress=0;f.towards=f.startA+angle(A-f.startA);
  }
  // Reserve space around the immovable boot. Anticipate most of the turn
  // in the air so the soles can pass each other without touching on pivots.
  function spaceFor(f,X,Z,A,height=0,force=false){
    const other=feet[f.s<0?1:0];
    if(!other.support&&!force)return [X,Z];
    const mid=angle(A-other.A);
    // Resolve lateral clearance in the pelvis frame even if the unloading
    // shoe still points across the direction of travel.
    const cs=cos(p.yaw),sn=sin(p.yaw);
    const x=X-other.X,z=Z-other.Z;
    const extra=.057*abs(sin(mid));
    const limit=(.128+extra)*(1-ease((height-.09)/.105));
    // Around a hairpin the support boot may already be on the far side
    // of the torso. Pass round it on an arc, never through the shin.
    const reach=hypot(x,z);
    if(reach>=limit+.095||limit<=0)return [X,Z];
    const fromX=f.prevX-other.X,fromZ=f.prevZ-other.Z;
    const radius=max(.001,hypot(fromX,fromZ));
    let u=x,v=z;
    if(reach<limit+.012&&fromX*x+fromZ*z<.49*reach*radius){
      u+=fromX*.114/radius;v+=fromZ*.114/radius;
    }
    const d=hypot(u,v);
    if(d<.002)return [other.X+cs*limit*f.s,other.Z+sn*limit*f.s];
    const len=max(limit,reach);
    return [other.X+u*len/d,other.Z+v*len/d];
  }
  function swing(f,a,run,move,stop){
    const k=ease(a);
    // The heel comes up before the knee swings past the stance leg.
    // Keep the ankle flexed as the toe passes over the snow.
    const bell=sin(PI*a);
    const lift=stop?.043:mix(.06,.185,run);
    const reach=hypot(f.startX-f.goalX,f.startZ-f.goalZ);
    const height=lift*lim(reach/.59,.21,1);
    const arc=bell*bell*(1.24-.90*a);
    f.height=height*arc+f.startHeight*(1-k);
    const width=(.024+.014*run)*bell*f.s;
    f.X=mix(f.startX,f.goalX,k)+width*cos(p.yaw);
    f.Z=mix(f.startZ,f.goalZ,k)+width*sin(p.yaw);
    // Keep the chosen arc continuous when the target crosses +/- pi.
    f.towards+=angle(f.goalA-f.towards);
    f.A=mix(f.startA,f.towards,k);
    if(!stop){
      const c=cos(p.yaw),s=sin(p.yaw),dx=f.X-p.x,dz=f.Z-p.z;
      let x=dx*c+dz*s,z=dz*c-dx*s;
      // As the body turns the unloaded leg follows the hip. This caps
      // reach in late swing if the runner changes course in midair.
      const room=.485+.68*f.height+.078*run;
      const grow=ease(a*3.9);
      const inside=-.027-.542*(1-grow);
      x=f.s*lim(x*f.s,inside,.314);
      z=mix(z,lim(z,-room,room),ease(6*a));
      f.X=p.x+x*c-z*s;f.Z=p.z+z*c+x*s;
    }
    const speed=hypot(f.X-f.prevX,f.Z-f.prevZ);
    const travel=frameDt*(6.64+5.04*run);
    if(speed>travel){
      f.X=mix(f.prevX,f.X,travel/speed);
      f.Z=mix(f.prevZ,f.Z,travel/speed);
    }
    [f.X,f.Z]=spaceFor(f,f.X,f.Z,f.A,f.height);
    const curl=(.43+.50*run)*sin(PI*lim(a*1.52)) + .14*run*bell;
    const heel=-(.18-.086*run)*ease((a-.57)*3.6);
    f.roll=stop?f.startTilt*(1-k):mix(f.startTilt,(curl+heel)*move,ease(a*5.8));
    f.progress=a;
  }
  function stance(f,a,move,run){
    // Negative pitch on heel strike, flat sole through midstance,
    // positive pitch as the body rolls forward over the toe.
    const heel=-(.18-.086*run)*(1-ease(a/.186));
    const toe=(.47+.21*run)*ease((a-.694)/.306);
    f.roll=(heel+toe)*move;
    f.height=0;f.progress=a;
  }
  function settle(dt){
    let free=feet.find(f=>!f.support);
    if(!braking){
      braking=true;
      for(const f of feet){
        const [X,Z]=neutral(f);
        if(!f.support)lift(f,X,Z,p.yaw+f.s*.078,.132+min(.085,hypot(f.X-X,f.Z-Z)*.22));
      }
    }
    // Finish the airborne step, then gather the other foot. Never translate
    // both boots toward a standing pose at the same instant.
    if(!free){
      let cost=.037;
      for(const f of feet){
        const [X,Z]=neutral(f);
        const d=hypot(f.X-X,f.Z-Z)+.063*abs(angle(f.A-p.yaw));
        if(d>cost){cost=d;free=f;}
      }
      if(free){
        const [X,Z]=neutral(free);
        lift(free,X,Z,p.yaw+free.s*.078,.117+min(.118,cost*.257));
      }
    }
    for(const f of feet){
      if(f.support){f.roll*=exp(-22*dt);continue;}
      const [X,Z]=neutral(f);
      f.goalX=X;f.goalZ=Z;f.goalA=p.yaw+f.s*.078;
      f.elapsed+=dt;
      const a=min(1,f.elapsed/f.duration);
      swing(f,a,0,0,true);
      if(a>=1)plant(f,X,Z,f.goalA);
    }
    if(!free){
      active=braking=false;stride.stops=0;
      for(const f of feet)f.roll=0;
    }
  }
  let frameDt=0;
  function tick(dt,dx,dz,turn,vertical,input){
    const vel=hypot(dx,dz)/dt,smooth=(value,goal,rate)=>mix(value,goal,1-exp(-dt*rate));
    if(!ready&&p.grounded&&!p.flying)initialize();
    frameDt=dt;
    for(const f of feet){f.prevX=f.X;f.prevZ=f.Z;}
    const rotating=abs(turn)/dt;
    const walk=lim(vel/1.56);
    const run=ease((vel-1.93)/2.08);
    stride.speed=smooth(stride.speed,vel,15);
    stride.walk=smooth(stride.walk,walk,vel>.32?13:8.6);
    stride.run=smooth(stride.run,run,10.5);
    stride.turn=smooth(stride.turn,lim(turn/dt,-6.3,6.3),10.1);
    stride.wind=smooth(stride.wind,walk*(.41+.47*run),5.6);
    stride.air=smooth(stride.air,p.grounded?0:1,p.grounded?23:15);
    stride.velocity=smooth(stride.velocity,vertical,13);
    stride.distance+=hypot(dx,dz);
    p.steps=stride;
    if(!p.grounded||p.flying){
      active=braking=ready=false;
      // Keep the takeoff pose in the body frame until the jump animation
      // has replaced it. No sole has a ground contact while in the air.
      for(const f of feet)f.support=false;
      stride.contacts.length=0;
      stride.heave=smooth(stride.heave,0,11);
      stride.sway=smooth(stride.sway,0,11);
      return;
    }
    const moving=(vel>.072||rotating>.266)&&input;
    const space=.264+.477*walk+.591*run+.065*lim(vel-4.18);
    const fwd=vel>.064?atan2(dx,-dz):p.yaw;
    const motion=p.yaw+lim(angle(fwd-p.yaw),-.47,.47);
    const pivot=ease((rotating-.95)/5.18);
    let rate=max(min(2.09,vel/(2*space)),min(2.09,rotating*.291));
    const duty=.585-.242*run-.075*pivot*(1-run);
    if(moving){
      if(!active||braking){
        // Resume from whichever boot was still in the air, preserving its
        // height, pitch and the last arm pose on a short key release.
        const rightFree=!feet[1].support&&(feet[0].support||feet[1].height>feet[0].height);
        clock=rightFree?.226:.726;
        recovery=braking?angle(stride.phase-(clock-.042)*tau):0;
        active=true;braking=false;
        for(const f of feet)f.support=true;
      }
      // Complete a short step sooner after a change in direction. The
      // projected travel left on a load-bearing foot has a finite limit.
      for(let i=0;i<2;i++){
        const f=feet[i],u=(clock+.5*i)%1;
        if(!f.support||u>=duty||!u||vel<.24)continue;
        const z=(f.Z-p.z)*cos(p.yaw)-(f.X-p.x)*sin(p.yaw);
        const left=max(.026,.494+.082*run-z);
        rate=max(rate,min(2.45,vel*(duty-u)/left));
      }
      clock+=dt*rate;
      for(let i=0;i<2;i++){
        const f=feet[i],u=(clock+.5*i)%1;
        const yaw=p.yaw+lim(stride.turn*.051,-.29,.29);
        const spread=.088-.023*walk-.008*run+.026*pivot;
        const w=f.s*spread;
        const reach=space*duty*lim(vel/.69)*(.95-.106*run)*(1-.57*pivot);
        const lead=lim(turn*.75,-.086,.086);
        // Predict the next contact. Its location can adapt while the foot
        // is aloft but is immutable once it bears weight.
        const psi=motion+lead;
        const offset=reach*(1.-.46*lim(abs(angle(motion-p.yaw))*2));
        const ahead=max(0,1.-u)*min(2*space*lim(vel/.74),vel/max(.01,rate))*(1-.49*pivot);
        const X=p.x+w*cos(yaw)+offset*sin(yaw)+ahead*sin(psi);
        const Z=p.z+w*sin(yaw)-offset*cos(yaw)-ahead*cos(psi);
        const A=yaw+f.s*(.064-.024*run);
        const wrapped=u<dt*rate+1e-10;
        if(!wrapped&&(!f.support||u>=duty)){
          if(f.support){
            lift(f,X,Z,A,0);
            f.began=max(u-dt*rate*.62,min(u,duty));
          }
          const a=lim((u-f.began)/(1.-f.began));
          const steer=mix(1,1-.63*ease((a-.52)/.47),pivot);
          const dist=hypot(f.goalX-X,f.goalZ-Z);
          const blend=min(steer,(2.44+1.91*vel)*dt/max(.00001,dist));
          f.goalX=mix(f.goalX,X,blend);f.goalZ=mix(f.goalZ,Z,blend);
          f.goalA+=angle(A-f.goalA)*steer;
          swing(f,a,run,lim(vel/.8),false);
        }else{
          if(!f.support){
            const anchoredX=p.x+w*cos(yaw)+offset*sin(yaw)-sin(psi)*(2*space*u);
            const anchoredZ=p.z+w*sin(yaw)-offset*cos(yaw)+cos(psi)*(2*space*u);
            // Commit the last centimetres of a step. A direction key
            // pressed on the heel-strike frame must not teleport the shoe.
            const dist=hypot(anchoredX-f.X,anchoredZ-f.Z);
            const blend=min(1,(3.2+1.35*vel)*dt/max(.00001,dist));
            const endX=mix(f.X,anchoredX,blend),endZ=mix(f.Z,anchoredZ,blend);
            const endA=f.A+lim(angle(A-f.A),-dt*14,dt*14);
            const [X,Z]=spaceFor(f,endX,endZ,endA,0,feet[1-i].height<.035);
            land(f,X,Z,endA);
          }
          stance(f,u/duty,walk,run);
        }
      }
    }else if(active||braking||vel>.01){
      settle(dt);
    }
    const k=p.yaw,s=sin(k),c=cos(k);
    for(const f of feet){
      const x=f.X-p.x,z=f.Z-p.z;
      f.x=x*c+z*s;f.z=z*c-x*s;f.yaw=angle(f.A-k);
      f.y=surface(f.X,f.Z)-p.y;
      // Angle the sole along the terrain without changing the ankle length.
      const a=sin(f.A),b=cos(f.A);
      const grade=atan2(surface(f.X-a*.081,f.Z+b*.081)-surface(f.X+a*.129,f.Z-b*.129),.21);
      f.lag=smooth(f.lag,lim(grade,-.35,.35),24);
      f.tilt=f.roll+f.lag*(1.-lim(f.height/.11));
      f.y+=f.height;
    }
    // Body mass transfers toward the supporting foot. A walk rises past
    // midstance, a run sinks on contact and rises during the flight phase.
    recovery*=exp(-dt*7.8);
    const phi=(clock-.042)*tau+recovery;
    const amp=stride.walk*(1.-stride.air);
    const up=mix(-.036-.024*cos(2*phi),-.052-.047*cos(2*phi-1.26),stride.run)*amp;
    const sway=-.033*cos(phi-1.24)*amp*(1.-.63*stride.run);
    stride.heave=smooth(stride.heave,up,34);stride.sway=smooth(stride.sway,sway,32);
    stride.phase=phi;
    if(active)p.phase=phi;
  }
  return {tick,reset,state:stride};
};

