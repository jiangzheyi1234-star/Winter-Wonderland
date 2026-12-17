// The lantern fir. Geometry is generated once in world space, including the
// reverse sides of the branches seen from the presents and from the air.
window.buildStarFir=function(g,env){
  'use strict';
  const {PI,sin,cos,abs,floor,max,min,hypot}=Math,T=2*PI;
  const X=-7.55,Z=18.6,f=g.local(X,0,Z);
  let seed=7842;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[floor(random()*a.length)];
  const at=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  function shine(m,x,y,z,color,size){
    m.glow(x,y,z,color,size);
    const l=g.sink.lights.at(-1);
    l.twinkle=true;
    const radius=hypot(l.x-X,l.z-Z);
    if(radius>.1&&l.y>1.58){
      l.nx=(l.x-X)/radius;l.nz=(l.z-Z)/radius;
    }
  }
  function spark(m,x,y,z,r,col){
    const mid=[x,y,z];
    for(let j=0;j<4;j++){
      const a=j*PI/2,s=sin(a),c=cos(a);
      m.tri([x+r*.19*(s-c),y+r*.19*(c+s),z], [x+r*.78*s,y+r*c,z],
            [x+r*.19*(s+c),y+r*.19*(c-s),z],col);
      m.tri([x+r*.19*(s-c),y+r*.19*(c+s),z],mid,
            [x+r*.19*(s+c),y+r*.19*(c-s),z],col);
    }
  }
  // Faceted glass with a reflection of the sky, cold lower rim and a glint.
  const lacquer=[
    ['!ff8a71','!f53b3b','!b60c35','!ff4a32'],
    ['!fff69c','!ffbf37','!dd6323','!ffab40'],
    ['!b2ffff','!17d5d7','!027a95','!54eee0'],
    ['!ffe8d6','!ee5660','!ae0c44','!ff744c']
  ];
  function bauble(m,r,n){
    const paint=lacquer[n],u=8;
    let last;
    for(const [k,latitude] of [1,.68,.11,-.67,-1].entries()){
      const radius=r*Math.sqrt(1-latitude*latitude);
      const row=Array.from({length:u},(_,j)=>at(j*T/u,radius,r*latitude));
      if(last)for(let j=0;j<u;j++){
        const i=(j+1)%u;
        if(k===1)m.tri(row[j],row[i],last[j],paint[0]);
        else if(k===4)m.tri(last[j],last[i],row[i],paint[3]);
        else m.quad(row[j],row[i],last[i],last[j],paint[k===2&&j===u-1?0:k===2&&j===u-2?2:k-1]);
      }
      last=row;
    }
    m.tube(0,.93*r,0,.24*r,.19*r,.27*r,'!ffcd52',5,0,false);
    spark(m,-.27*r,.365*r,.92*r,.45*r,'!ffffe5');
  }
  // Raised brass and velvet tree skirt. Leave the gifts within reach on foot.
  env.block(X,Z,1.65);
  f.disc(.28,.033,.09,4.65,4.35,'#8195c4',32);
  f.tube(0,.035,0,3.57,3.46,.085,'#cc9041',32);
  f.disc(0,.123,0,3.36,3.36,'#91304a',32);
  f.disc(0,.126,0,3.16,3.16,'#ffc478',32);
  f.disc(0,.129,0,3.11,3.11,'#6c2439',32);
  f.tube(0,.13,0,.67,.17,10.9,'#794035',12);
  f.tube(0,.13,0,.98,.75,.78,'#b67b3c',12);
  function gift(x,z,s,yaw,n,h){
    const m=f.local(x,hypot(x,z)>3.6?.041:.13,z,yaw,s);
    const [box,lid,satin,trim]=[
      ['#c5223a','#fa413e','!ffbf3d','!fff5a3'],
      ['#0e7276','#26a496','!ffcd5a','!fff5bd'],
      ['#ffe4ad','#fff4d5','!dc123a','!ff7d75'],
      ['#4654aa','#6771b9','!ffc94a','!ffedde']
    ][n];
    m.box(0,h*.47,0,1,h*.94,.9,box);
    m.box(0,h-.12,0,1.06,.05,.95,trim);
    m.box(0,h-.04,0,1.07,.15,.96,lid);
    m.box(0,h*.5,0,.158,h+.08,.971,satin);
    m.box(0,h*.5,0,1.08,h+.087,.144,satin);
    m.box(-.058,h*.5,0,.02,h+.093,.98,trim);
    const bow=m.local(0,h+.07,0,.22);
    for(const side of [-1,1]){
      const path=[[0,0],[.11,.16],[.26,.24],[.37,.215],[.38,.12],[.21,.03],[0,.01]];
      for(let j=1;j<path.length;j++){
        const [a,b]=path[j-1],[c,d]=path[j];
        bow.quad([side*a,b,-.065],[side*c,d,-.065],[side*c,d,.065],[side*a,b,.065],
          j===2||j===3?trim:satin);
      }
      bow.quad([0,.02,.02],[side*.08,.03,.01],[side*.34,-.008,.25],[side*.25,-.006,.32],satin);
      bow.tri([side*.25,-.006,.32],[side*.29,-.005,.28],[side*.32,-.008,.402],satin);
    }
    bow.ell(0,.052,0,.108,.085,.107,satin,5,3);
    if(s>1.1){
      // Embossed snowflakes on the red parcel facing the trail.
      for(const side of [-1,1]){
        const cx=.29*side,cy=.374;
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          const point=(x,y)=>[cx+x*cos(a)+y*sin(a),cy+y*cos(a)-x*sin(a),.455];
          m.quad(point(-.009,0),point(.009,0),point(.009,.138),point(-.009,.138),trim);
          for(const d of [-1,1])m.quad(point(0,.085),point(.046*d,.115),point(.046*d,.097),point(0,.066),trim);
          m.tri(point(-.018,.138),point(.018,.138),point(0,.164),satin);
        }
      }
    }
  }
  for(let j=1;j<14;j++){
    const a=.49+j*T/14,r=2.59+random()*.33;
    gift(sin(a)*r,cos(a)*r,.64+random()*.41,-a+random()*.55,j%4,.52+random()*.78);
  }
  gift(-.17,3.46,.71,.12,2,.83);
  gift(.53,3.71,.51,.33,1,.68);
  gift(1.65,3.02,1.24,-.36,0,.86);
  gift(2.67,2.7,.67,.2,3,.96);
  shine(f,1.68,1.55,3.05,'#ffbf49',1.09);

  function satinBow(m){
    for(const side of [-1,1]){
      const P=(x,y,z)=>[x*side,y,z];
      const a=P(.04,.02,0),b=P(.45,.235,-.03),c=P(.5,-.14,.07),d=P(.26,.035,.23);
      m.tri(a,b,d,'!e53744');m.tri(b,c,d,'!ff6754');m.tri(a,d,c,'!b51635');
      m.beam(b,c,.027,.018,'!ffbd52',4,false);
      m.quad(a,c,P(.27,-.17,.1),P(.16,-.1,.11),'!771631');
      const E=P(.16,-.37,.04),F=P(.39,-.29,.10);
      m.quad(a,P(.19,0,0),F,E,'!b1112f');
      m.tri(E,F,P(.17,-.65,.08),'!e53443');
      m.tri(P(.29,-.33,.07),F,P(.44,-.56,.13),'!ff5341');
    }
    m.ell(0,.008,.119,.13,.13,.12,'#ffa622',6,3);
    spark(m,-.02,.03,.24,.085,'!ffffdc');
  }
  // Overlapping whorls of six-ribbed fans. The snow has its own irregular
  // overhang so it catches the sky rather than following the outline exactly.
  const pine=['#0f514f','#11665c','#0e5f55','#195a55','#196f63'];
  const needles=['#228375','#369477','#228a75','#3d9174','#217761'];
  const snow=['#c2e9ff','#c5e4f9','#d9f3ff','#c7ddff'];
  const layers=[
    [1.65,4,20],[2.91,3.57,18],[4.19,3.19,17],[5.43,2.77,15],
    [6.65,2.38,13],[7.81,1.98,12],[8.91,1.54,10],[9.94,1.15,9],[10.86,.715,7]
  ];
  // Wind the luminous braid continuously up the tree, with a little droop
  // between its knots. Its height also defines clearance for the ornaments.
  const turns=5.16;
  const wireY=a=>1.92+a*1.82/T+.21*cos(4*a+.15);
  const wireR=y=>4.24-.346*(y-1.65)-.32*max(0,y-10.85);
  for(const [level,[y,r,n]] of layers.entries()){
    const start=level*.73,tip=level===8,scale=min(1,r*.79),h=min(2.74,11.64-y);
    f.tube(0,y,0,r*.89,tip?0:r*.33,h,'#104348',n);
    for(let j=0;j<n;j++){
      const a=start+j*T/n,dy=random()*.37-.15,len=.077+.19*random(),shift=random()*.12;
      const drift=random()*.16+.08, snowline=random()*.18-.14;
      const tint=pick(pine),rim=pick(needles),ice=pick(snow);
      let prev;
      for(let k=0;k<=6;k++){
        const t=k/6,theta=a+(t-.5)*T/n,lobe=sin(t*PI);
        const tipLen=(k%2?.09:-.045)*scale;
        const root=at(theta,tip?0:r*.39,y+h);
        const shoulder=at(theta,.708*r+scale*lobe*.145,y+h*.436+(.055+dy)*lobe);
        const ridge=at(theta,.808*r+scale*lobe*.14,y+h*.212+(dy+.13)*lobe);
        const flakes=at(theta+shift*.08*lobe,.827*r+scale*lobe*.195+tipLen*.56,
          y+h*.252+(dy+snowline*.65+drift)*lobe+random()*.06);
        const skirt=at(theta+shift*.1*lobe,.852*r+scale*lobe*.195+tipLen*.7,
          y+h*.217+(dy+snowline*.65+drift)*lobe);
        const lip=at(theta+shift*.12*lobe,.924*r+scale*lobe*len+tipLen,y+.135+(dy-.275)*lobe-tipLen);
        const toe=at(theta+shift*.12*lobe,.967*r+scale*lobe*len+tipLen,y+.195+(dy-.295)*lobe-tipLen*.6);
        const under=at(theta,.53*r,y+.21+dy*lobe);
        if(prev){
          const [p,q,s,b,c,d,e,u]=prev;
          if(tip)f.tri(shoulder,q,p,tint);
          else f.quad(root,p,q,shoulder,tint);
          f.quad(shoulder,q,s,ridge,k===4?rim:tint);
          f.quad(ridge,s,d,lip,tint);
          const needle=at(theta-.25*T/(6*n),.952*r+lobe*scale*(len+.115),y+.19+(dy-.26)*lobe-.055*k);
          f.tri(skirt,c,needle,k===3||k===4?rim:tint);
          if(k%2)f.tri(needle,c,d,'#134c45');
          f.quad(lip,d,e,toe,rim);
          f.quad(lip,under,u,d,'#103d46');
          if(k!==1&&k!==6||level>6){
            f.quad(shoulder,q,b,flakes,ice);
            f.quad(flakes,b,c,skirt,'#8fbddf');
          }else{
            f.tri(shoulder,q,k===1?flakes:b,ice);
          }
          const middle=at(theta-.5*T/(6*n),r*.98+scale*lobe*len,y+.08+(dy-.35)*lobe-.12*random());
          f.tri(toe,e,middle,k%2?rim:tint);
        }
        prev=[root,shoulder,ridge,flakes,skirt,lip,toe,under];
      }
    }
    const count=max(4,floor(n*.66));
    for(let j=0;j<count;j++){
      const a=(j+.21+level*.39)*T/count;
      const rad=(.149+random()*.098)*(.77+.23*scale);
      const low=level%2===0?.56:.43;
      let Y=y+low+.21*(random()-.5);
      const turn=Math.round((Y-wireY(a))/1.82);
      const clearance=Y-wireY(a+turn*T);
      if(abs(clearance)<.36)Y+=clearance<0?-.34:.34;
      const R=min(r+.135,wireR(Y)-.08);
      const m=f.local(...at(a,R,Y),-a);
      m.beam([0,rad,0],[0,rad+.31,-.25],.013,.016,'!ffcb6b',4,false);
      bauble(m,rad,(level+j*3)%4);
    }
  }

  const samples=290;
  const knots=new Set([0,5,25,40,61,79,106,114,138,157,181,202]);
  let prev;
  for(let i=-15;i<=samples;i++){
    const a=i*T*turns/samples,y=i<0?wireY(0)+.19*(cos(a*4)-1):wireY(a);
    const r=wireR(y)-max(0,-i-11)*.13;
    const width=.088+.026*cos(a*6)+.024*sin(a*2);
    const bottom=at(a,r+.007,y-width),fold=at(a,r+.055,y),top=at(a,r,y+width);
    if(prev){
      const [A,B,C]=prev;
      f.quad(A,bottom,fold,B,cos(4*a)>0?'!f89d28':'!d86423');
      f.quad(B,fold,top,C,sin(a*7)>.38?'!fff6a3':'!ffd059');
    }
    prev=[bottom,fold,top];
    if(knots.has(i)){
      satinBow(f.local(...at(a,r+.18,y),-a,1.06-.044*y));
      continue;
    }
    if(i%2)continue;
    const [x,Y,z]=at(a,r+.088,y-.025);
    const m=f.local(x,Y,z,-a);
    const size=.051+random()*.041;
    m.ell(0,0,0,size,size*1.18,size,'!fffbc9',4,2);
    if(i%6===0)spark(m,0,0,.053,size*2.23,'!fffdd9');
    shine(m,0,0,0,i%10?'#ffb12a':'#ffdb6b',.38+random()*.34);
  }
  // Solid, bevelled five-point star and floating star motes.
  f.tube(0,11.27,0,.17,.089,.75,'!ffc04d',8);
  const crown=f.local(0,12.37,0,-.29);
  for(let j=0;j<10;j++){
    function vertex(i,k,z){
      const r=(i%2?.532:1.17)*k,a=i*PI/5;
      return [sin(a)*r,cos(a)*r,z];
    }
    for(const side of [-1,1]){
      const a=vertex(j,1,0),b=vertex(j+1,1,0);
      const A=vertex(j,.77,.125*side),B=vertex(j+1,.77,.125*side);
      crown.quad(a,b,B,A,j%2?'!ff941f':'!ffdf56');
      crown.tri(A,B,[0,.013,.54*side],j%2?'!ffd733':'!fffba0');
      crown.tri(vertex(j,.5,.336*side),vertex(j+1,.5,.336*side),[0,.013,.587*side],'!ffffd3');
    }
  }
  shine(crown,0,0,0,'#ffab24',3.15);
  shine(crown,0,0,0,'#ffdf56',1.68);
  for(let i=0;i<8;i++){
    const a=i*T/8+.16,m=crown.local(...at(a,1.24+.29*random(),random()*1.3-.68),-a);
    spark(m,0,0,0,.065+.096*random(),'!fff58b');
    if(i%2)shine(m,0,0,0,'#ffdd4f',.43);
  }
};
