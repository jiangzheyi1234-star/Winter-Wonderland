// Snowbell village. The local +Z side of a chalet is its street frontage.
window.buildTown = function buildTown(g,env,firs) {
  'use strict';
  const {abs,cos,sin,PI}=Math, q=PI/2;
  const dark='#403836', pine='#39584c', oak='#926249', stave='#553d34', bronze='#aa7a4d',
    yellow='#d5ab6b', snow='#e5edf6', frost='#bdccdf', brick='#a55e45', ice='#a3bccc',
    lamp='!ffcb84', light='#eed2a0', red='#994541';
  const signs=[-1,1], roofs=[
    ['#8a5144','#684435','#e8d2b1','#91473d'],
    ['#694538','#544239','#f0dbbc','#3e675e'],
    ['#48605c','#394d4a','#e2d4be','#9c5841'],
    ['#73534c','#564239','#e5c9a9','#576e75']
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
    a.glow(0,0,0,'#ffbf79',.67);
  }
  // Narrow, tapered marks painted directly on the boards. A knot displaces
  // the grain on each side of it, changing location with the timber.
  function grain(a,x,y,z,w,h,upright=false,ink='#775442',sun='#a47655'){
    const seed=x*79+y*17+a.x*2.96+a.z*1.55;
    const point=(u,v)=>[x+w*(upright?v:u),y+h*(upright?u:v),z+.0025];
    const knot=.208*cos(seed);
    for(let j=-1;j<=1;j++){
      const start=-.291+.151*sin(4*j+seed),length=.474+.184*cos(7*j+seed);
      const edge=(k,s)=>{
        const t=k/6,u=start+t*length;
        const bend=.018*sin(j*2+seed+11*u)+.012*sin(26*u-seed);
        const warp=(j<0?-1:1)*.101/(1+380*(u-knot)**2);
        return point(u,.244*j+bend+warp+s*.047*sin(t*PI));
      };
      for(let i=0;i<6;i++)a.quad(edge(i,-1),edge(i+1,-1),edge(i+1,1),edge(i,1),j%2?ink:sun);
    }
    if(sin(seed)>.06){
      const p=j=>point(knot+.049*cos(PI*j/6),.082*sin(PI*j/6));
      for(let j=0;j<12;j++)a.tri(point(knot,0),p(j),p(j+1),ink);
    }
  }
  function flowerBox(b,x,y,z,w) {
    const a=material(b,'wood').local(x,y,z);
    a.box(0,0,0,w,.267,.356,oak);
    grain(a,0,0,.18,w,.245);
    a.box(0,.119,0,w+.064,.056,.412,stave);
    for(const s of signs){
      a.box(.39*s*w,0,.186,.058,.276,.026,stave);
      snowCap(a).ell(.22*s*w,.157,.013,w*.342,.083+.044*cos(x+2*s),.234,snow,11,5);
    }
    const v=sin(a.x*7+a.z)*.28;
    spray(a,v*w,.206,.15,.89,1);
    spray(a,(v-.071)*w,.182,.14,.68,-1);
    for(let i=0;i<3;i++)a.ell(v*w+.036*i,.229+.031*sin(3.79*i),.241,.032,.036,.032,red,6,3);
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
        const colours=[stave,c];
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
      const f=flowers?1:.5;
      if(!bakes)for(const s of signs)powder.ell(s*r*.77,d-.018,.287,.243,.082*f,.161,snow,6,3);
    }
    if(hero)a.glow(0,.063,.212,'#ffbe76',.67);
  }
  // Heavy canvas stretched over a pair of brackets. The snow stops at
  // the seam. A small overhang curls down past the faded linen edging.
  function awning(b,z,y,width,c) {
    const cloth=material(b,'fabric'),powder=snowCap(b),n=14;
    const pos=(i,t,h=0)=>[width*(i/n-.5),y-.41*t-.062*t*sin(i*PI/n)+.053*sin(PI*t)+h,z+1.09*t];
    const depth=i=>.069+.032*cos(1.69*i+y)+.017*sin(4*i);
    for(let i=0;i<n;i++){
      const hem=(j,h)=>pos(j,1.006,h+.015*cos(j*1.92));
      for(let k=0;k<3;k++){
        const a=k/3,d=(k+1)/3;
        cloth.quad(pos(i,a),pos(i,d),pos(i+1,d),pos(i+1,a),c);
        const p=(j,t)=>pos(j,t*.98,.017+depth(j)*(.7+.3*t));
        powder.quad(p(i,a),p(i,d),p(i+1,d),p(i+1,a),snow);
        if(i===0||i===n-1){
          const j=i===0?0:n;
          powder.quad(p(j,a),p(j,d),pos(j,d*.98),pos(j,a*.98),frost);
        }
      }
      cloth.quad(pos(i,1),pos(i+1,1),hem(i+1,-.119),hem(i,-.119),c);
      cloth.quad(hem(i,-.119),hem(i+1,-.119),hem(i+1,-.144),hem(i,-.144),'#d8bd91');
      cloth.quad(hem(i,-.144),hem(i+1,-.144),hem(i+1,-.181),hem(i,-.181),c);
      powder.quad(pos(i,.98,.017+depth(i)),pos(i+1,.98,.017+depth(i+1)),hem(i+1,-.008),hem(i,-.008),snow);
    }
    for(const s of signs){
      const x=s*(width*.5-.088);
      b.beam([x,y-1.01,z],[x,y-.468,z+1.019],.061,.058,stave,5,false);
      b.beam([x,y-.038,z],[x,y-.461,z+1.092],.049,.051,oak,5,false);
    }
  }
  function wreath(b,x,y,z,r) {
    const a=material(b,'pine').local(x,y,z,0,r);
    const ring=i=>[sin(i*PI/8),cos(i*PI/8),0];
    for(let i=0;i<16;i++) {
      const [u,v]=ring(i);
      a.beam(ring(i),ring(i+1),.253,.246,pine,5,false);
      spray(a,u,v,.16,1.63,i<8?1:-1);
      if(i%3===2)a.ell(u,v,.274,.099,.102,.101,red,6,3);
    }
    for(const s of signs)a.beam([0,1.17,.027],[s*.248,.67,.214],.097,.067,red,5);
  }

  function bakeryDormer(a) {
    const wood=material(a,'wood'),stone=material(a,'stone'),powder=snowCap(a);
    // Flared, pitched dormer. Both cheeks are built into the slope and
    // their round attic lights can be seen when walking up the lane.
    const front=.91,eave=7.19,wide=1.26,crest=8.59;
    stone.box(0,6.09,-.68,wide*2,2.2,3.18,'#e5c8a8');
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
        if(i<6)stone.quad(prev(t),prev(v),[1.68*s*v,eave-.12,front],[1.68*s*t,eave-.12,front],'#e5c8a8');
        wood.quad(low(t),low(v),low(v,-.189),low(t,-.189),stave);
        wood.beam(low(t,-.127),low(v,-.127),.035,.035,oak,5,false);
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
    wood.beam([-.38,7.65,.97],[.38,7.65,.97],.052,.052,oak,5);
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
    a.glow(0,0,.24,'#ffb967',.89);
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
  function logPile(a) {
    // Short stove billets with alternating end grain. Everything stays
    // inside the shallow reveal below the window ledge.
    a.box(0,.072,.182,1.707,.108,.33,stave);
    for(const d of signs)a.box(d*.797,.351,.207,.078,.687,.269,oak);
    for(let j=0;j<3;j++){
      const count=8-j;
      for(let i=0;i<count;i++){
        const n=i+8*j,x=(i-(count-1)*.5)*.186,y=.195+j*.158;
        const r=.091+.009*cos(11*n),z=.319+.032*sin(13.17*n);
        a.beam([x,y,.031],[x,y,z],.094,r,stave,7);
        a.beam([x,y,z],[x,y,z+.012],r*.84,r*.847,
          ['#c5996c','#af8257','#d0a16d','#be8c64'][n%4],7);
        if(n%3){
          const u=.051*cos(1.49*n),v=.051*sin(1.49*n);
          a.tri([x-u,y-v,z+.016],[x+u,y+v,z+.016],[x+.013,y-.004,z+.016],oak);
        }
      }
    }
    const frost=snowCap(a);
    frost.ell(.076,.598,.157,.73,.088,.227,snow,11,5);
    frost.ell(-.298,.632,.186,.459,.079,.211,snow,10,4);
    frost.ell(.527,.038,.367,.479,.114,.199,snow,10,4);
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
  // A brush stroke with a tapered start and end. Small changes of pressure
  // keep the painted emblems legible without an external texture atlas.
  function stroke(a,z,c,w,points) {
    const edge=(i,s)=>{
      const [x,y]=points[i],l=points[Math.max(i-1,0)],r=points[Math.min(i+1,points.length-1)];
      const dx=r[0]-l[0],dy=r[1]-l[1],len=Math.hypot(dx,dy)||1;
      const d=w*(.31+.73*sin(PI*i/(points.length-1)))*s/len;
      return [x-dy*d,y+dx*d,z];
    };
    for(let i=1;i<points.length;i++)a.quad(edge(i-1,1),edge(i,1),edge(i,-1),edge(i-1,-1),c);
  }
  function wheat(a,x,y,z,s){
    const ochre='#daba78';
    const p=(t,u=0)=>[x+s*(.31*t-.11*t*t+u),y+.49*t-.08*t*t-.18*u];
    stroke(a,z,ochre,.012,[p(0),p(.39),p(.77),p(1.19)]);
    for(let j=0;j<4;j++)for(const d of signs){
      const t=.21+j*.19+.037*d;
      stroke(a,z+.002,ochre,.025,[p(t),p(t+.11,d*.051),p(t+.22,d*.086)]);
    }
  }
  function coffee(a) {
    const chalk='#f4dfb1';
    for(const s of signs)wheat(a,s*.39,-.228,.118,s);
    const curve=j=>[-.031-.258*cos(PI*j/16),.048-.253*sin(PI*j/16),.121];
    for(let i=0;i<16;i++)a.tri([-.031,.048,.121],curve(i),curve(i+1),chalk);
    stroke(a,.122,chalk,.028,[[.164,.017],[.31,.023],[.334,-.042],[.298,-.093],[.166,-.116]]);
    stroke(a,.122,chalk,.023,[[-.412,-.202],[-.258,-.25],[-.047,-.256],[.2,-.242],[.362,-.203]]);
    for(const x of [-.117,.037]){
      const y=x>0?.082:.107;
      stroke(a,.122,chalk,.019,[[x,y],[x+.039,y+.046],[x+.021,y+.102],[x-.015,y+.16],[x+.018,y+.231]]);
    }
    stroke(a,.127,'#c48f52',.011,[[-.262,.001],[-.137,-.004],[.022,-.003],[.198,.003]]);
  }
  function bladeSign(b,w) {
    b=b.local(0,0,-.828);
    const a=b.local(-w-1.47,3.518,1.08,.096);
    b.box(-w-1.26,4.423,1.08,2.66,.153,.146,stave);
    b.beam([-w,3.64,1.08],[-w-1.19,4.39,1.08],.083,.092,stave,5,false);
    snowCap(b).ell(-w-1.31,4.506,1.08,1.379,.092,.118,snow,11,4);
    grain(b,-w-1.26,4.423,1.155,2.54,.134,false,'#49342b','#795742');
    // Place the pin on the crossbeam before the sign's rotation.
    gilt(b).ell(-w-2.551,4.42,1.157,.043,.043,.024,bronze,8,4);
    for(const s of signs){
      a.beam([s*.44,.91,0],[s*.44,.383,0],.022,.022,dark,5,false);
      const f=a.local(0,0,0,s>0?0:PI);
      const pt=(i,r,z)=>{
        const th=i*PI/16;
        return [.991*r*cos(th),.571*r*sin(th),z];
      };
      for(let i=0;i<32;i++){
        const band=(m,n,y,z,c)=>f.quad(pt(i,m,y),pt(i+1,m,y),pt(i+1,n,z),pt(i,n,z),c);
        f.tri([0,0,.1],pt(i,.889,.1),pt(i+1,.889,.1),'#354c46');
        band(.886,.909,.1,.115,'#d4ae71');
        band(.909,.998,.115,.114,oak);
        band(.998,1.016,.114,0,stave);
        if(i<14&&i>2) {
          const lip=(j,c)=>pt(j,1.057+.026*cos(j*2),c);
          snowCap(f).quad(pt(i,1,.115),pt(i+1,1,.115),lip(i+1,0),lip(i,0),snow);
        }
      }
      for(const y of [-.31,-.142,.026,.194,.362])
        grain(f,0,y,.105,1.52-2*y*y,.142,false,'#2e4540','#41564b');
      coffee(f);
    }
  }
  // Scored crusts and a folded cloth on the bakery sill.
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
    grain(a,0,-.248,.404,1.81,.31);
    cloth.box(-.259,-.008,.311,1.03,.023,.449,'#d7c1a2');
    for(let i=0;i<12;i++){
      const p=(k,t)=>[-.775+k*.086,-.212*t+.012*sin(3*k),.536+.014*t*sin(2*k)];
      cloth.quad(p(i,0),p(i+1,0),p(i+1,1),p(i,1),i===1||i===10?'#924b3d':'#d7c1a2');
    }
    for(const s of signs)gold.tube(s*.825,-.39,.428,.036,.036,.34,bronze,6);
    const basket=a.local(-.463,0,.326);
    basket.tube(0,0,0,.159,.226,.124,'#a66f40',10);
    for(let j=0;j<4;j++)basket.tube(0,.024+j*.032,0,.182+j*.016,.187+j*.016,.017,'#dbaf71',10,0,false);
    loaf(basket,0,0,.34);
    loaf(basket.local(.021,.083,.026),0,0,-.31);
    a.box(.235,.015,.35,.821,.04,.323,stave);
    a.box(.235,.035,.35,.802,.018,.301,'#ffddb5');
    const tray=a.local(0,.045,0);
    loaf(tray,.044,.37,-.236);
    loaf(tray,.41,.35,.36);
    loaf(tray.local(0,.082,0),.263,.307,.09);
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
    for(let i=-4;i<=4;i+=2){
      const x=i*.45;
      b.box(x,eave+.56,d+1.06,.163,.73,.146,oak);
      grain(b,x,eave+.56,d+1.137,.136,.661,true);
    }
    for(const s of signs) {
      b.box(s*2.26,eave+1.04,d+.54,.15,.13,1,stave);
      snowCap(b).box(s*2.26,eave+1.15,d+.54,.18,.09,1,snow);
      b.box(s*2.26,eave+.56,d+.56,.1,1,.1,bronze);
      const edge=b.local(s*2.25,eave-.05,d,-s*q);
      woodCarving(edge,0,0,.01,-s,.91);
    }
  }
  // Warm pastry shop. A bay high in the western slope looks onto the lake path.
  function pastryHouse(b,w,d,peak) {
    bakeryDormer(b.local(-w,0,.26,q));
    // Braced timber infill on the bakery gable.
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
    }
    bladeSign(b,w);
    const shop=b.local(-w,0,d*.47,q);
    awning(shop,.033,3.55,2.66,red);
    for(const k of signs) {
      b.beam([k*1.48,3.90,d+.05],[k*.52,5.29,d+.05],.09,.09,stave,4,false);
      b.beam([k*2.65,5.31,d+.12],[k*1.87,6.41,d+.12],.094,.094,oak,4,false);
    }
    oculus(b,0,4.515,d+.105,.599,'!ffefab');
  }
  // Side rafters follow a bowed spine, the gable
  // peaks lift slightly, and snow rolls round the drip edge in uneven lobes.
  function winterRoof(b,w,d,eave,peak,plaster,roof,shade,bakery,fine) {
    const wood=material(b,'wood'),icecap=snowCap(b),gold=gilt(b);
    const W=w+.64,D=d+.70,E=eave-.13,m=bakery?18:fine?12:8,n=bakery?24:fine?14:9;
    function at(s,t,z,h=0) {
      const sag=.51*sin(PI*t)*Math.pow(t,.72),
        rise=(.071+.148*t**4)*(z/D)**4,
        x=s*(W*t+.048*t**4*(z/D)**4);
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
          // The drip edge leaves a narrow strip of wood exposed.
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
      const warm=door===red||door===roofs[0][3]||door===roofs[2][3];
      for(let k=-1;k<=1;k++)grain(a,x+k*.147,.89,.273,.138,1.08,true,
        warm?'#753d34':'#39504a',warm?'#a56146':'#637c71');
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
      k=high?2.35:1.87, featured=bakery||style==='shop';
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
        beam(0,y,len,.122,.017,[103,67,47],[154,99,66]);
        beam(0,y+.122,len,.009,.018,[82,56,43],[89,60,46]);
        if(featured)for(let j=-2;j<=2;j++)grain(wood,.387*len*j,y+.059,.021,.382*len,.124);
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
      for(const i of signs){
        b.box(s*(w-.06),eave*.5,i*(d-.06),.32,eave,.32,stave);
        const front=b.local(s*(w-.06),0,i*(d+.103),i>0?0:PI);
        for(let j=0;j<3;j++)grain(front,0,(j+.5)*eave/3,0,.31,eave/3,true,'#422f29','#745042');
      }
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
        if(palette===3)wreath(b,0,1.863,d+.35,.282);
        for(const s of signs)woodCarving(b,s*(w-.094),eave-.09,d+.201,-s,.833);
      }
      if(trim)awning(b,d+.04,bakery?3.79:3.45,3.16,bakery?red:door);
    } else awning(b,d+.04,5.24,4.92,door);
    if(trim){
      const at=high?3.79:3.12;
      b.box(w-.18,at+.24,d+.58,.13,.13,1.5,stave);
      lantern(b,w-.18,at-.18,d+1.20,.88);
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
          star(sign,s*.621,.014,.101,.107,light,4);
        }
        for(let i=0;i<24;i++){
          const p=(j,k)=>{
            const a=PI*(.309+j*1.444/24),r=.423-.202*k*sin(PI*j/24);
            return [r*cos(a)-.016,r*sin(a),.12];
          };
          sign.quad(p(i,0),p(i,1),p(i+1,1),p(i+1,0),'#efca89');
        }
        star(sign,.176,.019,.116,.134,light,6);
      }
      b.box(0,eave+.06,d+.54,4.84,.25,1.20,stave);
      for(let i=-5;i<=5;i++)b.box(.45*i,eave+.56,d+1.06,.10,1,.11,bronze);
      b.box(0,eave+1.04,d+1.06,4.84,.13,.16,stave);
      b.box(0,eave+1.15,d+1.06,4.84,.09,.19,snow);
      if(open){
        // A letter under two wings, matching the little square postbox.
        const sign=b.local(0,eave+.545,d+1.208);
        sign.box(0,0,0,2.126,.824,.166,stave);
        sign.box(0,0,.088,1.964,.676,.043,'#8c453e');
        sign.box(0,0,.112,.699,.413,.019,'#edd4ae');
        stroke(sign,.128,bronze,.026,[[-.344,.194],[0,-.042],[.344,.194]]);
        sign.ell(0,-.039,.134,.064,.065,.025,red,8,4);
        for(const k of signs)for(let j=0;j<3;j++){
          const y=.099-.094*j;
          stroke(sign,.12,light,.024,[[k*.429,y],[k*.564,y+.016],[k*(.843-j*.104),y+.078]]);
        }
        snowCap(sign).ell(0,.42,.047,1.098,.074,.113,snow,12,5);
      }
    }

    winterRoof(b,w,d,eave,peak,plaster,roof,shade,bakery,trim);
    if(bakery)pastryHouse(b,w,d,peak);
    if(!trim||bakery)logPile(b.local((w-1.491)*(palette===3?-1:1),0,d+.013));
    if(bakery||style==='inn')wreath(b,0,1.88,d+.366,.302);
    // Soft brick joints wrap all four sides of a soot-darkened chimney.
    const chimneyX=(palette%2?1:-1)*w*.54;
    const stack=material(b,'stone').local(chimneyX,peak,-.42*d);
    stack.box(0,-1.29,0,.89,4.16,1.04,brick);
    for(let i=0;i<9;i++){
      const h=.322-.293*i;
      stack.box(0,h,0,.9,.021,1.05,'#c28969');
      stack.box(i%2?.172:-.123,h-.147,0,.024,.279,1.05,'#c28969');
      stack.box(0,h-.147,i%2?-.192:.133,.9,.279,.024,'#c28969');
    }
    for(const y of [.45,.77])b.box(chimneyX,peak+y,-.42*d,1.13,.20,1.24,stave);
    snowCap(b).ell(chimneyX,peak+.91,-.42*d,.79,.197,.822,snow,10,4);
  }
  chalet(-13,28,0,4.5,3.93,4.42,8.58,0,'shop');
  chalet(11.8,23.7,0,4.4,3.88,5.28,9.26,1,'bakery');
  chalet(-27,42,-q,4.65,4.07,4.38,8.27,2,'cottage');
  chalet( 27,42, q,4.26,3.72,4.49,8.74,3,'cottage');
  chalet(-20,58,-q,5.69,4.58,5.86,10.45,1,'inn');
  chalet( 20,58, q,5.65,5.00,5.82,10.27,0,'post');
  chalet( -9,74,PI,4.75,4.14,4.64,8.94,3,'cottage');
  chalet(  9,74,PI,4.22,3.89,4.45,8.30,2,'cottage');

  // In the early morning the market has yet to open. The stalls still
  // have their plank shutters in place and folded awnings under the roof.
  function stall(s) {
    const b=material(g,'wood').local(9.7*s,0,49,s*q),powder=snowCap(b);
    env.wall(s*9.7,49,1.94,4.2);
    const canvas=s>0?'#4d6869':'#944d3f',edge=s>0?'#6f8380':'#b17056';
    b.box(0,.424,0,4.08,.848,1.88,stave);
    b.box(0,.913,0,4.29,.144,2.09,oak);
    b.box(0,1.711,-.777,3.83,1.55,.085,dark);
    b.box(0,1.70,.67,3.72,1.478,.07,stave);
    for(let i=0;i<16;i++){
      const x=(i-7.5)*.227;
      b.box(x,1.672,.714,.216,1.394,.069,['#98694e','#9e7152','#936345','#95664d'][i%4]);
      grain(b,x,1.665,.751,.206,1.337,true,'#805037','#ad7d56');
    }
    for(const d of signs){
      const x=1.921*d;
      for(const k of signs){
        b.box(x,1.279,k*.85,.177,2.56,.156,stave);
        b.beam([x,1.986,k*.848],[x*.71,2.406,k*.848],.08,.078,oak,4,false);
      }
      b.box(x,1.665,0,.121,1.423,1.52,oak);
      for(let i=0;i<6;i++)b.box(x,1.052+.245*i,0,.141,.231,1.55,i%2?'#895a40':'#926447');
      b.tri([x,2.361,.989],[x,2.361,-.989],[x,3.218,0],stave);
      const f=b.local(0,0,0,d<0?PI:0);
      for(let i=0;i<5;i++){
        const y=.125+i*.155;
        f.box(0,y,.956,3.969,.145,.058,i%2?oak:'#815843');
        for(let j=-1;j<2;j++)grain(f,j*1.27,y,.988,1.24,.138);
      }
      f.box(0,2.413,.902,4.55,.166,.19,stave);
      for(const k of signs)f.box(k*1.893,.468,1.003,.128,.889,.065,stave);
      const roof=(i,t,h=0)=>[(i-9)*.267,3.193-.826*t-.058*sin(t*PI)+h,1.275*t];
      const crust=(i,t)=>roof(i,t,.161+.049*cos(i*2.41+s)+.047*sin(i+t*5));
      for(let i=0;i<18;i++){
        const p=(j,h)=>roof(j,1,h);
        f.quad(p(i,0),p(i,-.12),p(i+1,-.12),p(i+1,0),stave);
        const lip=j=>roof(j,1.052,.069+.044*cos(2.43*j));
        powder.quad(crust(i,1),crust(i+1,1),lip(i+1),lip(i),snow);
        powder.quad(p(i,-.016),p(i+1,-.016),lip(i+1),lip(i),frost);
        for(let j=0;j<3;j++){
          const a=j/3,c=(j+1)/3;
          f.quad(roof(i,a),roof(i+1,a),roof(i+1,c),roof(i,c),oak);
          powder.quad(crust(i,a),crust(i+1,a),crust(i+1,c),crust(i,c),snow);
          if(i===0||i===17){
            const k=i?18:0;
            powder.quad(roof(k,a),roof(k,c),crust(k,c),crust(k,a),frost);
            f.quad(roof(k,a),roof(k,c),roof(k,c,-.116),roof(k,a,-.116),stave);
          }
        }
      }
    }
    b.box(0,1.142,.804,3.662,.125,.092,stave);
    b.box(0,1.682,.802,.101,1.376,.083,stave);
    for(const k of signs){
      b.beam([k*.097,1.181,.821],[k*1.743,2.229,.821],.065,.065,'#714934',4,false);
      b.box(k*.156,1.586,.884,.252,.047,.044,dark);
      powder.ell(1.477*k,.987,.908,.675,.106,.182,snow,10,4);
    }
    // A single split linen curtain, with narrow painted selvages.
    const cloth=material(b,'fabric');
    for(let i=0;i<6;i++){
      const x=.624*(i-2.5),h=.425+.048*sin(5*i+s);
      const p=(j,t)=>[x+(j-4)*.076,2.365-h*t+.012*t*cos(j),1.019+.035*sin(j*1.91+i)+.018*t];
      for(let j=0;j<8;j++){
        cloth.quad(p(j,0),p(j+1,0),p(j+1,.84),p(j,.84),j%4===1?edge:canvas);
        cloth.quad(p(j,.84),p(j+1,.84),p(j+1,.892),p(j,.892),'#d6bf97');
        cloth.quad(p(j,.892),p(j+1,.892),p(j+1,1),p(j,1),canvas);
      }
    }
    // Two shop marks, a brass shuttle and a sheaf of wheat.
    const mark=b.local(s*.961,1.611,.955);
    mark.box(0,0,0,1.075,.604,.077,stave);
    mark.box(0,0,.041,.966,.503,.034,canvas);
    for(const d of signs){
      mark.beam([d*.323,.237,0],[d*.397,.721,0],.011,.012,dark,5,false);
      const a=mark.local(0,-.014,-.029,0,.849);
      if(s<0)wheat(a,d*.068,-.229,.119,d);
      else{
        stroke(a,.121,light,.036,[[-.41,0],[-.21,d*.107],[.016,d*.143],[.236,d*.101],[.41,0]]);
        if(d>0)for(let i=0;i<3;i++)stroke(a,.124,light,.019,[[i*.123-.168,-.159],[i*.123-.124,0],[i*.123-.086,.159]]);
      }
    }
    if(s>0){
      b.beam([-1.885,2.321,1.127],[-1.885,2.495,1.127],.018,.028,dark,5,false);
      lantern(b,-1.885,2.022,1.127,.57);
    }
  }
  function chalkboard(p){
    for(const d of signs){
      p.beam([d*.549,.006,.227],[d*.549,1.564,-.034],.064,.058,oak,4);
      p.beam([d*.549,.006,-.386],[d*.549,1.564,-.034],.058,.058,oak,4);
      p.box(d*.549,1.451,.045,.103,.122,.199,stave);
      p.beam([d*.549,.345,.17],[d*.549,.345,-.31],.04,.04,stave,4);
    }
    const b=p.local(0,0,.131);
    b.box(0,.878,0,1.143,1.282,.109,oak);
    b.box(0,.878,.061,1.022,1.154,.029,stave);
    b.box(0,.878,.074,.972,1.082,.026,'#384948');
    const cream='#f7e8c4',gold='#dba560',loaf='#bf7f42';
    const point=(j,k=1)=>[.339*cos(PI*j/16)*k,.976+.139*sin(j*PI/16)*k+.084*cos(j*PI/16)*k,.099];
    for(let j=0;j<32;j++){
      b.tri([0,.976,.099],point(j),point(j+1),loaf);
      b.quad(point(j),point(j+1),point(j+1,1.066),point(j,1.066),gold);
    }
    for(let j=-1;j<=1;j++){
      const x=j*.131,y=1.034+.031*j;
      stroke(b,.103,cream,.023,[[x-.043,y-.102],[x-.045,y-.012],[x+.022,y+.073]]);
    }
    for(const d of signs){
      wheat(b.local(0,0,.061,0,.436),.661*d,2.719,.109,d);
      b.box(d*.491,.879,.097,.043,1.204,.032,oak);
      grain(b,d*.524,.88,.118,.078,1.154,true);
      gilt(b).ell(d*.508,1.45,.131,.021,.021,.012,yellow,6,3);
    }
    // Hand-painted lettering for the baker's loaf.
    stroke(b,.108,cream,.019,[[-.189,1.179],[-.189,1.369],[-.109,1.369],[-.078,1.328],[-.104,1.276],[-.186,1.273]]);
    stroke(b,.108,cream,.019,[[-.073,1.179],[-.002,1.381],[.063,1.179]]);
    stroke(b,.108,cream,.014,[[-.052,1.256],[.042,1.259]]);
    stroke(b,.108,cream,.019,[[.101,1.178],[.101,1.37],[.222,1.183],[.222,1.389]]);
    for(let j=0;j<3;j++){
      const y=.51+.107*j;
      b.ell(-.339,y,.101,.022,.023,.005,gold,6,3);
      stroke(b,.109,cream,.011,[[-.274,y],[-.116,y-.007],[.021,y+.004],[.11+.056*cos(4*j),y]]);
      stroke(b,.109,cream,.012,[[.247,y],[.284,y+.005],[.37,y]]);
    }
    b.box(0,.283,.104,1.103,.067,.139,oak);
    snowCap(b).ell(.023,1.534,-.014,.62,.078,.137,snow,12,5);
    snowCap(b).ell(.241,.314,.154,.32,.041,.108,snow,10,4);
  }
  function postbox(p){
    const cast=material(p,'plain');
    cast.tube(0,0,0,.488,.383,.192,dark,12);
    cast.box(0,.797,0,.813,1.261,.597,'#8d443d');
    for(const y of [.201,1.413])cast.box(0,y,0,.878,.097,.666,'#603e36');
    cast.box(0,.722,.316,.661,.817,.041,'#a34d43');
    cast.box(0,1.241,.321,.566,.115,.047,dark);
    cast.box(0,1.313,.358,.63,.044,.146,bronze);
    cast.box(0,.751,.344,.442,.256,.026,'#dcc69c');
    stroke(cast,.361,bronze,.014,[[-.218,.867],[0,.716],[.216,.867]]);
    gilt(cast).ell(.25,.43,.341,.033,.039,.022,yellow,6,3);
    for(let i=0;i<16;i++){
      const arc=(j,z)=>[.449*cos(PI*j/16),1.447+.245*sin(PI*j/16),z];
      cast.quad(arc(i,.339),arc(i+1,.339),arc(i+1,-.339),arc(i,-.339),red);
      for(const d of signs)cast.tri([0,1.447,.339*d],arc(i,d*.339),arc(i+1,d*.339),red);
    }
    snowCap(p).ell(0,1.648,0,.452,.138,.426,snow,11,5);
    p.box(.56,.59,.164,.121,1.18,.121,stave);
    p.box(.56,1.078,.164,.42,.077,.165,oak);
    snowCap(p).ell(.56,1.134,.164,.314,.088,.134,snow,9,4);
  }
  function streetFurniture(s) {
    const x=s>0?8.03:-4.91,z=s>0?30.52:58.83;
    env.block(x,z,.63);
    const p=material(g,'wood').local(x,0,z,s>0?.32:PI+.5);
    if(s>0)chalkboard(p);
    else postbox(p);
    const foot=p.p(-.56*s,0,.164);
    env.block(foot[0],foot[2],.113);
    snowCap(p).ell(-.364,-.06,.102,.573,.216,.416,snow,11,5);
    snowCap(p).ell(.408,-.04,-.138,.453,.163,.355,snow,11,4);
  }
  for(const s of signs) {
    stall(s);
    streetFurniture(s);
    for(const z of [52.8,67.5]) {
      const x=(z===52.8?7.98:13.4)*s;
      const p=gilt(g).local(x,0,z);
      p.tube(0,0,0,.39,.29,.38,dark,8);
      p.tube(0,.38,0,.21,.14,.25,bronze,8);
      p.tube(0,.63,0,.134,.087,3.252,dark,7);
      snowCap(p).ell(0,3.891,0,.159,.083,.142,snow,8,4);
      p.box(.35*s,3.81,0,1.3,.10,.11,stave);
      p.beam([0,3.25,0],[.65*s,3.8,0],.049,.049,bronze,5,false);
      snowCap(p).ell(.309*s,3.87,0,.741,.067,.082,snow,9,4);
      p.beam([.83*s,3.72,0],[.83*s,3.813,0],.027,.027,dark,5,false);
      lantern(p,.83*s,3.221,0,.85);
      env.block(x,z,.30);
    }
    // Timber rail and winter flower boxes along each house.
    for(const k of [0,1]) {
      const x=s*(k?17.91:9.63),z=34;
      for(const h of [.56,.96])g.box(x,h,z,4.23,.13,.11,oak);
      snowCap(g).ell(x,1.025,z,2.42,.111,.122,snow,9,4);
      for(const d of signs)for(const h of [.56,.96])grain(g,x+d,h,z+.059,1.933,.124);
      for(const i of [-1,0,1]) {
        g.box(x+i*2,.595,z,.19,1.19,.18,stave);
        snowCap(g).ell(x+i*2,1.187,z,.146,.081,.152,snow,8,4);
      }
      env.wall(x,z,4.2,.21);
      if(k)flowerBox(g,x,.18,z+.31,2.42);
      else snowCap(g).ell(x+.33,-.085,z+.112,1.823,.306,.623,snow,11,5);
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
  // The town-square fir has a thinner strand than the lantern fir.
  // The narrow cord sinks between the snow-covered tiers.
  for(let i=0;i<5;i++){
    const y=1.91+i*1.271,r=2.867-.434*i-.009*i*i;
    const count=48-4*i,lobes=6-(i>>1);
    const angle=j=>2*PI*j/count+i*.29;
    const at=j=>{
      const a=angle(j),bob=.192*cos((a-i*.29)*lobes);
      const radius=r-.27*bob+.051*sin(3*a+i);
      return [radius*cos(a),y+bob,radius*sin(a)];
    };
    for(let j=0;j<count;j++){
      const p=at(j);
      cord.beam(p,at(j+1),.012,.012,'#746442',4,false);
      if(j%3===0){
        t.ell(...p,.048,.061,.048,'!ffdda0',6,3);
        if(j%6===0){
          t.glow(...p,'#ffc97b',.372);
          t.sink.lights.at(-1).twinkle=true;
        }
      }
      if(j%10===3){
        const a=cord.local(...p,angle(j)-q),k=.147-.011*i;
        const h=.117+1.202*k+.052*sin(i*5+j);
        a.beam([0,0,0],[0,-h,.043],.009,.012,bronze,4,false);
        a.tube(0,-h+k*.891,.043,.045,.039,.044,bronze,6);
        a.mat('glass').ell(0,-h,.043,k,k,k,['#a34241','#c59755','#dfc49b'][(i+j)%3],10,6);
      }
    }
  }
  cord.tube(0,9.03,0,.062,.047,.957,bronze,6);
  for(const k of [0,q,PI,-q]){
    const crown=cord.local(0,9.913,0,k);
    star(crown,0,0,.019,.59,'#d49e55',5);
    const point=(i,r)=>[r*(i%2?.49:1)*sin(i*PI/5),r*(i%2?.49:1)*cos(i*PI/5),.027];
    for(let j=0;j<10;j++){
      crown.quad(point(j,.647),point(j+1,.647),point(j+1,.703),point(j,.703),j%2?yellow:light);
      if(j%2===0)crown.beam(point(j,.565),point(j,.667),.017,.012,yellow,4,false);
    }
  }
  t.glow(0,9.913,0,'#ffcc77',.882);
  for(let i=0;i<8;i++){
    const a=i*PI/4,x=2.16*cos(a),z=2.16*sin(a),size=.9+.17*sin(14*i);
    const b=env.present?env.present(x,.27,z+60,a-q+.21,size).mat('wood'):t.local(x,.27,z,a-q+.21,size);
    holidayParcel(b,i%4);
  }
};
