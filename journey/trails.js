// Powder and contact shadows use world-space vertices so that an orbiting
// camera, a low hill or a second pass down the same path keeps them in place.
window.createTrails=function(env){
  'use strict';
  const {abs,hypot,sin,cos,min,max,PI}=Math;
  const clamp=t=>min(1,max(0,t));
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const marks=[],dust=[];
  const shade=[44,49,112],snow=[157,186,229],path=[152,169,205];
  const tint=(x,z)=>env.snowTint?.(x,z)||(env.road(x,z)?path:snow);
  const bridge=(x,z)=>abs(x)<3.93&&z>-39.2&&z<3.2;
  const palace=(x,z)=>abs(x)<31&&z< -46&&z> -86;
  const office=(x,z)=>abs(x-20)<5.25&&abs(z-58)<5.72;
  let px,pz,stride=0,foot=-1,planted=false,serial=0;
  // The rime spreads along six dendrites, then the seeds at their tips
  // unfold into clusters of faceted petals. All points live in world space.
  const rime=[];
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  // Sample the traveler's actual path in metres. Each sample keeps its
  // direction and age even when the camera circles around the trail.
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const history=[],period=1/40;
  const mint=[123,254,244],lilac=[219,172,255],white=[255,251,222];
  let py,direction,flight,clock=0,emission=0,sample=0;
  function stream(p,dt){
    if(calm)return;
    const travel=hypot(p.x-px,p.z-pz,p.y-py);
    if(dt>0&&Number.isFinite(dt))clock+=dt;
    if(!p.flying||py===undefined||!(dt>0)||dt>.3||travel>dt*33+.13||flight!==p.flying){
      history.length=0;emission=0;
    }else{
      while(history.length&&clock-history[0].time>.76)history.shift();
      if(travel>dt*.63){
        const yaw=p.yaw-direction,delta=Math.atan2(sin(yaw),cos(yaw));
        const power=1;
        const n=Math.floor((emission+dt)/period+1e-8);
        for(let j=1;j<=n;j++){
          const offset=period*j-emission,f=offset/dt;
          history.push({x:px+(p.x-px)*f,y:py+(p.y-py)*f,z:pz+(p.z-pz)*f,
            angle:direction+f*delta,time:clock-dt+offset,power,id:sample++});
        }
        emission=max(0,emission+dt-n*period);
      }else emission=0;
    }
    py=p.y;direction=p.yaw;flight=p.flying;
  }
  // View-aligned cross section keeps the strands thin at glancing angles.
  // Colours are interpolated in the same depth-tested pass as the snow.
  function silk(g,cam){
    const yaw=cam?.yaw||0,tilt=cam?.pitch||0;
    const c=cos(yaw),s=sin(yaw),u=cos(tilt),v=sin(tilt);
    function visibility(x,y,z){
      if(!cam)return 1;
      return smooth((((x-cam.x)*s-(z-cam.z)*c)*u+(y-cam.y)*v-.45)/1.53);
    }
    function spark(a,r,col){
      if(r<.003)return;
      const pt=(x,y)=>[a[0]+r*(x*c-y*s*v),a[1]+y*r*u,a[2]+r*(x*s+y*c*v)];
      const m=pt(-.2,0),n=pt(.2,0),p=pt(0,-.14),q=pt(0,.14);
      for(const k of [-1,1]){
        g.sink.add(m,n,pt(0,1.35*k),white,white,col,13);
        g.sink.add(p,q,pt(k,0),white,white,col,13);
      }
    }
    function stroke(points){
      let l,r,last;
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[max(0,i-1)],d=points[min(points.length-1,i+1)];
        const dx=d[0]-b[0],dy=d[1]-b[1],dz=d[2]-b[2];
        const tx=dx*c+dz*s,ty=dy*u+(dz*c-dx*s)*v;
        const k=a[3]/max(.0001,hypot(tx,ty));
        const x=(-ty*c-tx*s*v)*k,y=tx*u*k,z=(-ty*s+tx*c*v)*k;
        const L=[a[0]+x,a[1]+y,a[2]+z],R=[a[0]-x,a[1]-y,a[2]-z],ink=a[4];
        if(i){
          g.sink.add(l,L,R,last,ink,ink,13);g.sink.add(l,R,r,last,ink,last,13);
        }
        l=L;r=R;last=ink;
      }
      points.length=0;
    }
    return {spark,stroke,visibility};
  }
  function wake(g,fx){
    for(const side of [-1,1]){
      const path=[],tint=side<0?mint:lilac;
      let stamp=0;
      for(const b of history){
        const age=clock-b.time,f=age/(.39+b.power*.36);
        if(f>=1)continue;
        if(b.time-stamp>period*1.65)fx.stroke(path);
        stamp=b.time;
        const turn=clock*3.1+f*5+side*.88;
        const reach=flight?1.806:.29;
        const width=side*(reach+f*(.47+.34*sin(turn))+.065*sin(f*8));
        const lift=flight?1.323+.233*sin(3.65*b.time-.58):.833;
        const back=flight?.575:.14;
        const c=cos(b.angle),s=sin(b.angle);
        const x=b.x+c*width-s*back,z=b.z+s*width+c*back;
        const y=b.y+lift+f*(.12+.28*cos(turn))-.28*f*f;
        const k=b.power*smooth((1-f)*1.86)*fx.visibility(x,y,z);
        if(k<.005){fx.stroke(path);continue;}
        const opacity=k*(.54+.46*smooth(age*18));
        path.push([x,y,z,.012*opacity+.0003,mix(tint,white,.46*(1-f))]);
        if(b.id%2===0){
          const pulse=.6+.4*sin(b.id*4.81+clock*8);
          const scatter=.05+.19*f;
          const star=[x+scatter*cos(b.id*3.97),y+scatter*sin(b.id*9.26)+age*.25,z];
          fx.spark(star,k*(.019+.037*pulse),tint);
          if(b.id%4===0)g.glow(x,y,z,side<0?'#73f4fa':'#dd9aff',.32*k);
        }
      }
      fx.stroke(path);
    }
  }
  // After the ice flowers open, three loose curls rise from alternate
  // stamens. Each head draws a short tapering filament behind it.
  function plume(g,r,fx){
    const {x,y,z,age:t}=r;
    for(let i=0;i<3;i++){
      const tip=(t-.71-.15*i)/2.8;
      if(tip<=0||tip>1.54)continue;
      const tint=i===1?lilac:mint,path=[];
      for(let j=0;j<=27;j++){
        const f=tip-j*.02;
        if(f<=0||f>=1)continue;
        const a=r.angle+i*2*PI/3+4.14*f+.47*sin(PI*2*f);
        const d=2.16+.47*sin(2*PI*f)-.77*f;
        const X=x+cos(a)*d,Z=z+sin(a)*d,Y=y+.42+f*(1.77+1.53*f)+.17*sin(7*f);
        const k=sin(PI*f)**.55*(1-j/28)*fx.visibility(X,Y,Z);
        if(k<.005){fx.stroke(path);continue;}
        path.push([X,Y,Z,.018*k+.0002,mix(tint,white,1-j/27)]);
        if(j%3===0){
          const phase=j*13.93+t*4;
          const star=[X+.129*sin(phase),Y+.22*cos(phase),Z+.09*cos(phase*1.8)];
          fx.spark(star,k*(j===0?.122:.061),tint);
          g.glow(X,Y,Z,i===1?'#d392ff':'#6defff',k*(j===0?.74:.39));
        }
      }
      fx.stroke(path);
    }
  }
  // The lake sends a ripple up through the trees. The six arcs are anchored
  // at the cast point so gliding away reveals the whole figure in reflection.
  function snowCrown(g,r,fx){
    const t=r.age;
    if(t<.18||t>4.72)return;
    for(let i=0;i<6;i++){
      const u=clamp((t-.18-.12*(i%3))/3.92);
      const size=smooth(u*5)*smooth((1-u)*3.1);
      if(size<.005)continue;
      const color=i%2?lilac:mint;
      const path=[];
      for(let k=0;k<=30;k++){
        const f=u-k*.009;
        if(f<0)break;
        const a=r.angle+PI*i/3+f*(2.36-.64*f);
        const radius=2.25+1.43*sin(PI*f)+f*.75;
        const x=r.x+radius*cos(a),z=r.z+radius*sin(a);
        const y=r.y+.22+f*4.58+.45*sin(2*PI*f);
        const tip=fx.visibility(x,y,z)*size;
        const w=(1-k/31)*tip;
        path.push([x,y,z,.021*w,mix(color,white,.75*w)]);
        if(k===0&&tip>.02){
          const flake=g.local(x,y,z,a+.53+t*.9,.29*tip);
          for(let j=0;j<6;j++){
            const ray=(len,offset)=>{
              const angle=j*PI/3+.56*t;
              return [len*cos(angle)-offset*sin(angle),len*sin(angle)+offset*cos(angle),0];
            };
            flake.quad(ray(.02,0),ray(.48,.062),ray(1,0),ray(.48,-.062),'!e8ffff');
            for(const side of [-1,1])flake.tri(ray(.46,0),ray(.65,0),ray(.82,.27*side),i%2?'!f2ceff':'!88faff');
          }
          flake.glow(0,0,0,i%2?'#e2aaff':'#6af9ff',3.85);
          fx.spark([x,y,z],.12*w,white);
        }
        if(k%3===2){
          const theta=7*f+k*.87;
          fx.spark([x+.18*cos(theta),y+.16*sin(theta),z],.047*w,color);
        }
      }
      if(path.length>1)fx.stroke(path);
    }
  }
  function bloom(p){
    if(rime.some(a=>a.big&&a.age<.46))return false;
    for(let i=rime.length-1;i>=0;i--)if(rime[i].big)rime.splice(i,1);
    const raised=p.grounded&&p.y>env.height(p.x,p.z)+.12;
    rime.push({x:p.x,z:p.z,y:p.y,high:!p.grounded,raised,angle:p.yaw+.29,big:true,age:0});
    return true;
  }
  function iceFlower(g,r){
    const {x,z,y,age:t,big,high,angle}=r;
    const fade=big?smooth((5.6-t)/1.45):smooth((2.55-t)/.92);
    const scale=big?2.16:.36;
    const length=scale*smooth(t*(big?1.5:4.5))*(.72+.28*fade);
    if(length<.02||fade<.016)return;
    const spark='!f0ffff',edge='!8ffaff',blue='!4bafff';
    // Split long strokes where the ground slopes. Never bridge a cliff
    // or draw huge triangles between an elevated step and the water.
    const floor=(X,Z)=>high?y-.1:r.raised?y+.048:env.height(X,Z)+.033;
    const gem=g.mat('ice');
    for(let i=0;i<6;i++){
      const a=angle+i*PI/3,u=cos(a),v=sin(a);
      const at=(s,k,h=0)=>{
        const X=x+s*u-v*k,Z=z+s*v+u*k;
        return [X,floor(X,Z)+h,Z];
      };
      function ray(s,d,u,v,w,ink){
        const dx=u-s,dz=v-d,h=hypot(dx,dz);
        if(h<.001)return;
        const k=scale*fade*w/h;
        const count=big?Math.ceil(h/.31):1;
        let l=at(s-dz*k,d+dx*k),r=at(s+dz*k,d-dx*k);
        for(let j=1;j<=count;j++){
          const p=j/count,f=k*(1-.76*p),X=s+p*dx,Z=d+p*dz;
          const a=at(X-dz*f,Z+dx*f),b=at(X+dz*f,Z-dx*f);
          if(abs(a[1]-l[1])<.35&&abs(b[1]-r[1])<.35)g.quad(l,a,b,r,ink);
          l=a;r=b;
        }
      }
      ray(.01,0,length,0,.012,spark);
      for(const sign of [-1,1]){
        ray(.28*length,0,.5*length,.218*length*sign,.009,edge);
        ray(.50*length,0,.75*length,.24*length*sign,.009,spark);
        ray(.69*length,0,.82*length,.115*length*sign,.007,edge);
        if(big){
          ray(.52*length,.021*sign,.93*length,.021*sign,.004,blue);
          ray(.08*length,0,.216*length,.127*length*sign,.009,blue);
        }
      }
      if(!big)continue;
      const lift=smooth((t-.38-.12*(i%2))*1.71)*fade;
      if(lift<.01)continue;
      const root=at(length,0);
      if(abs(root[1]-y)>.84)continue;
      const flower=gem.local(...root,a,lift);
      // Small pentagonal prisms, cut to a long point at each end.
      for(let k=0;k<13;k++){
        const ring=k<6?0:k<12?1:2;
        const axis=k*PI/3+ring*.49;
        const h=[.24,.54,.86][ring]*(.86+.14*cos(k*2.1));
        const radius=[.45,.27,0][ring]*(.47+.53*lift);
        const petal=flower.local(0,0,0,axis);
        const tip=[radius,h,0],foot=[0,0,0];
        const cross=j=>[radius*.59+.069*cos(j*1.256637),h*.52-.069*cos(j*1.256637),.093*sin(j*1.256637)];
        for(let j=0;j<5;j++){
          const b=cross(j),c=cross(j+1);
          petal.tri(foot,c,b,['#4f80ce','#225bca','#669deb','#9669d8','#6accff'][j]);
          petal.tri(b,c,tip,['#86dcff',edge,'#a7d1ff','#a390f0','#4feafc'][j]);
        }
        if(ring>0)petal.ell(...tip,.014,.022,.014,spark,4,2);
      }
      flower.glow(0,.42,0,'#53ecff',1.33);
      for(let k=0;k<9;k++){
        const f=(t*.46+i*.383+k*.107)%1,az=k*6.93+f*4.16;
        const w=.024*(1-f*f),d=.58-.23*f;
        const X=d*cos(az),Z=d*sin(az),Y=.13+f*2.32;
        flower.ell(X,Y,Z,w,2*w,w,k%3?edge:spark,4,2);
        if(k%3===0)flower.glow(X,Y,Z,'#7aeaff',.19);
      }
    }
  }
  function print(x,z,yaw,speed,aligned=false){
    const c=cos(yaw),s=sin(yaw);
    if(!aligned){x+=foot*.123*c;z+=foot*.123*s;}
    const y=env.height(x,z);
    if((env.lake(x,z)&&!bridge(x,z))||palace(x,z)){
      if(rime.length<15)rime.push({x,z,y,angle:yaw,age:0});
      return;
    }
    if(bridge(x,z)||office(x,z)||env.snow(x,z)<.63||
       abs(y-env.terrain(x,z))>.015||hypot(x-62,z-75)<6||
       hypot(x-74,z+2)<5.45||hypot(x,z-60)<3.1)return;
    if(marks.length>=16)marks.shift();
    const id=serial++,paved=env.road(x,z),floor=tint(x,z);
    marks.push({x,z,c,s,floor,age:0,paved});
    // A handful of snow crystals, swept backwards and out by the boot.
    for(let i=0;i<(paved?3:5);i++){
      if(dust.length>=24)dust.shift();
      const n=id*6.8+i*2.41,side=sin(n)*.65+foot*.24,back=(.76+cos(n)*.31)*min(1.8,speed*.19);
      dust.push({x:x+.04*i*-s,y:y+.052,z:z+.04*i*c,
        vx:side*c-back*s,vz:side*s+back*c,vy:1.07+.33*sin(n*3)+(paved?0:.48),
        size:.022+.012*cos(n*2),age:0});
    }
  }
  function tick(p,dt){
    stream(p,dt);
    for(let i=rime.length-1;i>=0;i--)if((rime[i].age+=dt)>(rime[i].big?5.6:2.55))rime.splice(i,1);
    for(let i=marks.length-1;i>=0;i--)if((marks[i].age+=dt)>6)marks.splice(i,1);
    for(let i=dust.length-1;i>=0;i--)if((dust[i].age+=dt)>dust[i].vy/5.3)dust.splice(i,1);
    const grounded=p.grounded&&!p.flying&&abs(p.y-env.height(p.x,p.z))<.06;
    if(grounded&&planted&&dt>0){
      const dx=p.x-px,dz=p.z-pz,d=hypot(dx,dz);
      if(p.steps?.contacts){
        for(const hit of p.steps.contacts){
          foot=hit.side;print(hit.x,hit.z,hit.yaw,hit.speed,true);
        }
        p.steps.contacts.length=0;
        stride=0;
      }else if(d>1e-5&&d<=dt*15+.05){
        const spacing=PI/(p.speed>6.5?1.91:2.56); // Match the two walking cadences.
        stride+=d;
        while(stride>=spacing){
          stride-=spacing;
          foot=-foot;
          print(p.x-dx*stride/d,p.z-dz*stride/d,p.yaw+foot*.097,d/dt);
        }
      }else if(d>1e-5)stride=0;
    }else stride=0;
    planted=grounded;px=p.x;pz=p.z;
  }
  // A slightly wider rounded toe, an inset heel, and a narrow bright lip.
  const sole=[[-.041,.135],[-.055,.042],[-.071,-.079],[-.052,-.148],[.016,-.165],
    [.067,-.124],[.067,-.045],[.049,.017],[.044,.127]];
  function draw(g,cam){
    if(!calm&&!(cam?.macro>.15)&&(history.length||rime.length)){
      const fx=silk(g,cam);
      if(history.length)wake(g,fx);
      for(const r of rime)if(r.big){
        plume(g,r,fx);
        if(env.garden.distance(r.x,r.z)<7.5)snowCrown(g,r,fx);
      }
    }
    for(const r of rime)iceFlower(g,r);
    for(const m of marks){
      const fade=clamp((6-m.age)*.5),size=.58+.42*fade;
      const at=(u,v,h)=>{
        const x=m.x+(m.c*u-m.s*v)*size,z=m.z+(m.s*u+m.c*v)*size;
        return [x,env.terrain(x,z)+h,z];
      };
      const inner=mix(m.floor,shade,(m.paved?.54:.68)*fade);
      const rim=mix(m.floor,shade,.2*fade),edge=mix(m.floor,[228,242,255],.66*fade);
      const o=at(0,-.029,.029),ring=sole.map(([u,v])=>at(u,v,.031));
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        g.sink.add(o,ring[i],ring[j],inner,i>4?edge:rim,j>4?edge:rim);
      }
    }
    for(const d of dust){
      const t=d.age,r=d.size*(1-(5.3*t/d.vy)**2);
      const x=d.x+d.vx*t,z=d.z+d.vz*t,y=d.y+t*(d.vy-5.3*t);
      if(y>env.terrain(x,z))g.ell(x,y,z,r,r*1.19,r,'!f3fbff',4,2,t*4);
    }
  }
  function shadow(g,x,z,y,size,onBank=false){
    const ground=env.height(x,z),lift=clamp((y-ground)/3.6);
    if(lift===1)return;
    const carpet=abs(x)<2.85&&z< -47&&z> -81,water=env.lake(x,z)&&!bridge(x,z);
    const floor=carpet?[168,48,100]:office(x,z)?[157,79,89]:palace(x,z)||bridge(x,z)?
      [190,204,231]:water?[59,119,173]:tint(x,z);
    const r=size*(1-.32*lift),deep=mix(floor,shade,.80*(1-lift));
    const penumbra=mix(floor,shade,.34*(1-lift));
    // Keep the close-up contact shadow below the sole on the sloping bank.
    const h=onBank?.0004:office(x,z)?.088:.043;
    const point=(X,Z)=>[X,env.height(X,Z)+h,Z];
    const center=point(x,z);
    // Offset successive rings away from the moon, tapering the far end.
    const close=size<=.42||size>=.48,n=close?12:8; // A cheaper contour for small wild spirits.
    let last,outer,prev;
    const soft=mix(floor,shade,.133*(1-lift));
    for(let i=0;i<=n;i++){
      const a=i*2*PI/n,v=sin(a),u=cos(a)*(1-.21*v);
      const dx=r*(u*.79-v*.54),dz=r*(u*.53+v*.73);
      const b=point(x+.49*dx-.061*r,z+.49*dz+.076*r);
      const p=point(x+dx-.24*r,z+dz+.33*r);
      if(i){
        g.sink.add(center,last,b,deep,penumbra,penumbra);
        if(!close){
          g.sink.add(last,outer,p,penumbra,floor,floor);
          g.sink.add(last,p,b,penumbra,floor,penumbra);
        }
      }
      if(close){
        const m=point(x+.75*dx-.145*r,z+.75*dz+.20*r);
        if(i) {
          g.sink.add(last,prev,m,penumbra,soft,soft);
          g.sink.add(last,m,b,penumbra,soft,penumbra);
          g.sink.add(prev,outer,p,soft,floor,floor);
          g.sink.add(prev,p,m,soft,floor,soft);
        }
        prev=m;
      }
      outer=p;last=b;
    }
  }
  return {tick,draw,shadow,bloom};
};
