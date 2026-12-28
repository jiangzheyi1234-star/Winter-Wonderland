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
    phase:0,heave:0,sway:0,distance:0,contacts:[],air:0,velocity:0,jump:null};
  function reset(){
    ready=active=braking=false;clock=.726;recovery=0;
    for(const k of ['walk','run','speed','turn','wind','start','stops','phase','heave','sway','distance','air','velocity'])stride[k]=0;
    stride.contacts.length=0;stride.jump=null;p.steps=null;
  }
  // X and Z hold the stationary centre of a flat boot. Y is a contact
  // sample, not a fixed animation height. Each foot follows its own slope.
  function surface(x,z){
    if(raised?.())return p.y;
    const y=env.height(x,z);
    // On a raised solid the ground sample belongs to the storey below.
    if(p.grounded&&p.y-y>.18&&p.y-env.height(p.x,p.z)>.18)return p.y;
    return lim(y,p.y-.18,p.y+.18);
  }
  // A rolling sole rests on its rim, not necessarily its centre. Project
  // the heel and forefoot ellipses on the local plane in shoe space.
  // Preserve the contact sample f.y and the existing flat-ground roll.
  function gradeAt(f,a,b){
    return lim((surface(f.X-a*.081,f.Z+b*.081)-surface(f.X+a*.129,f.Z-b*.129))/.21,-.365,.365);
  }
  function rim(f,a,b,grade){
    const bank=lim((surface(f.X+b*.052,f.Z+a*.052)-surface(f.X-b*.052,f.Z-a*.052))/.104,-.365,.365);
    if(!grade&&!bank)return 0;
    const t=f.tilt,c=cos(t),s=sin(t),z=t>.091?-.182:t<-.015?.062:-.153;
    const low=(u,v,w)=>min(.002*u+.038*v-hypot(.031*w,.024*v),
      .009*u-.084*v-hypot(.046*w,.101*v),.024*u-.056*v-hypot(.052*w,.126*v));
    return low(c,s,0)-low(c+grade*s,s-grade*c,bank)+grade*(z*(1-c)+.008*s);
  }
  // Keep a little more passing room when braking. The left sole opens
  // out under the loaded hip. The other foot rests slightly ahead.
  const restYaw=f=>p.yaw+(f.s>0?.168:-.114);
  function neutral(f,start=false){
    // Unload the forward knee. Keep the stance foot beneath the high
    // side of the pelvis, with a wider base when recovering from a run.
    const u=start?(f.s>0?.087:-.053):f.s*.088;
    const v=start?(f.s>0?.043:-.075):.028*f.s,c=cos(p.yaw),s=sin(p.yaw);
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
      const [x,z]=neutral(f,true);
      plant(f,x,z,restYaw(f));f.lag=f.soleLift=0;
    }
    ready=true;clock=.726;
  }
  function lift(f,X,Z,A,duration,strike=0){
    f.strike=strike;f.detour=false;
    f.startX=f.X;f.startZ=f.Z;f.startA=f.A;
    f.goalX=X;f.goalZ=Z;f.goalA=A;f.duration=duration;
    f.startTilt=f.roll;f.startHeight=f.height;
    f.elapsed=0;f.support=false;f.progress=0;f.towards=f.startA+angle(A-f.startA);
  }
  // Reserve space around the immovable boot. Anticipate most of the turn
  // in the air so the soles can pass each other without touching on pivots.
  function spaceFor(f,X,Z,A,height=0,force=false){
    const other=feet[f.s<0?1:0];
    // On a short pivot both soles can be airborne by a few millimetres
    // at the exchange. Continue to steer the incoming heel past the toe.
    if(!other.support&&!force){
      // At toe-off the raised heel can still reach the incoming sole.
      const clear=.035+.109*max(0,sin(other.roll));
      if(!(f.progress>.6&&other.progress<.2&&height<clear&&other.height<.035))return [X,Z];
    }
    const x=X-other.X,z=Z-other.Z;
    if(x*x+z*z>.16)return [X,Z];
    // When gathering crossed legs the shins lean towards each other.
    const cuff=braking?.046*ease((-f.s*(x*cos(p.yaw)+z*sin(p.yaw))-.016)/.088):0;
    // Each footprint is a capsule along its own facing direction. The
    // rising boot's instep swings forward towards the load-bearing shin.
    const toe=.135+.047*ease((height-.05)/.072);
    const a=sin(A),b=-cos(A),c=sin(other.A),d=-cos(other.A);
    const P=f.prevX-other.X,Q=f.prevZ-other.Z;
    // Prefer a separating axis near the previous contact normal so the
    // free foot slides around the obstacle instead of swapping sides.
    const u=mix(x,P,.66),v=mix(z,Q,.66);
    let best=-Infinity,dx=0,dz=0,offset=0;
    function axis(i,j){
      const l=hypot(i,j);
      if(l<.0001)return;
      i/=l;j/=l;
      const r=i*a+j*b,s=i*c+j*d;
      const limit=.124+cuff+max(.015*r,-toe*r)+max(-.015*s,.135*s);
      const score=i*u+j*v-limit;
      if(score>best){best=score;dx=i;dz=j;offset=limit;}
    }
    axis(-b,a);axis(b,-a);axis(-d,c);axis(d,-c);
    for(const i of [-.015,.135])for(const j of [-.015,.135]){
      axis(u+a*i-c*j,v+b*i-d*j);
    }
    if(x*dx+z*dz>=offset)return [X,Z];
    // Spend only the remaining travel along the tangent.
    const len=hypot(x-P,z-Q);
    const side=(x-P)*dz-(z-Q)*dx;
    const h=offset-dx*P-dz*Q;
    const span=Math.sqrt(max(0,len*len-h*h));
    const tangent=lim(side,-span,span);
    return [f.prevX+h*dx+tangent*dz,f.prevZ+h*dz-tangent*dx];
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
    if(stop&&f.detour){
      // Uncross after a hard pivot by circling behind the planted heel.
      f.Z+=.34*bell*cos(p.yaw);f.X-=.34*bell*sin(p.yaw);
      f.height+=.048*arc;
    }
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
      // In a hairpin, aim around the planted boot before applying the
      // travel limit. Aiming through it can trap the swing behind the
      // stance leg until the new stride lands on the wrong side.
      if(abs(stride.turn)>5.4){
        const other=feet[f.s<0?1:0],ox=other.X-p.x,oz=other.Z-p.z;
        const px=f.prevX-other.X,pz=f.prevZ-other.Z;
        const behind=pz*c-px*s,side=f.s*(px*c+pz*s);
        const pass=ease((abs(stride.turn)-5.4)/.5)*ease(side/.07)*
          ease((behind+.02)/.08)*ease((.24-abs(behind))/.15)*ease((oz*c-ox*s-z)/.13);
        x+=f.s*pass*max(0,.18-(x-ox*c-oz*s)*f.s);
      }

      // Begin widening the incoming step before reaching the other toe.
      const next=feet[f.s<0?1:0];
      if(next.support){
        const ux=next.X-p.x,uz=next.Z-p.z;
        const forward=z-uz*c+ux*s,side=(x-ux*c-uz*s)*f.s;
        const pass=ease((.81-forward)/.49)*ease((forward+.30)/.24)*ease((a-.05)/.36)*ease(abs(stride.turn)/1.5);
        x+=f.s*pass*max(0,.158-side);
      }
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
    [f.X,f.Z]=spaceFor(f,f.X,f.Z,f.A,f.height,stop||abs(recovery)>.003);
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
        if(free&&stride.run>.23){
          // The body still travels about 29 cm after a sprint. Let the
          // trailing toe peel off and the forward heel take weight first.
          const back=(f.Z-p.z)*cos(p.yaw)-(f.X-p.x)*sin(p.yaw);
          if(!f.support&&back<-.26&&f.height<.009){
            lift(f,f.X,f.Z,f.A,lim((1-f.progress)*.392,.026,.082),f.progress);
          }else if(!f.support||back>.11){
            lift(f,X,Z,restYaw(f),lim(.128+.145*back,.114,.226));
          }
        }else if(!f.support)lift(f,X,Z,restYaw(f),.132+min(.085,hypot(f.X-X,f.Z-Z)*.22));
      }
    }
    // Gather any remaining offset one foot at a time.
    if(!free){
      let cost=.037;
      for(const f of feet){
        const [X,Z]=neutral(f);
        // Gather the foot that can actually approach neutral. On a pivot
        // the other shoe may be resting across its final target.
        const [u,v]=spaceFor(f,X,Z,restYaw(f));
        const d=hypot(f.X-X,f.Z-Z)+.063*abs(angle(f.A-p.yaw))-.8*hypot(X-u,Z-v);
        if(d>cost){cost=d;free=f;}
      }
      if(free){
        const [X,Z]=neutral(free);
        const other=feet[free.s<0?1:0];
        const cross=free.s*((free.X-other.X)*cos(p.yaw)+(free.Z-other.Z)*sin(p.yaw))<-.055&&
          abs((free.Z-other.Z)*cos(p.yaw)-(free.X-other.X)*sin(p.yaw))<.19;
        lift(free,X,Z,restYaw(free),cross?.243:.117+min(.118,cost*.257));
        free.detour=cross;
      }
    }
    for(const f of feet){
      if(f.support){f.roll*=exp(-22*dt);continue;}
      const [X,Z]=neutral(f);
      f.goalX=X;f.goalZ=Z;f.goalA=restYaw(f);
      f.elapsed+=dt;
      const a=min(1,f.elapsed/f.duration);
      if(f.strike){
        // Finish an imminent heel strike without lifting the boot again.
        f.height=f.startHeight*(1-ease(a));
        f.progress=mix(f.strike,1,a);
        if(a>=1){plant(f,f.X,f.Z,f.A);f.roll=f.startTilt;}
      }else{
        swing(f,a,0,0,true);
        // Keep the actual endpoint after avoidance on a tight pivot.
        if(a>=1)plant(f,f.X,f.Z,f.goalA);
      }
    }
    if(!free){
      active=braking=false;stride.stops=0;
      for(const f of feet)f.roll=0;
    }
  }
  function launch(j){
    // Keep the current support leg for the push. On a two-foot takeoff
    // follow the forward knee, including either phase of a running stride.
    const [left,right]=feet;
    j.lead=left.support!==right.support?(left.support?1:-1)
      :(right.z<left.z?1:-1);
    if(j.follow?.swing>.25)j.lead=j.follow.lead;
    for(const f of feet){
      f.takeoff={X:f.X,Z:f.Z,x:f.x??f.s*.088,z:f.z??f.s*.028,
        y:f.y??0,soleLift:f.soleLift||0,yaw:f.yaw??f.s*.078,tilt:f.tilt??0,planted:f.support};
    }
  }
  function landingOffset(f,j){
    return f.s*.028-(f.s===j.lead?1:-1)*(.14*stride.walk+.067*stride.run);
  }
  function inFlight(j){
    const t=j.age,c=cos(p.yaw),s=sin(p.yaw),walk=stride.walk,run=stride.run;
    const arc=ease((t-.173)/.269);
    for(const f of feet){
      const a=f.takeoff,lead=f.s===j.lead;
      // The push toe anchors in world space, then peels off the ground.
      // The free leg can fold slightly earlier and takes the first step.
      const k=j.keys;
      const release=lim((.491-a.z)/max(.01,stride.speed),0,k?j.take.push*.59:.035);
      const hold=a.planted&&!j.ledge?1-ease((t-release)/.055):0;
      const blend=k?ease((t-j.take.push*(lead?.31:.53))/(lead?.142:.154)):
        ease((t-(lead?.031:.06))/(lead?.171:.192));
      const toe=ease((t-.017)/.061)*(1-ease((t-.083)/.107));
      // The shin trails the knee on ascent, swings through the apex and
      // reaches for the next contact. Avoid holding a pose at the top.
      const knee=lead?-.044-.077*run-.126*arc:.15+.101*run+.077*arc;
      const reach=k?ease((j.catch-.44)/.56):j.catch;
      const z=mix(k?(lead?k.leadZ:k.trailZ):knee,landingOffset(f,j),reach);
      const y=k?(lead?k.leadY:k.trailY)*(1-ease((j.catch-.75)/.25)):
        (lead?.188+.07*run:.096+.029*run)*j.tuck;
      const pitch=mix(k?(lead?k.leadToe:k.trailToe):
        lead?.41-.38*arc-.084*run:.775+.139*run+.119*sin(PI*arc),
        (lead?-.18+.086*run:.24+.27*run)*walk,reach);
      const dx=a.X-p.x,dz=a.Z-p.z;
      const u=mix(a.x,dx*c+dz*s,hold),v=mix(a.z,dz*c-dx*s,hold);
      f.x=mix(u,f.s*(.088+.017*j.tuck),blend);
      f.z=mix(v,z,blend);
      f.y=mix(a.y-(p.y-j.origin)*hold,y,blend);
      f.tilt=k?mix(a.tilt,pitch,ease(t/.122)):mix(a.tilt+.38*toe,pitch,blend);
      f.yaw=mix(a.yaw,f.s*(.078+.063*j.tuck),blend);
      f.X=p.x+f.x*c-f.z*s;f.Z=p.z+f.z*c+f.x*s;
      f.A=p.yaw+f.yaw;f.height=max(0,f.y);f.roll=f.tilt;
      const d=surface(f.X,f.Z)-p.y-f.y;
      const a0=sin(f.A),b0=cos(f.A);
      f.soleLift=d>-.1&&!j.deck?max(0,d)+rim(f,a0,b0,gradeAt(f,a0,b0))*(1-ease(-d/.1)):0;
      f.support=false;
    }
  }
  function touchdown(j,vel,moving){
    // Seed the very same stance the boots reached in the air. The normal
    // gait solver can then roll off the trailing toe without a pose reset.
    const c=cos(p.yaw),s=sin(p.yaw),walk=stride.walk,run=stride.run;
    clock=j.lead<0?0:.5;
    active=moving;braking=false;ready=true;recovery=0;
    for(const f of feet){
      const lead=f.s===j.lead,u=f.s*.088;
      const v=landingOffset(f,j)+min(.091,vel*j.land);
      const x=p.x+u*c-v*s,z=p.z+v*c+u*s;
      (lead&&moving?land:plant)(f,x,z,p.yaw+f.s*.078);
      f.roll=(lead?-.18+.086*run:.24+.27*run)*walk;f.lag=0;
    }
  }
  let frameDt=0;
  function tick(dt,dx,dz,turn,vertical,input,jump=null){
    const vel=hypot(dx,dz)/dt,smooth=(value,goal,rate)=>mix(value,goal,1-exp(-dt*rate));
    const landed=jump&&jump.land>=0&&!ready;
    if(!ready&&!p.flying&&!landed&&(p.grounded||jump&&!stride.jump))initialize();
    if(jump&&jump!==stride.jump)launch(jump);
    stride.jump=jump;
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
    stride.air=jump&&jump.land>=0?1-ease(jump.land/.145):smooth(stride.air,p.grounded?0:1,p.grounded?23:15);
    stride.velocity=smooth(stride.velocity,vertical,13);
    stride.distance+=hypot(dx,dz);
    p.steps=stride;
    if(!p.grounded||p.flying){
      active=braking=ready=false;
      // Keep the takeoff pose in the body frame until the jump animation
      // has replaced it. No sole has a ground contact while in the air.
      if(jump)inFlight(jump);
      else for(const f of feet)f.support=false;
      stride.contacts.length=0;
      stride.heave=smooth(stride.heave,0,11);
      stride.sway=smooth(stride.sway,0,11);
      return;
    }
    const moving=(vel>.072||rotating>.266)&&input;
    if(landed)touchdown(jump,vel,moving);
    const space=.264+.477*walk+.591*run+.065*lim(vel-4.18);
    const fwd=vel>.064?atan2(dx,-dz):p.yaw;
    const motion=p.yaw+lim(angle(fwd-p.yaw),-.47,.47);
    const pivot=ease((rotating-.95)/5.18);
    let rate=max(min(2.09,vel/(2*space)),min(2.09,rotating*.291));
    const duty=.585-.242*run-.075*pivot*(1-run);
    // A quick re-press cannot plant an airborne boot in mid-stride.
    if(moving&&!(braking&&feet.every(f=>!f.support))){
      if(!active||braking){
        // Resume from whichever boot was still in the air, preserving its
        // height, pitch and the last arm pose on a short key release.
        const rightFree=!feet[1].support&&(feet[0].support||feet[1].height>feet[0].height);
        const start=braking&&stride.run>.23?.14:.226;
        clock=rightFree?start:.5+start;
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
        // Shorten a sustained pivot and open the inside foot as it lands.
        const shorten=mix(.57,.81,ease((abs(stride.turn)-.67)/.92));
        const reach=space*duty*lim(vel/.69)*(.95-.106*run)*(1-shorten*pivot);
        const lead=lim(turn*.75,-.086,.086);
        // Predict the next contact. Its location can adapt while the foot
        // is aloft but is immutable once it bears weight.
        const psi=motion+lead;
        const offset=reach*(1.-.46*lim(abs(angle(motion-p.yaw))*2));
        const ahead=max(0,1.-u)*min(2*space*lim(vel/.74),vel/max(.01,rate))*(1-.49*pivot);
        const X=p.x+w*cos(yaw)+offset*sin(yaw)+ahead*sin(psi);
        const Z=p.z+w*sin(yaw)-offset*cos(yaw)-ahead*cos(psi);
        const A=yaw+f.s*(.064-.024*run+.28*ease((-f.s*stride.turn-3.2)/2));
        const wrapped=u<dt*rate+1e-10;
        // Decelerating into a turn increases the duty fraction. Release
        // an already trailing toe before a longer stance pulls it taut.
        const pivotOff=rotating>1.8&&u>duty*.4&&
          (f.Z-p.z)*cos(p.yaw)-(f.X-p.x)*sin(p.yaw)+.60*vel*dt>mix(.5,.54,ease((vel-2)/1.2));
        if(!wrapped&&(!f.support||u>=duty||pivotOff)){
          if(f.support){
            // Preserve the unloaded heel's braking arc on a quick re-press.
            lift(f,X,Z,A,f.height>0?f.duration:0);
            f.began=max(u-dt*rate*.62,min(u,duty));
          }
          const a=lim((u-f.began)/(1.-f.began));
          const steer=mix(1,1-.63*ease((a-.52)/.47),pivot);
          const dist=hypot(f.goalX-X,f.goalZ-Z);
          // A reversal without a key release can leave the old sprint
          // target behind the turning hips. Catch up the target, leaving
          // the actual boot subject to the usual speed and spacing limits.
          const drift=abs(recovery)<.003&&dist>.24?ease((abs(stride.turn)-3)/1.6)*
            ease((dist-.24)/.32)*ease((abs(angle(fwd-p.yaw))-.44)/.24):0;
          const blend=min(steer,(2.44+1.91*vel+5*drift)*dt/max(.00001,dist));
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
      const grade=gradeAt(f,a,b);
      f.lag=smooth(f.lag,atan2(grade,1),24);
      f.tilt=f.roll+f.lag*(1.-lim(f.height/.11));
      f.soleLift=rim(f,a,b,grade)*(1-ease(f.height/.1));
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
