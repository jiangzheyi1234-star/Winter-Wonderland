// Starfrost Court — distances d run north from the lake (z = -d).
// The keep, chapel, arcades and cloisters are separate walkable volumes.
window.buildCitadel=function buildCitadel(g,env,firs){
  'use strict';
  const {PI,sin,cos,abs,min,max}=Math,tau=2*PI,both=[-1,1];
  const stone=g.mat('stone'),snow=g.mat('snow'),metal=g.mat('gold');
  const wall='#e3ddd2',limestone='#cbc4b8',trim='#f0eade',shadow='#a6a4a2',
    foundation='#878889',slate='#354a64',ridge='#263653',bronze='#9a7852',
    pewter='#665a50',oak='#5a473e',powder='#fcfbf7',blueIce='#9dc4d1';
  const pick=(k)=>.5+.5*sin(k*73.17+2.57*cos(k*7));
  const paneKind=g.mat('paint').kind;
  env.citadelSpires=[];
  env.citadelArcs=[];

  function masonry(x,d,w,l,h,c=wall){
    stone.box(x,h*.5,-d,w,h,l,c);
    env.wall(x,-d,w,l);
    env.walls.at(-1).h=h;
  }
  function tile(x,d,w,l,y,c,m=stone){
    m.quad([x-w/2,y,-d+l/2],[x+w/2,y,-d+l/2],
      [x+w/2,y,-d-l/2],[x-w/2,y,-d-l/2],c);
  }
  // A layered colour wash on the plaster. Since the sun sits behind the
  // ridge, the visible face is lit mainly by snow and pale reflected sky.
  // Narrow east-facing facets catch a stripe of low, honey-coloured light.
  function wash(m,a,b,c,d,low,high){
    const A=m.p(...a),B=m.p(...b),C=m.p(...c),D=m.p(...d);
    m.sink.add(A,B,C,low,low,high,paneKind);
    m.sink.add(A,C,D,low,high,high,paneKind);
  }
  const lerp=(a,b,t)=>a.map((x,j)=>x+(b[j]-x)*t);
  function plaster(a,n,offset,y,r,Y,R){
    const step=tau/n,point=(i,h,R)=>[R*cos(i*step+offset),h,R*sin(i*step+offset)];
    const interior=a.z< -57&&a.z> -84&&abs(a.x)<8;
    const palette=interior?[[99,117,139],[182,191,200],[217,207,181]]:
      [[74,96,130],[164,183,202],[255,216,155]];
    for(let i=0;i<n;i++){
      const ang=(i+.5)*step+offset+a.yaw;
      const east=cos(ang),key=max(0,min(1,(east-.363)*1.7));
      const bounce=.24+.098*cos(ang*2+1)+.22*east;
      const foot=lerp(palette[0],palette[1],max(.02,bounce));
      const middle=lerp(palette[0],palette[1],.66+east*.245);
      const ledge=lerp(palette[0],palette[1],.205+east*.11);
      const bands=[[0,lerp(foot,palette[2],key*.22)],
        [.63,lerp(middle,palette[2],key*.8)],
        [.924,lerp(middle,palette[2],key)],
        [1,lerp(ledge,palette[2],key*.47)]];
      const at=(i,t)=>point(i,y+(Y-y)*t,r+(R-r)*t);
      for(let j=1;j<bands.length;j++){
        const [u,c]=bands[j-1],[v,C]=bands[j];
        wash(a,at(i,u),at(i+1,u),at(i+1,v),at(i,v),c,C);
      }
    }
  }
  // Enter each change of section as a height, radius and incoming finish.
  function turn(a,n,knots,offset=0){
    for(let j=1;j<knots.length;j++){
      const [v,r]=knots[j-1],[y,R,c,k]=knots[j];
      if(!k&&c===wall&&y-v>2.5)plaster(a,n,offset,v,r,y,R);
      else (k?a.mat(k):a).tube(0,v,0,r,R,y-v,c,n,offset,false);
    }
  }
  function radial(a,r,w,z,c,n=36){
    const p=(i,R)=>[R*cos(tau*i/n),R*sin(tau*i/n),z];
    for(let i=0;i<n;i++)a.quad(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),c);
  }
  // Folded glass with a quiet reflection of the morning sky, or a candle
  // behind the shutters. Only the flame of a lantern emits light.
  function lancet(a,x,y,z,w,h,lit=false,detail=false){
    const m=a.local(x,y,z),r=w/2,shoulder=h-min(h*.44,w*.86);
    const head=detail?7:4,outline=[[-r,0]];
    for(let i=0;i<=head*2;i++){
      const u=abs(i/head-1);
      outline.push([(i<head?-1:1)*r*u*(2-u),shoulder+(h-shoulder)*(1-u)]);
    }
    outline.push([r,0]);
    const at=(i,t,d)=>{
      const [u,v]=outline[i];
      return [u*t,v+(v/h-.5)*(t-1)*w,d];
    };
    const center=m.p(0,.52*h,.035);
    const tone=pick(1.84*m.x+.371*m.y-.639*m.z);
    const low=lit?[172+20*tone,112+23*tone,63]:[40,58,77],
      high=lit?[236,180+18*tone,122]:[104+17*tone,146+12*tone,173+12*tone],
      middle=lit?[238+14*tone,178+32*tone,115+36*tone]:[56+12*tone,82+15*tone,104+16*tone];
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length;
      const rim=(t,d,T,D,c)=>m.quad(at(i,t,d),at(j,t,d),at(j,T,D),at(i,T,D),c);
      rim(1.28,0,1.15,.104,i%3?trim:wall);
      rim(1.15,.104,1,.042,i<head?shadow:limestone);
      rim(1,.042,.916,.048,ridge);
      const color=k=>lerp(low,high,(outline[k][1]/h)**1.65);
      m.sink.add(m.p(...at(i,.916,.034)),m.p(...at(j,.916,.034)),center,color(i),color(j),middle,paneKind);
    }
    m.box(0,-.076,.08,w*1.42,.142,.312,limestone);
    const bar=(A,B,r,col=ridge)=>m.beam([...A,.064],[...B,.064],r,r,col,4,false);
    if(w>.58)bar([0,0],[0,h-.04],.023);
    for(let j=1;j<=Math.ceil(shoulder/1.74);j++){
      const v=shoulder*j/Math.ceil(shoulder/1.74);
      bar([-.46*w,v],[.46*w,v],.021);
    }
    if(m.z> -56&&m.y<9.01){
      const sill=m.mat('snow');
      sill.box(0,.02,.127,w*1.413,.078,.285,powder);
      if(detail)rime(sill,.288*w,-.04,.276,.673);
      const a=m.mat('paint');
      if(!lit){
        const v=shoulder*.724;
        a.tri([-.44*w,v-.177*w,.057],[.437*w,v+.19*w,.057],[.437*w,v+.399*w,.057],'#668398');
      }
    }
    if(!detail)return;
    for(const s of both){
      bar([0,shoulder-.35*w],[s*.43*w,shoulder],.034,limestone);
      bar([s*.43*w,shoulder],[0,shoulder+.446*w],.027,limestone);
      bar([s*.258*w,.03],[s*.258*w,shoulder+.145*w],.015);
      m.box(s*.567*w,shoulder,.114,.235*w,.135,.139,trim);
    }
    m.box(0,-.009,.144,w*1.38,.059,.259,trim);
  }
  // A small handful of icicles hanging from the leeward edge of a drift.
  function rime(m,x,y,z,scale){
    const a=m.local(x,y,z,0,scale).mat('ice');
    for(const [u,r,h] of [[-.22,.05,.29],[-.104,.065,.42],[0,.083,.76],[.14,.058,.33],[.201,.04,.21]]){
      a.tube(u,-h,0,0,r,h+.02,blueIce,5,0,false);
      a.tri([u,-h,0],[u-r*.69,0,r*.71],[u-r*.28,0,r*.91],powder);
    }
  }
  function lantern(a,x,y,z,scale=1){
    const m=a.local(x,y,z,0,scale).mat('gold');
    turn(m,6,[[-.28,.073],[-.11,.268,pewter],[0,.244,bronze],
      [.6,.26,'!e6ad6b'],[.65,.31,pewter],[.856,.083,pewter],[.934,.038,bronze]]);
    for(let j=0;j<6;j++){
      const v=[.257*cos(tau*j/6),0,.257*sin(tau*j/6)];
      m.beam(v,[v[0],.61,v[2]],.022,.026,pewter,4,false);
    }
  }

  // An octagonal slate roof. The leading side catches powder in long
  // windblown fans. Bare slate remains visible under the snow and at the hip.
  function roof(a,n,r,h,seed){
    const k=a.mat('fabric'),cap=a.mat('snow');
    const profile=[[0,r*1.1],[.133,r*1.133,oak],[.235,r*1.126,slate],
      [h*.118,r*.855],[h*.312,r*.586],[h*.692,r*.255],[h*.956,r*.043],[h,r*.026]];
    const tints=['#425970','#526a86','#405a72','#436688','#536d89'];
    turn(k,n,profile.slice(0,3),PI/n);
    const pt=(i,j,lift=0)=>{
      const [y,w]=profile[j],t=(i+.5)*tau/n;
      return [sin(t)*(w+lift),y,cos(t)*(w+lift)];
    };
    const blend=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t);
    // Streaks of snow follow one prevailing wind across whole roof faces.
    // Their upper break varies continuously around the eave, avoiding
    // identical stripes on every facet of the slate cone.
    function drift(q){
      const t=(q+.5)*tau/n,wind=.5+.5*cos(t+1.426+.15*sin(seed));
      return min(6.72,2.69+3.819*wind**3+.21*sin(t*4+seed)
        +.453*pick(seed+Math.round(q*5)%(n*5)));
    }
    for(let i=0;i<n;i++){
      const shade=tints[(i+Math.floor(seed))%tints.length];
      const sample=(u,j)=>blend(pt(i,j,.047),pt(i+1,j,.047),u);
      for(let j=2;j<profile.length-1;j++){
        const A=pt(i,j),B=pt(i+1,j),C=pt(i+1,j+1),D=pt(i,j+1);
        const light=.5+.5*sin((i+1)*tau/n);
        const low=lerp([41,69,97],[91,119,149],light);
        const high=lerp([63,89,116],[145,160,174],light);
        if(j===2)k.quad(A,B,C,D,shade);
        else wash(k,A,B,C,D,lerp(low,high,(j-3)/4),lerp(low,high,(j-2)/4));
        if(j===3||j===4){
          const rows=j===3?5:9;
          for(let v=1;v<rows;v++){
            const t=v/rows,pos=(i,h)=>blend(pt(i,j,.012),pt(i,j+1,.012),t+h);
            k.quad(pos(i,0),pos(i+1,0),pos(i+1,.011),pos(i,.011),slate);
          }
        }
        if(j>2&&j<6)k.beam(A,D,.022,.012,ridge,4,false);
        for(let t=0;t<5;t++){
          const u=t/5,v=(t+1)/5;
          const l=min(1,max(0,drift(i+u)-j)),r=min(1,max(0,drift(i+v)-j));
          if(!l&&!r)continue;
          const p=sample(u,j),q=sample(v,j);
          const a=blend(p,sample(u,j+1),l),b=blend(q,sample(v,j+1),r);
          if(l&&r)cap.quad(p,q,b,a,powder);
          else cap.tri(p,q,l?a:b,powder);
        }
      }
    }
    turn(a.mat('gold'),8,[[h-.41,r*.057],[h-.106,r*.053,pewter],[h,.091,bronze],
      [h+.13,.055,pewter],[h+.83,.001,pewter]]);
    return profile;
  }
  function dormer(a,y,z,w){
    const b=a.local(0,y,z,0,w);
    b.box(0,.383,-.36,1,.803,.83,wall);
    for(const q of both){
      const p=[.602*q,.726,.12],r=[0,1.417,.12];
      b.tri(p,r,[0,.726,.12],trim);
      b.quad(p,r,[0,1.417,-1.25],[.602*q,.726,-1.25],slate);
      b.mat('snow').quad([p[0],.792,.161],[0,1.48,.161],[0,1.48,-1.25],[p[0],.792,-1.25],powder);
      b.beam(p,r,.067,.058,limestone,5,false);
    }
    lancet(b,0,.156,.136,.423,.797,false);
  }
  // All shaft and roof sections participate in the same flight collider.
  function tower(x,d,r,eave,tip,keep=false){
    const n=keep?12:8,m=stone.local(x,0,-d);
    const shaft=r*.918,face=shaft*cos(PI/n),w=shaft*sin(PI/n)*.78;
    const profile=[[.005,r*1.029],[.56,r*1.029,foundation],[.917,r,shadow],
      [1.144,r,limestone],[1.264,shaft,trim],[eave-1.116,shaft,wall],
      [eave-.96,shaft+.083,limestone],[eave-.811,shaft+.071,trim],
      [eave-.33,r*1.034,limestone],[eave-.15,r*1.035,shadow],[eave,r*1.102,trim]];
    turn(m,n,profile,PI/n);
    env.block(x,-d,r*1.01);
    const floors=max(1,Math.floor((eave-1.6)/4.35)),step=(eave-2.45)/floors;
    for(let k=1;k<floors;k++){
      const y=1.134+step*k;
      const prominent=k===floors-1;
      turn(m,n,[[y,shaft],[y+.088,shaft+.097,shadow],
        [y+.186,shaft+.096,trim],[y+.26,shaft,prominent?powder:wall]],PI/n);
    }
    for(let i=0;i<n;i++){
      const bay=m.local(0,0,0,i*tau/n);
      for(let j=0;j<floors;j++){
        const upper=j===floors-1,lit=pick(2.61*d+i*5+j+3*x)>.905;
        const width=min(w*(upper?1.14:.84),1.61),h=min(.656*step,width*2.63);
        if(!upper&&i%2&&floors>3&&j%2===0)continue;
        lancet(bay,0,1.35+(j+.5)*step-h*.5,face+.011,width,h,lit,d<60&&j===0);
      }
      const rib=m.local(0,0,0,(i+.5)*tau/n);
      rib.box(0,.5*eave,shaft,.28,eave-1.12,.145,limestone);
      rib.box(0,eave-.95,shaft+.025,.386,.32,.243,trim);
      if(d<60){
        for(let j=1;j<eave-2;j++){
          rib.box(0,j+.452,shaft+.077,j%2 ? .317 : .379,.942,.063,j%2?wall:limestone);
        }
      }
      if(d<60&&cos(rib.yaw)>.15){
        rime(rib,0,eave+.201,r*1.12,.86*pick(i+d)+.59);
      }
      if(i%2===0&&!keep&&r>3.1&&tip-eave>7.45){
        dormer(bay,eave+(tip-eave)*.105,.787*r,min(.32*r,1.52));
      }
    }
    const outline=profile.map(([y,R])=>[y,R]);
    let roofR=r,roofBase=eave;
    if(keep){
      // Recess the belfry behind a sloping ledge. Narrow dark openings
      // give the lantern a distinct silhouette against the morning sky.
      const top=m.local(0,eave,0);
      const loft=[[0,1.102*r],[.21,1.144*r,oak],[.382,1.147*r,slate],
        [1.736,.738*r,powder,'snow'],[1.854,.736*r,trim],[2.129,.632*r,limestone],
        [7.025,.632*r,wall],[7.209,.673*r,trim],[7.417,.706*r,limestone]];
      turn(top,n,loft,PI/n);
      for(const [y,R] of loft.slice(1))outline.push([eave+y,R]);
      for(let i=0;i<n;i++){
        const b=top.local(0,0,0,tau*i/n);
        lancet(b,0,2.72,.632*r*cos(PI/n)+.019,1.091,3.76,i===n-1);
        const rib=top.local(0,0,0,tau*(i+.5)/n);
        rib.box(0,4.556,.631*r,.274,5.01,.375,trim);
        rib.box(0,2.227,.65*r,.427,.644,.386,limestone);
      }
      roofR=.664*r;
      roofBase=eave+7.417;
    }
    const top=roof(m.local(0,roofBase,0),n,roofR,tip-roofBase,d+abs(x));
    for(const [y,R] of top.slice(1))outline.push([roofBase+y,R]);
    env.citadelSpires.push({x,d,r,base:0,tip,profile:outline});
  }

  function pier(x,d,r,h){
    const m=stone.local(x,0,-d);
    env.block(x,-d,r*1.28);
    env.walls.at(-1).h=h;
    turn(m,12,[[.014,r*1.27],[.264,r*1.27,foundation],[.326,r*1.2,trim],
      [.647,r*1.02,limestone],[.782,r*1.053,trim],[.939,r*.788,shadow],
      [h-.926,r*.713,wall],[h-.82,r*.857,limestone],[h-.687,r*.852,trim],
      [h-.295,r*1.16,limestone],[h-.185,r*1.244,trim],[h,r*1.244,wall]]);
    m.box(0,h-.079,0,r*2.56,.198,r*2.56,trim);
    for(let j=0;j<6;j++){
      const b=m.local(0,0,0,tau*j/6);
      b.beam([0,.826,r*.734],[0,h-.66,r*.666],r*.142,r*.126,trim,7,false);
    }
  }
  // Continuous stone soffits with recessed joints between the voussoirs.
  // The shape below each opening matches the walkable span in control.js.
  function arch(a,w,depth,spring,peak,top){
    const r=w/2,l=depth/2,n=w>9?16:10;
    const point=(i,s=0,z=0)=>{
      const t=1-abs(i/n-1);
      return [(i<=n?-1:1)*(r+s)*(1-t*t),spring+(peak-spring+s)*t,z];
    };
    for(let i=0;i<2*n;i++){
      a.quad(point(i,0,-l),point(i+1,0,-l),point(i+1,0,l),point(i,0,l),shadow);
      for(const s of both){
        const p=(i,x,z)=>point(i,x,s*(l+z)),u=p(i,0,0),v=p(i+1,0,0);
        wash(a,u,v,[v[0],top,s*l],[u[0],top,s*l],[139,156,177],[190,198,201]);
        const band=(x,z,X,Z,c)=>a.quad(p(i,x,z),p(i+1,x,z),p(i+1,X,Z),p(i,X,Z),c);
        band(-.016,.012,.071,.093,shadow);
        band(.071,.093,.171,.097,trim);
        band(.171,.097,.224,.031,limestone);
        band(.224,.031,.449,.131,i%3===1?limestone:wall);
        band(.449,.131,.549,.141,trim);
        band(.549,.141,.587,.006,shadow);
      }
    }
    a.box(0,top+.086,0,w+.23,.176,depth+.29,trim);
    a.box(0,top+.184,0,w+.31,.089,depth+.39,limestone);
  }
  // A wheel of dark leaded glass. The pale stone tracery is raised from the
  // deep reveal and the six narrow petals are lit by the sky behind them.
  function rose(a,x,y,z,r){
    const m=a.local(x,y,z,0,r),p=(t,R,h)=>[R*cos(t),R*sin(t),h];
    for(let j=0;j<48;j++){
      const t=tau*j/48,u=tau*(j+1)/48;
      const band=(r,h,R,H,c)=>m.quad(p(t,r,h),p(u,r,h),p(u,R,H),p(t,R,H),c);
      band(1.125,0,1.063,.066,limestone);
      band(1.063,.066,1,.074,j%4?trim:wall);
      band(1,.074,.89,.014,shadow);
      m.tri(p(t,.89,.012),p(u,.89,.012),[0,0,.016],ridge);
    }
    radial(m,.921,.04,.041,trim);
    for(let j=0;j<6;j++){
      const t=tau*j/6+PI/2;
      const petal=(i,u,h)=>p(t+.395*u*sin(i*tau/16),.523+.344*u*cos(i*tau/16),h);
      for(let i=0;i<16;i++){
        const A=petal(i,1,.07),B=petal(i+1,1,.07);
        m.quad(A,B,petal(i+1,.846,.054),petal(i,.846,.054),wall);
        const tint=j%2?[91,137,155]:[86,116,145];
        const shade=k=>lerp([46,62,82],tint,.55+.415*sin(t+k*tau/16));
        m.sink.add(m.p(...petal(i,.846,.053)),m.p(...petal(i+1,.846,.053)),m.p(...p(t,.53,.021)),
          shade(i),shade(i+1),[122,169,181],paneKind);
      }
      m.beam(p(t,.196,.08),p(t,.837,.08),.012,.012,ridge,4,false);
      m.beam(p(t-.36,.523,.08),p(t+.36,.523,.08),.011,.011,ridge,4,false);
      const b=m.local(...p(t+PI/6,.687,.06));
      radial(b,.143,.028,.03,limestone,16);
      for(let k=0;k<8;k++){
        const p=i=>[.117*cos(i*PI/4),.117*sin(i*PI/4),.018];
        b.tri(p(k),p(k+1),[0,0,.028],k%2?'#7a8e94':'#859ba3');
      }
    }
    radial(m,.229,.053,.084,trim,28);
    radial(m,.161,.015,.083,limestone,28);
    for(let j=0;j<6;j++){
      m.tri([0,0,.071],p(j*PI/3,.168,.057),p((j+1)*PI/3,.168,.057),j%2?blueIce:'#7c959f');
    }
  }

  // Snow piles up asymmetrically beneath the eaves. Exposed tips of the
  // low juniper hedge and a few ochre seed heads soften the base course.
  function driftBank(x,d,w,seed){
    const a=snow.local(x,.015,-d);
    const m=a.mat('pine'),stalk=a.mat('wood');
    a.ell(0,-.061,0,w*.53,.265,.422,powder,10,4);
    for(let j=0;j<7;j++){
      const k=seed+j*2.48,t=pick(k),u=w*(j/6-.5),v=.227*sin(2*k);
      const r=.273+.334*t;
      if(t>.48)m.ell(u,.041,v,r,.813*r,.751*r,'#56746b',7,4);
      a.ell(u,r*.61-.081,v+.043,r*1.075,.55*r,.794*r,powder,8,4);
      if(t>.68)continue;
      for(let i=0;i<6;i++){
        const s=pick(i*.1+k)-.5,h=.257+pick(k+i)*.449;
        const p=[u+.048*s,.078,.372+v],q=[u+.45*s,h,.359+v+.101*sin(i)];
        stalk.tri(p,[p[0]+.037,p[1],p[2]-.021],q,i%2?'#ae9165':'#887358');
        if(i%2===0)stalk.tri(q,[q[0]-.049,q[1]-.083,q[2]],[q[0]+.013,q[1]-.164,q[2]+.023],'#bf9c67');
      }
    }
  }
  // The paved gardens and the chapel's stone floor.
  for(const s of both){
    tile(s*19.2,69.5,22.5,32,.052,'#d9dfe0',snow);
    tile(s*19.1,66,22.5,5,.057,'#e2e1de');
    tile(s*23.7,61,4,20,.062,'#c9cdce');
    env.step(s*19.1,-69.5,22.5,32,.062);
  }
  tile(0,65,16,36,.075,shadow);
  env.step(0,-65,16,36,.1);
  env.step(0,-64,6,34,.14);
  env.step(0,-65.8,8.1,8.1,.196);
  env.step(0,-65.8,2.31,2.31,.215);
  for(let d=48;d<83;d+=2)for(let x=-7;x<8;x+=2){
    tile(x,d,1.973,1.973,.093,(d+x+1)%4?'#d8d6ce':'#c8c9c5');
  }
  const cloth=g.mat('fabric');
  tile(0,64,5.39,34,.114,ridge,cloth);
  tile(0,64,5.13,34,.123,'#b3a38a',cloth);
  tile(0,64,5.047,34,.129,'#4f6572',cloth);
  for(const s of both){
    tile(s*2.17,64,.036,34,.136,'#9d998a',cloth);
    tile(s*2.12,64,.015,34,.136,'#9d998a',cloth);
  }
  const cd=65.8;
  for(const [r,y,c] of [[4.28,.149,slate],[4.18,.156,wall],[3.97,.161,shadow],
    [3.87,.166,wall],[3.36,.171,'#9eaaa9'],[3.24,.177,'#718594']]){
    stone.disc(0,y,-cd,r,r,c,60);
  }
  for(let j=0;j<12;j++){
    const b=stone.local(0,.184,-cd,tau*j/12);
    for(const s of both){
      b.tri([0,0,.59],[s*.38,0,1.98],[0,0,3.14],s<0?'#b2b8b2':'#9caaa9');
    }
  }
  stone.disc(0,.193,-cd,1.07,1.07,limestone,24);
  stone.disc(0,.197,-cd,.94,.94,ridge,24);
  snow.disc(0,.202,-cd,.86,.86,wall,24);

  // A tall rear keep flanked by uneven shoulders. Lower roofs widen out
  // into the landscape, leaving small patches of sky between each silhouette.
  tower(0,90.95,5.79,30.5,54.6,true);
  for(const s of both){
    const east=s>0;
    tower(s*7.41,85.84,2.45,east?20:25.23,east?30.14:38.7);
    tower(s*16.2,81.83,4.1,east?24.5:17.9,east?41.3:30.3);
    tower(s*25.13,87.7,3.29,east?14.8:19.4,east?25.3:32.6);
    tower(s*8.02,52.45,2.57,east?14.73:16.81,east?21.75:25.6);
    tower(s*16.45,52.33,3.74,east?11.31:12.67,east?17.82:21.24);
    tower(s*28.85,54.94,3.34,east?9.1:8.4,east?15.19:13.8);

    masonry(s*15.2,86.3,21.4,5.9,10.42);
    stone.box(s*15.2,10.53,-86.3,21.81,.35,6.38,limestone);
    snow.box(s*15.2,10.79,-86.3,21.83,.22,6.49,powder);
    for(const side of both){
      const gallery=stone.local(s*15.2,0,-86.3+side*2.96,side<0?PI:0);
      for(let j=-3;j<=3;j++)lancet(gallery,j*2.76,3.11,0,1.39,5.16,j===2);
    }
    masonry(s*12.3,52.7,6.35,2.9,9.1);
    stone.box(s*12.3,.5,-52.7,6.44,.998,3.13,foundation);
    stone.box(s*12.3,1.09,-52.7,6.47,.16,3.2,limestone);
    stone.box(s*12.3,9.23,-52.7,6.55,.31,3.15,trim);
    const wing=stone.local(s*12.3,9.442,-52.7);
    for(const q of both){
      wing.quad([-3.51,0,q*1.871],[3.51,0,q*1.871],[3.51,2.247,0],[-3.51,2.247,0],slate);
      wing.mat('snow').quad([-3.5,.084,q*1.922],[3.5,.084,q*1.922],
        [3.5,2.368,0],[-3.5,2.368,0],powder);
      wing.box(0,.036,q*1.833,7.06,.174,.224,trim);
    }
    wing.mat('snow').box(0,2.325,0,7.05,.161,.283,powder);
    dormer(wing,.372,1.733,1.156);
    for(const q of both)lancet(stone,11.66*s+q*.684,2.31,-51.23,.944,4.89,q===1&&east,true);
    driftBank(16.43*s,48.571,3.973,3*s);
    driftBank(28.71*s,51.739,3.469,6*s);
    driftBank(7.394*s,47.702,1.796,11*s);
    driftBank(11.927*s,51.171,2.634,7*s);
    // The two open side gates leave the mountains visible from the court.
    arch(stone.local(s*23.28,0,-53),9.33,1.71,4.11,7.65,8.37);
    snow.box(s*23.28,8.718,-53,9.68,.29,2.21,powder);
    for(const x of [20,26.56])pier(s*x,53,.65,4.4);
    for(const d of [60.13,71.66]){
      masonry(s*28.91,d,.99,5.33,2.08,wall);
      snow.box(s*28.91,2.12,-d,1.16,.27,5.68,powder);
    }
    masonry(s*29.03,80.65,1.38,8.87,4.31,limestone);
    snow.box(s*29.03,4.46,-80.65,1.61,.36,9.23,powder);
    masonry(s*26.92,84.45,4.55,1.44,4.31,limestone);

    // Deep side arcades and the ribbed vault above the nave.
    const bays=[52.7,59.65,66.6,73.55,80.5];
    for(let i=1;i<bays.length;i++){
      const d=bays[i];
      pier(s*6.55,d,.82,7.5);
      arch(stone.local(s*6.55,0,-d+3.475,PI*.5),6.95,1.23,7.21,10.15,11.26);
      metal.beam([s*6.04,3.03,-d],[s*5.47,3.39,-d],.085,.069,pewter,6);
      lantern(g,s*5.47,3.41,-d);
    }
    const vault=(k,d,h)=>{
      const t=k/10;
      return [8.47*s*t,16.31-4.99*t**2.07+h,-d];
    };
    for(let j=0;j<10;j++){
      const layer=(mesh,h,c)=>mesh.quad(vault(j,50,h),vault(j+1,50,h),vault(j+1,85,h),vault(j,85,h),c);
      layer(snow,0,powder);
      layer(stone,-.223,'#d6d3c8');
    }
    stone.box(s*7.16,11.16,-67.35,2.72,.35,34.8,limestone);
    snow.box(s*8.16,11.399,-67.35,.94,.193,34.8,powder);
    for(let i=0;i<bays.length;i++){
      const d=bays[i];
      for(let j=0;j<10;j++){
        stone.beam(vault(j,d,-.226),vault(j+1,d,-.226),.20,.196,limestone,7,false);
        if(i===0)continue;
        for(const side of both){
          const a=k=>vault(k,d-3.475+side*3.475*k/10,-.29);
          stone.beam(a(j),a(j+1),.103,.103,trim,6,false);
        }
      }
      if(i%2===0)rime(stone,8.49*s,11.394,-d,.817);
    }
    // Entrance jambs, lantern corbels and the pair of tall windows.
    pier(s*5.45,48.84,.77,7.4);
    const gate=stone.local(s*6.88,0,-48.85);
    masonry(s*6.88,48.85,3.61,1.99,11.86);
    wash(gate,[-1.794,1,.998],[1.794,1,.998],[1.794,11.63,.998],[-1.794,11.63,.998],
      [127,146,166],s>0?[199,203,198]:[183,192,200]);
    gate.box(0,.46,.08,3.72,.91,2.15,foundation);
    gate.box(0,.98,.08,3.764,.173,2.23,trim);
    for(const v of both){
      turn(gate.local(v*1.424,0,.972),12,[[.03,.557],[.814,.55,foundation],
        [1.24,.446,limestone],[1.38,.328,trim],[9.14,.318,wall],[9.42,.414,limestone],
        [9.61,.493,trim],[11.65,.375,wall]]);
    }
    // Carved quoins at each corner of the portal catch narrow rims of sun.
    for(let i=0;i<12;i++){
      gate.box(1.53*s,1.628+i*.841,.956,i%2 ? .489 : .816,.798,.169,i%3?limestone:wall);
    }
    gate.box(0,9.658,1.091,3.814,.176,.548,trim);
    gate.mat('snow').box(0,9.785,1.092,3.797,.131,.525,powder);
    gate.box(0,10.13,1.008,3.531,.327,.144,limestone);
    // Three shadowed niches mark each jamb without competing with the rose.
    for(let j=-1;j<=1;j++){
      const u=.724*j;
      gate.box(u,10.81,1.022,.413,.915,.083,limestone);
      gate.tri([u-.207,11.261,1.064],[u+.207,11.261,1.064],[u,11.579,1.064],limestone);
      for(const t of both){
        gate.box(u+t*.247,10.803,1.084,.065,.95,.123,trim);
        gate.beam([u+t*.242,11.244,1.094],[u,11.616,1.094],.046,.042,trim,4,false);
      }
    }
    lancet(gate,0,2.07,1.009,1.475,6.81,false,true);
    metal.beam([s*5.45,2.39,-48.63],[s*5.16,2.89,-47.77],.087,.116,pewter,6);
    lantern(g,s*5.16,2.933,-47.77,1.38);
  }
  arch(stone.local(0,0,-48.88),10.39,2.13,6.37,10.53,11.55);
  // Two small sunken quatrefoils lighten the solid spandrels.
  for(const s of both){
    const crest=stone.local(s*3.745,10.425,-47.773);
    radial(crest,.704,.091,.031,trim,24);
    radial(crest,.614,.077,.024,shadow,24);
    for(let j=0;j<4;j++){
      const t=PI*j*.5;
      const b=crest.local(.257*cos(t),.257*sin(t),.034);
      radial(b,.233,.079,.023,trim,16);
    }
  }
  stone.box(0,11.69,-49.12,17.28,.29,2.57,limestone);
  snow.box(0,11.858,-48.001,17.39,.167,.71,powder);
  // An ogee gable. The roof is capped with a continuous white drift
  // that follows the same curve as the lintel collision above the door.
  const facade=stone.local(0,0,-47.66);
  for(const s of both){
    const curve=(i,k,z)=>{
      const u=i/18;
      return [s*(8.86+k)*(1-u)**1.63,11.808+u*(11.43+k),z];
    };
    for(let j=0;j<18;j++){
      for(const z of [-3.41,-.16]){
        const a=curve(j,0,z),b=curve(j+1,0,z);
        const c=h=>lerp([168,182,203],[220,216,202],min(1,(h-11.8)/11));
        wash(facade,[0,a[1],z],a,b,[0,b[1],z],c(a[1]),c(b[1]));
      }
      const strip=(m,f,z,F,Z,c)=>m.quad(curve(j,f,z),curve(j+1,f,z),curve(j+1,F,Z),curve(j,F,Z),c);
      strip(facade.mat('snow'),.263,.25,.263,-3.56,powder);
      strip(facade,.263,.25,.07,.25,shadow);
      strip(facade,.07,.25,-.31,.198,trim);
      strip(facade,-.31,.198,-.51,.09,shadow);
      strip(facade,-.51,.09,-.92,.07,wall);
      strip(facade,-.92,.07,-1.045,-.04,shadow);
      strip(facade,-1.045,-.04,-1.263,-.167,shadow);
    }
    for(let i=1;i<4;i++)rime(facade,...curve(1.83*i,.176,.249),.96-.19*i);
    lancet(facade,s*4.224,12.178,-.129,.69,2.16);
    lancet(facade,s*5.343,12.178,-.129,.561,1.38);
  }
  rose(facade,0,15.263,-.113,2.788);
  lancet(facade,0,18.93,-.117,.67,2.044);
  metal.tube(0,23.31,-49.18,.142,.024,1.99,pewter,7);
  // Sanctuary and the wishing crystal. The glass is cut in two
  // orientations so the facets change value as the visitor moves.
  masonry(0,84,12.75,1.15,15.86);
  env.wall(0,-83.12,12.75,.88);
  env.block(0,-81,1.8);
  env.walls.at(-1).h=5.06;
  rose(stone,0,9.427,-83.329,3.251);
  for(const s of both){
    pier(s*4.378,83.37,.389,13.81);
    lancet(stone,5.454*s,2.17,-83.28,1.06,7.889,true,true);
    lancet(stone,2.82*s,1.12,-83.28,1.32,4.94,false,true);
  }
  const altar=stone.local(0,0,-81);
  turn(altar,12,[[0,1.815],[.512,1.695,shadow],[.64,1.528,trim],
    [.918,1.443,limestone],[1.802,.787,wall],[1.979,.923,bronze,'gold'],
    [2.337,1.167,trim]]);
  altar.disc(0,2.337,0,1.167,1.167,slate,12);
  const gem=altar.mat('glass');
  const point=(i,y,r,t=0)=>[r*sin((i+t)*PI/3),y,r*cos((i+t)*PI/3)];
  for(let i=0;i<6;i++){
    const a=point(i,3.214,.697),b=point(i+1,3.214,.697),
      c=point(i+1,4.25,.778,.3),d=point(i,4.25,.778,.3);
    gem.tri(a,b,[0,2.57,0],i%2?'#bddcdf':'#76a6b5');
    gem.tri(a,b,c,i%2?'#6893a2':'#86b6c6');
    gem.tri(a,c,d,i%2?'#c4dedd':'#83afc4');
    gem.tri(c,d,[0,5.153,0],i%2?'#d5e7ec':'#a6cdd3');
  }
  // A single bronze chandelier with opaline drops.
  metal.beam([0,16.19,-cd],[0,7.6,-cd],.064,.078,pewter,7,false);
  const lamp=metal.local(0,0,-cd);
  turn(lamp,24,[[8.73,2.493],[8.813,2.558,pewter],[8.972,2.558,bronze],[9.036,2.485,pewter]]);
  for(let i=0;i<12;i++){
    const b=lamp.local(0,0,0,tau*i/12);
    if(i%3===0)b.beam([0,13.804,0],[0,8.92,2.49],.038,.041,pewter,5,false);
    lantern(b,0,9.047,2.491,.677);
    b.mat('glass').tube(0,8.14,2.488,0,.106,.59,blueIce,5);
  }
  turn(lamp.mat('glass'),8,[[6.143,0],[7.362,.491,blueIce],[7.792,.139,trim]]);
  // Courtyards with low snow-bound fountains and evergreen shelter.
  for(const s of both){
    const gx=20.86*s,gz=-73.17;
    env.block(gx,gz,2.61);
    env.walls.at(-1).h=2.91;
    const well=stone.local(gx,0,gz);
    turn(well,12,[[.04,2.72],[.69,2.56,limestone],[.866,2.618,trim]]);
    well.mat('ice').disc(0,.873,0,2.59,2.59,blueIce,12);
    turn(well,10,[[.864,.766],[1.549,.326,limestone],[1.864,1.034,wall],[2.11,1.024,trim]]);
    well.mat('snow').ell(0,2.091,0,1.031,.157,1.031,powder,12,6);
    for(const [x,d,h] of [[13,58.65,5.62],[15.97,60.96,3.62],[26.11,58.4,4.52],
      [11.94,71.34,4.25],[13.72,74.04,3.94],[26.67,72.5,3.32]]){
      const a=(firs||g).local(s*x,0,-d,0,h);
      env.block(s*x,-d,.73,true);
      env.walls.at(-1).h=h+.21;
      tree(a.local(0,.036,0,d,.13),'fir',Math.round(x*2309+d));
    }
    for(const d of [62.34,69.4]){
      const x=15.1*s;
      const seat=g.local(x,0,-d,d<65?0:PI).mat('wood');
      env.wall(x,-d,3.08,.88);
      env.walls.at(-1).h=1.37;
      seat.box(0,.55,0,3.14,.19,.81,oak);
      seat.box(0,.98,-.4,3.14,.72,.13,oak);
      seat.mat('snow').box(0,1.37,-.4,3.21,.106,.19,powder);
      for(const k of both)seat.box(1.38*k,.29,0,.18,.54,.72,pewter);
    }
    for(const d of [63.11,69.06]){
      pier(s*28.89,d,.67,3.5);
      lantern(g,s*28.89,3.753,-d,1.25);
    }
  }
};
