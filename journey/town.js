// Snowbell village. The local +Z side of a chalet is its street frontage.
window.buildTown = function buildTown(g,env) {
  'use strict';
  const {abs,cos,sin,PI}=Math, q=PI/2;
  const dark='#34273d', pine='#14514d', oak='#865045', stave='#532d39', bronze='#c8794e',
    yellow='#ffbf59', snow='#d9e6ff', frost='#b2c9ee', brick='#ad5152', ice='#a3c0e3',
    lamp='!ffb344', light='!fff4a9', red='#da2046';
  const signs=[-1,1], roofs=[
    ['#9d2643','#6d2343','#ffcf97','#c92244'],
    ['#663853','#442535','#ffd8aa','#146458'],
    ['#2b8289','#244465','#f4eee5','#cf5255'],
    ['#735193','#422d61','#ffdcad','#228b94']
  ];
  // Lean tapers and star pendants use flat gilded faces with a raised center.
  function star(b,x,y,z,r,c=yellow,n=5) {
    const p=i=>[x+r*(i%2?.49:1)*sin(PI*i/n),y+r*(i%2?.49:1)*cos(PI*i/n),z];
    for(let i=0;i<2*n;i++) b.tri(p(i+1),p(i),[x,y,z+.16*r],i%2?c:light);
  }
  function lantern(b,x,y,z,k=1) {
    const a=b.local(x,y,z,0,k);
    a.tube(0,-.38,0,.16,.27,.15,dark,6,0,false);
    a.tube(0,-.23,0,.215,.25,.50,lamp,6,0,false);
    a.tube(0,.27,0,.34,.13,.22,dark,6);
    a.tube(0,.47,0,.13,.05,.13,yellow,6);
    for(const u of signs) a.beam([.21*u,-.26,0],[.25*u,.29,0],.026,.026,bronze,4,false);
    a.glow(0,0,0,'#ffae47',1.18);
  }
  function ribbon(b,x,y,z,w,dy,h,c) {
    for(let i=0;i<4;i++) {
      const sheet=(j,k)=>[x+w*j/4,y+dy*j/4-.12*sin(j*PI/3)-k*h*(1-j*.085),z+.17*sin(j*2)];
      b.quad(sheet(i,1),sheet(i+1,1),sheet(i+1,0),sheet(i,0),i%2?c:red);
    }
  }
  function flowerBox(b,x,y,z,w) {
    b.box(x,y,z,w,.3,.39,oak);
    b.box(x,y+.15,z,w+.085,.075,.45,bronze);
    for(let i=0;i<7;i++) {
      const X=x+(i-3)*w*.128,Y=y+.28+.065*sin(9*i+x);
      b.tri([X-.22,Y+.07,z],[X,Y-.2,z+.09],[X+.25,Y+.07,z],i%2?'#2d967b':pine);
      for(const s of signs) b.tri([X,Y-.09,z+.08],[X+s*.14,Y+.04,z+.14],[X,Y+.20,z+.12],
        i%3===0?'#fff5e5':i%3===1?yellow:'#ff5576');
    }
  }
  // Slim shutters and sashes keep even distant windows readable.
  function windowpane(b,x,y,z,c,width=1.35,h=1.56,flowers=false) {
    const l=x-width/2,r=x+width/2,t=y+h/2,d=y-h/2;
    function sheet(x0,y0,x1,y1,f,col) {
      b.quad([x0,y0,z+f],[x1,y0,z+f],[x1,y1,z+f],[x0,y1,z+f],col);
    }
    b.box(x,y,z+.035,width+.24,h+.24,.13,dark);
    sheet(l,d,r,t,.103,'!ffa655');
    sheet(l+.07,d+.07,r-.07,t-.07,.108,lamp);
    sheet(l+.07,d+.07,r-.07,y-.04,.11,'!ffe696');
    for(const s of signs) {
      const edge=x+s*width*.495,u=x+s*width*.24;
      b.tri([edge,d,z+.112],[u,d,z+.112],[edge,y+.08,z+.112],'#e36b3e');
      b.tri([edge,t,z+.112],[u,t,z+.112],[edge,y-.05,z+.112],'#d36040');
    }
    sheet(x-.055,d,x+.055,t,.116,stave);
    sheet(l,y-.04,r,y+.05,.12,stave);
    b.box(x,t+.16,z+.14,width+.48,.12,.38,stave);
    b.box(x,t+.26,z+.15,width+.50,.09,.38,snow);
    for(const s of signs) {
      const X=x+s*(width*.5+.285);
      b.box(X,y,z+.025,.33,h,.11,c);
      for (const i of signs)sheet(X-.15,y+i*h*.32-.03,X+.15,y+i*h*.32+.03,.084,bronze);
    }
    if(flowers)flowerBox(b,x,d-.18,z+.21,width+.25);
    else b.box(x,d-.15,z+.10,width+.38,.14,.35,bronze);
    b.glow(x,y,z+.13,'#ffc772',1.5);
  }
  function awning(b,z,y,width,c) {
    for(let i=0;i<9;i++) {
      const x0=width*(i/9-.5),x1=width*((i+1)/9-.5),
        color=i%2===0?c:'#fff0c1';
      b.quad([x0,y,z],[x0,y-.39,z+1.06],[x1,y-.39,z+1.06],[x1,y,z],color);
      b.quad([x0,y-.61,z+1.06],[x1,y-.61,z+1.06],[x1,y-.39,z+1.06],[x0,y-.39,z+1.06],color);
      b.tri([x0,y-.61,z+1.06],[(x0+x1)*.5,y-.74,z+1.06],[x1,y-.61,z+1.06],color);
    }
    for(const s of signs)b.beam([s*(width*.5-.1),y-1.1,z],[s*(width*.5-.1),y-.4,z+1],.055,.055,stave,5,false);
  }
  // Woven fir garlands, warm bulbs and velvet bows.
  function bow(b,x,y,z,k=1) {
    const a=b.local(x,y,z,0,k);
    for(const s of signs) {
      a.quad([0,.08,0],[s*.41,.257,.07],[s*.43,-.091,.16],[0,-.08,0],red);
      a.tri([0,0,.04],[s*.43,-.091,.16],[s*.28,-.165,.017],'#ad1935');
      a.quad([0,.05,0],[s*.13,-.032,0],[s*.33,-.46,.05],[s*.12,-.38,.12],'#c72439');
      a.tri([s*.12,-.38,.12],[s*.16,-.52,.14],[s*.23,-.41,.096],red);
    }
    a.ell(0,0,.11,.136,.135,.11,'#fc3545',6,3);
  }
  function swag(b,x1,x2,y,z,sag,n){
    const at=(i,j=0,k=0)=>[x1+i*(x2-x1)/n,y-sag*sin(i*PI/n)+j,z+.055*sin(i*PI/n)+k];
    for(let i=0;i<n;i++){
      b.beam(at(i),at(i+1),.121,.121,i%2?pine:'#174740',4,false);
      b.tri(at(i,0,.035),at(i+.56,-.213,.06),at(i+1,-.02,.11),'#236854');
      b.beam(at(i,-.02,.126),at(i+1,-.02,.126),.017,.017,'#ffae51',3,false);
      const p=at(i,-.086,.135);
      b.ell(...p,.057,.082,.057,i%3?'!ffdf69':'!fffbe1',4,2);
      if(i%2===1)b.glow(...p,'#ff9737',.39);
    }
    bow(b,...at(0,0,.15),.76);
    bow(b,...at(n,0,.15),.76);
  }
  function wreath(b,x,y,z,r) {
    const ring=i=>[x+r*sin(i*PI/8),y+r*cos(i*PI/8),z];
    for(let i=0;i<16;i++) {
      const p=ring(i);
      b.beam(p,ring(i+1),.31*r,.34*r,i%2?'#0c534b':'#158066',5,false);
      b.ell(p[0],p[1],z+.31*r,.109*r,.109*r,.105*r,i%2?light:'#ff3535',4,2);
    }
    bow(b,x,y+r,z+.25*r,1.45*r);
  }

  // Warm pastry shop. A bay high in the western slope looks onto the lake path.
  function pastryHouse(b,w,d,W,D,eave,peak) {
    const slope=b.local(-w,0,.26,q);
    const c='#663246';
    slope.box(0,6.08,.06,2.59,2.57,1.56,c);
    slope.box(0,6.27,.82,2.34,2.28,.19,'#ffd699');
    slope.tri([-1.21,7.17,.93],[1.21,7.17,.93],[0,8.65,.93],'#ffd699');
    slope.box(0,5.14,.97,2.74,.27,.61,stave);
    slope.box(0,5.31,.97,2.8,.14,.66,snow);
    windowpane(slope,0,6.27,.95,red,1.23,1.48);
    for(const s of signs) {
      const x=s*1.61;
      slope.box(s*1.18,6.18,.94,.17,1.92,.19,stave);
      for(const [h,color] of [[0,c],[.16,snow]]) {
        slope.quad([0,8.68+h,1.36],[x,7.05+h,1.36],[x,7.05+h,-3.82],[0,8.68+h,-3.82],color);
      }
      slope.quad([0,8.68,1.36],[x,7.05,1.36],[x,7.21,1.36],[0,8.84,1.36],frost);
      slope.quad([x,7.05,1.36],[x,7.05,-3.82],[x,7.21,-3.82],[x,7.21,1.36],frost);
      slope.beam([0,8.68,1.36],[x,7.05,1.36],.171,.174,stave,4,false);
      slope.beam([0,8.71,1.48],[x,7.08,1.48],.035,.035,'#ecac55',5,false);
      for(let i=1;i<=5;i++){
        const v=[x*i/5,8.61-1.63*i/5,1.5];
        slope.ell(...v,.077,.089,.077,light,4,2);
        slope.glow(...v,'#ffad4d',.49);
      }
    }
    star(slope,0,7.92,1.04,.30,light,6);
    // Timber infill and string lights mounted to the gable.
    for(const s of signs) {
      for(const u of [.33,.6,.83]){
        const x=w*u*s,h=(1-u)*(peak-eave);
        b.box(x,eave+h*.5,d+.047,.138,h,.16,stave);
      }
      for(const i of [0,1,2,3]) {
        const y=.84+i*.13;
        b.box(s*2.8,y,d+.033,2.4,.063,.08,bronze);
      }
      b.box(s*2.79,3.85,d+.04,2.52,.15,.19,stave);
      b.beam([s*1.46,3.08,d+.1],[s*1.97,3.82,d+.1],.085,.09,oak,4,false);
      const side=b.local(s*w,0,0,-s*q);
      side.box(0,3.92,.04,d*2,.22,.18,stave);
      for(const i of signs) {
        side.beam([0,3.1,.06],[i*.97,3.85,.06],.093,.099,stave,4,false);
        side.beam([i*(d-.11),3.16,.06],[i*(d-.92),3.85,.06],.093,.099,stave,4,false);
      }
      const start=[0,peak-.16,D+.06],end=[s*W,eave-.50,D+.06];
      b.beam(start,end,.12,.12,stave,5,false);
      for(let j=1;j<15;j++){
        const k=j/14,p=[end[0]*k,(1-k)*start[1]+k*end[1],D+.18];
        b.ell(...p,.06,.094,.06,j%3?'!ffef9d':'!fffef0',5,3);
        if(j%2)b.glow(...p,'#ffaf44',.44);
      }
      lantern(b,1.47*s,2.41,d+.42,.82);
    }
    // Cake-shop blade sign. A steaming cup in cut brass hangs on two chains.
    const sign=b.local(-w-1.47,3.516,1.08,.18);
    b.box(-w-1.26,4.39,1.08,2.66,.13,.14,stave);
    b.beam([-w,3.64,1.08],[-w-1.19,4.39,1.08],.083,.092,stave,5,false);
    for(const s of signs)sign.beam([s*.44,.91,0],[s*.44,.53,0],.029,.029,bronze,5,false);
    sign.box(0,0,0,1.77,1.02,.19,stave);
    for(const s of signs){
      const a=sign.local(0,0,0,s>0?0:PI);
      a.box(0,0,.098,1.69,.94,.048,'#f9ad4d');
      a.box(0,0,.123,1.62,.87,.041,'#103e4a');
      const gold='!ffdd77';
      for(const k of signs){
        star(a,k*.616,0,.167,.141,gold,4);
        a.beam([.082*k,.146,.159],[.125*k,.218,.159],.024,.023,gold,5,false);
        a.beam([.125*k,.218,.159],[.066*k,.33,.159],.023,.013,gold,5,false);
      }
      a.quad([-.28,.077,.157],[.21,.077,.157],[.14,-.219,.157],[-.2,-.219,.157],gold);
      a.box(-.027,-.279,.179,.67,.043,.041,gold);
      for(let i=0;i<6;i++){
        const at=j=>[.17+.17*sin(j*PI/6),-.04+.1*cos(j*PI/6),.17];
        a.beam(at(i),at(i+1),.03,.03,gold,4,false);
      }
    }
    bow(sign,0,.56,.15,.82);
    sign.glow(0,0,.16,'#ffb44a',.8);
    // A hanging rosette above the entrance, flanked by frosted shutters.
    for(const k of signs) {
      b.beam([k*1.48,3.90,d+.05],[k*.52,5.29,d+.05],.09,.09,stave,4,false);
      b.beam([k*2.51,5.31,d+.12],[k*1.46,6.78,d+.12],.094,.094,oak,4,false);
    }
    star(b,0,4.47,d+.25,.511,'#ffb84f',6);
    b.glow(0,4.47,d+.32,'#ffc375',.86);
    // Frost-edged snow skirts on the lower roof and old brick courses.
    for(const s of signs) {
      b.box(s*W,eave-.31,0,.28,.18,D*2+.3,snow);
      for(let i=-6;i<6;i++) {
        const z=D*i/6;
        b.tube(s*W,eave-.65-.08*cos(i*4),z,0,.071,.28+.08*cos(i*4),ice,5,0,false);
      }
    }
    for(let i=0;i<6;i++) {
      b.box(w*.54,peak+.28-i*.36,-.42*d,.926,.032,1.067,'#d88264');
      b.box(w*.54+(i%2?.13:-.14),peak+.12-i*.36,-.42*d,.047,.32,1.067,'#d88264');
    }
  }
  function chalet(X,Z,yaw,w,d,eave,peak,palette,style) {
    const b=g.local(X,0,Z,yaw), [roof,shade,plaster,door]=roofs[palette],
      bakery=style==='bakery', open=style==='post', high=style==='inn'||open, trim=style!=='cottage',
      W=w+.58,D=d+.68,E=eave-.34,k=high?2.35:1.87;
    function solid(x,z,width,depth){
      const sideways=abs(sin(yaw))>.5;
      env.wall(X+x*cos(yaw)-z*sin(yaw),Z+x*sin(yaw)+z*cos(yaw),
        sideways?depth:width,sideways?width:depth);
    }
    function wall(x,z,width,depth){
      b.box(x,eave*.5,z,width,eave,depth,plaster);
      b.box(x,.25,z,width+.06,.50,depth+.06,'#807290');
      b.box(x,.58,z,width+.09,.16,depth+.09,stave);
      if(open)solid(x,z,width,depth);
    }
    if(!open){
      wall(0,0,w*2,d*2);solid(0,0,w*2,d*2);
    } else {
      // The post office has a walk-through portico. Furniture stays outside
      // the axis of the entrance so the player can go all the way to the desk.
      const gap=2.2,entrance=4.35;
      wall(0,-d+.14,2*w,.28);
      for(const s of signs){
        wall(s*(w-.14),0,.28,2*d-.56);
        wall(s*(gap+w)*.5,d-.14,w-gap,.28);
        b.box(s*gap,entrance*.5,d-.08,.21,entrance,.49,dark);
      }
      b.box(0,(eave+entrance)*.5,d-.14,2*gap,eave-entrance,.28,plaster);
      b.box(0,entrance,d-.1,2*gap+.2,.23,.54,dark);
      b.box(0,.027,0,2*w-.1,.054,2*d-.1,'#c48a6d');
      b.box(0,.064,1.28,3.85,.014,7.1,'#90405d');
      for(const s of signs)b.box(s*1.67,.078,1.28,.08,.012,7.1,yellow);
      b.box(0,.41,-2.6,3.65,.82,1.08,stave);
      b.box(0,.89,-2.6,3.91,.17,1.22,bronze);
      solid(0,-2.6,3.75,1.2);
      // Gilt stand bearing a sealed letter, facing the door.
      b.box(0,1.24,-2.50,1.05,.64,.12,'#ffe9bb');
      b.tri([-.5,1.54,-2.43],[0,1.2,-2.43],[.5,1.54,-2.43],'#edbc86');
      b.ell(0,1.21,-2.4,.105,.105,.042,red,7,3);
      lantern(b,1.31,1.27,-2.55,.82);
      for(const s of signs){
        b.box(s*3.3,1.8,-d+.7,2.45,3.6,.75,stave);
        solid(s*3.3,-d+.7,2.45,.75);
        for(let j=0;j<5;j++) {
          b.box(s*3.3,.13+j*.70,-d+.71,2.4,.1,.86,bronze);
          for(let i=0;i<9;i++) {
            const x=s*3.3+(i-4)*.245,h=.39+.17*sin(i*6+j*5);
            b.quad([x-.09,.2+j*.70,-d+1.1],[x+.09,.2+j*.70,-d+1.1],
              [x+.09,.2+j*.70+h,-d+1.1],[x-.09,.2+j*.70+h,-d+1.1],
              [pine,yellow,red,ice,'#7564a6'][(i+j)%5]);
          }
        }
        const side=b.local(s*(w-.28),0,0,s*q);
        for(const i of signs)windowpane(side,2.1*i,2.25,0,door,1.85,2.25);
        b.beam([s*2.7,eave,0],[s*2.7,4.83,0],.03,.03,stave,5,false);
        lantern(b,s*2.7,4.36,0,1.10);
      }
      b.box(0,3.1,-d+.33,3,.4,.15,bronze);
      star(b,0,2.6,-d+.49,.66,yellow,6);
      b.box(0,eave-.03,0,2*w,.08,2*d,'#764353');
    }

    // Timber skeleton, street door and gable windows.
    for(const s of signs){
      for(const i of signs)b.box(s*(w-.06),eave*.5,i*(d-.06),.32,eave,.32,stave);
      const z=s*d;
      b.tri([-w,eave,z],[w,eave,z],[0,peak-.22,z],plaster);
      b.box(0,eave,z,2*w,.25,.24,stave);
      b.box(0,(eave+peak)*.5,z,.16,peak-eave-.32,.19,stave);
      b.beam([-w,eave-.02,z],[0,peak-.23,z],.13,.13,stave,4,false);
      b.beam([w,eave-.02,z],[0,peak-.23,z],.13,.13,stave,4,false);
      b.box(s*w,eave-.23,0,.27,.35,2*d+.3,dark);
      const side=b.local(s*w,0,0,-s*q);
      for (const i of signs) windowpane(side,d*.47*i,k,0,door,1.25,1.55,style==='shop'||bakery);
      side.box(0,eave*.5,.04,.18,eave,.18,stave);
      if(high)side.box(0,3.9,.07,d*2,.23,.18,stave);
      const wx=w*.645;
      windowpane(b,s*wx,k,d,door,high?1.44:1.22,high?1.85:1.55,trim);
      if(!open)b.box(s*1.47,eave*.5,d+.02,.16,eave,.16,stave);
      b.beam([s*(w-.15),eave-1.17,d+.15],[s*(w-1.15),eave-.05,d+.15],.10,.10,stave,4,false);
    }
    windowpane(b,0,eave+1.06,d+.09,door,1.25,1.20);
    windowpane(b.local(0,0,-d,PI),0,eave+1.03,.08,door,1.18,1.16);
    if(!open){
      const back=b.local(0,0,-d,PI);
      for(const s of signs)windowpane(back,s*w*.54,k,0,door);
      b.box(0,1.42,d+.075,2.07,2.9,.22,stave);
      b.box(0,1.35,d+.18,1.72,2.7,.12,door);
      b.box(0,1.94,d+.25,1.18,.96,.04,dark);
      b.box(0,1.94,d+.28,1.04,.80,.035,lamp);
      b.box(0,1.94,d+.31,.08,.82,.04,oak);
      b.box(0,1.94,d+.31,1.07,.08,.04,oak);
      b.ell(-.57,1.07,d+.30,.10,.10,.10,yellow,6,3);
      if(trim)awning(b,d+.04,bakery?3.79:3.45,3.16,bakery?red:door);
      b.box(0,.05,d+.46,2.67,.1,.94,'#ae9287');
    } else awning(b,d+.04,5.24,4.92,door);
    if(trim){
      const at=high?3.79:3.12;
      b.box(w-.18,at+.24,d+.58,.13,.13,1.5,stave);
      lantern(b,w-.18,at-.18,d+1.20,.88);
      star(b,0,peak-.92,d+.19,.37,yellow,6);
    }
    if(style==='inn'||style==='post'){
      b.box(0,eave+.06,d+.54,4.84,.25,1.20,stave);
      for(let i=-5;i<=5;i++)b.box(.45*i,eave+.56,d+1.06,.10,1,.11,bronze);
      b.box(0,eave+1.04,d+1.06,4.84,.13,.16,stave);
      b.box(0,eave+1.15,d+1.06,4.84,.09,.19,snow);
    }

    // Ice-laced, double pitched roof with a raised quilt of irregular snow.
    function roofPoint(s,u,z,lift=0){return [s*W*u,peak-(peak-E)*u+lift,z];}
    for(const s of signs){
      const point=(u,z,y)=>roofPoint(s,u,z,y);
      b.quad(point(0,-D,0),point(0,D,0),point(1,D,0),point(1,-D,0),roof);
      b.quad(point(0,-D,-.22),point(0,D,-.22),point(1,D,-.22),point(1,-D,-.22),shade);
      b.box(s*W,E-.10,0,.22,.29,2*D+.04,shade);
      for (const i of signs){
        b.quad(point(0,D*i,0),point(0,D*i,-.22),point(1,D*i,-.22),point(1,D*i,0),shade);
        b.beam(point(0,D*i,.01),point(1,D*i,.01),.10,.10,bronze,4,false);
      }
      const panel=(u0,u1,v0,v1,z0,z1,c,h)=>
        b.quad(point(u0,z0,h),point(u1,z1,h),point(v1,z1,h),point(v0,z0,h),c);
      for(const r of [.47,.74]){
        panel(r,r,r+.025,r+.025,-D,D,shade,.019);
      }
      const edge=i=>.23+.15*sin(i*1.7+s*3)+.13*sin(i*2.4);
      for(let j=0;j<10;j++){
        const z0=D*(j/5-1),z1=D*((j+1)/5-1);
        const a=.51+.5*abs(edge(j)),a1=.51+.5*abs(edge(j+1));
        panel(0,0,a,a1,z0,z1,snow,.21);
        b.quad(point(a,z0,.21),point(a1,z1,.21),point(a1,z1,0),point(a,z0,0),frost);
        panel(.87,.87,1.01,1.01,z0,z1,snow,.09);
        if(j%3)b.tube(s*W,E-.32-.10*cos(j*4),z0,0,.09,.33+.10*cos(j*4),frost,5,0,false);
      }
    }
    b.box(0,peak+.12,0,.36,.30,D*2+.24,snow);
    // The snow has a thick lip rather than a paper-thin ridge.
    for(const sign of signs){
      b.quad(roofPoint(sign,0,D,.21),roofPoint(sign,.64,D,.21),roofPoint(sign,.64,D,0),roofPoint(sign,0,D,0),frost);
      b.quad(roofPoint(sign,0,-D,.21),roofPoint(sign,.64,-D,.21),roofPoint(sign,.64,-D,0),roofPoint(sign,0,-D,0),frost);
    }
    if(bakery)pastryHouse(b,w,d,W,D,eave,peak);
    if(trim) {
      for(const s of signs) {
        const side=b.local(s*W,0,0,-s*q);
        swag(side,-D,D,E-.12,.14,.38,12);
        swag(b,s*w*.12,s*w,eave+.1,d+.22,.36,7);
      }
      wreath(b,0,open?5.08:2.02,d+(open?1.2:.36),open?.62:.40);
    }
    const chimneyX=(palette%2?1:-1)*w*.54;
    b.box(chimneyX,peak-1,-.42*d,.89,3.6,1.04,brick);
    for(const y of [.45,.77])b.box(chimneyX,peak+y,-.42*d,1.13,.20,1.24,stave);
    b.box(chimneyX,peak+.94,-.42*d,1.18,.18,1.29,snow);
    if(trim&&!bakery){
      b.tube(0,peak,.44*d,.055,.048,2.08,yellow,5);
      b.tube(0,peak+2,.44*d,.12,0,.30,yellow,5);
      ribbon(b,0,peak+1.91,.44*d,2.13,.16,.67,door);
    }
  }
  chalet(-13,28,0,4.5,3.93,4.42,8.58,0,'shop');
  chalet(11.8,23.7,0,4.4,3.88,5.28,9.26,1,'bakery');
  chalet(-27,42,-q,4.65,4.07,4.38,8.27,2,'cottage');
  chalet( 27,42, q,4.26,3.72,4.49,8.74,3,'cottage');
  chalet(-20,58,-q,5.69,4.58,5.86,10.45,1,'inn');
  chalet( 20,58, q,5.65,5.00,5.82,10.27,0,'post');
  chalet( -9,74,PI,4.75,4.14,4.64,8.94,3,'cottage');
  chalet(  9,74,PI,4.22,3.89,4.45,8.30,2,'cottage');

  function stall(s) {
    const c=s>0?'#df5366':'#20928c', b=g.local(9.7*s,0,49,s*q);
    b.box(0,.44,0,4.1,.88,1.9,oak);
    b.box(0,.94,0,4.32,.14,2.04,bronze);
    b.box(0,.59,1,4,.55,.08,c);
    env.wall(s*9.7,49,1.94,4.2);
    for(const k of signs) {
      for(const i of signs)b.tube(i*1.9,0,k*.85,.105,.084,2.75,stave,6);
      for(let i=0;i<9;i++) {
        const a=(i/9-.5)*4.8,bx=a+4.8/9,paint=i%2?c:'#fff2cb';
        b.quad([a,3.45,0],[bx,3.45,0],[bx,2.63,k*1.29],[a,2.63,k*1.29],paint);
        b.quad([a,2.63,k*1.29],[bx,2.63,k*1.29],[bx,2.43,k*1.29],[a,2.43,k*1.29],paint);
        b.tri([a,2.43,k*1.29],[bx,2.43,k*1.29],[(a+bx)*.5,2.25,k*1.29],paint);
      }
      lantern(b,k*1.88,2.19,1,.67);
    }
    b.box(0,3.42,0,4.96,.14,.14,bronze);
    b.box(0,3.53,0,5.03,.16,.41,snow);
    swag(b,-2.28,2.28,2.66,1.36,.18,12);
    wreath(b,0,.56,1.10,.36);
    for(let i=-1;i<=1;i++) {
      b.box(i*1.2,1.13,.18,1.1,.26,1.14,dark);
      for(const u of signs)for(const v of signs){
        const x=i*1.2+u*.23,z=.18+v*.23;
        b.ell(x,1.37,z,.23,.23,.23,[yellow,'#ed4556','#9bcc52'][i+1],5,3);
        b.tri([x,1.54,z],[x+.07,1.72,z+.1],[x+.22,1.68,z],pine);
      }
    }
  }
  // The two carved sentries hold up lanterns on striped peppermint crooks.
  function candy(a,x,y,z,k=1){
    const b=a.local(x,y,z,0,k);
    for(let j=0;j<14;j++){
      b.tube(0,j*.18,0,.085,.085,.18,j%2?red:snow,7,0,false);
    }
    const at=i=>[.39*(1-cos(i*PI/10)),2.52+.39*sin(i*PI/10),0];
    for(let j=0;j<10;j++)b.beam(at(j),at(j+1),.085,.085,j%2?snow:red,7,false);
    b.ell(.78,2.52,0,.09,.089,.089,yellow,6,3);
  }
  function sentinel(s) {
    const x=s>0?8.03:-4.91,z=s>0?30.52:58.83,c=s===1?'#c71c37':'#137568',gold='#f8b54f';
    env.block(x,z,.63);
    const p=g.local(x,0,z,s>0?.32:PI+.5);
    p.tube(0,0,0,.67,.63,.27,'#75233b',10);
    p.tube(0,.17,0,.65,.63,.055,gold,10);
    p.tube(0,.24,0,.63,.59,.084,snow,10);
    p.tube(0,1.08,0,.346,.394,.91,c,10);
    p.tube(0,1.08,0,.354,.359,.082,gold,10);
    p.tube(0,1.24,0,.37,.38,.144,'#261e34',10);
    p.box(0,1.31,.369,.16,.116,.067,gold);
    p.tube(0,1.91,0,.399,.28,.14,gold,10);
    p.tube(0,2,0,.302,.326,.638,'#ffd19f',12);
    p.tube(0,2.59,0,.399,.432,.65,'#17223d',12);
    p.tube(0,2.57,0,.41,.409,.09,gold,12);
    p.tube(0,3.14,0,.45,.455,.08,gold,12);
    p.tube(0,3.22,0,.46,.44,.11,snow,12);
    p.ell(0,3.39,0,.122,.12,.122,gold,6,3);
    star(p,0,2.896,.43,.175,gold);
    for(const u of signs){
      p.tube(.166*u,.36,0,.14,.148,.77,'#19253f',8);
      p.tube(.166*u,.65,0,.152,.155,.066,gold,8);
      p.box(.166*u,.427,.085,.30,.21,.44,'#251e30');
      p.ell(.127*u,2.421,.296,.035,.068,.038,'#18223d',5,3);
      p.ell(.193*u,2.324,.249,.062,.053,.033,'#fc836a',6,3);
      p.tri([0,2.3,.345],[.23*u,2.198,.289],[.046*u,2.181,.34],dark);
      p.ell(.337*u,2.25,0,.108,.29,.22,snow,6,4);
      p.tube(.465*u,1.28,0,.097,.126,.597,c,8);
      p.tube(.465*u,1.29,0,.123,.121,.109,dark,8);
      p.tube(.465*u,1.36,0,.128,.129,.067,gold,8);
      p.tube(.465*u,1.82,0,.177,.176,.105,gold,8);
      p.ell(.465*u,1.226,.042,.136,.148,.141,snow,6,3);
      for(let k=0;k<3;k++){
        const y=1.51+k*.146;
        p.ell(.18*u,y,.343,.04,.04,.04,gold,5,3);
        p.beam([0,y,.389],[u*.18,y,.34],.019,.019,gold,4,false);
      }
    }
    p.ell(0,2.319,.346,.054,.061,.056,'#fc9865',5,3);
    p.quad([-.074,2.205,.324],[.074,2.205,.324],[.08,2.119,.329],[-.08,2.119,.329],light);
    p.tube(0,1.77,.353,0,.126,.344,snow,6);
    const cane=p.local(-.56*s,0,.164,s===1?PI:0);
    candy(cane,0,0,0,1.12);
    lantern(cane,.875,2.41,0,.81);
    const post=cane.p(0,0,0);
    env.block(post[0],post[2],.113);
  }
  for(const s of signs) {
    stall(s);
    // Sentinels at the bakery and the town-square entrance.
    sentinel(s);
    for(const z of [52.8,67.5]) {
      const x=(z===52.8?7.98:13.4)*s;
      const p=g.local(x,0,z);
      p.tube(0,0,0,.39,.29,.38,dark,8);
      p.tube(0,.38,0,.21,.14,.25,bronze,8);
      p.tube(0,.63,0,.134,.087,3.5,dark,7);
      p.tube(0,3.92,0,.19,0,.62,yellow,6);
      p.box(.35*s,3.81,0,1.3,.10,.11,stave);
      p.beam([0,3.25,0],[.65*s,3.8,0],.049,.049,bronze,5,false);
      lantern(p,.83*s,3.22,0,1.1);
      env.block(x,z,.30);
    }
    // Timber rail and winter flower boxes along each house.
    for(const k of [0,1]) {
      const x=s*(k?17.91:9.63),z=34;
      for(const h of [.56,.96])g.box(x,h,z,4.23,.13,.11,oak);
      g.box(x,1.046,z,4.24,.08,.162,snow);
      swag(g,x-1.97,x+1.97,.99,z+.091,.22,10);
      for(const i of [-1,0,1]) {
        g.box(x+i*2,.595,z,.19,1.19,.18,stave);
        g.tube(x+i*2,1.19,z,.20,0,.21,snow,5);
      }
      env.wall(x,z,4.2,.21);
      flowerBox(g,x,.18,z+.31,3.9);
    }
  }

  // The fir is a landmark visible above the stalls on the approach from the lake.
  const t=g.local(0,0,60,0);
  t.tube(0,0,0,2.92,2.8,.16,'#8b7590',20);
  t.tube(0,.16,0,2.78,2.72,.11,snow,20);
  t.tube(0,.27,0,.47,.34,2.4,stave,9);
  env.block(0,60,2.81);
  for(let i=0;i<5;i++){
    const y=1.48+i*1.39,r=3.07-.46*i,h=i===4?2.85:3.27;
    t.tube(0,y-.29,0,r*.87,r,.29,'#14495b',12,i*.23);
    t.tube(0,y,0,r,0,h,i%2?'#216e69':'#1c7669',12,i*.23);
    t.tube(0,y+.49*h,0,.535*r,0,h*.56,snow,12,i*.23);
    const beads=18;
    for(let j=0;j<beads;j++){
      const at=n=>{
        const a=2*PI*n/beads+i*.43,yoff=.21+.23*cos(n*PI/3);
        const rad=r*(1-yoff/h)+.087;
        return [rad*cos(a),y+yoff,rad*sin(a)];
      };
      const p=at(j),col=['!ffd063','!ff9295','!a9ecff'][(i+j)%3];
      t.beam(p,at(j+1),.029,.029,yellow,4,false);
      t.ell(...p,.085,.107,.085,col,4,2);
      if(j%3===0)t.glow(...p,col,.50);
      if(j%3===1) t.ell(p[0],p[1]-.18,p[2],.144,.169,.144,i%2?yellow:red,5,3);
    }
  }
  t.tube(0,9.59,0,.087,.072,.62,yellow,6);
  for(const k of [0,q,PI,-q])star(t.local(0,10.13,0,k),0,0,.025,.93,'!ffd879',5);
  t.glow(0,10.18,0,'#ffdd96',2.08);
  for(let i=0;i<8;i++){
    const a=i*PI/4,b=t.local(2.16*cos(a),.27,2.16*sin(a),a+.28,.9+.17*sin(14*i));
    b.box(0,.34,0,.84,.68,.82,i%3===0?red:i%3===1?'#4280c8':'#b25384');
    b.box(0,.55,0,.89,.16,.88,bronze);
    b.box(0,.35,0,.095,.7,.90,yellow);
    b.box(0,.345,0,.90,.7,.1,yellow);
    bow(b,0,.755,0,.59);
  }
};
