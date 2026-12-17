// Project the scenery onto the snow from a low winter moon. Baking once keeps
// contact shadows, soft blue penumbrae and light pools on lower-end devices.
window.snowValley=function(g,env,chunks,path,lakeD,lamps){
  'use strict';
  const {abs,min,max,pow,floor,sin,cos,PI,hypot}=Math;
  let seed=174181;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const clamp=x=>min(1,max(0,x)),soft=x=>clamp(x)**2*(3-2*clamp(x));
  const size=1152,scale=4,half=size/2;
  const shade=new Float32Array(size*size);
  function cast(x,y,z){
    if(y<.087||y>23)return;
    const i=floor(half+(x-.59*y)*scale),j=floor(half+(z+.83*y)*scale);
    if(i<1||j<1||i>=size-1||j>=size-1)return;
    const idx=i+j*size;
    shade[idx]=shade[idx+1]=shade[idx+size]=shade[idx+size+1]=1;
  }
  for(const chunk of chunks){
    const d=chunk.data;
    for(let i=0;i<d.length;i+=18){
      const x=d[i],y=d[i+1],z=d[i+2],u=d[i+6]-x,v=d[i+7]-y,w=d[i+8]-z;
      cast(x,y,z);
      if(max(abs(u),abs(v),abs(w))<.5)continue;
      const n=min(28,Math.ceil(max(abs(u),abs(v),abs(w))*3));
      for(let k=1;k<n;k++)cast(x+u*k/n,y+v*k/n,z+w*k/n);
    }
  }
  const cache=new Float32Array(size);
  for(let k=0;k<2;k++)for(const step of [1,size]){
    const inc=step===1?size:1;
    for(let j=0;j<size;j++){
      let i=j*inc;
      for(let m=0;m<size;m++,i+=step)cache[m]=shade[i];
      for(let m=2,i=j*inc+2*step;m<size-2;m++,i+=step)
        shade[i]=(cache[m-2]+2*cache[m-1]+3*cache[m]+2*cache[m+1]+cache[m+2])/9;
    }
  }
  // Paths blend into the snow at their edges. Distant slopes keep a wider grid.
  const torches=[...lamps.map(([x,z])=>[x,z,3.6,.89]),[-7.55,18.6,6.1,1.22],
    [-5.82,21.56,3.1,.72],[9.6,28.7,5.6,1.02],[-10,32,5.3,.95],[3.98,29,3,.28],
    [0,60,6,.86],[0,-51,6.82,.96],[0,-77,5,.74],[0,37,3.6,.24]];
  function wash(x,z,y,road,grain=2){
    const x0=floor(half+(x-y*.59)*scale),z0=floor(half+(z+y*.83)*scale);
    const shadow=shade[z0*size+x0]||0;
    const v=sin(z*.32+.42*x)*.43+sin(z*.17-.7*x)*.44+.15*sin(x*4-z*2.8);
    const sat=.6+.4*env.snow(x,z);
    let warm=0;
    for(let i=0;i<torches.length;i++){
      const a=torches[i],dx=x-a[0],dz=z-a[1],r=a[2];
      if(abs(dx)>r*1.6||abs(dz)>r*1.6)continue;
      const f=(dx*dx+dz*dz)/(r*r);
      warm+=a[3]*(1-clamp(f/2.56))**3;
    }
    warm=1.04*clamp(warm);
    const variation=v*10+grain,scalar=variation-28*shadow;
    const side=road?1:0;
    return [157+scalar+warm*109-22*side,186+scalar*.93+warm*39-32*side,229+scalar*.61-warm*46-39*side*sat];
  }
  env.snowTint=(x,z)=>wash(x,z,env.terrain(x,z),env.road(x,z));
  function point(x,z){
    const y=env.terrain(x,z),l=lakeD(x,z);
    let c;
    if(l>-.018){
      const edge=1-soft(l*2.3),wave=sin(24*z+4*sin(x*.76+z))*2.5;
      const frost=wave+9*(1-l)+9*rand();
      c=[35+edge*72+frost,107+edge*70+frost,172+edge*42+frost];
    }else{
      const road=z>-48&&z<48&&abs(x)<4?abs(x-path(z))<1.93+sin(z*2.67)*.23:env.road(x,z);
      c=wash(x,z,y,road&&z>-50,rand()*4);
      if(y>.1){
        const s=env.terrain(x-.7,z+.7)-env.terrain(x+.7,z-.7);
        const h=clamp((s+.38)*.69);
        c=[c[0]-28+52*h,c[1]-28+44*h,c[2]-20+32*h];
      }
    }
    return [[x,y,z],c];
  }
  function tri(a,b,c){g.sink.add(a[0],b[0],c[0],a[1],b[1],c[1]);}
  function region(x0,z0,x1,z1,delta){
    let row=[];
    for(let z=z0;z<=z1;z+=delta){
      let prev=null,diag=null;
      for(let x=x0,i=0;x<=x1;x+=delta,i++){
        const a=point(x,z);
        if(prev&&diag){tri(diag,row[i],a);tri(diag,a,prev);}
        prev=a;diag=row[i];row[i]=a;
      }
    }
  }
  region(-144,-152,144,4,2);region(-144,84,144,140,2);
  region(-144,4,-24,84,2);region(24,4,144,84,2);
  region(-24,4,24,84,.5);
  // Hand-set flagstones with irregular bevels disappearing under the fresh powder.
  for(let j=0;j<84;j++){
    const z=4.4+j*.505,mid=path(z);
    for(let i=-3;i<=3;i++){
      const x=mid+(i+(j%2)*.48)*.642;
      if(abs(x-mid)>1.99-rand()*.43||rand()<.094)continue;
      const w=.242+rand()*.075,d=.162+rand()*.076;
      const tint=wash(x,z,0,true),k=rand()*18+6,c=tint.map((n,i)=>n+k*(1-.18*i));
      const pts=[[-w,-d*.62],[-w*.63,-d],[w*.74,-d],[w,-d*.6],[w,d*.54],[w*.71,d],[-w*.69,d],[-w,d*.74]];
      const edge=pts.map(([a,b])=>[x+a+.04*(rand()-.5),.016,z+b+.04*(rand()-.5)]);
      for(let i=2;i<8;i++)g.sink.add(edge[0],edge[i-1],edge[i],c);
    }
  }
  for(let i=0;i<1050;i++){
    const x=rand()*109-52,z=rand()*33-35;
    if(!env.lake(x,z))continue;
    const r=.08+rand()*.48;
    g.disc(x,env.terrain(x,z)+.019,z,r,.018+rand()*.017,i%5?'!6cb9dc':'!a4def3',5,.08*rand());
  }
  // Layered, fractured ridges beyond the walking boundary.
  for(let i=0;i<61;i++){
    const a=i*2.3999,dist=178+rand()*47,x=sin(a)*dist,z=cos(a)*dist-6;
    const h=(31+rand()*40)*(abs(x)<61&&z<0?.62:1),r=18+rand()*29;
    const n=13,px=x+r*.16,pz=z-3.5;
    const top=[px,h,pz],ridge=[],cap=[],land=[];
    for(let j=0;j<n;j++){
      const ang=a+j*PI*2/n,dx=r*cos(ang),dz=r*sin(ang),k=.15+rand()*.48;
      ridge.push([x+dx*k,h*(.64-.4*k+rand()*.22),z+dz*k]);
      cap.push([px+dx*.15*(.3+rand()),h*(.78+rand()*.17),pz+dz*.19]);
      land.push([x+dx,-6,z+dz]);
    }
    for(let j=0;j<n;j++){
      const b=(j+1)%n;
      g.tri(top,cap[j],cap[b],j%3?'#e7efff':'#94b3e5');
      g.tri(cap[j],ridge[j],ridge[b],j%2?'#8ba4d7':'#466090');
      g.tri(ridge[b],cap[b],cap[j],j%3?'#adcaee':'#7496c5');
      g.quad(ridge[j],land[j],land[b],ridge[b],j%3?'#425384':'#596b96');
    }
  }
};
