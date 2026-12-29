// Secondary motion lives on the traveller. Advancing it in a draw call
// would run it twice over reflective ice and at different speeds by LOD.
'use strict';
// In the browser the coat assets are loaded by index.html. Node's rig
// exporters and regression tests enter through this module directly.
if(typeof module==='object'&&module.exports&&typeof require==='function'){
  require('./wool-cache.js');
  require('./oat-cache.js');
  require('./wool-body.js');
  require('./wool-sleeve.js');
}
window.createTravelerMotion=function createTravelerMotion(p,{windScale=1}={}){
  // A sheltered test still has relative air from walking and running.
  let exposure=Number.isFinite(windScale)?Math.min(1,Math.max(0,windScale)):1;
  let targetExposure=exposure;
  function setWindScale(amount){
    if(Number.isFinite(amount))targetExposure=Math.min(1,Math.max(0,amount));
  }
  // Offline centreline deflections, in milliradians, from six Blender
  // Cloth caches. See studio/physics. These residuals are measured about
  // the travelling equilibrium, not a replacement for wind or contact.
  const clothKeys={"fps":30,"scale":0.001,"jump":{"hair":[0,-1,-9,-43,-78,-105,-123,-134,-140,-144,-147,-148,-147,-143,-136,-125,-109,-82,-43,6,60,110,142,155,160,158,151,133,105,78,52,26,3,-16,-33,-47,-55,-57,-54,-49,-42,-32,-21,-12,-3,5,16,25,31,33,31,27,23,19,18,19,19,17,14,10,6,2,0,0,0,0,0,0,0,0],"scarf":[0,5,12,-13,-52,-89,-117,-134,-144,-149,-152,-152,-150,-146,-139,-130,-116,-96,-66,-25,25,81,125,147,156,157,151,136,111,88,69,49,33,17,-1,-13,-14,-4,11,23,32,36,35,28,19,13,14,20,26,34,43,47,46,44,43,44,43,38,33,26,17,9,3,1,0,0,0,0,0,0]},"stop":{"hair":[0,-5,-5,4,8,5,-6,-24,-40,-45,-35,-26,-18,-13,-8,-5,-3,-2,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"scarf":[0,-1,1,8,11,10,0,-22,-49,-75,-96,-112,-122,-129,-132,-133,-131,-126,-119,-109,-98,-85,-72,-60,-49,-39,-31,-24,-17,-11,-5,1,8,14,19,24,28,32,34,36,37,37,36,35,33,31,29,28,25,23,21,19,17,15,13,11,9,7,6,5,4,3,2,2,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},"flight":{"hair":[0,-2,-1,11,28,47,67,82,90,91,86,76,63,49,33,20,8,-5,-18,-31,-43,-53,-62,-69,-74,-78,-80,-80,-80,-78,-75,-72,-69,-65,-61,-57,-53,-48,-43,-38,-33,-29,-24,-20,-16,-12,-9,-6,-3,-1,1,3,4,5,5,5,5,5,4,4,3,2,2,1,1,0,0,0,0,0],"scarf":[0,4,25,51,69,85,97,107,112,113,109,101,90,77,61,45,30,15,0,-14,-25,-33,-39,-42,-43,-42,-40,-37,-33,-29,-25,-21,-16,-12,-7,-3,2,6,10,14,18,21,23,25,26,25,24,23,21,19,16,13,10,7,4,1,-1,-3,-4,-5,-5,-5,-5,-4,-3,-2,-2,-1,0,0]}};
  const impulses=[];
  let previousJump,previousFlight,previousSpeed,braking;
  function excite(name,gain){
    // Fade unfinished gestures on a reversal, instead of seeking a clip.
    for(const q of impulses)q.fading=true;
    impulses.push({clip:clothKeys[name],gain,index:0,fading:false});
  }
  function clothResponse(dt,speed){
    const jump=p.steps?.jump;
    const brake=pose.noDrive!==false&&p.grounded&&!p.flying&&previousSpeed>1.13&&speed<previousSpeed*Math.exp(-4.4*dt);
    if(p.flying&&!previousFlight)excite('flight',.58+.42*min(1,speed/4.52));
    else if(jump&&jump!==previousJump&&jump.land<0&&!jump.ledge)
      excite('jump',.62+.38*min(1,speed/4.52));
    else if(brake&&!braking&&!jump)excite('stop',min(1,previousSpeed/4.52));
    if(previousFlight&&!p.flying)for(const q of impulses)q.fading=true;
    previousJump=jump;previousFlight=p.flying;previousSpeed=speed;braking=brake;
    let hair=0,scarf=0;
    for(let k=impulses.length-1;k>=0;k--){
      const q=impulses[k],i=Math.floor(q.index),u=q.index-i;
      if(q.fading)q.gain*=Math.exp(-dt*10);
      if(q.gain<.002||i>=q.clip.hair.length-1){impulses.splice(k,1);continue;}
      const f=q.gain*clothKeys.scale;
      hair+=f*(q.clip.hair[i]*(1-u)+q.clip.hair[i+1]*u);
      scarf+=f*(q.clip.scarf[i]*(1-u)+q.clip.scarf[i+1]*u);
      q.index+=clothKeys.fps*dt;
    }
    pose.bakedHair=max(-.2,min(.2,hair));
    pose.bakedScarf=max(-.2,min(.2,scarf));
  }
  const hair=createSnowHairMotion(),scarf=window.createSnowScarfMotion?.();
  const {abs,min,max,ceil,sin,cos}=Math;
  let x,y,z,time,start,end,from,to,seed;
  let cloth,clothSpeed,turn,turnSpeed,shoulderSpeed,collarSpeed;
  const pose=p.motion=hair.pose;
  if(scarf)pose.scarf=scarf.pose;
  const woolBody=pose.woolBody=window.createWoolBody?.(p);
  const woolSleeves=pose.woolSleeves=window.createWoolSleeves?.(p);
  if(woolBody&&woolSleeves)Object.defineProperty(woolSleeves,'reference',{value:woolBody.sleeve});
  // Shared local wind for the scarf and the locks. The weather is in
  // metres per second in world space. The apparent wind is bounded in the
  // traveller's frame, +X to her left and +Z behind her.
  const air=pose.airflow={side:0,back:0,speed:0,gust:0,worldX:0,worldZ:0};
  let relativeX,relativeZ,sideRate,backRate,unfold,hingeRate,reversing;
  // Eddies move across neighbouring locks, with a slower, sheltered
  // current at the nape. A separate sequence keeps the weather at the
  // shoulder identical when the number of rendered hairs changes.
  const field=new Float64Array(25);
  const bands=Array.from({length:25},(_,index)=>({index}));
  let gustSeed;
  const noise=()=>((gustSeed=(Math.imul(gustSeed,1664525)+1013904223)>>>0)/4294967296);
  function advance(cell){
    const fine=cell.index>=17,side=cell.index<8;
    cell.a=cell.b;cell.from=cell.to;
    cell.b+=(fine?.61:side?.8:.94)+(fine?1.02:side?1.44:1.67)*noise();
    cell.to=(noise()-.5)*1.86;
  }
  function eddies(now,gain){
    // A slow frame can cross several gust boundaries. Consume the
    // random stream in time order, never in frame or render order.
    for(;;){
      let first;
      for(const cell of bands)if(now>cell.b&&(!first||cell.b<first.b))first=cell;
      if(!first)break;
      advance(first);
    }
    for(const cell of bands){
      const u=(now-cell.a)/(cell.b-cell.a);
      field[cell.index]=gain*(cell.from+(cell.to-cell.from)*u*u*u*(10+u*(6*u-15)));
    }
  }
  // Seed a private stream. There are no frame-count dependencies here and
  // watching the wind never changes the random choices made in the world.
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function next(){
    start=end+1.04+2.57*random();
    end=start+2.32+1.56*random();
    from=.68+.32*random();
    to=.23*(2*random()-1);
  }
  function breeze(dt,vx,vz){
    exposure+=(targetExposure-exposure)*(1-Math.exp(-dt*9));
    if(abs(exposure-targetExposure)<.0001)exposure=targetExposure;
    while(time>end)next();
    const u=max(0,min(1,(time-start)/(end-start)));
    // Rapid onset, lingering falloff. Both ends have zero tangent.
    const w=min(1,u/.38,(1-u)/.62);
    air.gust=exposure*from*w*w*(3-2*w);
    const angle=3.92+.24*sin(time*.52)+.094*sin(time*1.22)+to*air.gust;
    // An actual lull between gusts lets the free segments settle. Avoid
    // driving every idle frame with a permanent tailwind.
    const amplitude=exposure*(.062+.037*sin(time*.93)+.023*sin(time*1.83))+1.48*air.gust;
    air.worldX=cos(angle)*amplitude;
    air.worldZ=sin(angle)*amplitude;
    const k=1-Math.exp(-dt*14);
    relativeX+=(air.worldX-vx-relativeX)*k;
    relativeZ+=(air.worldZ-vz-relativeZ)*k;
    const c=cos(p.yaw),s=sin(p.yaw);
    const norm=1/Math.sqrt(3.6**2+relativeX**2+relativeZ**2);
    air.side=(c*relativeX+s*relativeZ)*norm;
    air.back=(c*relativeZ-s*relativeX)*norm;
    air.speed=Math.hypot(air.side,air.back);
  }
  function reset(){
    exposure=targetExposure;
    hair.reset();scarf?.reset();
    woolBody?.reset();woolSleeves?.reset();
    impulses.length=0;previousJump=null;previousSpeed=0;braking=false;previousFlight=p.flying;
    pose.deploy=unfold=p.flying?1:0;
    reversing=false;hingeRate=0;
    pose.launch=pose.outgoing=null;pose.returnPhase=0;pose.bakedScarf=pose.bakedHair=0;
    pose.crosswind=pose.tailwind=sideRate=backRate=0;
    relativeX=relativeZ=air.side=air.back=air.speed=air.gust=air.worldX=air.worldZ=0;
    x=p.x;y=p.y;z=p.z;
    seed=0xbe115eed;time=0;end=0;next();start=1.50;end=4.46;
    gustSeed=0xc1a17e5;
    for(const cell of bands){
      cell.b=-noise()*.6;cell.to=noise()*1.86-.93;advance(cell);
    }
    field.fill(0);pose.ambient=pose.gaitLag=pose.follow=pose.collar=pose.shoulder=pose.nape=0;
    pose.wind=pose.clothLift=pose.clothTurn=pose.compression=pose.elbow=0;
    cloth=clothSpeed=turn=turnSpeed=collarSpeed=shoulderSpeed=0;
  }
  function tick(dt){
    if(!(Number.isFinite(dt)&&dt>0))return pose;
    const dx=p.x-x,dy=p.y-y,dz=p.z-z;
    // Visiting the lake, respawning or restoring a save is not a gust.
    if(dt>.45||max(abs(dx),abs(dy),abs(dz))>.15+dt*32){reset();return pose}
    x=p.x;y=p.y;z=p.z;
    const steps=p.steps,head=p.acting;
    time+=dt;
    // Store the phase separately from the hinge angle so an interrupted
    // launch can reverse without teleporting the hands or either wing.
    const rate=p.flying?1/.48:-1/.40;
    if(unfold===0||unfold===1){hingeRate=rate;reversing=false;}
    if(hingeRate*rate<0)reversing=true;
    let travel=dt*rate;
    if(reversing){
      // Integrate an exponential reversal, including residual momentum.
      const loss=1-Math.exp(-dt*25);
      travel+=(hingeRate-rate)*loss/25;
      hingeRate+=loss*(rate-hingeRate);
    }
    unfold=max(0,min(1,unfold+travel));
    const deploy=pose.deploy=unfold*unfold*(3-2*unfold);
    // A second press before full span must release the original take-off
    // pose gradually. Keep this separate from the contact solver.
    const launch=pose.launch;
    pose.outgoing=null;
    if(launch&&unfold<1&&steps){
      if(!p.flying||pose.returnPhase>0)pose.returnPhase=min(1,pose.returnPhase+dt/.27);
      const r=pose.returnPhase,w=r*r*(3-2*r);
      if(w<1){
        const out=pose.outgoing={...launch};
        for(const k of ['walk','run','turn','wind','heave','sway','air','velocity'])
          out[k]+=w*(steps[k]-out[k]);
        out.land+=w*(p.land-out.land);
        out.phase+=w*Math.atan2(sin(steps.phase-out.phase),cos(steps.phase-out.phase));
        if(w&&launch.jump){
          const j=out.jump={...launch.jump};
          for(const k of ['load','swing','prepare','tuck','drive','brace'])j[k]*=1-w;
          if(j.keys){
            j.keys={...j.keys};
            for(const k of ['sit','lean','shift','hip','twist','blend'])j.keys[k]*=1-w;
          }
        }
        if(w)out.feet=launch.feet.map((foot,i)=>{
          const f={...foot};
          for(const k of ['x','y','z','tilt','yaw','soleLift'])
            if(Number.isFinite(steps.feet[i][k]))f[k]=(1-w)*(f[k]||0)+w*steps.feet[i][k];
          return f;
        });
      }
    }
    if(!pose.outgoing){pose.launch=null;pose.returnPhase=0;}
    clothResponse(dt,Math.hypot(dx,dz)/dt);
    breeze(dt,dx/dt,dz/dt);
    const angle=p.yaw+(head?.headYaw||0),onset=max(0,min(1,(time-1.2)*2));
    const wind=pose.wind=(air.worldX*cos(angle)+air.worldZ*sin(angle))*onset*onset*(3-2*onset);
    const blend=time<=.8500001?0:min(1,(time-.85)/1.32);
    pose.ambient=blend*blend*(3-2*blend);
    if(abs(dx)+abs(dy)+abs(dz)>dt*.03||abs(steps?.turn||0)>.1||!p.grounded)
      pose.follow=min(1,pose.follow+dt*12);
    pose.follow=max(pose.follow,pose.ambient);
    const turbulence=min(1,.11*exposure+1.18*air.gust+1.05*air.speed);
    eddies(time,turbulence*pose.ambient*(1-.39*(steps?.run||0)));
    // As the arms open in a jump the scarf knot rises beneath the
    // cheek. The short flyaway caught in its wake lifts with it.
    const collar=steps?.jump?.swing||0;
    // Compression and twisting together bring the near shoulder
    // towards the tucked lock just below the ear.
    const shoulder=(steps?.jump?.load||0)*min(1,.215*abs(steps?.turn||0));
    // The fitted coat stays upright when the head tilts. Keep the
    // tucked inner fall clear of its back even during a held pose.
    const bend=(head?.headRoll||0)**2+(head?.headPitch||0)**2;
    pose.nape=bend/(bend+.0015);
    const walk=(steps?.walk||0)*(1-(steps?.air||0));
    // Project the returning arm and the crouch into the same local
    // frame as the guides. A raised elbow only affects the nearby ends.
    const load=min(1,max(0,steps?.jump?.load||0));
    // The coat pushes against a falling lock quickly, then releases it
    // over the next few frames as the knees straighten.
    const press=load*(2-load)*(steps?.jump?.land<0?.58:1);
    pose.compression+=(press-pose.compression)*(1-Math.exp(-dt*(press>pose.compression?50:21)));
    const arm=.5-.5*cos((steps?.phase||0)-.126);
    pose.elbow=arm*walk*(steps?.run||0);
    const stride=.72*walk*cos((steps?.phase||0)-.87)+.0345*(steps?.turn||0);
    pose.gaitLag+=(.41*stride-pose.gaitLag)*(1-Math.exp(-dt*12));
    hair.tick(dt,{vx:dx/dt,vy:dy/dt,vz:dz/dt,yaw:p.yaw,
      grounded:p.grounded,flying:p.flying,deploy,walk:steps?.walk??p.move,run:steps?.run,
      turn:steps?.turn,land:p.land,headYaw:head?.headYaw,headPitch:head?.headPitch,
      headRoll:head?.headRoll,flow:deploy?.821*deploy+(steps?.wind||0)*(1-deploy):steps?.wind,wind,air:field});
    // The wide muffler has a slower response and higher drag than a wisp.
    // It follows the same air and impulse at the shoulder, not the hair tip.
    const root=pose.layers[1];
    const lift=1.06*root[4]+.046*wind;
    const yaw=.50*root[7]-.40*root[5]+.018*wind;
    const n=ceil(dt*180-1e-9)||1,h=dt/n;
    for(let i=0;i<n;i++){
      // The whole lock takes longer to align with a new direction than
      // the air itself. Keep the sharp impulses on individual joints.
      sideRate+=h*(64*(air.side-pose.crosswind)-15*sideRate);
      backRate+=h*(81*(air.back-pose.tailwind)-18*backRate);
      pose.crosswind+=h*sideRate;
      pose.tailwind+=h*backRate;
      clothSpeed+=h*(169*(lift-cloth)-14*clothSpeed);
      cloth+=h*clothSpeed;
      turnSpeed+=h*(121*(yaw-turn)-13*turnSpeed);
      turn+=h*turnSpeed;
      // Carry the local separation over the arm reversal. A direct
      // transfer of key poses here would give the root a visible jerk.
      collarSpeed+=h*(1024*(collar-pose.collar)-64*collarSpeed);
      pose.collar+=h*collarSpeed;
      shoulderSpeed+=h*(900*(shoulder-pose.shoulder)-60*shoulderSpeed);
      pose.shoulder+=h*shoulderSpeed;
    }
    pose.clothLift=.205*sin(max(-1.5,min(1.5,cloth/.205)));
    pose.clothTurn=.155*sin(max(-1.5,min(1.5,turn/.155)));
    scarf?.tick(dt,{airflow:air,vx:dx/dt,vz:dz/dt,yaw:p.yaw,
      lift:pose.clothLift,turn:pose.clothTurn,grounded:p.grounded,
      flying:p.flying,deploy,bakedScarf:pose.bakedScarf,walk:p.move,run:p.steps?.run,vy:Number.isFinite(p.vy)?p.vy:dy/dt});
    woolBody?.tick(dt);
    woolSleeves?.tick(dt);
    return pose;
  }
  reset();
  return {pose,tick,reset,setWindScale};
};
