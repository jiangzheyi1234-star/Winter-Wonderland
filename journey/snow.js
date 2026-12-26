// Project the scenery onto the snow from the morning sun. Baking once keeps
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
    const i=floor(half+(x-1.132*y)*scale),j=floor(half+(z+2.602*y)*scale);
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
    const x0=floor(half+(x-y*1.132)*scale),z0=floor(half+(z+y*2.602)*scale);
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
    const scalar=v*5+grain*.45-11*shadow;
    return [230+scalar+warm*5-41*road,236+scalar*.93+warm*1-40*road,245+scalar*.61-warm*6-40*road];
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
          c=mix(c,tint([144,172,193],21*brush+31*h),.81*outer);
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
  // Continuous crags pick up exactly where the playable height field ends.
  // Three overlapping mountain chains are real geometry. On a flight the
  // wooded foothills slide past the snow line and the gap above the lake
  // progressively reveals the most distant peaks.
  const rim=[];
  for(let x=-144;x<144;x+=2)rim.push([x,-152]);
  for(let z=-152;z<140;z+=2)rim.push([144,z]);
  for(let x=144;x> -144;x-=2)rim.push([x,140]);
  for(let z=140;z> -152;z-=2)rim.push([-144,z]);
  const ALPINE=15;
  const woods=[];
  {
    const tau=2*PI;
    let salt=23575;
    const sample=()=>((salt=Math.imul(1664525,salt)+1013904223>>>0)/4294967296);
    const band=Float32Array.from({length:1024},()=>sample()*2-1);
    function noise(q,n){
      q=(q-floor(q))*n;
      const a=floor(q),v=soft(q-a),offset=(3*n)&1023;
      return band[(offset+a)&1023]*(1-v)+band[(offset+(a+1)%n)&1023]*v;
    }
    // Keep each band periodic. Narrow, wind-carved gullies on the higher
    // snowfields fork away from the broader ridges as they run downhill.
    function range(layer,count,rows,radius,peaks,floorY,relief){
      const close=layer===0,far=layer===2;
      const crests=[],ring=[];
      for(let i=0;i<peaks;i++){
        const x=(i+.78*sample())/peaks;
        const y=.49+.61*sample()+.15*cos(3*tau*x+1.73*layer);
        const w=(.44+.57*sample())/peaks;
        crests.push([x,y,w,.57+.75*sample(),(sample()-.5)*w*1.21]);
      }
      for(let i=0;i<count;i++){
        let az=tau*i/count,x=sin(az),z=-cos(az);
        const root=close?point(...rim[i])[0]:null;
        if(close){
          az=Math.atan2(root[0],-root[2]);
          x=sin(az);z=-cos(az);
        }
        const lon=az/tau,L=lon+layer*.193;
        const hollow=soft((.59-abs(x-.073))*2.52)*soft((-z-.57)*3);
        const north=1-hollow*(far?.42:close?.29:.53);
        const distance=close?hypot(root[0],root[2]):far?235:185;
        const top=(close?distance+29:radius)+6*noise(L,21)+2.4*noise(L,67);
        const step=[];
        for(let j=0;j<=rows;j++){
          const v=j/rows;
          if(!j){
            step.push([root||[x*distance,8,z*distance],.5,0]);continue;
          }
          const r=distance+(top-distance)*v;
          const drift=(1-v)*(.009*noise(L,18)+.003*noise(L,52));
          const u=L+drift+.00083*sin(j*.76+sin(az*37));
          let height=0;
          for(const [at,y,w,lean,shift] of crests){
            let d=lon+drift-at-shift*(1-v);
            d-=Math.round(d);
            const s=abs(d)/(w*(d<0?lean:1)*(1.31-.46*v));
            height=max(height,y-s);
          }
          const ledge=.143*noise(u,45)+.087*noise(u,101)+.049*noise(u,233);
          const crack=.149*abs(noise(u,118))+.069*abs(noise(u,301));
          const grain=(sample()-.5)*.048;
          const exposed=clamp(.85+4.5*(ledge-crack)+.38*noise(u,208));
          const h=(floorY+relief*(height+ledge-crack+grain))*north;
          const y0=close?root[1]:far?24:19;
          const y=y0+(max(h,y0+3)-y0)*v*(.81+.19*v)+relief*.038*sin(v*PI)*noise(u+j*.035,87);
          step.push([[r*x,y,r*z],exposed,v]);
        }
        // Reach a ragged tree line on the first pass beyond the valley.
        // Anchor the tree roots to the actual vertices of the rising flank.
        if(close){
          const belt=.55+.37*noise(L,13)+.31*noise(L,27);
          for(let j=0;j<4;j++){
            if(sample()>belt-.14*j)continue;
            woods.push([...step[j][0],1.4+sample()*3.7]);
          }
        }
        ring.push(step);
      }
      // Softly varying illumination from neighbouring slopes. A higher
      // ridge silhouettes its leeward slope even if the face points east.
      const rock=close?[91,125,151]:far?[151,171,199]:[107,135,164];
      const ice=close?[174,201,215]:far?[251,223,213]:[205,216,228];
      const light=close?[217,218,247]:far?[300,240,190]:[300,241,219];
      const air=close?[171,193,215]:far?[245,202,194]:[208,211,225];
      for(let i=0;i<count;i++){
        const curr=ring[i],next=ring[(i+1)%count],prev=ring[(i+count-1)%count];
        for(let j=0;j<=rows;j++){
          const [p,f,v]=curr[j],[x,y,z]=p;
          const a=prev[j][0],b=next[j][0],c=curr[max(0,j-1)][0],d=curr[min(rows,j+1)][0];
          const across=(b[1]-a[1])/max(.1,hypot(a[0]-b[0],a[2]-b[2]));
          const up=(d[1]-c[1])/max(.1,hypot(c[0]-d[0],c[2]-d[2]));
          const ny=1/hypot(1,across,up);
          const az=Math.atan2(x,-z);
          const day=cos(az-.56);
          const facing=-(across*day+up*sin(az-.56))*ny;
          const ridge=ring[(i+count+(day>0?6:-6))%count][j][0];
          const shade=soft(.58+(y-ridge[1])*.079);
          const track=noise(.38*x*.004+.13*z*.004+.001*y,97);
          const cover=soft(-.27+f*.43+ny*1.1+(v-.62)*.86+track*.23);
          const hot=soft(.19+facing*1.32+ny*.25)*(.19+.81*shade);
          const glow=soft((v-.31)*2.4)*(.09+.91*hot);
          const crest=soft((v-.92)*13);
          let rgb=mix(rock,ice,cover*(.47+.53*shade)+.05*ny);
          rgb=mix(rgb,light,glow*(.21+.79*cover)+crest*.061);
          const stream=sin(.072*x+.09*z)+.4*sin(.16*z-.21*x);
          const cloud=Math.exp(-(((y-(close?33:49)+4*stream)*.17)**2));
          const mist=.63*soft((.82-v)*1.42)+cloud*(far?.38:.25);
          rgb=mix(rgb,air,mist);
          curr[j]=[p,tint(rgb,(f-.54)*15)];
        }
      }
      for(let i=0;i<count;i++){
        const a=ring[i],b=ring[(i+1)%count];
        for(let j=1;j<=rows;j++){
          if(abs(a[j][0][1]-b[j-1][0][1])<abs(a[j-1][0][1]-b[j][0][1]))
            quad(a[j],b[j],b[j-1],a[j-1],ALPINE);
          else quad(b[j],b[j-1],a[j-1],a[j],ALPINE);
        }
      }
    }
    if(!window.alpineDome)range(2,669,6,289,18,51,44);
    if(!window.alpineDome)range(1,1340,14,238,15,38,54);
    range(0,rim.length,6,0,21,window.alpineDome?7:27,window.alpineDome?5:16);
  }
  // Compact layered spruce silhouettes. Each fan faces inwards so the little
  // saw-tooth skirts remain legible against the snow even at valley scale.
  function spruce(x,z,h,root=env.terrain(x,z)){
    const y=root-.62,d=h/hypot(x,z);
    const ink=tint([82,113,128],rand()*15),mist=tint([141,169,184],rand()*25);
    const fuzz=(x+z)*.19;
    for(let j=0;j<3;j++){
      const Y=y+j*.241*h,w=.197-j*.042,a=sin(fuzz+j)*.37;
      const top=vertex(x,y+h*(.48+.26*j),z,mist);
      const left=vertex(x+(z+x*a)*d*w,Y,z+(z*a-x)*d*w,ink);
      const right=vertex(x-(z+x*a)*d*w,Y,z-(z*a-x)*d*w,ink);
      const mid=vertex(x-x*d*w*.44,Y+.07*h,z-z*d*w*.44,ink);
      tri(top,left,mid,ALPINE);tri(top,mid,right,ALPINE);
    }
  }
  for(const [x,y,z,h] of woods)spruce(x,z,h,y);
  for(let group=0;group<111;group++){
    const side=group%4,u=rand()*264-132,n=6+floor(rand()*10);
    for(let i=0;i<n;i++){
      const a=u+rand()*24-12,b=rand()*12;
      const x=side===0?131+b:side===1?-131-b:a;
      const z=side===2?-139-b:side===3?127+b:a;
      spruce(x,z,2.7+rand()*4.25);
    }
  }
};
