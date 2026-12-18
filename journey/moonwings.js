// Moonwings live beside the road and rise in pairs as a traveller passes.
// Two scouts drift with the traveller, even beyond the marked trails.
window.createMoonWings=function(env){
  'use strict';
  const {PI,sin,cos,min,max,hypot,atan2,exp}=Math, tau=PI*2;
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const smooth=u=>{u=min(1,max(0,u));return u*u*(3-2*u);};
  const lilies=[
    // The base is almost white. The rim picks up the colder sky colour.
    [[244,255,221],[20,184,236],[65,64,226],[222,253,255],'#49faff'],
    [[255,250,211],[202,95,245],[96,59,215],[255,225,255],'#f092ff'],
    [[255,251,193],[255,151,56],[222,64,89],[255,241,177],'#ffbf53']
  ];
  for(const q of lilies)q.push('!'+q[4].slice(1));
  const gold=[255,200,60],white=[255,255,217];
  const perches=[
    [-2.4,41],[1.64,32],[-3.3,24.5],[1.1,15],[-1.5,6],
    [1.81,-4],[-1.26,-16],[1.84,-29],[-1.2,-40],[1.5,-51],
    [-2.1,-61],[1.6,-69],[-1.4,-77],[2.5,50],[-2.7,56],[4,64],
    [-12,48],[14,63],[8,-15],[-12,-25],[22,-64],[-23,-66],
    [-81,30],[73,3],[61,75],[-81,-68],[84,-90]
  ];
  const brood=[];
  function add(x,z,k,scout=0){
    const i=brood.length,seed=i*2.39996;
    brood.push({x,z,y:env.height(x,z)+1.08,seed,scout,wing:lilies[k],rise:0,angle:0,
      size:scout ? .244 : i%2 ? .161 : .204,trail:[],linger:0});
  }
  add(0,0,0,1);add(0,0,1,-1);
  for(const [i,[x,z]] of perches.entries()){
    add(x,z,i%3);add(x+.75*sin(i*2.2),z+.73,(i+2)%3);
  }
  let player;
  function tick(p,dt,t){
    player=p;
    for(const b of brood){
      const {x,z,y,scout,seed}=b;
      if(!scout&&hypot(p.x-x,p.z-z)>35){b.fx=null;b.trail.length=0;continue;}
      const time=calm?0:t,phase=time*(.73+.16*sin(seed))+seed;
      let X,Y,Z;
      if(scout){
        // Orbit in the plane of the world, so the camera can pass both ways.
        const a=.49*time+.53*sin(time*.61)+scout*.25;
        const radius=scout*(1.74+.28*sin(phase*1.23));
        X=p.x+radius*cos(a);
        Z=p.z+radius*sin(a)-.26;
        Y=p.y+1.69+.41*sin(phase*1.81+.43)+.13*cos(time*3.22+seed);
      }else{
        const near=smooth((5.5-hypot(p.x-x,p.z-z,p.y+1-y))/4.6);
        b.rise+=(near-b.rise)*(1-exp(-dt*2.5));
        const lift=calm?0:b.rise;
        X=x+(.82+.46*lift)*cos(phase)+.26*sin(phase*2.43);
        Z=z+.68*sin(phase*1.39)-1.44*lift;
        Y=y+.38*sin(phase*1.57)+.14*sin(phase*3.86)+lift*(1.12+.28*cos(seed));
      }
      const reset=b.fx==null||hypot(X-b.fx,Y-b.fy,Z-b.fz)>6;
      if(reset){
        b.fx=X;b.fy=Y;b.fz=Z;b.trail.length=0;b.angle=.52*sin(seed);
      }
      const dx=X-b.fx,dy=Y-b.fy,dz=Z-b.fz;
      const k=1-exp(-dt*(scout?6.2:7.4));
      b.fx+=dx*k;b.fy+=dy*k;b.fz+=dz*k;
      if(!calm&&dx*dx+dz*dz>.002){
        const yaw=atan2(dx,-dz)-b.angle;
        b.angle+=atan2(sin(yaw),cos(yaw))*(1-exp(-dt*2.73));
      }
      if(calm)continue;
      b.linger+=dt;
      if(b.linger>.087){
        b.linger%=.087;
        b.trail.unshift([b.fx,b.fy,b.fz,t]);
        if(b.trail.length>7)b.trail.pop();
      }
    }
  }
  // Curved forewing, scalloped hindwing and a tapered swallowtail.
  // One loop for each lobe, with the narrow inner loop forming its silver edge.
  const lobes=[
    [[.38,.27],[.042,-.03],[.18,.3],[.46,.59],[.76,.74],[1.03,.82],[.98,.57],[.88,.27],[.68,.12],[.33,.036]],
    [[.37,-.21],[.052,-.058],[.37,.004],[.68,.041],[.73,-.16],[.58,-.32],[.54,-.68],[.48,-.72],[.4,-.47],[.25,-.41],[.14,-.26]]
  ];
  function moth(g,b,t,scale,rich){
    const seed=b.seed,q=b.wing,time=calm?0:t;
    const flap=time*(10.27+.98*cos(seed))+seed;
    const body=g.local(b.fx,b.fy,b.fz,b.angle,scale);
    const pitch=.91+.15*sin(time*2.09+seed),ct=cos(pitch),st=sin(pitch);
    const roll=.17*sin(time*3.05+seed);
    const curve=(x,y,d)=>body.p(x,st*y+ct*d,-ct*y+st*d);
    const put=(a,c,d,e,f,h)=>g.sink.add(a,c,d,e,f,h,13);
    const head=curve(0,.31,0),tail=curve(0,-.43,0);
    let prev=curve(.084,0,0);
    for(let j=1;j<=5;j++){
      const next=curve(.084*cos(j*tau/5),0,.084*sin(j*tau/5));
      put(prev,next,head,gold,gold,white);put(next,prev,tail,white,gold,gold);prev=next;
    }
    for(const s of [-1,1]){
      function wing(x,y){
        // Tips trail the shoulder and flex along their leading edge.
        const angle=.32+.63*sin(flap-.59*x+.28*y)+roll*s;
        return curve(s*x*cos(angle),y,x*sin(angle)+.052*(1-y*y));
      }
      for(const lobe of lobes){
        const [cx,cy]=lobe[0],center=wing(cx,cy);
        let outer,inner;
        for(let i=1;i<=lobe.length;i++){
          const [x,y]=lobe[i===lobe.length?1:i];
          const tip=wing(x,y);
          const rim=rich?wing(cx+.884*(x-cx),cy+.884*(y-cy)):tip;
          if(outer){
            put(center,inner,rim,q[0],q[1],i%3?q[2]:q[1]);
            if(rich){
              put(outer,inner,rim,q[3],q[1],q[2]);
              put(outer,rim,tip,q[3],q[2],q[3]);
            }
          }
          outer=tip;inner=rim;
        }
      }
      if(rich){
        const kink=curve(s*.15,.49,.105);
        const dot=curve(s*.275,.57,.13);
        put(head,kink,curve(s*.11,.47,.118),gold,white,white);
        put(kink,dot,curve(s*.11,.47,.118),white,q[3],white);
        const gem=wing(.681,.41);
        body.glow(s*.55,.47,-.15,q[4],.96);
        const cap=[gem[0],gem[1]+scale*.133,gem[2]];
        const low=[gem[0],gem[1]-scale*.119,gem[2]];
        const bar=body.p(s*.066,0,0);
        const side=u=>[gem[0]+(bar[0]-b.fx)*u,gem[1],gem[2]+(bar[2]-b.fz)*u];
        put(cap,side(-1),low,white,q[3],white);put(cap,side(1),low,white,q[3],white);
      }
    }
    body.glow(0,0,0,'#f89b59',1.88);
    if(!rich)return;
    for(let i=0;i<b.trail.length;i++){
      const [x,y,z,stamp]=b.trail[i],u=(t-stamp)*1.58;
      if(u<.055||u>=1)continue;
      const d=scale*.057*(1-u);
      const X=x+.096*sin(stamp*27)*u,Y=y-.37*u*u,Z=z+.116*u*cos(stamp*11);
      g.ell(X,Y,Z,d,d*1.65,d,i%3?q[5]:'!fff5a7',3,2);
    }
  }
  function draw(g,cam,t){
    if(!player||cam.macro>.65)return;
    const sy=sin(cam.yaw),cy=cos(cam.yaw),sp=sin(cam.pitch),cp=cos(cam.pitch);
    const list=[];
    for(const b of brood){
      if(b.fx==null)continue;
      const x=b.fx-cam.x,y=b.fy-cam.y,z=b.fz-cam.z;
      const depth=(x*sy-z*cy)*cp+y*sp;
      if(depth<.87||depth>25)continue;
      const d=hypot(x,y,z);
      if(d>25||env.blocked(b.fx,b.fz,.044,b.fy))continue;
      const fade=smooth((.65-(cam.macro||0))/.23)*smooth((d-1)/1.45)*smooth((25-d)/6);
      if(fade<.012)continue;
      b.d=d;b.fade=fade;
      list.push(b);
    }
    list.sort((a,b)=>a.d-b.d);
    for(let i=0;i<min(11,list.length);i++){
      const b=list[i];
      moth(g,b,t,b.size*b.fade,i<6&&b.d<13);
    }
  }
  return {tick,draw};
};
