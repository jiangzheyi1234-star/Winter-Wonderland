// Project the scenery onto the snow from a low winter moon. Baking once keeps
// contact shadows, soft blue penumbrae and light pools on lower-end devices.
window.snowValley=function(g,env,chunks,path,lakeD,lamps){
  'use strict';
  const {abs,min,max,floor,sin,cos,PI,hypot}=Math;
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
  const SNOW=9,STONE=10,LAKE=11;
  const torches=[...lamps.map(([x,z])=>[x,z,3.9,.87]),[-7.55,18.6,6.45,1.16],
    [-5.82,21.56,3.1,.72],[9.6,28.7,5.6,1.02],[-10,32,5.3,.95],[3.98,29,3,.28],
    [0,60,6,.86],[0,-51,6.82,.96],[0,-77,5,.74],[0,37,4.1,.24]];
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  const tint=(c,q)=>[c[0]+q,c[1]+q*.95,c[2]+q*.76];
  const vertex=(x,y,z,c)=>[[x,y,z],c];
  function tri(a,b,c,m=SNOW){
    g.sink.add(a[0],b[0],c[0],a[1],b[1],c[1],m);
  }
  function quad(a,b,c,d,m=SNOW){
    tri(a,b,c,m);tri(a,c,d,m);
  }
  // Wind sculpts both sides of the trail. Tracks crossing it at the market
  // and bridge are partly filled. Use the same snow mask for the stone tops.
  function powder(x,z){
    const d=abs(x-path(z)+.071*sin(2.28*z)+.039*cos(7.03*z));
    const gust=.13*cos(z*1.23+.78*x)+.18*sin(2.7*x-z*.65)+.07*cos(5*x+2.61*z);
    const trace=.11*sin(z*6.42+x*5.74)+.06*cos(z*11.65-x*7.88);
    const crossing=max(0,1-abs(z-37.1)*.38,1-abs(z-5)*.58,1-abs(z-44)*.54);
    const rim=.76+.21*sin(1.17*z+2*x)+.18*cos(3*z);
    const depth=soft((d-1.01+gust+trace+.26*crossing)/1.23);
    return clamp(depth+(.078+gust*.6+trace*.73+.25*crossing)*rim);
  }
  function coverage(x,z){
    if(z>3&&z<48&&abs(x)<4)return 1-powder(x,z);
    return z> -50&&env.road(x,z)?.48:0;
  }
  function wash(x,z,y,road,grain=0){
    const x0=floor(half+(x-y*.59)*scale),z0=floor(half+(z+y*.83)*scale);
    const shadow=shade[z0*size+x0]||0;
    const v=sin(z*.32+.42*x)*.43+sin(z*.17-.7*x)*.44+.15*sin(x*4-z*2.8);
    let warm=0;
    for(let i=0;i<torches.length;i++){
      const a=torches[i],dx=x-a[0],dz=z-a[1],r=a[2];
      if(abs(dx)>r*1.6||abs(dz)>r*1.6)continue;
      const f=(dx*dx+dz*dz)/(r*r);
      warm+=a[3]*(1-clamp(f/2.56))**3;
    }
    warm=1.04*clamp(warm);
    const scalar=v*10+grain-24*shadow;
    return [161+scalar+warm*106-39*road,185+scalar*.93+warm*38-46*road,230+scalar*.61-warm*45-55*road];
  }
  env.snowTint=(x,z)=>wash(x,z,env.terrain(x,z),coverage(x,z)*.47);
  // The rendered water plane meets the same level used by the controller.
  const level=-.39;
  function point(x,z){
    let y=env.terrain(x,z);
    const l=lakeD(x,z);
    let c;
    if(y<level){
      const edge=1-soft(l*2.3),wave=sin(24*z+4*sin(x*.76+z))*2.5;
      const frost=wave+9*(1-l)+5*cos(x*1.65+z*3.67);
      c=[35+edge*72+frost,107+edge*70+frost,172+edge*42+frost];
    }else{
      const road=coverage(x,z);
      c=wash(x,z,y,road,2*sin(7.3*x+3.1*z));
      if(y<-.025)c=mix(c,[210,232,249],clamp(y/level)*.8);
      if(y>.1){
        const s=env.terrain(x-.7,z+.7)-env.terrain(x+.7,z-.7);
        const h=clamp((s+.38)*.69);
        c=[c[0]-28+52*h,c[1]-28+44*h,c[2]-20+32*h];
        const outer=soft((max(abs(x),abs(z+6))-113)/27);
        if(outer){
          const brush=cos(.52*x+.12*z)+.65*sin(.21*z-.071*x)+.43*cos(1.21*z);
          c=mix(c,tint([90,115,166],21*brush+31*h),.81*outer);
        }
      }else if(z>4&&z<48&&abs(x)<4){
        y+=.014*soft(1-road)*soft((4-abs(x))*1.7);
      }
    }
    return [[x,max(y,level),z],c,y];
  }
  // Stitch each 2 m outer cell to all four edges of the 50 cm inner cells.
  // Heights, edge colours, winding, and diagonal agree at terrain boundaries.
  const X=14,S=4,E=66;
  function ground(a,b,c){
    const count=(a[2]<level)+(b[2]<level)+(c[2]<level);
    if(count===0){tri(a,b,c);return;}
    if(count===3){tri(a,b,c,LAKE);return;}
    // Clip mixed triangles instead of snapping their material to the grid.
    const dry=[],water=[];
    let p=c;
    for(const q of [a,b,c]){
      if((p[2]<level)!==(q[2]<level)){
        const [x,,z]=mix(p[0],q[0],(level-p[2])/(q[2]-p[2]));
        const frost=sin(x*1.45+z*2.9)*6;
        dry.push(vertex(x,level,z,tint([209,226,253],frost)));
        water.push(vertex(x,level,z,tint([150,213,245],frost)));
      }
      (q[2]<level?water:dry).push(q);p=q;
    }
    for(let i=2;i<dry.length;i++)tri(dry[0],dry[i-1],dry[i]);
    for(let i=2;i<water.length;i++)tri(water[0],water[i-1],water[i],LAKE);
  }
  function region(x0,z0,x1,z1,delta){
    const row=[];
    for(let z=z0;z<=z1;z+=delta){
      let prev=null,diag=null;
      for(let x=x0,i=0;x<=x1;x+=delta,i++){
        const a=point(x,z),north=row[i];
        if(prev&&diag){
          const horizontal=x>-X&&x<=X&&(z===S||z===E+2);
          const vertical=z>S&&z<=E&&(x===-X||x===X+2);
          if(delta===2&&(horizontal||vertical)){
            const ring=[diag,prev,a,north],mid=point(x-1,z-1);
            const divide=horizontal?(z===S?1:3):(x===-X?2:0);
            for(let n=0;n<4;n++){
              const p=ring[n],q=ring[(n+1)%4];
              let lead=p;
              if(n===divide)for(const k of [.25,.5,.75]){
                const u=point(p[0][0]*(1-k)+q[0][0]*k,p[0][2]*(1-k)+q[0][2]*k);
                ground(mid,lead,u);lead=u;
              }
              ground(mid,lead,q);
            }
          }else{
            ground(diag,prev,a);ground(diag,a,north);
          }
        }
        prev=a;diag=north;row[i]=a;
      }
    }
  }
  region(-144,-152,144,S,2);region(-144,E,144,140,2);
  region(-144,S,-X,E,2);region(X,S,144,E,2);region(-X,S,X,E,.5);

  // Clip a Voronoi cell against neighbouring seeds. Rounding the sharpest
  // corners before shrinking each stone keeps both the mortar and the rims
  // visible without leaving a grid. The largest stone is below the bootprints.
  const seeds=[];
  for(let z=2.9;z<48;z+=.39+rand()*.21){
    for(let x=-3.64+rand()*.45;x<3.9;x+=.49+rand()*.49){
      const h=z+(rand()-.5)*.28;
      seeds.push([path(h)+x,h]);
    }
  }
  function cell(x,z){
    const length=.91;
    let poly=[[-length,-length],[-length,length],[length,length],[length,-length]];
    for(let i=0;i<seeds.length;i++){
      const seed=seeds[i],dz=(seed[1]-z)*1.28;
      if(abs(dz)>1.72)continue;
      const dx=seed[0]-x,q=(dx*dx+dz*dz)*.5;
      if(q===0||q>1.55)continue;
      const clipped=[];
      let a=poly.at(-1),d=dx*a[0]+dz*a[1]-q;
      for(const b of poly){
        const e=dx*b[0]+dz*b[1]-q;
        if((d>0)!==(e>0))clipped.push(mix(a,b,d/(d-e)));
        if(e<=0)clipped.push(b);
        d=e;a=b;
      }
      poly=clipped;
    }
    const arc=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      const d=hypot(a[0]-b[0],a[1]-b[1]);
      if(d<.08)arc.push(mix(a,b,.5));
      else {
        arc.push(mix(a,b,.11+rand()*.16));
        if(d>.19)arc.push(mix(b,a,.13+rand()*.17));
      }
    }
    return arc;
  }
  for(const [x,z] of seeds){
    if(z<3.6||z>46.45||abs(x-path(z))>2.47)continue;
    const snow=powder(x,z);
    if(snow>.96||rand()<.031+.16*snow)continue;
    const ring=cell(x,z),k=rand(),height=.018+k*.006;
    const worn=rand()*27-10;
    const hue=(rand()-.5)*16;
    const base=wash(x,z,0,.66,worn);
    base[0]+=hue;base[2]-=hue*.6;
    const cap=tint(wash(x,z,0,0),11);
    const top=vertex(x,height,z,tint(mix(base,cap,snow),6));
    const inner=[],outer=[];
    for(const [u,v] of ring){
      const dx=u*.943,dz=v*.73;
      const cover=soft(powder(x+dx,z+dz)*1.29+.05+rand()*.12);
      const reflect=7*(dx-dz)+3*rand();
      const stone=tint(base,reflect-5);
      const crisp=tint(cap,reflect);
      const c=mix(stone,crisp,cover);
      inner.push(vertex(x+dx*.88,height-.003-rand()*.004,z+dz*.88,c));
      outer.push(vertex(x+dx,.002,z+dz,tint(c,-19+9*cover)));
    }
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      tri(top,inner[i],inner[j],STONE);
      quad(inner[i],outer[i],outer[j],inner[j],STONE);
    }
  }

  // Scalloped windrows along the trail. A few polished pebbles protrude
  // through the oldest drifts. Keep the centre clear for tracks and actors.
  function drift(x,z,w,d,h,angle,rock=false){
    const n=rock?6:10,ca=cos(angle),sa=sin(angle);
    const powder=wash(x,z,0,0),col=rock?mix(powder,[80,93,143],.52):powder;
    const peak=vertex(x,h,z,tint(col,rock?24:28)),rim=[],skirt=[];
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,r=.82+.24*rand();
      const u=cos(a)*r*w,v=sin(a)*r*d,dx=u*ca-v*sa,dz=v*ca+u*sa;
      const light=(dx-dz)/hypot(dx,dz);
      rim.push(vertex(x+dx*.63,h*(.52+.23*rand()),z+dz*.63,tint(col,light*15+8)));
      skirt.push(vertex(x+dx,-.009,z+dz,tint(col,light*6-7)));
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n,m=rock?STONE:SNOW;
      tri(peak,rim[j],rim[i],m);quad(rim[j],skirt[j],skirt[i],rim[i],m);
    }
  }
  for(let i=0;i<94;i++){
    const z=4+rand()*41.6,s=i%2?-1:1,x=path(z)+s*(1.94+rand()*.92);
    const size=.3+rand()*.84;
    if(abs(z-37)<1.3||abs(z-5)<1.25||abs(z-43)<1)continue;
    drift(x,z,size*.58,size*(.78+rand()*.53),size*(.068+.065*rand()),(rand()-.5)*.87);
    for(let k=0;k<3;k++){
      const a=x-s*(.12+rand()*.77),b=z+rand()-.5,r=.033+rand()*.069;
      drift(a,b,r*1.5,r,r*(.28+.39*rand()),rand()*PI,k===1&&rand()>.5);
    }
  }
  // Thin, broken ripples just above the shallow blue ice.
  for(let i=0;i<370;i++){
    const x=rand()*109-52,z=rand()*33-35;
    if(lakeD(x,z)<.31)continue;
    const r=.08+rand()*.52,y=level+.009,b=.012+rand()*.016;
    const c=[78,160,203],d=[104,185,219];
    quad(vertex(x-r,y,z,c),vertex(x+.12*r,y,z+b,d),vertex(x+r,y,z+.006,c),vertex(x-.07*r,y,z-b,d),LAKE);
  }
  // Thin wind-cracked ice collects in little rafts near the banks. The
  // white rim is only centimetres above the plane so a traveler can glide
  // over it without stepping through a large floating object.
  for(let bank=0;bank<46;bank++){
    const angle=2*PI*(bank+rand())/46;
    const X=2+52*cos(angle),Z=-18+14.8*sin(angle)-sin(X*.12)*2;
    if(abs(X)<5.8||rand()<.21)continue;
    const n=3+floor(rand()*5);
    for(let k=0;k<n;k++){
      const r=k===0?.46+rand()*.51:.11+rand()*.39;
      const x=X+(rand()-.5)*4.5,z=Z+(rand()-.5)*2.9;
      const depth=lakeD(x,z);
      if(depth<.085||depth>.27)continue;
      const top=level+.012+.019*rand(),phase=rand()*PI;
      const c=tint([170,208,240],rand()*24),ring=[],foot=[];
      const count=5+floor(rand()*3);
      for(let i=0;i<count;i++){
        const a=phase+2*PI*i/count;
        const dx=cos(a)*r*(.74+.35*rand()),dz=sin(a)*r*(.48+.41*rand());
        ring.push(vertex(x+dx,top,z+dz,tint(c,(dx-dz)*9)));
        foot.push(vertex(x+dx*1.07,level-.012,z+dz*1.07,[82,170,216]));
      }
      for(let i=0;i<count;i++){
        const j=(i+1)%count;
        quad(ring[j],foot[j],foot[i],ring[i],7);
        if(i>1)tri(ring[0],ring[i],ring[i-1],SNOW);
      }
    }
  }
  // Continuous crags begin exactly at the last terrain samples. Two mountain
  // chains overlap. Their strata follow different broken ridgelines, with a
  // lower saddle to the north framing the palace spires and the rising moon.
  const rim=[];
  for(let x=-144;x<144;x+=2)rim.push([x,-152]);
  for(let z=-152;z<140;z+=2)rim.push([144,z]);
  for(let x=144;x> -144;x-=2)rim.push([x,140]);
  for(let z=140;z> -152;z-=2)rim.push([-144,z]);
  function alpine(far){
    const n=rim.length/(far?2:1),ridges=[];
    for(let i=0;i<n;i++){
      const [x,z]=rim[far?i*2:i],u=i*2*PI/n+(far?1.96:0);
      const notch=soft(max(0,.50-abs(x)/155)*2.6)*soft((-z-86)/52);
      const a=1-abs(sin(10*u+.72*sin(5*u)+.43*cos(21*u)));
      const b=1-abs(cos(25*u+.69*sin(14*u)+.4*cos(35*u)));
      const pulse=.24*sin(3*u)+.23*sin(8*u+1.5);
      const peak=.53*a+.32*b+.15*rand()+pulse*.52;
      const h=(far?40+43*peak:28+29*peak)*(1-.42*notch);
      const drift=(far?43:15)+5.2*cos(13*u)+3.8*sin(32*u)+2.2*rand();
      const tone=far?[132,144,203]:[74,91,148];
      const snow=far?[223,212,238]:[187,201,240];
      const p=(distance,y,color)=>vertex(x+x*distance/150,y,z+z*distance/150,color);
      const light=sin(46*u+2*cos(12*u)),shade=light*19+rand()*7;
      const rock=tint(tone,shade),ice=tint(snow,shade*.7+10);
      const bottom=far?p(-1,-15,tone):point(x,z);
      const side=far?p(drift*.43,h*.48,rock):p(drift*.36,h*(.31+.17*rand()),rock);
      const breakline=h*(.49+.17*abs(sin(27*u))+.16*rand());
      const ridge=p(drift*.7,breakline,rock);
      const crest=p(drift*.74,breakline+1.3,mix(rock,ice,.75+.19*rand()));
      const crown=p(drift*.91,h*(.835+.089*rand()),ice);
      const tip=p(drift,h,tint(ice,8+12*rand()));
      ridges.push(far?[bottom,side,ridge,crest,tip]:[bottom,side,ridge,crest,crown,tip]);
    }
    for(let i=0;i<n;i++){
      const a=ridges[i],b=ridges[(i+1)%n];
      for(let j=1;j<a.length;j++){
        const id=j>2?SNOW:STONE;
        if(rand()>.4)quad(a[j-1],b[j-1],b[j],a[j],id);
        else quad(b[j-1],b[j],a[j],a[j-1],id);
      }
    }
  }
  alpine(true);alpine(false);
  // Sparse groups of blue spruce soften the bare treeline on the far slopes.
  function spruce(x,z,h){
    const y=env.terrain(x,z)-.76,phase=rand()*PI;
    const ink=tint([48,77,118],rand()*24),mist=tint([92,130,172],rand()*28);
    for(const tier of [0,1]){
      const r=h*(tier?.158:.246),top=vertex(x,y+h*(tier?1:.73),z,tier?mist:ink);
      const ring=[];
      for(let i=0;i<5;i++){
        const a=i*2*PI/5+phase;
        ring.push(vertex(x+r*cos(a),y+(tier?.42*h:0)+.26*rand(),z+r*sin(a),ink));
      }
      for(let i=0;i<5;i++)tri(top,ring[(i+1)%5],ring[i],8);
    }
  }
  for(let group=0;group<83;group++){
    const side=group%4,u=rand()*262-131,n=3+floor(rand()*5);
    for(let i=0;i<n;i++){
      const a=u+rand()*16-8,b=rand()*6;
      const x=side===0?137+b:side===1?-137-b:a;
      const z=side===2?-144-b:side===3?132+b:a;
      spruce(x,z,3.6+rand()*4.1);
    }
  }
};
