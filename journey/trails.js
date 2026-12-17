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
  function bloom(p){
    if(rime.some(a=>a.big&&a.age<.46))return false;
    for(let i=rime.length-1;i>=0;i--)if(rime[i].big)rime.splice(i,1);
    rime.push({x:p.x,z:p.z,y:p.y,high:!p.grounded,angle:p.yaw+.29,big:true,age:0});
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
    const floor=(X,Z)=>high?y-.1:env.height(X,Z)+.033;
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
  function print(x,z,yaw,speed){
    const c=cos(yaw),s=sin(yaw);
    x+=foot*.123*c;z+=foot*.123*s;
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
    for(let i=rime.length-1;i>=0;i--)if((rime[i].age+=dt)>(rime[i].big?5.6:2.55))rime.splice(i,1);
    for(let i=marks.length-1;i>=0;i--)if((marks[i].age+=dt)>6)marks.splice(i,1);
    for(let i=dust.length-1;i>=0;i--)if((dust[i].age+=dt)>dust[i].vy/5.3)dust.splice(i,1);
    const grounded=p.grounded&&!p.flying&&abs(p.y-env.height(p.x,p.z))<.06;
    if(grounded&&planted&&dt>0){
      const dx=p.x-px,dz=p.z-pz,d=hypot(dx,dz);
      if(d>1e-5&&d<=dt*15+.05){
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
  function draw(g){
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
  function shadow(g,x,z,y,size){
    const ground=env.height(x,z),lift=clamp((y-ground)/3.6);
    if(lift===1)return;
    const carpet=abs(x)<2.85&&z< -47&&z> -81,water=env.lake(x,z)&&!bridge(x,z);
    const floor=carpet?[168,48,100]:office(x,z)?[157,79,89]:palace(x,z)||bridge(x,z)?
      [190,204,231]:water?[59,119,173]:tint(x,z);
    const r=size*(1-.32*lift),deep=mix(floor,shade,.80*(1-lift));
    const penumbra=mix(floor,shade,.34*(1-lift));
    const h=office(x,z)?.088:.043;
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
