// Snowbell village. The local +Z side of a chalet is its street frontage.
window.buildTown = function buildTown(g,env,firs) {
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
    const a=gilt(b).local(x,y,z,0,k);
    a.tube(0,-.38,0,.16,.27,.15,dark,6,0,false);
    material(a,'glass').tube(0,-.23,0,.215,.25,.50,lamp,6,0,false);
    a.tube(0,.27,0,.34,.13,.22,dark,6);
    a.tube(0,.47,0,.13,.05,.13,yellow,6);
    for(let j=0;j<6;j++) {
      const u=sin(PI*j/3),v=cos(PI*j/3);
      a.beam([.212*u,-.26,.212*v],[.253*u,.291,.253*v],.018,.018,bronze,4,false);
    }
    a.glow(0,0,0,'#ffae47',1.18);
  }
  function ribbon(b,x,y,z,w,dy,h,c) {
    b=material(b,'fabric');
    for(let i=0;i<4;i++) {
      const sheet=(j,k)=>[x+w*j/4,y+dy*j/4-.12*sin(j*PI/3)-k*h*(1-j*.085),z+.17*sin(j*2)];
      b.quad(sheet(i,1),sheet(i+1,1),sheet(i+1,0),sheet(i,0),i%2?c:red);
    }
  }
  function flowerBox(b,x,y,z,w) {
    b=material(b,'wood');
    b.box(x,y,z,w,.3,.39,oak);
    b.box(x,y+.15,z,w+.085,.075,.45,bronze);
    const fir=material(b,'pine');
    // Low clusters of red poinsettias and holly hang over the snow.
    for(let i=0;i<9;i++){
      const X=x+(i-4)*w*.103,Y=y+.206+.034*sin(7*i+x);
      const s=i%2?1:-1;
      if(i%2===0) {
        spray(fir,X,Y-.042,z+.198,i%4?.992:.816,i<4?-1:1);
        if(i%4)for(const u of signs)fir.ell(X+.04*u,Y-.063+.016*u,z+.28,.041,.043,.038,red,5,2);
      }
      fir.tri([X-.15,Y-.043,z+.12],[X,Y+.185,z-.027],[X+.157,Y-.054,z+.18],pine);
      fir.tri([X-.11,Y+.008,z+.06],[X+s*.218,Y+.154,z+.16],[X+.043,Y-.078,z+.215],'#288261');
      if(i%2) {
        const col=i===3?'#ffd06d':'#e52d47';
        for(let j=0;j<5;j++){
          const u=(j+.08*i)*PI*.4,l=sin(u),k=cos(u),v=z+.189;
          const m=[X+.144*l,Y+.134*k,v+.028],o=[X,Y,v+.05];
          b.tri(o,m,[X+.07*l+.055*k,Y+.07*k-.055*l,v],col);
          b.tri(o,m,[X+.07*l-.055*k,Y+.07*k+.055*l,v],i===3?'#fff09e':'#ff4a5d');
        }
        b.ell(X,Y,z+.247,.034,.034,.029,light,4,2);
      }
    }
  }
  const material=(b,name)=>b.mat?.(name)||b;
  const snowCap=b=>material(b,'snow'),gilt=b=>material(b,'gold');
  // Window colours are stored at the corners of the mesh. This keeps the
  // brightest part behind the lamp and leaves the edges cool under the lintel.
  function shaded(a,points,colors,mat=13) {
    const p=points.map(k=>a.p(...k));
    for(let i=2;i<p.length;i++)
      a.sink.add(p[0],p[i-1],p[i],colors[0],colors[i-1],colors[i],mat);
  }
  function parlor(a,r,d,sill,hero,bakes) {
    const height=sill-d;
    const seed=sin(a.x*2.61+a.z*1.53+a.y*1.218);
    const panel=(u,v)=>[u*r,d+v*height,.019];
    function colour(u,v){
      const n=.844+.098*seed,warm=Math.max(0,1-(u-.31*seed)**2*.64);
      const w=(.22+.78*warm)*(.29+.71*(1-(v-.44)**2*2.21))*n;
      return [148+112*w,57+130*w,39+47*w+(1-w)*18];
    }
    // Far wall, cornice and the shelves sit behind the curtain. They move
    // at different speeds across the panes as the viewer walks past.
    const cols=hero?6:3;
    for(let j=0;j<3;j++)for(let i=0;i<cols;i++){
      const u=i*2/cols-1,v=u+2/cols,x=j/3,y=x+1/3;
      shaded(a,[panel(u,x),panel(v,x),panel(v,y),panel(u,y)],
        [colour(u,x),colour(v,x),colour(v,y),colour(u,y)]);
    }
    const wood=material(a,'wood');
    const frame=(x,w,y,h,z,col)=>a.quad([x-w,y,z],[x+w,y,z],[x+w,y+h,z],[x-w,y+h,z],col);
    const cornice=sill-.174*height;
    frame(0,r,cornice,.021,.036,'!9a503a');
    for(const s of signs){
      const k=r*s;
      wood.quad([k,d,.013],[k,sill,.013],[k,sill,.177],[k,d,.177],'#ad6441');
      wood.quad([.034*s,d,.19],[.034*s,sill,.19],[.034*s,sill,.142],[.034*s,d,.142],oak);
    }
    frame(0,r,d,height*.082,.052,'!88402d');
    const tall=d+.216*height;
    if(hero){
      frame(0,.85*r,tall-.048,.048,.057,'!71322b');
      frame(0,.85*r,tall-.011,.011,.058,'!ffa850');
      const s=seed<0?-1:1;
      if(bakes){
        // Bakery jars with amber shoulders and bleached paper labels.
        for(let i=0;i<3;i++){
          const x=s*(.204+i*.208)*r,top=tall+[.208,.287,.166][i];
          const foot=.056,neck=foot*.8;
          const hull=(y,w,z)=>[x+w,y,z];
          a.quad(hull(tall,-foot,.062),hull(tall,foot,.062),hull(top-.044,foot,.064),hull(top-.044,-foot,.064),'!8d3921');
          a.quad(hull(top-.044,-foot,.064),hull(top-.044,foot,.064),hull(top,neck,.064),hull(top,-neck,.064),'!bb5534');
          frame(x,.039,tall+.055,.047,.068,'!fcbd69');
          frame(x,.017,tall+.12,.014,.069,'!ffa854');
          frame(x,neck+.006,top-.015,.028,.07,'!63303a');
        }
      } else if(seed>.16||seed<-.64){
        // A spruce silhouette with a string of actual candle lights.
        const x=.427*s*r;
        frame(x,.014,tall,.17,.064,'!582337');
        for(let j=0;j<3;j++){
          const k=1-j*.216,y=tall+.064+j*.117;
          const p=(u,v,layer=0)=>[x+u*k,y+v*k,.065+.003*j+.001*layer];
          a.tri(p(-.202,-.011),p(0,.31),p(.202,-.011),'!5c3e32');
          a.tri(p(-.206,-.015,1),p(0,.21,1),p(.1,.04,1),'!72422d');
          for(const t of signs){
            const u=t*(.086+.022*sin(j*5+t)),v=.069-.032*t;
            a.quad(p(u-.02,v,2),p(u,v+.021,2),p(u+.018,v,2),p(u,v-.019,2),'!ffdd7b');
          }
        }
        star(a,x,tall+.491,.078,.05,light,5);
      }else{
        for(let i=-2;i<=2;i++){
          const x=s*(.416*r+.061*i),h=.125+.109*cos(3.19*i+seed)**2;
          frame(x,.028,tall,h,.072,['!934734','!794138','!9c4431','!664544','!b6512f'][i+2]);
          frame(x,.022,tall+.042,.011,.073,'!ea9e59');
        }
      }
      for(let i=0;i<2;i++){
        const x=-s*r*(.321+i*.252),y=tall+(i?.158:.237);
        frame(x,.036,tall,y-tall,.078,'!ffe49d');
        frame(x,.048,tall,.022,.081,'!7d371e');
        a.quad([x-.028,y+.05,.081],[x,y+.125,.081],[x+.028,y+.048,.081],[x,y,.081],'!fffdca');
        if(!i)a.glow(x,y+.062,.085,'#ff9b2e',.318);
      }
    }
    // Backlit velvet curtains gathered at the sill, with lit piping on
    // the inner folds. Narrow tie-backs hold the fabric off the candles.
    const rows=hero?5:3,folds=hero?4:2;
    for(const s of signs){
      function hem(i,j){
        const v=i/rows,t=j/folds;
        const gathered=.155+.198*(1-v)**6+(.27+.11*s*seed)*v**3;
        const creased=j%2===0;
        return [s*r*(.998-gathered*t),d+height*v,.104+.026*(creased?1:0)];
      }
      for(let i=0;i<rows;i++) for(let j=0;j<folds;j++){
        const c=j===folds-1?'!c7653c':j%2?'!742237':'!a93937';
        a.quad(hem(i,j),hem(i,j+1),hem(i+1,j+1),hem(i+1,j),c);
      }
      const y=d+height*.335;
      frame(.896*r*s,.103*r,y,.024,.136,'!efa64a');
    }
    const rail=sill-.274*height;
    frame(0,r,rail,.026,.177,stave);
    frame(0,r,rail,.007,.18,'#eb9951');
    if(hero){
      // An inset of bevelled, leaded glass in the top band.
      for(const s of signs){
        const rise=sill-rail;
        const step=(x,y,z)=>[s*r*x,rail+y*rise,z];
        a.quad(step(.286,.5,.151),step(.5,.903,.151),step(.714,.5,.151),step(.5,.097,.151),'!ffba54');
        for(const k of [0,.5])for(const j of [0,1]){
          const p=(v,offset)=>step(k+v*.5,j+(1-j*2)*v+offset,.177);
          a.quad(p(0,.027),p(1,.027),p(1,-.027),p(0,-.027),'#83503b');
        }
      }
      wood.beam([-r,rail+.024,.169],[r,rail+.024,.169],.015,.015,stave,4,false);
    }
  }
  // Outline a two-sided arched opening. Separate lips keep the timber sash
  // recessed, with the strongest candle glow near the base of the pane.
  function windowpane(b,x,y,z,c,width=1.35,h=1.56,flowers=false,hero=false,bakes=false) {
    const a=b.local(x,y,z),r=width*.5,d=-h/2,rise=width*.43,jamb=h*.5-rise+.14,
      n=hero?12:7, sill=jamb-.015;
    const face=(x0,y0,x1,y1,f,col)=>a.quad([x0,y0,f],[x1,y0,f],[x1,y1,f],[x0,y1,f],col);
    const curve=(i,wide,f)=>[(r+wide)*sin(PI*(i/n-.5)),jamb+(rise+wide)*sin(i*PI/n),f];
    const glass=material(a,'glass'),wood=material(a,'wood'),powder=snowCap(a);
    for(let i=0;i<n;i++){
      const l=(w,f)=>curve(i,w,f),u=(w,f)=>curve(i+1,w,f);
      wood.quad(l(.148,.027),u(.148,.027),u(.148,.192),l(.148,.192),oak);
      wood.quad(l(.148,.192),u(.148,.192),u(0,.17),l(0,.17),stave);
      const lit=i%3?[213,114,48]:[255,149,63];
      shaded(glass,[[0,jamb,.141],l(0,.141),u(0,.141)],[[255,221,113],lit,lit]);
      wood.quad(l(0,.141),u(0,.141),u(0,.17),l(0,.17),oak);
      if(hero){
        const p=(j,t)=>curve(j,r*(t-1),.158);
        glass.quad(p(i,.86),p(i+1,.86),p(i+1,.91),p(i,.91),'!e59059');
        gilt(a).quad(l(.042,.195),u(.042,.195),u(.067,.197),l(.067,.197),'#ffc568');
        if(i%3===0&&i!==0)wood.beam([0,jamb,.185],l(0,.185),.03,.021,stave,4,false);
        if(i>1&&i<n-2){
          const p=(j,k,f)=>curve(j,.163+(.11+.022*cos(j*4))*k,f);
          powder.quad(p(i,0,.21),p(i+1,0,.21),p(i+1,1,.14),p(i,1,.14),snow);
          powder.quad(p(i,1,.14),p(i+1,1,.14),p(i+1,0,-.01),p(i,0,-.01),snow);
        }
      }
    }
    // Curtains, honey-coloured highlights and a hand-cut central mullion.
    parlor(a,r,d,sill,hero,bakes);
    face(-r-.122,sill-.051,r+.122,jamb+.046,.205,stave);
    face(-.033,d,.033,sill,.192,stave);
    for(const s of signs) {
      const X=s*(r+.068),shutter=s*(r+.313),l=shutter-.142,F=shutter+.142;
      wood.box(X,(jamb+d)*.5,.123,.141,jamb-d+.07,.145,stave);
      face(l,d,F,jamb-.091,.085,c);
      a.tri([l,jamb-.091,.085],[F,jamb-.091,.085],[shutter,jamb+.045,.085],c);
      for(const h of [sill-.32,d+.19])face(l,h,F,h+.053,.091,bronze);
      if(hero){
        wood.box(shutter,(d+jamb-.091)*.5,.02,.31,jamb-.091-d,.113,stave);
        const colours=c===red||c==='#c92244'||c==='#cf5255'?['#65233a','#ce5244']:['#15494b','#338880'];
        for(let i=0;i<4;i++){
          const v=d+.298+.117*i;
          wood.quad([l+.032,v,.124],[F-.032,v,.124],[F-.032,v+.092,.093],[l+.032,v+.092,.093],colours[1]);
          face(l+.032,v-.018,F-.032,v,.125,colours[0]);
        }
        for(const v of [d+.217,sill-.293]){
          const j=shutter+s*.097;
          gilt(a).quad([j-.019,v,.103],[j,v+.02,.103],[j+.019,v,.103],[j,v-.02,.103],yellow);
        }
        powder.ell(shutter,jamb+.017,.052,.146,.057,.085,snow,6,3);
        face(X-.012,d,X+.012,jamb,.202,'#ed9e52');
      }
    }
    if(bakes)pastryCounter(a,d);
    else if(flowers)flowerBox(a,0,d-.18,.21,width+.25);
    else wood.box(0,d-.087,.16,width+.36,.145,.365,bronze);
    if(hero){
      star(a,0,jamb,.228,.116,light,4);
      const f=flowers?1:.5;
      if(!bakes)for(const s of signs)powder.ell(s*r*.77,d-.018,.287,.243,.082*f,.161,snow,6,3);
    }
    a.glow(0,.063,.212,'#ffae47',hero?1.13:1.03);
  }
  function awning(b,z,y,width,c) {
    const cloth=material(b,'fabric'),n=9;
    for(let i=0;i<n;i++) {
      const x0=width*(i/n-.5),x1=width*((i+1)/n-.5),color=i%2===0?c:'#ffefbf';
      const sag=x=>.064*(1-(2*x/width)**2);
      const p=(t,x)=>[x,y-.48*t+.119*sin(t*PI)-t*sag(x),z+1.13*t];
      for(let k=0;k<4;k++)cloth.quad(p(k/4,x0),p((k+1)/4,x0),p((k+1)/4,x1),p(k/4,x1),color);
      // Rounded loops of scalloped fabric with narrow gold piping.
      const hem=(u,f)=>[x0+(x1-x0)*u,y-.627-.121*sin(PI*u)+f-sag(x0+(x1-x0)*u),z+1.14+.032*sin(PI*u)];
      for(let k=0;k<6;k++){
        const v=k/6,w=v+1/6;
        cloth.quad(p(1,hem(v,0)[0]),p(1,hem(w,0)[0]),hem(w,0),hem(v,0),color);
        gilt(b).quad(hem(v,0),hem(w,0),hem(w,-.025),hem(v,-.025),yellow);
      }
    }
    for(const s of signs)b.beam([s*(width*.5-.1),y-1.15,z],[s*(width*.5-.1),y-.48,z+1.1],.055,.055,stave,5,false);
  }
  // Woven fir garlands, warm bulbs and velvet bows.
  function bow(b,x,y,z,k=1) {
    const a=material(b,'fabric').local(x,y,z,0,k);
    for(const s of signs) {
      a.quad([0,.08,0],[s*.41,.257,.07],[s*.43,-.091,.16],[0,-.08,0],red);
      a.tri([0,0,.04],[s*.43,-.091,.16],[s*.28,-.165,.017],'#ad1935');
      a.quad([0,.05,0],[s*.13,-.032,0],[s*.33,-.46,.05],[s*.12,-.38,.12],'#c72439');
      a.tri([s*.12,-.38,.12],[s*.16,-.52,.14],[s*.23,-.41,.096],red);
    }
    a.ell(0,0,.11,.136,.135,.11,'#fc3545',6,3);
  }
  function swag(b,x1,x2,y,z,sag,n,firstBow=true){
    b=material(b,'pine');
    const at=(i,j=0,k=0)=>[x1+i*(x2-x1)/n,y-sag*sin(i*PI/n)+j,z+.055*sin(i*PI/n)+k];
    for(let i=0;i<n;i++){
      b.beam(at(i),at(i+1),.121,.121,i%2?pine:'#174740',4,false);
      b.tri(at(i,0,.035),at(i+.56,-.213,.06),at(i+1,-.02,.11),'#236854');
      spray(b,...at(i+.62,-.02,.063),.887+.174*cos(7*i),i<n/2?-1:1);
      b.beam(at(i,-.02,.126),at(i+1,-.02,.126),.017,.017,'#ffae51',3,false);
      const p=at(i,-.086,.135);
      b.ell(...p,.057,.082,.057,i%3?'!ffdf69':'!fffbe1',4,2);
      if(i%2===1)b.glow(...p,'#ff9737',.39);
    }
    if(firstBow)bow(b,...at(0,0,.15),.76);
    bow(b,...at(n,0,.15),.76);
  }
  function wreath(b,x,y,z,r) {
    b=material(b,'pine');
    const ring=i=>[x+r*sin(i*PI/8),y+r*cos(i*PI/8),z];
    for(let i=0;i<16;i++) {
      const p=ring(i);
      b.beam(p,ring(i+1),.31*r,.34*r,i%2?'#0c534b':'#158066',5,false);
      b.ell(p[0],p[1],z+.31*r,.109*r,.109*r,.105*r,i%2?light:'#ff3535',4,2);
    }
    bow(b,x,y+r,z+.25*r,1.45*r);
  }

  function bakeryDormer(a) {
    const wood=material(a,'wood'),stone=material(a,'stone'),gold=gilt(a),powder=snowCap(a);
    // Flared, pitched dormer. Both cheeks are built into the slope and
    // their round attic lights can be seen when walking up the lane.
    const front=.91,eave=7.19,wide=1.26,crest=8.59;
    stone.box(0,6.09,-.68,wide*2,2.2,3.18,'#eec092');
    wood.box(0,5.14,1,2.80,.20,.66,stave);
    powder.ell(0,5.235,.98,1.57,.178,.392,snow,13,5);
    windowpane(a,0,6.27,front+.06,red,1.23,1.48,false,true);
    function at(s,t,v,h=0){
      return [1.68*s*t,crest+(eave-crest)*t-.238*sin(t*PI)+h-.228*Math.sin((1-v)*1.9),v];
    }
    for(const s of signs) {
      const cheek=wood.local(wide*s,0,0,-s*q);
      oculus(cheek,s*.203,6.54,.041,.437,'#ffe279');
      wood.box(s*wide,6.13,.88,.176,2.27,.175,stave);
      wood.box(s*wide,6.13,-.82,.147,2.4,.149,stave);
      wood.beam([s*wide,5.22,.86],[s*wide,5.93,.01],.072,.07,stave,5,false);
      wood.beam([s*1.16,4.63,.30],[s*1.16,5.07,1.04],.108,.15,stave,6,false);
      for(let i=0;i<8;i++){
        const t=i/8,v=(i+1)/8;
        const low=(u,a=0)=>at(s,u,1.38,a);
        const prev=u=>at(s,u,front,-.08);
        if(i<6)stone.quad(prev(t),prev(v),[1.68*s*v,eave-.12,front],[1.68*s*t,eave-.12,front],'#eec092');
        wood.quad(low(t),low(v),low(v,-.189),low(t,-.189),stave);
        gold.beam(low(t,-.127),low(v,-.127),.045,.045,'#d88e42',5,false);
        const p=at(s,v,1.477,-.182);
        a.ell(...p,.056,.069,.056,i%2?'!ffd965':light,5,3);
        if(i%2===0)a.glow(...p,'#ffaf49',.46);
        for(let j=0;j<9;j++){
          const row=(k,u)=>at(s,u,1.38-.607*k,.214+.06*sin(k*2)*u);
          powder.quad(row(j,t),row(j,v),row(j+1,v),row(j+1,t),snow);
          wood.quad(at(s,t,1.38-.607*j,-.078),at(s,v,1.38-.607*j,-.078),
            at(s,v,1.38-.607*(j+1),-.078),at(s,t,1.38-.607*(j+1),-.078),stave);
          if(i===7){
            const lip=(k,u,h)=>at(s,u,1.38-.607*k,h+.058*cos(k*2.7));
            powder.quad(row(j,1),row(j+1,1),lip(j+1,1.08,.048),lip(j,1.08,.048),snow);
            powder.quad(lip(j,1.08,.048),lip(j+1,1.08,.048),lip(j+1,1,-.097),lip(j,1,-.097),frost);
          }
        }
        const edge=u=>at(s,u,1.49,.088+.047*sin(28*u));
        powder.quad(low(t,.214),low(v,.214),edge(v),edge(t),snow);
        powder.quad(edge(t),edge(v),low(v,-.034),low(t,-.034),frost);
      }
    }
    star(a,0,7.94,1.04,.277,light,6);
    gold.tube(0,8.72,1.10,.084,.043,.39,bronze,7);
    gold.ell(0,9.10,1.10,.089,.117,.089,yellow,7,4);
  }
  function oculus(b,x,y,z,r,col) {
    const a=b.local(x,y,z,0,r);
    for(let i=0;i<16;i++) {
      const p=(j,R,Z)=>[R*sin(j*PI/8),R*cos(j*PI/8),Z];
      const band=(u,v,f,d,c)=>a.quad(p(i,u,f),p(i+1,u,f),p(i+1,v,d),p(i,v,d),c);
      a.tri([0,0,.16],p(i,.714,.16),p(i+1,.714,.16),i%2?col:'!ffa636');
      band(.70,.85,.18,.26,bronze);
      band(.85,1,.26,.16,stave);
      band(1,1,.16,-.12,stave);
      if(i%2===0)a.beam([0,0,.183],p(i,.74,.20),.045,.026,stave,4,false);
    }
    star(a,0,0,.225,.29,light);
    a.glow(0,0,.24,'#ff9c44',1.76);
  }
  // Irregular stone courses and soft wind drifts at the base of the wall.
  function stonework(a,len,gap,hero,seed) {
    const rock=material(a,'stone'),powder=snowCap(a);
    const granite=['#aca0a5','#afa1a4','#8d8296','#b29c98','#b9a9a6','#ae9da2'];
    const rows=hero?3:2,n=Math.ceil(2*len/(hero?.79:1.04));
    for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){
      const x=k=>Math.min(len-.16,Math.max(-len+.16,
        len*(2*(k-(j%2)*.5)/n-1)+.092*cos(k*1.67+j+seed)));
      let l=x(i)+.009,r=x(i+1)-.009;
      if(gap){
        if(l<0)r=Math.min(r,-gap);
        else l=Math.max(l,gap);
      }
      if(r-l<.046)continue;
      const low=.008+j*.507/rows,top=low+.48/rows,z=.071+.021*sin(i*7+j*3+seed);
      const c=granite[(i*17+j*7+seed)%granite.length];
      rock.quad([l,low,z],[r,low,z],[r,top,z],[l,top,z],c);
      if(hero){
        rock.quad([l,top,z],[l-.009,top+.012,.038],[r+.009,top+.012,.038],[r,top,z],'#ceb9b2');
        rock.quad([r,low,z],[r+.014,low,.03],[r+.014,top,.03],[r,top,z],'#766a79');
      }
    }
    if(hero)for(const s of signs)for(let i=0;i<4;i++) {
      const x=s*(len-.19-i*.37),f=.66+.31*cos(i*3+s*.89);
      powder.ell(x,.01,.076,.893*f,.185*f,.51*f,i%2?frost:snow,8,4);
    }
  }
  function woodCarving(b,x,y,z,direction,k) {
    const a=b.local(x,y,z,0,k),gold=gilt(a);
    for(let j=0;j<9;j++){
      const p=(i,r,f)=>[direction*(1-r*cos(i*PI/18)),r*sin(i*PI/18)-1,.026+f];
      a.quad(p(j,1,0),p(j+1,1,0),p(j+1,.88,0),p(j,.88,0),stave);
      a.quad(p(j,.88,0),p(j+1,.88,0),p(j+1,.88,-.10),p(j,.88,-.10),oak);
      gold.quad(p(j,.95,.012),p(j+1,.95,.012),p(j+1,.928,.012),p(j,.928,.012),bronze);
    }
    gold.ell(direction*.122,-.122,.067,.054,.054,.042,yellow,6,3);
  }
  function bladeSign(b,w) {
    const a=b.local(-w-1.47,3.518,1.08,.18),gold=gilt(a);
    b.box(-w-1.26,4.423,1.08,2.66,.111,.121,stave);
    b.beam([-w,3.64,1.08],[-w-1.19,4.39,1.08],.083,.092,stave,5,false);
    snowCap(b).ell(-w-1.31,4.482,1.08,1.379,.093,.118,snow,11,4);
    for(const k of signs) {
      scroll(b,-w-2.24,4.711,1.08,.236,k,-1);
      scroll(b,-w-.645,4.765,1.08,.31,k,-1);
    }
    gold.ell(-w-2.612,4.44,1.08,.112,.144,.112,yellow,8,4);
    for(const s of signs)gold.beam([s*.44,.91,0],[s*.44,.43,0],.029,.029,bronze,5,false);
    for(const s of signs){
      const f=a.local(0,0,0,s>0?0:PI);
      const pt=(i,r,z)=>{
        const th=i*PI/14,d=r*(1+.056*cos(th*6));
        return [.971*d*cos(th),.538*d*sin(th),z];
      };
      for(let i=0;i<28;i++){
        const band=(m,n,y,z,c)=>f.quad(pt(i,m,y),pt(i+1,m,y),pt(i+1,n,z),pt(i,n,z),c);
        f.tri([0,0,.10],pt(i,.889,.1),pt(i+1,.889,.1),'#104854');
        band(.886,.922,.100,.125,'#f1d884');
        band(.922,.995,.125,.143,'#af6528');
        band(.995,1.015,.143,0,stave);
        if(i<14&&i>1) {
          const ice=snowCap(f),lip=(j,c)=>pt(j,1.026+.054*cos(j*2),c);
          ice.quad(pt(i,1,.105),pt(i+1,1,.105),lip(i+1,0),lip(i,0),snow);
        }
      }
      const lit='!ffdd77';
      for(const k of signs){
        star(f,k*.612,0,.167,.121,lit,4);
        f.beam([.082*k,.146,.159],[.125*k,.218,.159],.024,.023,lit,5,false);
        f.beam([.125*k,.218,.159],[.066*k,.33,.159],.023,.013,lit,5,false);
      }
      f.quad([-.28,.077,.157],[.21,.077,.157],[.14,-.219,.157],[-.2,-.219,.157],lit);
      f.box(-.027,-.279,.179,.67,.043,.041,lit);
      for(let i=0;i<6;i++){
        const at=j=>[.17+.17*sin(j*PI/6),-.04+.1*cos(j*PI/6),.17];
        f.beam(at(i),at(i+1),.03,.03,lit,4,false);
      }
    }
    bow(a,0,.56,.15,.82);
    a.glow(0,0,.16,'#ffb44a',.8);
  }
  // A curling strip with a copper glint along its inner edge. Its tangent
  // meets the rail at t=0, then turns back on itself like a fiddlehead.
  function scroll(b,x,y,z,r,s,h,col=dark) {
    const pt=(i,f)=>{
      const t=i/16,angle=PI*t*1.78,d=r*(1-.81*t+f);
      return [x+s*d*sin(angle),y+h*d*cos(angle),z+f*.021];
    };
    for(let i=0;i<16;i++){
      b.quad(pt(i,0),pt(i+1,0),pt(i+1,-.18),pt(i,-.18),col);
      gilt(b).quad(pt(i,-.18),pt(i+1,-.18),pt(i+1,-.23),pt(i,-.23),bronze);
    }
  }
  // The cake sits on a brass-footed porcelain stand. The baked loaves
  // have raised, scored crusts, so the details show from either side.
  function cake(a,x,z) {
    a=material(a,'plain');
    const gold=gilt(a),cream='#fff1cf',berry='#f23543';
    gold.tube(x,0,z,.108,.036,.042,bronze,10,0,false);
    gold.tube(x,.042,z,.034,.038,.082,yellow,8,0,false);
    gold.tube(x,.124,z,.042,.202,.039,yellow,14,0,false);
    a.tube(x,.159,z,.19,.212,.028,cream,16);
    a.tube(x,.187,z,.168,.16,.158,'#a54336',16,0,false);
    a.tube(x,.235,z,.168,.166,.041,'#ffbc91',16,0,false);
    a.tube(x,.344,z,.165,.146,.022,cream,16);
    for(let i=0;i<32;i++){
      const at=(j,f)=>[x+.166*sin(j*PI/16),.345-f*(.027+.022*sin(j*1.77)+.005*cos(j)),z+.166*cos(j*PI/16)];
      a.quad(at(i,0),at(i+1,0),at(i+1,1),at(i,1),cream);
      if(i%4===0) {
        const u=sin(i*PI/16),v=cos(i*PI/16);
        a.ell(x+u*.108,.38,z+v*.108,.036,.041,.036,i%8?cream:berry,6,3);
      }
    }
    gold.beam([x,.356,z],[x,.474,z],.007,.009,yellow,4,false);
    star(a,x,.496,z,.072);
  }
  function loaf(a,x,z,yaw) {
    const b=material(a,'plain').local(x,0,z,yaw);
    b.ell(0,.067,0,.192,.079,.086,'#df792c',12,6);
    for(let j=-1;j<=1;j++){
      const pt=(u,k)=>{
        const x=.077*j+.03*u+.017*k*(1-u*u),th=.46+.92*u,scale=Math.sqrt(1-(x/.192)**2);
        return [x,.067+.081*scale*cos(th),.089*scale*sin(th)];
      };
      for(let i=-3;i<3;i++){
        const u=i/3,v=(i+1)/3;
        if(i===-3)b.tri(pt(u,0),pt(v,1),pt(v,-1),'#ffe4a6');
        else if(i===2)b.tri(pt(u,-1),pt(u,1),pt(v,0),'#ffd08a');
        else b.quad(pt(u,-1),pt(u,1),pt(v,1),pt(v,-1),'#ffdf98');
      }
    }
  }
  function pastryCounter(b,y) {
    const a=material(b,'wood').local(0,y,0),cloth=material(a,'fabric'),gold=gilt(a);
    a.box(0,-.24,.204,1.85,.44,.396,oak);
    a.box(0,-.39,.222,1.92,.070,.42,stave);
    a.box(0,-.06,.245,1.98,.095,.532,bronze);
    const pt=(i,y,z)=>[.092*(i-8),y,z+.007*cos(i*PI)];
    for(let i=0;i<16;i++) {
      const strip=(y,z,h,d,c)=>cloth.quad(pt(i,y,z),pt(i+1,y,z),pt(i+1,h,d),pt(i,h,d),c);
      strip(-.01,.122,0,.52,i%2?'#fff2db':'#e74d46');
      strip(0,.52,-.228,.53,i%2?'#fff2db':'#b91f39');
      strip(-.228,.53,-.254,.53,yellow);
      cloth.tri(pt(i,-.254,.53),pt(i+1,-.254,.53),pt(i+.5,-.315,.534),i%2?'#fff2db':red);
    }
    for(const s of signs) {
      const x=s*.825;
      gold.tube(x,-.39,.428,.036,.036,.34,bronze,6);
      gold.ell(x,.01,.426,.062,.064,.062,yellow,8,4);
      scroll(gold,x,-.221,.462,.155,-s,1,bronze);
    }
    cake(a,-.466,.338);
    a.box(.235,.015,.35,.821,.04,.323,stave);
    a.box(.235,.035,.35,.802,.018,.301,'#ffddb5');
    const tray=a.local(0,.045,0);
    loaf(tray,.044,.37,-.236);
    loaf(tray,.41,.35,.36);
    loaf(tray.local(0,.082,0),.263,.307,.09);
    a.glow(-.37,.26,.58,'#ffaf68',.65);
  }
  // Tapered, creased holly leaves hang out over the sill or garland.
  function spray(b,x,y,z,k,side) {
    const a=material(b,'pine').local(x,y,z,0,k);
    for(let j=0;j<4;j++){
      const th=1.46*j-.49,u=side*Math.cos(th),v=Math.sin(th);
      const base=[0,0,0],tip=[.191*u,-.052+.165*v,.056+.036*sin(5*j)],rib=[.097*u,-.036+.081*v,.098];
      for(const s of signs){
        const edge=[rib[0]-.062*s*v,rib[1]+.06*s*u,.035];
        a.tri(base,edge,rib,s<0?'#165044':'#277563');
        a.tri(rib,edge,tip,s<0?'#23725e':'#459b7b');
      }
    }
  }
  function balcony(b,eave,d) {
    const y=eave+.565,z=d+1.111;
    for(let i=-5;i<5;i++){
      const x=(i+.5)*.45;
      for(const s of signs)scroll(b,x,y+.209*s,z,.21,s,s);
      gilt(b).ell(x,y,z,.04,.064,.051,yellow,4,2);
    }
    for(const s of signs) {
      b.box(s*2.26,eave+1.04,d+.54,.15,.13,1,stave);
      snowCap(b).box(s*2.26,eave+1.15,d+.54,.18,.09,1,snow);
      b.box(s*2.26,eave+.56,d+.56,.1,1,.1,bronze);
      swag(b,0,s*2.32,eave+.26,d+1.202,.21,7,s>0);
      const edge=b.local(s*2.25,eave-.05,d,-s*q);
      woodCarving(edge,0,0,.01,-s,.91);
    }
  }
  // Warm pastry shop. A bay high in the western slope looks onto the lake path.
  function pastryHouse(b,w,d,peak) {
    bakeryDormer(b.local(-w,0,.26,q));
    // Timber infill and string lights mounted to the gable.
    for(const s of signs) {
      b.box(s*2.86,3.85,d+.04,2.98,.15,.19,stave);
      b.beam([s*1.46,3.08,d+.1],[s*1.97,3.82,d+.1],.085,.09,oak,4,false);
      const side=b.local(s*w,0,0,-s*q);
      side.box(0,3.92,.04,d*2,.22,.18,stave);
      for(const i of signs) {
        side.beam([0,3.1,.06],[i*.97,3.85,.06],.093,.099,stave,4,false);
        side.beam([i*(d-.11),3.16,.06],[i*(d-.92),3.85,.06],.093,.099,stave,4,false);
      }
      b.box(1.47*s,2.935,d+.27,.075,.094,.62,stave);
      gilt(b).tube(1.47*s,2.805,d+.42,.025,.027,.132,bronze,5,false);
      lantern(b,1.47*s,2.41,d+.42,.82);
      for(const j of signs)scroll(b,s*2.86+j*.284,3.538,d+.14,.271,-j,1,stave);
      gilt(b).beam([s*2.86,3.79,d+.18],[s*2.86,3.509,d+.18],.014,.014,bronze,4,false);
      star(b,s*2.86,3.46,d+.184,.146,yellow,4);
    }
    bladeSign(b,w);
    const shop=b.local(-w,0,d*.47,q);
    awning(shop,.033,3.55,2.66,'#d52642');
    for(const s of signs){
      const a=shop.local(s*1.224,3.1,0,-s*q);
      a.box(-s*.543,0,.034,1.11,.062,.055,stave);
      scroll(a,-s*.5,-.20,.04,.205,-s,1,stave);
      bow(shop,s*1.313,2.979,1.203,.45);
    }
    // A hanging rosette above the entrance, flanked by frosted shutters.
    for(const k of signs) {
      b.beam([k*1.48,3.90,d+.05],[k*.52,5.29,d+.05],.09,.09,stave,4,false);
      b.beam([k*2.65,5.31,d+.12],[k*1.87,6.41,d+.12],.094,.094,oak,4,false);
    }
    oculus(b,0,4.515,d+.105,.599,'!ffefab');
    b.glow(0,4.47,d+.32,'#ffc375',.86);
    for(let i=0;i<6;i++) {
      b.box(w*.54,peak+.28-i*.36,-.42*d,.926,.032,1.067,'#d88264');
      b.box(w*.54+(i%2?.13:-.14),peak+.12-i*.36,-.42*d,.047,.32,1.067,'#d88264');
    }
  }
  // Side rafters follow a bowed spine, the gable
  // peaks lift slightly, and snow rolls round the drip edge in uneven lobes.
  function winterRoof(b,w,d,eave,peak,plaster,roof,shade,bakery,fine) {
    const wood=material(b,'wood'),icecap=snowCap(b),gold=gilt(b);
    const W=w+.64,D=d+.70,E=eave-.13,m=bakery?18:fine?12:8,n=bakery?24:fine?14:9;
    function at(s,t,z,h=0) {
      const sag=.83*sin(PI*t)*Math.pow(t,.72),
        rise=(.12+.31*t**4)*(z/D)**4,
        x=s*(W*t+.13*t**4*(z/D)**4);
      return [x,peak+(E-peak)*t-sag+rise+h,z];
    }
    const seed=b.x*2.03+b.z*.414;
    const seam=j=>.304+.048*sin(j*1.26+seed)+.039*cos(2.17*j-.3*seed);
    const u=i=>i/m-.076*sin(2*PI*i/m);
    // A rounded ridge has a horizontal tangent under the fresh snow.
    const shape=t=>t<.159?t*t/.159*(2-t/.159):t;
    const drift=(s,t,j)=>{
      const z=D*(2*j/n-1),wave=sin(PI*j/n);
      const bulge=.074*sin(6*t*s+z+.15*seed)+.061*cos(11*t+2*z);
      const h=seam(j)+wave*(.067+bulge)+.036*t*sin(t*33+seed);
      const a=at(s,t,z,h);
      a[1]+=(shape(t)-t)*(E-peak);
      return a;
    };
    const snowTone=(s,t,j)=>{
      const v=sin(7*s*t+1.44*j+seed)+.6*cos(16*t*s+2.5+j);
      const q=13*v-17*t+8;
      return [214+q,231+q*.8,251+.25*q];
    };
    function rime(top,len,r){
      const ice=material(b,'ice'),[x,y,z]=top;
      const p=[x,y-len,z],v=i=>[x+r*cos(i*PI*.4),y+.05,z+r*sin(i*PI*.4)];
      for(let i=0;i<5;i++)shaded(ice,[p,v(i),v(i+1)],[[188,226,251],[116,165,213],[174,201,248]],ice.kind);
    }
    for(const s of signs){
      // Joined upper deck, fascia, thickness and vaulted gable infill.
      for(let i=0;i<m;i++){
        const l=u(i),r=u(i+1);
        for(const face of signs) {
          const A=(u,h,z=D)=>at(s,u,z*face,h);
          wood.quad(A(l,0),A(r,0),A(r,-.23),A(l,-.23),shade);
          wood.quad(A(l,-.23),A(r,-.23),A(r,-.23,0),A(l,-.23,0),shade);
          const t=Math.min(l,w/W),v=Math.min(r,w/W);
          if(v>t){
            const a=A(t,-.036,d),c=A(v,-.036,d);
            const stone=material(b,'plain');
            stone.quad([a[0],eave-.08,a[2]],[c[0],eave-.08,c[2]],c,a,plaster);
          }
          // Copper-capped dark oak framing. The front eave carries fairy lights.
          const rim=(u,h)=>A(u,h,D+.064);
          wood.quad(rim(l,-.018),rim(l,-.274),rim(r,-.274),rim(r,-.018),stave);
          gold.quad(A(l,-.084,D+.071),A(l,-.125,D+.071),A(r,-.125,D+.071),A(r,-.084,D+.071),bronze);
          const front=face===1?n:0;
          const swell=t=>.043*cos(t*36+s*seed)+.017*cos(t*27);
          const crown=t=>A(t,.222+swell(t),D+.131);
          const mid=t=>A(t,.126+swell(t),D+.191+.024*sin(t*31));
          const lip=t=>A(t,-.029+swell(t),D+.093);
          const top=t=>drift(s,t,front);
          icecap.quad(top(l),top(r),crown(r),crown(l),snow);
          icecap.quad(crown(l),crown(r),mid(r),mid(l),snow);
          icecap.quad(mid(l),mid(r),lip(r),lip(l),frost);
          if(fine&&i>1&&i<m-1&&cos(i*2.351+s)>.56)
            rime(lip(l),.149+.221*sin(9.41*l+seed)**2,.037);
          if(face===1&&bakery&&i>0){
            const p=A(l,-.189,D+.127);
            b.ell(...p,.058,.082,.058,i%3?'!fff0a6':'!ffca54',5,3);
            if(i%2)b.glow(...p,'#ffc062',.50);
          }
        }
      }
      for(let j=0;j<n;j++){
        const z=j=>D*(2*j/n-1);
        for(let i=0;i<m;i++){
          const a=u(i),c=u(i+1);
          const pts=[[a,j],[a,j+1],[c,j+1],[c,j]];
          shaded(icecap,pts.map(v=>drift(s,...v)),pts.map(v=>snowTone(s,...v)),icecap.kind);
        }
        // The rolled underside tucks behind the eave. Uneven drips
        // hang in pairs under deep folds of snow.
        const point=(k,r,h)=>{
          const p=at(s,1,z(k),h);
          p[0]+=s*r;
          return p;
        };
        const roll=k=>.104*cos(1.79*k+.74*s+seed)+.054*sin(k*3.11);
        const upper=k=>drift(s,1,k);
        const cap=k=>point(k,.189,.277+.62*roll(k));
        const edge=k=>point(k,.254,.096+.83*roll(k));
        const lip=k=>point(k,.178,-.107+roll(k));
        const inner=k=>point(k,.0,-.121);
        for(const [a,b,col] of [[upper,cap,snow],[cap,edge,snow],[edge,lip,frost],[lip,inner,'#9eb3e0']])
          icecap.quad(a(j),a(j+1),b(j+1),b(j),col);
        wood.quad(point(j,0,0),point(j+1,0,0),point(j+1,0,-.25),point(j,0,-.25),roof);
        if(j%3!==0) {
          const top=lip(j),length=.166+.417*cos(j*.98+seed)**4;
          rime(top,length,.046+.039*length);
          if(fine&&j%2)rime([top[0],top[1]+.069,top[2]+.108],length*.63,.033);
        }
      }
      for(const face of signs) {
        const z=d*face;

        const split=(u)=>at(s,u*w/W,z,-.178);
        const count=fine?6:4;
        for(let j=0;j<count;j++)wood.beam(split(j/count),split((j+1)/count),.10,.10,oak,4,false);
        if(fine)for(const k of [.44,.72]) {
          const p=split(k);
          wood.box(p[0],(eave+p[1])/2,z,.104,p[1]-eave,.134,stave);
        }
      }
    }
    for(const face of signs) {
      const a=b.local(0,peak+.4,(D-.24)*face);
      gilt(a).tube(0,-.38,0,.081,.065,.78,bronze,7);
      gilt(a).ell(0,.41,0,.096,.121,.096,yellow,8,4);
      if(fine)gilt(a).tube(0,.47,0,.067,0,.35,yellow,7);
    }
  }
  function frontDoor(b,d,door,featured) {
    const a=b.local(0,0,d+.014),gold=gilt(a),n=featured?14:8;
    const spring=2.17;
    // Rounded fanlight in a double oak arch, with an inset pane and hinges.
    a.box(0,1.11,.097,2.076,2.12,.17,stave);
    a.box(0,1.128,.188,1.688,2.13,.092,door);
    a.box(0,2.023,.238,1.40,.39,.027,stave);
    a.box(0,2.051,.256,1.26,.304,.019,'!e88c46');
    const arc=(j,r,t)=>[sin(PI*(j/n-.5))*r,spring+.88*cos(PI*(j/n-.5))*r,t];
    for(let j=0;j<n;j++){
      const band=(l,r,v,t,c)=>a.quad(arc(j,l,v),arc(j+1,l,v),arc(j+1,r,t),arc(j,r,t),c);
      const edge=j%2?[207,98,40]:[232,132,55];
      shaded(a,[[0,spring,.27],arc(j,.63,.27),arc(j+1,.63,.27)],[[255,198,74],edge,edge]);
      band(.63,.701,.266,.247,stave);
      band(.701,.846,.243,.24,door);
      band(.846,1.036,.238,.20,stave);
      band(1.036,1.036,.20,-.014,'#75414a');
      if(featured){
        gold.quad(arc(j,.917,.23),arc(j+1,.917,.23),arc(j+1,.954,.229),arc(j,.954,.229),bronze);
        if(j>0&&j%2===0)a.beam([0,spring,.27],arc(j,.636,.283),.031,.022,oak,4,false);
      }
    }
    for(const s of signs){
      const x=.355*s;
      a.box(x,.89,.242,.528,1.204,.024,'#512e3a');
      a.box(x,.89,.259,.467,1.13,.025,door);
      if(featured){
        for(const y of [.56,1.229])gold.ell(x,y,.291,.042,.047,.036,yellow,5,3);
        gold.box(s*.925,1.146,.201,.059,2.103,.049,bronze);
      }
    }
    // Chamfered metal strap hinges meet a spindle and a brass backplate.
    for(const s of signs){
      const x=s*.75;
      for(const y of [.408,1.44]){
        const p=(v,k)=>[x-s*v,y+k,.286];
        gold.quad(p(-.081,-.048),p(.206,-.031),p(.206,.031),p(-.081,.048),bronze);
        gold.quad(p(.149,0),p(.22,.067),p(.32,0),p(.22,-.067),yellow);
        gold.ell(...p(.22,0),.023,.025,.019,stave,5,2);
        gold.tube(x+s*.076,y-.079,.284,.029,.029,.158,bronze,5,0,false);
      }
    }
    gold.ell(-.512,.984,.29,.099,.165,.028,bronze,9,4);
    gold.ell(-.512,1.034,.346,.077,.082,.082,yellow,9,5);
    a.tri([-.512,.967,.322],[-.535,.88,.322],[-.489,.88,.322],dark);
    a.ell(-.512,.943,.322,.019,.022,.009,dark,6,2);
    const stair=material(a,'stone');
    stair.box(0,.05,.446,2.55,.1,.909,'#ab9287');
    if(featured)for(const s of signs)snowCap(a).ell(s*1.148,.082,.50,.406,.119,.565,snow,8,4);
  }

  function chalet(X,Z,yaw,w,d,eave,peak,palette,style) {
    const b=material(g,'wood').local(X,0,Z,yaw), [roof,shade,plaster,door]=roofs[palette],
      bakery=style==='bakery', open=style==='post', high=style==='inn'||open, trim=style!=='cottage',
      W=w+.64,D=d+.70,E=eave-.13,k=high?2.35:1.87, featured=bakery||style==='shop';
    peak+=bakery?.25:.28;
    function solid(x,z,width,depth){
      const sideways=abs(sin(yaw))>.5;
      env.wall(X+x*cos(yaw)-z*sin(yaw),Z+x*sin(yaw)+z*cos(yaw),
        sideways?depth:width,sideways?width:depth);
    }
    // Limewash has a cool occluded strip at each timber and a warmer
    // half-tone around the window. A few broken courses show at the plinth.
    function renderWall(a,len,e,side){
      const rows=[.55,.68,.9,1.7,2.64,e-.78,e-.235,e];
      const n=featured?15:8;
      const base=[1,3,5].map(i=>parseInt(plaster.slice(i,i+2),16));
      const pos=(i,j)=>[len*(2*i/n-1),rows[j],0];
      const sample=(i,j)=>{
        const [x,y]=pos(i,j);
        const halo=Math.max(0,1.22-((abs(x)-(side?d*.47:w*.645))**2+(y-k)**2)*.32);
        const scuff=.98+.026*cos(x*3.8-y*2+X)+.035*sin(2.4*x+4*y+Z);
        const shade=scuff*(i===0||i===n?.713:1)*[.72,.93,1,1,1,.915,.711,.547][j];
        return [base[0]*shade+halo*26,base[1]*shade+halo*5,base[2]*shade-halo*12+3];
      };
      let left;
      for(let i=0;i<=n;i++){
        const right=rows.map((_,j)=>[a.p(...pos(i,j)),sample(i,j)]);
        if(left)for(let j=1;j<rows.length;j++){
          const [A,l]=left[j-1],[B,r]=right[j-1],[C,u]=right[j],[D,v]=left[j];
          a.sink.add(A,B,C,l,r,u,a.kind);
          a.sink.add(A,C,D,l,u,v,a.kind);
        }
        left=right;
      }
      const wood=material(a,'wood'),gold=gilt(a);
      const beam=(x,y,w,h,z,l,r)=>shaded(wood,
        [[x-w,y,z],[x+w,y,z],[x+w,y+h,z],[x-w,y+h,z]],[l,l,r,r],wood.kind);
      for(let i=0;i<3;i++){
        const y=.667+i*.125;
        beam(0,y,len,.122,.017,[125,65,53],[173,93,58]);
        beam(0,y+.122,len,.009,.018,[103,50,48],[109,53,51]);
      }
      wood.box(0,1.068,.008,len*2,.051,.107,oak);
      if(!featured)return;
      for(const s of signs){
        const x=(len-.235)*s;
        for(let j=0;j<4;j++){
          const y=1.106+j*.144;
          const n=j===0?3:j<2?2:1;
          const shift=(j%2)*.088;
          for(let i=0;i<n;i++){
            const u=x-s*(i*.284+shift),width=i===n-1?.105+.047*cos(j*5+s*3.71):.127;
            const lo=i===0?-.135:-width;
            const light=[225,170,133],mid=[205+9*sin(x+i),141+8*sin(i*7.23+j),116];
            const p=(v,h,z=.016)=>[u-s*v,y+h,z];
            shaded(a,[p(lo,0),p(width,0),p(width+.017,.13),p(lo,.13)],[mid,mid,light,light],a.kind);
          }
        }
        const v=len-.18;
        const arm=h=>[s*(v-.734*h),e-1.083+.814*h,.082];
        wood.beam(arm(0),arm(1),.073,.066,stave,5,false);
        const angle=wood.local(s*v,e-.464,.148);
        woodCarving(angle,0,0,0,-s,.46);
        gold.ell(s*(v-.337),e-.715,.153,.034,.034,.022,yellow,5,2);
      }
    }
    function wall(x,z,width,depth){
      const stone=material(b,'plain');
      if(open)stone.box(x,eave*.5,z,width,eave,depth,plaster);
      else{
        for(const t of signs){
          renderWall(stone.local(x,0,z+t*depth*.5,t>0?0:PI),width*.5,eave,false);
          renderWall(stone.local(x+t*width*.5,0,z,-t*q),depth*.5,eave,true);
        }
        stone.quad([-w,eave,-d],[w,eave,-d],[w,eave,d],[-w,eave,d],plaster);
      }
      material(b,'stone').box(x,.25,z,width+.06,.50,depth+.06,'#786e7b');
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
      for(const s of signs){
        woodCarving(b,gap*s,entrance-.017,d+.192,-s,1.164);
        b.beam([gap*s,3.72,d+.049],[(gap+.614)*s,4.33,d+.049],.086,.093,oak,6,false);
        gilt(b).box(gap*s,2.16,d+.181,.051,4.17,.042,bronze);
        for(const y of [.256,3.148])gilt(b).box(gap*s,y,d-.068,.279,.107,.538,bronze);
      }
      b.box(0,.027,0,2*w-.1,.054,2*d-.1,'#c48a6d');
      b.box(0,.064,1.28,3.85,.014,7.1,'#90405d');
      for(const s of signs)b.box(s*1.67,.078,1.28,.08,.012,7.1,yellow);
      b.box(0,.41,-2.6,3.65,.82,1.08,stave);
      b.box(0,.89,-2.6,3.91,.17,1.22,bronze);
      solid(0,-2.6,3.75,1.2);
      for(const x of [-1.17,0,1.17]){
        b.box(x,.425,-2.047,1.032,.574,.048,bronze);
        b.box(x,.425,-2.018,.952,.498,.047,oak);
        star(b,x,.423,-1.975,.151,yellow,4);
      }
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
      b.box(0,eave,z,2*w,.25,.24,stave);
      b.box(0,(eave+peak)*.5,z,.16,peak-eave-.32,.19,stave);

      b.box(s*w,eave-.23,0,.27,.35,2*d+.3,dark);
      b.box(s*(w-.08),eave+.085,0,.258,.349,2*d+.036,oak);
      const side=b.local(s*w,0,0,-s*q);
      for (const i of signs) windowpane(side,d*.47*i,k,0,door,1.25,1.55,featured,featured,bakery&&s<0&&i>0);
      side.box(0,eave*.5,.04,.18,eave,.18,stave);
      stonework(side,d,0,featured&&s<0,palette+1);
      stonework(b.local(0,0,z,s>0?0:PI),w,s>0?(open?2.24:1.13):0,featured&&s>0,palette+3);
      if(featured&&s>0)for(const j of signs) {
        woodCarving(b,j*1.546,3.872,d+.158,j,.734);
        woodCarving(b,j*(w-.123),eave-.07,d+.209,-j,.834);
      }
      if(high)side.box(0,3.9,.07,d*2,.23,.18,stave);
      const wx=w*.645;
      windowpane(b,s*wx,k,d,door,high?1.44:1.22,high?1.85:1.55,trim,trim,bakery&&s>0);
      if(!open)b.box(s*1.47,eave*.5,d+.02,.16,eave,.16,stave);
      b.beam([s*(w-.15),eave-1.17,d+.15],[s*(w-1.15),eave-.05,d+.15],.10,.10,stave,4,false);
    }
    windowpane(b,0,eave+1.18,d+.09,door,1.36,1.46,false,trim);
    windowpane(b.local(0,0,-d,PI),0,eave+1.03,.08,door,1.18,1.16);
    if(!open){
      const back=b.local(0,0,-d,PI);
      for(const s of signs)windowpane(back,s*w*.54,k,0,door);
      frontDoor(b,d,door,featured);
      if(!trim){
        star(b,0,peak-.95,d+.195,.36,light,6);
        wreath(b,0,2.04,d+.35,.337);
        for(const s of signs)woodCarving(b,s*(w-.094),eave-.09,d+.201,-s,.833);
      }
      if(trim)awning(b,d+.04,bakery?3.79:3.45,3.16,bakery?red:door);
    } else awning(b,d+.04,5.24,4.92,door);
    if(trim){
      const at=high?3.79:3.12;
      b.box(w-.18,at+.24,d+.58,.13,.13,1.5,stave);
      lantern(b,w-.18,at-.18,d+1.20,.88);
      star(b,0,peak-.92,d+.19,.37,yellow,6);
    }
    if(style==='inn'||style==='post'){
      balcony(b,eave,d);
      if(style==='inn'){
        const wood=material(b,'wood'),gold=gilt(b);
        // A pierced crescent below the balcony marks the rooms above.
        for(const s of signs){
          wood.beam([s*1.47,3.67,d+.047],[s*2.95,eave-.12,d+.047],.088,.105,stave,5,false);
          wood.beam([s*w*.977,3.69,d+.061],[s*w*.732,eave-.117,d+.061],.078,.077,stave,4,false);
          wood.box(s*1.43,5.018,d+.35,.129,.129,.742,oak);
          gold.ell(s*1.43,5.018,d+.721,.079,.079,.034,bronze,6,3);
        }
        const sign=b.local(0,4.525,d+.359);
        for(let i=0;i<28;i++){
          const p=(k,r,z)=>{
            const a=2*k*PI/28;
            return [1.26*r*cos(a),.637*r*sin(a),z];
          };
          sign.tri([0,0,.072],p(i,.94,.083),p(i+1,.94,.083),'#193f50');
          gilt(sign).quad(p(i,.935,.083),p(i,1,.021),p(i+1,1,.021),p(i+1,.935,.083),bronze);
          sign.quad(p(i,1,.021),p(i,1,-.149),p(i+1,1,-.149),p(i+1,1,.021),stave);
        }
        for(const s of signs){
          sign.beam([s*.682,.529,0],[s*.682,1.32,.244],.021,.021,bronze,5,false);
          star(sign,s*.864,.012,.101,.077,yellow,4);
          star(sign,s*.614,.014,.101,.14,'!ffdb86',4);
        }
        for(let i=0;i<24;i++){
          const p=(j,k)=>{
            const a=PI*(.309+j*1.444/24),r=.423-.202*k*sin(PI*j/24);
            return [r*cos(a)-.016,r*sin(a),.12];
          };
          sign.quad(p(i,0),p(i,1),p(i+1,1),p(i+1,0),'!ffce6a');
        }
        star(sign,.176,.019,.116,.167,'!ffe789',6);
        sign.glow(0,0,.15,'#ff9e29',.735);
      }
      b.box(0,eave+.06,d+.54,4.84,.25,1.20,stave);
      for(let i=-5;i<=5;i++)b.box(.45*i,eave+.56,d+1.06,.10,1,.11,bronze);
      b.box(0,eave+1.04,d+1.06,4.84,.13,.16,stave);
      b.box(0,eave+1.15,d+1.06,4.84,.09,.19,snow);
    }

    winterRoof(b,w,d,eave,peak,plaster,roof,shade,bakery,trim);
    if(bakery)pastryHouse(b,w,d,peak);
    if(trim) {
      for(const s of signs) {
        const side=b.local(s*W,0,0,-s*q);
        swag(side,-D,D,E+.026,.14,.42,12);
        for(const k of signs)gilt(side).beam([D*k,E+.022,.133],[D*k,E+.363,.138],.027,.027,bronze,5,false);
        swag(b,s*w*.12,s*w,eave+.1,d+.22,.36,7);
      }
      wreath(b,0,open?5.08:2.10,d+(open?1.2:.406),open?.62:.40);
    }
    const chimneyX=(palette%2?1:-1)*w*.54;
    material(b,'stone').box(chimneyX,peak-1.29,-.42*d,.89,4.16,1.04,brick);
    for(const y of [.45,.77])b.box(chimneyX,peak+y,-.42*d,1.13,.20,1.24,stave);
    snowCap(b).ell(chimneyX,peak+.91,-.42*d,.79,.197,.822,snow,10,4);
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

  function fruitCrate(b,i) {
    const a=b.local(i*1.17,1.03,.19),col=['#ff9f37','#f23654','#97cb55'][i+1];
    a.box(0,.109,0,1.106,.228,1.044,dark);
    for(const s of signs){
      for(const h of [.074,.195])a.box(0,h,s*.54,1.092,.094,.047,oak);
      a.box(.52*s,.139,0,.057,.28,1.15,bronze);
      goldStud(a,.503*s,.185,.59);
    }
    for(let j=0;j<10;j++){
      const x=j===9?0:(j%3-1)*.338,z=j===9?.115:(Math.floor(j/3)-1)*.335;
      const y=j===9?.608:.335+.016*sin(i*4+j*1.5),pear=i===1,k=j%2?-1:1;
      const f=material(a,'plain').local(x,y,z,.56*sin(2*j));
      f.ell(0,0,0,.169,pear?.167:.159,.165,col,8,4);
      if(pear)f.tube(0,.058,0,.159,.068,.163,col,8);
      const h=pear?.219:.131;
      f.beam([0,h,0],[.026*k,h+.087,.012],.017,.013,stave,3,false);
      f.tri([.013*k,h+.048,0],[k*.101,h+.031,.06],[.165*k,h+.088,0],pine);
      f.tri([.013*k,h+.048,0],[k*.084,h+.109,-.044],[.165*k,h+.088,0],'#359456');
    }
  }
  function goldStud(a,x,y,z) {
    gilt(a).ell(x,y,z,.033,.036,.022,yellow,4,2);
  }
  function sweets(b) {
    const a=b.local(0,1.011,.398,0,1.896);
    cake(a,0,0);
    for(const s of signs){
      const tray=a.local(.539*s,0,0,.12*s);
      tray.box(0,.014,0,.503,.029,.477,stave);
      tray.box(0,.032,0,.485,.018,.456,'#ffedd3');
      tray.box(0,.025,.242,.503,.016,.015,bronze);
      loaf(tray.local(0,.041,0),0,.099,.032);
      loaf(tray.local(0,.041,0),0,-.09,-.037);
      loaf(tray.local(0,.161,0),.024,.008,.36*s);
    }
    a.glow(0,.33,.2,'#ff9754',.78);
  }
  function stall(s) {
    const c=s>0?'#df3e54':'#168172',b=material(g,'wood').local(9.7*s,0,49,s*q);
    const cloth=material(b,'fabric');
    b.box(0,.44,0,4.1,.88,1.9,oak);
    b.box(0,.94,0,4.32,.14,2.04,bronze);
    env.wall(s*9.7,49,1.94,4.2);
    for(const k of signs) {
      for(const i of signs){
        b.tube(i*1.9,0,k*.85,.105,.084,2.75,stave,6);
        gilt(b).tube(i*1.9,1.05,k*.85,.128,.102,.22,bronze,6);
      }
      const f=b.local(0,0,0,k===1?0:PI);
      for(let i=0;i<9;i++) {
        const stripe=(i/9-.5)*4.8,paint=i%2?c:'#fff2cb';
        const at=(u,t)=>[stripe+u*4.8/9,3.45-.82*t-.113*sin(PI*t),1.29*t];
        const hem=(u,h)=>[stripe+u*4.8/9,2.432-.17*sin(u*PI)+h,1.31];
        for(let j=0;j<4;j++){
          const u=j/4,v=u+.25;
          f.quad(at(0,u),at(1,u),at(1,v),at(0,v),paint);
          f.quad(at(u,1),at(v,1),hem(v,0),hem(u,0),paint);
          gilt(f).quad(hem(u,0),hem(v,0),hem(v,-.031),hem(u,-.031),yellow);
        }
      }
      cloth.box(0,.557,k,3.99,.617,.071,c);
      for(const h of [.271,.824])gilt(f).box(0,h,1.044,4,.036,.031,yellow);
      for(const j of signs){
        f.box(1.938*j,.504,1.047,.108,.82,.057,stave);
        for(let i=0;i<4;i++){
          const x=j*(.624+.37*i);
          star(f,x,.553,1.049,i%2?.081:.129,yellow,4);
        }
      }
      lantern(b,k*1.88,2.19,1,.67);
      b.beam([k*1.88,2.49,1],[k*1.88,2.752,1],.018,.023,bronze,5,false);
    }
    b.box(0,3.42,0,4.96,.14,.14,bronze);
    snowCap(b).ell(0,3.51,0,2.71,.154,.342,snow,12,5);
    swag(b,-2.28,2.28,2.66,1.36,.18,12);
    wreath(b,0,.56,1.10,.36);
    if(s>0)sweets(b);
    else for(let i=-1;i<=1;i++)fruitCrate(b,i);
  }
  // The two carved sentries hold up lanterns on striped peppermint crooks.
  function candy(a,x,y,z,k=1){
    const b=material(a,'glass').local(x,y,z,0,k);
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
    const p=material(g,'wood').local(x,0,z,s>0?.32:PI+.5);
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
      p.ell(.166*u,.415,.085,.157,.113,.274,'#251e30',10,5);
      p.ell(.127*u,2.421,.296,.035,.068,.038,'#18223d',6,3);
      p.ell(.128*u,2.451,.33,.012,.018,.012,'!fff7ce',4,2);
      p.ell(.193*u,2.324,.249,.062,.053,.033,'#fc836a',6,3);
      p.ell(.124*u,2.242,.316,.133,.047,.042,dark,7,4,-.19*u);
      p.tri([.133*u,2.272,.339],[.253*u,2.298,.284],[.203*u,2.218,.318],dark);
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
    for(const u of signs) {
      const curl=p.local(.228*u,2.246,.311,-u*.49);
      scroll(curl,0,.058,.002,.061,u,-1);
      p.ell(.334*u,2.034,.081,.108,.145,.102,snow,7,4);
      p.ell(.341*u,2.14,.154,.102,.152,.091,snow,7,4);
      p.beam([.109*u,2.089,.351],[.029*u,1.876,.454],.061,.03,snow,7);
      p.beam([.059*u,2.078,.388],[0,1.75,.42],.071,.007,frost,7);
      p.beam([.078*u,2.092,.43],[0,1.832,.48],.046,.011,snow,6);
      p.beam([.069*u,2.502,.314],[.212*u,2.525,.23],.023,.017,dark,5);
      p.beam([.138*u,2.862,.407],[.362*u,2.99,.188],.016,.012,gold,5);
      for(let j=0;j<5;j++){
        const x=.465*u+.074*cos(j*PI/4),z=.127+.026*sin(j*PI/4);
        p.beam([x,1.817,z],[x+.016*u,1.73+.025*cos(j*2),z+.011],.018,.013,gold,4,false);
      }
    }
    p.ell(0,2.031,.356,.14,.106,.086,snow,9,5);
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
      const p=gilt(g).local(x,0,z);
      p.tube(0,0,0,.39,.29,.38,dark,8);
      p.tube(0,.38,0,.21,.14,.25,bronze,8);
      p.tube(0,.63,0,.134,.087,3.5,dark,7);
      p.tube(0,3.92,0,.19,0,.62,yellow,6);
      p.box(.35*s,3.81,0,1.3,.10,.11,stave);
      p.beam([0,3.25,0],[.65*s,3.8,0],.049,.049,bronze,5,false);
      scroll(p,.302*s,3.595,0,.185,s,1);
      scroll(p,.244*s,3.99,0,.179,s,-1,bronze);
      lantern(p,.83*s,3.22,0,1.1);
      env.block(x,z,.30);
    }
    // Timber rail and winter flower boxes along each house.
    for(const k of [0,1]) {
      const x=s*(k?17.91:9.63),z=34;
      for(const h of [.56,.96])g.box(x,h,z,4.23,.13,.11,oak);
      snowCap(g).ell(x,1.025,z,2.42,.111,.122,snow,9,4);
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
  const t=material(firs||g,'wood').local(0,0,60,0);
  t.tube(0,0,0,2.92,2.8,.16,'#8b7590',20);
  t.tube(0,.16,0,2.78,2.72,.11,snow,20);
  t.tube(0,.27,0,.47,.34,2.4,stave,9);
  env.block(0,60,2.81,true);
  tree(t.local(0,.08,0,.27,1.18),'hero',2334);
  const cord=t.mat('gold');
  // Fold the visible edges of each velvet loop back toward the knot.
  function marketBow(a,wrap=false) {
    const cloth=a.mat('fabric');
    for(const d of signs){
      let prev;
      for(let i=0;i<=10;i++){
        const v=i*PI/5,l=(1-cos(v))*.5;
        const x=d*(.04+.43*l),w=.042+.129*l;
        const y=.124*l+.065*sin(v),z=.096*l+.159*sin(v);
        const row=h=>[x,y+h*w,z-h*w*.32];
        const lo=row(-1),hi=row(1),hem=row(.84);
        if(prev){
          cloth.quad(prev[0],prev[1],hem,lo,'#ee183b');
          cloth.quad(prev[1],prev[2],hi,hem,'!ffc458');
        }
        prev=[lo,hem,hi];
      }
      if(!wrap){
        prev=null;
        for(let j=0;j<=6;j++){
          const u=j/6,w=.051+.075*u;
          const x=.04+.255*u+.04*sin(6*u),y=-u*(.51+.036*d),z=.063+.154*u+.065*sin(5*u);
          const left=[d*(x-w),y,z],right=[d*(x+w),y+.045*u,z+.038*u];
          if(prev){
            if(j===6){
              const notch=[d*x,y+.143,z];
              cloth.tri(...prev,notch,red);
              cloth.tri(prev[0],left,notch,red);
              cloth.tri(prev[1],right,notch,red);
            }else cloth.quad(prev[0],prev[1],right,left,red);
          }
          prev=[left,right];
        }
      }
    }
    a.ell(0,0,.085,.111,.113,.113,yellow,6,3);
    star(a,0,0,.203,.086,'!ffeb98',4);
  }
  function marketGift(a,i){
    const paint=[['#d51c39','#ff3446'],['#067375','#19b8a4'],['#462979','#8353b9'],['#b82451','#ed4066']][i%4];
    a.box(0,.32,0,.84,.64,.82,paint[0]);
    a.box(0,.614,0,.89,.145,.88,paint[1]);
    a.box(0,.541,0,.895,.018,.886,'!ffcb78');
    const trim=a.mat('gold');
    trim.box(0,.35,0,.119,.7,.899,yellow);
    trim.box(0,.35,0,.91,.7,.121,yellow);
    for(const d of signs){
      const face=trim.local(0,.288,d*.413,d===1?0:PI);
      for(const s of signs)star(face,s*.247,0,.003,.091,'!ffbf64',4);
    }
    marketBow(trim.local(0,.789,0,.135,.75),true);
  }
  // Gold leaf is laid along the curvature of the glass. A wire bail
  // connects the scalloped collar of the bauble to the festoon above.
  function marketJewel(a,i){
    a.mat('glass').ell(0,0,0,1,1.065,1,['#f21a34','#ffb72e','#02babd','#d91a4a'][i%4],12,8);
    a.tube(0,.943,0,.333,.206,.216,yellow,8,0,false);
    a.tube(0,1.141,0,.231,.218,.062,'!ffda7c',8);
    for(const d of signs){
      let prev;
      for(let j=0;j<=18;j++){
        const u=2*j*PI/18;
        const v=d*(i%2?.367+.094*cos(6*u):.447+.024*cos(3*u));
        const arc=h=>[1.028*cos(h)*sin(u),1.084*sin(h),1.028*cos(h)*cos(u)];
        const left=arc(v),right=arc(v+.078*d);
        if(prev)a.quad(...prev,right,left,i%4===1?'#ae5512':'!ffdf85');
        prev=[left,right];
      }
    }
    for(let j=0;j<6;j++){
      const angle=j*PI/3,b=a.local(sin(angle)*1.003,0,cos(angle)*1.003,-angle);
      if(i%2||j%3)star(b,0,0,.006,j%2?.14:.241,'!ffcf65',4);
      else{
        for(let k=0;k<6;k++){
          const theta=PI*k/3;
          const point=(x,y)=>[x*cos(theta)+y*sin(theta),y*cos(theta)-x*sin(theta),.018-y*y*.5];
          b.quad(point(-.027,0),point(.027,0),point(.018,.358),point(-.018,.358),'!ffe7ac');
          for(const d of signs)b.tri(point(0,.228),point(.102*d,.275),point(0,.166),'!fff2be');
        }
      }
    }
    star(a,-.35,.517,.828,.208,'!fff7d7',4);
  }
  let ornaments=0;
  for(let i=0;i<6;i++){
    const y=1.82+i*1.12,r=3.01-.374*i-.012*i*i;
    const count=48-4*i,lobes=6-(i>>1);
    const angle=j=>2*PI*j/count+i*.29;
    const at=j=>{
      const a=angle(j),bob=.189*cos((a-i*.29)*lobes);
      const radius=r-.27*bob+.034*sin(3*a+i);
      return [radius*cos(a),y+bob,radius*sin(a)];
    };
    for(let j=0;j<count;j++){
      const p=at(j),col=['!ffcf64','!ffa646','!ffe59b'][(i+j)%3];
      cord.beam(p,at(j+1),.021,.021,'#ffb438',5,false);
      if(j%2===0){
        t.ell(...p,.038,.051,.038,col,5,3);
        if(j%4===2){
          const a=cord.local(...p,angle(j)-q);
          star(a,0,0,.037,.09,'!ffda70',4);
        }
        if(j%4===0){
          t.glow(...p,'#ffae45',.307);
          t.sink.lights.at(-1).twinkle=true;
        }
      }
      if(j%8===3){
        const a=cord.local(...p,angle(j)-q);
        const id=ornaments++,k=.236-.011*i;
        if([2,10,13,20,22,29].includes(id)){
          a.beam([0,0,0],[0,-.174,.055],.013,.013,yellow,4,false);
          marketGift(a.local(0,-.174-2.01*k,.055,.175,2.55*k),id);
        }else{
          const h=.192+1.202*k+.046*sin(id*5);
          a.beam([0,0,0],[0,-h+1.2*k,.069],.012,.012,'!ffcc70',4,false);
          marketJewel(a.local(0,-h,.068,0,k),id);
        }
      }
    }
    // Tie to the boughs between pendants, including the final shorter span.
    for(let j=3;j<count;j+=8){
      const u=j+8<count?j+4:(j+count+3)*.5;
      const a=cord.local(...at(u),angle(u)-q);
      a.beam([0,.004,0],[0,.25,-.66],.034,.084,pine,4,false);
      marketBow(a.local(0,.035,.115,0,.904-.063*i));
    }
  }
  cord.tube(0,9.03,0,.087,.072,1.11,yellow,6);
  // A pierced brass frame surrounds the smaller luminous star.
  for(const k of [0,q,PI,-q]){
    const crown=cord.local(0,10.13,0,k);
    star(crown,0,0,.04,.737,'!ffc048',5);
    const point=(i,r)=>[r*(i%2?.49:1)*sin(i*PI/5),r*(i%2?.49:1)*cos(i*PI/5),.05];
    for(let j=0;j<10;j++){
      crown.quad(point(j,.835),point(j+1,.835),point(j+1,.95),point(j,.95),j%2?yellow:'!ffde8b');
      if(j%2===0)crown.beam(point(j,.723),point(j,.866),.027,.022,yellow,4,false);
    }
  }
  t.glow(0,10.18,0,'#ffbc4f',1.49);
  for(let i=0;i<8;i++){
    const a=i*PI/4,x=2.16*cos(a),z=2.16*sin(a),size=.9+.17*sin(14*i);
    const b=env.present?env.present(x,.27,z+60,a-q+.21,size).mat('wood'):t.local(x,.27,z,a-q+.21,size);
    marketGift(b,i);
  }
};
