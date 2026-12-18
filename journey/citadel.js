// The Moonwell.  Local plans use positive distance north of the lake (d = -z).
// All openings at street level are physical, including the side cloisters.
window.buildCitadel = function buildCitadel(g, env, firs) {
  'use strict';
  const { PI, cos, sin, min, abs } = Math;
  const mat=(a,finish)=>a.mat(finish);
  const emissive=g.mat('glow').kind;
  const tau = PI * 2, both = [-1,1];
  const snow='#fffdf4', ivory='#cfe3ff', pearl='#a6bfea', shade='#7592be', ice='#84d8ff',
    slate='#4865aa', ink='#182051', blue='#234489', sea='#0954a2', teal='#239ec4',
    gold='#faaa44', sun='!ffdb81', ruby='#c8113d', velvet='#661242', coral='#ff4367',
    light='!ff9747', cream='!ffdf78', frost='!59eaff', shine='!ffffdf';
  // Tiny illuminated details share a shimmer with the village fir.
  function pulse(a,x,y,z,r,c='#ffb035'){
    a.glow(x,y,z,c,r);
    a.sink.lights.at(-1).twinkle=true;
  }
  function ringXY(a,x,y,z,r,w,c,n=30) {
    const p=(i,R)=>[x+R*cos(tau*i/n),y+R*sin(tau*i/n),z];
    for(let i=0;i<n;i++)a.quad(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),c);
  }
  function tile(x,d,w,l,y,c) {
    g.quad([x-w/2,y,-d+l/2],[x+w/2,y,-d+l/2],[x+w/2,y,-d-l/2],[x-w/2,y,-d-l/2],c);
  }
  function plinth(x,d,w,l,h,c) {
    g.box(x,h/2,-d,w,h,l,c);
    env.wall(x,-d,w,l);
  }
  function lamp(a,x,y,z,r) {
    a=mat(a,'gold');
    const facets=r<.3?5:8;
    a.tube(x,y-r*.8,z,r*.36,r,r*.8,gold,facets,0,false);
    if(r<=.3)a.tube(x,y,z,r,r,1.55*r,cream,facets,0,false);
    a.tube(x,y+1.55*r,z,1.19*r,.098*r,r*1.35,blue,facets);
    a.tube(x,y+1.48*r,z,1.19*r,1.17*r,.12*r,gold,facets,0,false);
    if(r>.3)for(let k=0;k<8;k++) {
      const X=x+r*cos(k*tau/8),Z=z+r*sin(k*tau/8);
      a.tube(X,y,Z,.057*r,.057*r,1.51*r,gold,4,0,false);
    }
    if(r>.3){
      // Octagonal leaded lanterns with little cusps cut into the cowl.
      for(let j=0;j<8;j++) {
        const side=a.local(x,y,z,tau*(j+.5)/8,r);
        // Each lens is amber at the rim and nearly clear at the wick.
        // Space around the wick preserves its profile through the bloom.
        const wick=side.p(0,.868,.967);
        const bronze=[153,53,32],amber=[235,120,39],flame=[255,244,166];
        const oct=[[-.383,0],[.383,0],[.383,1.55],[-.383,1.55]];
        for(let i=0;i<4;i++){
          const p=side.p(...oct[i],.924),q=side.p(...oct[(i+1)%4],.924);
          side.sink.add(p,q,wick,i%2?amber:bronze,amber,flame,emissive);
        }
        for(const s of both) {
          side.tri([.392*s,1.519,.96],[.392*s,1.053,.96],[0,1.429,.96],gold);
          side.tri([.391*s,.751,.939],[.238*s,.301,.957],[.382*s,.452,.938],gold);
          side.tri([.241*s,.298,.957],[.067*s,.114,.971],[.389*s,.074,.959],blue);
          side.tri([.392*s,0,.96],[.392*s,.297,.96],[0,.064,.96],ink);
        }
        side.tri([-.19,1.62,1.125],[.19,1.62,1.125],[0,2.461,.491],ice);
      }
      a.tube(x,y-.077*r,z,r*1.05,r*1.055,.123*r,gold,8,0,false);
      crystal(a,x,y+2.95*r,z,.207*r,.614*r,frost);
      crystal(a,x,y-.753*r,z,.32*r,.85*r,cream);
    }
    a.glow(x,y+r*.74,z,'#ffb548',r*(r>.3?3.68:5.5));
  }
  function crystal(a,x,y,z,r,h,c=frost) {
    a=mat(a,'glass');
    const edge=i=>[x+r*cos(tau*i/6),y,z+r*sin(tau*i/6)];
    for(let i=0;i<6;i++) {
      const p=edge(i),q=edge(i+1);
      a.tri([x,y-h*.55,z],p,q,i%3===0?shine:i%3===1?c:c===frost?'!4c90ec':gold);
      a.tri([x,y+h*.45,z],p,q,i%3===0?c:shine);
    }
  }
  function star(a,x,y,z,r,c,n=8) {
    const pts=[];
    for(let i=0;i<n*2;i++) {
      const angle=i*PI/n, rr=r*(i%2?.29:i%4?.66:1);
      pts.push([x+rr*sin(angle),y+rr*cos(angle),z]);
    }
    for(let i=0;i<pts.length;i++)
      a.tri(pts[(i+1)%pts.length],pts[i],[x,y,z+r*.11],i%2?c:shine);
  }
  // The shared winter motif consists of a long pointed leaf and two
  // upturned sepals. Split each blade at its midrib, as in repoussé work.
  function blade(m,a,b,bend,width,high=sun,low=gold) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const len=Math.hypot(dx,dy);
    const pos=(t,w,relief=0)=>[a[0]+dx*t-dy*w/len,a[1]+dy*t+dx*w/len,a[2]+dz*t+relief];
    const p=pos(.424,bend+width),q=pos(.424,bend-width),v=pos(.38,bend,width*.61);
    const tip=pos(.78,bend*.72,width*.34);
    m.tri(a,p,v,high);m.tri(a,q,v,low);
    m.tri(p,tip,v,high);m.tri(q,tip,v,low);
    m.tri(p,b,tip,low);m.tri(q,b,tip,high);
  }
  function lily(m,x,y,z,k,white=false) {
    const at=(u,v,w=0)=>[x+u*k,y+v*k,z+w*k];
    const hi=white?shine:sun,lo=white?ice:gold;
    blade(m,at(0,-.08),at(0,.89),0,.131,hi,lo);
    for(const s of both) {
      blade(m,at(.033*s,.02,.04),at(.558*s,.457),-.08*s,.095,hi,lo);
      m.tri(at(0,.031,.06),at(.304*s,-.088),at(.087*s,-.101),lo);
    }
  }
  // Cut light into colour stops at the edge of each cabochon. The bevels
  // stay visible from oblique angles unlike a flat icon drawn on the pane.
  function jewel(a,x,y,z,w,h,cold){
    const p=(u,v,d)=>a.p(x+w*u,y+h*v,z+d);
    const sides=[p(0,1,0),p(1,0,0),p(0,-1,0),p(-1,0,0)];
    const outer=cold?[50,100,230]:[213,55,62],tone=cold?[103,237,255]:[255,155,42];
    const core=cold?[230,255,245]:[255,251,174],peak=p(-.14,.18,.027);
    for(let i=0;i<4;i++)a.sink.add(sides[i],sides[(i+1)%4],peak,i===3?core:outer,i%2?outer:tone,core,emissive);
  }
  // Frost forms in short groups with one long stalactite. A shoulder
  // under the eaves breaks the reflection along each side of the ice.
  function rime(a,x,y,z,k=1){
    const gl=mat(a,'ice');
    for(const [u,v,l,r] of [[-.236,.021,.339,.077],[-.119,-.038,.608,.091],[0,0,1.117,.134],[.137,-.018,.442,.078],[.208,.053,.727,.081],[.293,0,.285,.063]]){
      const p=(i,w,h)=>[x+k*(u+r*w*cos(i*tau/4+.4)),y-k*h*l,z+k*(v+r*w*sin(i*tau/4+.4))];
      const tip=p(0,0,1);
      for(let i=0;i<4;i++){
        const A=p(i,.664,.33),B=p(i+1,.664,.33);
        gl.quad(p(i,1,-.06),p(i+1,1,-.06),B,A,[ice,teal,sea,ivory][i]);
        gl.tri(A,B,tip,[ivory,ice,'#529bea',frost][i]);
      }
    }
  }
  // Compass flowers cut from spun glass. The web is a connected fan of
  // individual panes. Each stop has its own reflection and an inset edge.
  function compass(a,x,y,z,w,h,shoulder,cold,dark,tone,rich) {
    const H=h/w,S=shoulder/w;
    const med=.426*H, crown=S+.254*(H-S);
    const goldwork=mat(a,'gold'), stone=mat(a,'stone');
    const at=(u,v,d=0)=>[x+w*u,y+w*v,z+.067+d];
    const pane=(u,v,b,C,D,F)=>a.sink.add(a.p(...u),a.p(...v),a.p(...b),C,D,F,emissive);
    const blueGlass=cold||dark;
    const outline=blueGlass?'#112258':'#3b2043';
    const lead=blueGlass?'#83cfd9':'#dda05b';
    const deep=dark?[22,29,81]:cold?[34,46,139]:[58,32,92];
    const lapis=dark?[43,75,152]:cold?[71,103+31*tone,238]:[212,68+25*tone,62];
    const bloom=dark?[47,119,187]:cold?[95,208+35*tone,253]:[252,146+38*tone,76];
    const core=dark?[113,159,206]:cold?[187,250,255]:[255,214,121];
    const pair=cold?[[218,130,50],[255,238,162]]:[[57,56,161],[100,208,255]];
    const frostEdge=blueGlass?[48,155,208]:[195,66,96];
    function join(A,B,r=.009,col=outline,d=.007) {
      const u=B[0]-A[0],v=B[1]-A[1],k=r/Math.hypot(u,v);
      const q=(p,s)=>at(p[0]+s*k*v,p[1]-s*k*u,d);
      stone.quad(q(A,-1),q(B,-1),q(B,1),q(A,1),col);
    }
    const hub=[0,med];
    for(const s of both){
      // Slender coloured lozenges edge the central field, alternating
      // garnet and honey in the warm bays, lilac and cyan in the cold.
      const edge=[
        [.5,0],[.5,.075*H],[.5,.221*H],[.5,med],[.5,.5*(med+S)],[.5,S],
        [.452,S+.283*(H-S)],[.30,S+.613*(H-S)],[0,H]
      ];
      let prev,op;
      const pos=(p,d=0)=>at(p[0],p[1],d);
      for(let i=0;i<edge.length;i++){
        const [u,v]=edge[i],A=[s*u,v],B=[s*u*.816,v*.926+med*.074];
        if(i){
          const color=i%2===0?frostEdge:lapis;
          pane(pos(prev),pos(A),pos(B),deep,color,lapis);
          pane(pos(prev),pos(B),pos(op),color,lapis,deep);
          pane(pos(op),pos(B),pos(hub),i%3===2?lapis:bloom,i%2===0?lapis:bloom,core);
          join(op,B,.011);
          if(i<7)join(A,B,.007);
        }
        if(i===3||rich&&i===1){
          const U=.457*s,r=i===3?.131:.061;
          jewel(a,x+w*U,y+w*v,z+.089,w*.036,w*r,!cold);
        }
        prev=A;op=B;
      }
      const sill=[0,med*.074], foot=[.408*s,med*.074];
      pane(pos(sill),pos(foot),pos(hub),lapis,bloom,core);
      pane(pos([0,0]),pos([.5*s,0]),pos(foot),deep,lapis,deep);
      pane(pos([0,0]),pos(foot),pos(sill),deep,deep,lapis);
      join(foot,sill);
      // Turn the tracery inward at the head and sill of the window.
      for(const [v,sign] of [[med*.074,1],[crown,-1]]){
        const sep=med-sign*.247;
        const h=abs(v-sep);
        const root=[0,v],bud=[0,sep],elbow=[s*.243,sep-sign*h*.429];
        const outer=[s*.408,sep-sign*h*.672];
        pane(pos(root,.008),pos(elbow,.008),pos(bud,.008),deep,bloom,core);
        const heel=[s*.183,v+sign*.065];
        if(rich&&h>.36){
          const knee=[s*.115,sep-sign*h*.274];
          const flower=[0,sep-sign*h*.656];
          pane(pos(flower,.015),pos(knee,.015),pos(bud,.015),pair[0],frostEdge,core);
          join(flower,knee,.007,outline,.018);
          join(knee,bud,.007,outline,.018);
        }
        pane(pos(heel,.009),pos(outer,.009),pos(elbow,.009),pair[0],deep,pair[1]);
        join(root,elbow,.01,outline,.015);
        join(elbow,bud,.009,outline,.015);
        join(elbow,outer,.008,outline,.015);
        join(outer,heel,.009,outline,.015);
        join(root,bud,.007,outline,.017);
        join([.408*s,med],elbow,.008,outline,.013);
        if(rich&&h>.425){
          blade(goldwork,at(0,sep,.021),at(s*.154,sep-sign*.354,.024),
            .018*w*s*sign,.027*w,lead,gold);
          const top=v+sign*.213;
          blade(goldwork,at(.388*s,top,.026),at(.243*s,top+sign*.176,.032),
            .018*w*s*sign,.016*w,lead,ivory);
        }
      }
      if(s>0)join([0,H],[0,crown],.012);
      join([.408*s,med],[0,med],.012,outline,.018);
      join([.408*s,S-.061],[0,crown],.012,outline,.019);
    }
    // Eight petals set in a dark raised bronze quatrefoil. The two
    // halves of a petal catch differently coloured transmitted light.
    const P=(i,r,d)=>at(r*sin(i*PI/8),med+r*cos(i*PI/8),d);
    for(let j=0;j<16;j++){
      const q=(i,d)=>P(i,i%2?.194:i%4?.257:.356,d);
      stone.tri(q(j,.029),q(j+1,.029),P(0,0,.029),outline);
      if(j%2)continue;
      const tip=P(j,j%4?.211:.308,.036),L=P(j-1,.171,.036),R=P(j+1,.171,.036);
      const A=P(j,.043,.044),B=P(j,.165,.058);
      pane(A,L,B,lapis,pair[0],pair[1]);
      pane(A,R,B,deep,pair[0],core);
      pane(tip,L,B,bloom,pair[0],pair[1]);
      pane(tip,R,B,core,pair[0],bloom);
      if(rich)for(const s of both){
        const p=q(j+s,.031),u=q(j,.031);
        goldwork.tri(p,u,P(j,j%4?.241:.33,.038),lead);
      }
    }
    jewel(a,x,y+med*w,z+.129,w*.073,w*.123,cold);
    ringXY(goldwork,x,y+crown*w,z+.095,.134*w,.026*w,outline,12);
    jewel(a,x,y+crown*w,z+.112,.089*w,.143*w,!cold);
  }
  // Rounded stained lancets. The shoulders turn gently at the impost and
  // tighten into a point. The gilding follows that same curve all the way.
  function lancet(a,x,y,z,w,h,c=light,rich=false) {
    const cold=c===frost, line=cold?'#144786':'#8b3a22';
    // Each window is a different room. The light behind the leadwork ranges
    // from dim blue glass to the glow of candles and a roaring hearth.
    const tone=.5+.5*sin(a.x*63.92+a.z*41.14+y*.79+a.yaw*11.15+x*7.67);
    const dim=tone<.12&&!rich;
    const edge=dim?[34,55,121]:cold?[39,86+46*tone,241]:[255,119+91*tone,28+52*tone];
    const core=dim?[74,156,209]:cold?[133,252,255]:[255,213+42*tone,130+109*tone];
    const glass=mat(a,'glass'),rim=mat(a,'gold'),deep=mat(a,'stone');
    // Only spend extra facets where a walker can see them at eye level.
    const street=a.z> -65&&abs(a.x)<20;
    const ornate=w>.9&&h>1.75*w&&y<2.31&&(street||cos(a.yaw)>.47&&a.z> -89);
    const finelyCut=ornate&&street&&(abs(a.x)<10||cos(a.yaw)>.02);
    const shoulder=h-min(.48*h,.97*w), detail=rich||finelyCut?6:3;
    const shape=[[-.5,0],[-.5,shoulder]];
    for(let i=1;i<detail*2;i++){
      const t=1-abs(i/detail-1),sign=i<detail?-1:1;
      shape.push([sign*.5*(1-t*t),shoulder+(h-shoulder)*t]);
    }
    shape.push([.5,shoulder],[.5,0]);
    const point=(i,k,d)=>{
      const [u,v]=shape[i];
      return [x+u*w*k,y+v+(v/h-.5)*w*(k-1),z+d];
    };
    const lead=glass.p(x,y+h*.47,z+.06);
    for(let j=0;j<shape.length;j++) {
      const k=(j+1)%shape.length;
      const p=point(j,1,.06),q=point(k,1,.06);
      deep.quad(point(j,1.31,0),point(k,1.31,0),point(k,1.14,.09),point(j,1.14,.09),j%2?ink:blue);
      rim.quad(point(j,1.14,.09),point(k,1.14,.09),q,p,cold?ice:gold);
      if(!ornate)glass.sink.add(glass.p(...p),glass.p(...q),lead,edge,edge,core,dim?glass.kind:emissive);
      if(rich||finelyCut)deep.quad(point(j,1.44,.025),point(k,1.44,.025),point(k,1.31,0),point(j,1.31,0),ivory);
    }
    if(ornate){
      compass(a,x,y,z,w,h,shoulder,cold,dim,tone,finelyCut);
      if(!dim&&cos(a.yaw)>.13)a.glow(x,y+h*.438,z+.16,cold?'#32ceff':'#ffa03a',min(.69*w,h*.27));
      if(finelyCut){
        deep.box(x,y-w*.067,z+.019,w*1.457,w*.079,.262,ivory);
        rim.box(x,y-w*.122,z+.022,w*1.366,w*.028,.221,gold);
        for(const s of both){
          const u=x+w*.586*s;
          blade(rim,[u,y+.112*w,z+.103],[u,y+.466*w,z+.116],0,w*.031,ice,teal);
          jewel(rim,u,y+.142*w,z+.126,w*.051,w*.102,cold);
          blade(rim,[x,y-.216*w,z+.104],[x+w*.53*s,y-.127*w,z+.102],-s*.029*w,.028*w,'#ffdf99',gold);
        }
        jewel(rim,x,y-.154*w,z+.109,.051*w,.09*w,true);
        lily(rim,x,y+h+.145*w,z+.137,w*.237,cold);
      }
      return;
    }
    const bar=(x1,y1,x2,y2,r=.021)=>{
      const shift=abs(x1-x2)<abs(y1-y2);
      const dx=shift?w*r:0,dy=shift?0:w*r;
      const p=(X,Y,k)=>[x+X*w+k*dx,y+Y+k*dy,z+.089];
      deep.quad(p(x1,y1,-1),p(x2,y2,-1),p(x2,y2,1),p(x1,y1,1),line);
    };
    bar(0,0,0,shoulder);bar(-.49,h*.36,.49,h*.36);
    for(const s of both)bar(0,shoulder,.368*s,shoulder+(h-shoulder)*.49);
    if(rich) {
      const Y=y+shoulder+.22*(h-shoulder);
      ringXY(rim,x,Y,z+.116,.209*w,.036*w,gold,16);
      star(glass,x,Y,z+.13,w*.17,cold?frost:cream,4);
      for(const s of both)bar(.26*s,0,.26*s,shoulder,.013);
      bar(-.48,h*.145,.48,h*.145,.015);
      deep.box(x,y-.09*w,z+.02,w*1.52,.105*w,.36,ivory);
    }
    // Slender lancets cut into one another like branches. Every second
    // light has a complementary pane set into the crossing of its leads.
    if(!dim&&w>.77&&shoulder>w*.72) {
      const v=h*.36;
      for(const s of both){
        const q=.379*s;
        bar(0,v-.35*w,q,v,.014);bar(q,v,0,v+.35*w,.014);
      }
      jewel(a,x,y+v,z+.113,w*.239,w*.295,!cold&&tone>.73);
      if(rich) {
        for(const s of both) {
          const Q=.26*s;
          bar(Q,shoulder,0,shoulder-.37*w,.013);
          bar(Q,shoulder-.33*w,.49*s,shoulder-.59*w,.012);
          bar(Q,h*.145,.492*s,h*.145+.28*w,.012);
          glass.tri([x+Q*w,y+.03,z+.076],[x+s*w*.48,y+.03,z+.076],[x+Q*w,y+.137*h,z+.076],cold?'!717de7':'!f46a33');
        }
        const Y=y+h;
        lily(rim,x,Y+.158*w,z+.138,.302*w,cold);
        // Folded bronze canopy at the sill.
        rim.quad([x-.709*w,y-.132*w,z+.204],[x+.709*w,y-.132*w,z+.204],
          [x+.489*w,y-.246*w,z+.107],[x-.489*w,y-.246*w,z+.107],gold);
        if(shoulder>2.3*w)for(const s of both){
          const yy=y+shoulder-.396*w;
          blade(rim,[x,yy-.51*w,z+.108],[x+.205*w*s,yy+.126*w,z+.108],-.018*w*s,.033*w);
        }
      }
    }
    if(!dim&&h>3.5&&(cos(a.yaw)>.13||rich))a.glow(x,y+.5*h,z+.167,cold?'#47ccff':'#ff993a',min(w*1.3,h*.53));
  }
  // Winter standards curl in folds; two gold threads follow the hems.
  function pennant(x,y,d,len,s) {
    const k=len/4.2;
    const cloth=mat(g,'fabric'),pole=mat(g,'gold');
    const p=(u,v)=>[x+s*u*len,y+(v-.42*sin(PI*u*1.65)-.13*u)*k,-d+.4*sin(u*2.6*PI)*k];
    pole.tube(x,y-2*k,-d,.068,.039,2.34*k,gold,8,0,false);
    for(let i=0;i<9;i++) {
      const a=i/9,b=(i+1)/9;
      const clothBand=(u,v,c)=>cloth.quad(p(a,u),p(b,u),p(b,v),p(a,v),c);
      clothBand(-1.13,0,ruby);clothBand(-.074,0,sun);clothBand(-1.14,-1.05,gold);
    }
    cloth.tri(p(.98,0),p(.98,-.91),p(1.41,.25),ruby);
    cloth.tri(p(.98,-.68),p(.98,-1.13),p(1.31,-1.14),ruby);
    crystal(g,x,y+.39*k,-d,.16*k,.69*k,light);
  }
  // Turn a moulding profile about a vertical axis. Each knot specifies the
  // end of a bevel and its material. R is the radius at the spring line.
  function turn(a,R,n,profile,yaw=0) {
    for(let j=1;j<profile.length;j++){
      const [y,r]=profile[j-1],[Y,R1,col,m]=profile[j];
      mat(a,m||'stone').tube(0,y,0,r*R,R1*R,Y-y,col,n,yaw,false);
    }
  }
  const sapphire=['#173e84','#255dcc','#238fc3','#2cbbdd','#61e0f3','#acfbff'];
  const lapis=['#29216e','#343fad','#2958b4','#2780ce','#32b8e7','#71e8fb'];
  // Geometry and flight collisions share a curved roof profile.
  const levels=[[0,1.06],[.025,1.125],[.054,1.045],[.098,.915],[.165,.76],
      [.25,.611],[.35,.481],[.471,.363],[.595,.257],[.735,.166],[.863,.089],[1,.014]];
  env.citadelSpires=[];
  function spire(a,r,h,n,tint,royal) {
    const cap=mat(a,'ice'),bands=mat(a,'gold'),rim=mat(a,'snow');
    const ring=(i,j,k=0)=>{
      const [v,w]=levels[j],ang=PI*2*i/n;
      const radius=r*w*(i%3===0?1.03:.977)+k;
      return [sin(ang)*radius,h*v,cos(ang)*radius];
    };
    // Continuous colour ramp from the overhanging snow to the sunlit
    // finial, with a narrow silver reflection on each raised flute.
    const palette=tint.map(c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)));
    const enamel=(i,j)=>{
      const v=Math.max(0,min(5,(j-2)*.525+.27*cos(2*PI*i/n))),k=Math.floor(v),t=v-k;
      const light=i%3===0?.067:.004,dusk=.87+.097*sin((i-i%3)*tau/n+.87);
      return palette[k].map((c,a)=>min(255,
        (c+(palette[min(k+1,5)][a]-c)*t)*dusk+light*[146,202,235][a]));
    };
    const patina=Array.from({length:n},(_,i)=>levels.map((_,j)=>enamel(i,j)));
    for(let i=0;i<n;i++){
      for(let j=0;j<levels.length-1;j++) {
        const a=ring(i,j),b=ring(i+1,j),c=ring(i+1,j+1),d=ring(i,j+1);
        if(j===0)bands.quad(a,b,c,d,gold);
        else if(j===1)rim.quad(a,b,c,d,snow);
        else {
          const x=patina[i],y=patina[(i+1)%n];
          const A=cap.p(...a),B=cap.p(...b),C=cap.p(...c),D=cap.p(...d);
          cap.sink.add(A,B,C,x[j],y[j],y[j+1],cap.kind);
          cap.sink.add(A,C,D,x[j],y[j+1],x[j+1],cap.kind);
        }
        if(i%3===0&&j>1&&j<9) {
          const edge=(l,sign)=>{
            const p=ring(i,l,.014),q=ring(i+sign,l,.014);
            const t=min(.4,(royal?.055:.043)/(r*levels[l][1]*sin(tau/n)));
            return p.map((v,k)=>v+(q[k]-v)*t);
          };
          bands.quad(edge(j,-1),edge(j,1),edge(j+1,1),edge(j+1,-1),i%2?ice:sun);
        }
      }
      if(i%3===0) {
        const u=ring(i,1),v=ring(i-1,1),w=ring(i+1,1),q=ring(i,3,.026);
        const below=[u[0],-r*(.31+.15*sin(13*i)),u[2]];
        rim.tri(u,v,q,snow);rim.tri(w,u,q,snow);
        cap.tri([u[0]-.11,u[1],u[2]],below,[u[0],u[1],u[2]+.18],frost);
        cap.tri([u[0]+.11,u[1],u[2]],below,[u[0],u[1],u[2]+.18],ice);
      }
    }
    // The flared collar catches the sunset below each sapphire spire.
    // Interpolate both sides of a rib in the same sloping face, so the
    // gold leaf cannot disappear behind the cone when viewed from above.
    for(let j=0;j<n;j+=3) {
      const P=(sign,k,u,d)=> {
        const i=Math.floor(k),v=k-i;
        const section=l=>{
          const A=ring(j,l,d),B=ring(j+sign,l,d);
          return A.map((x,axis)=>x+(B[axis]-x)*u);
        };
        const A=section(i),B=section(i+1);
        return A.map((x,axis)=>x+(B[axis]-x)*v);
      };
      for(const sign of both){
        const tip=P(sign,5.28,0,.046),center=P(sign,4.18,0,.117);
        const root=P(sign,2.64,0,.059),wing=P(sign,3.78,.467,.067);
        bands.tri(tip,center,wing,sign>0?gold:sun);
        bands.tri(root,center,wing,sign>0?sun:gold);
        const inside=P(sign,3.77,.308,.092),heart=P(sign,4.1,0,.132);
        cap.tri(inside,heart,P(sign,4.801,0,.091),frost);
        cap.tri(inside,heart,P(sign,3.172,0,.089),teal);
        let old;
        for(let i=0;i<=4;i++){
          const t=i/4;
          const l=4.764-2.11*t;
          const pos=delta=>P(sign,l,t*t*1.5+delta,.065);
          const pair=[pos(-.036),pos(.036)];
          if(old)bands.quad(...old,pair[1],pair[0],gold);
          old=pair;
        }
      }
    }
    for(const [L,k] of [[6,.493],[9,.174]]){
      const y=levels[L][0]*h;
      bands.tube(0,y,0,r*k,r*k*.946,.133,sun,n,0,false);
    }
    bands.tube(0,h*.862,0,.092*r,.011,h*.146,gold,10,0,false);
    crystal(a,0,h+.04,0,.135,.597,light);
  }
  function needle(x,d,r,y,h) {
    const a=g.local(x,y,-d);
    const profile=[[0,1],[.31*h,.79,pearl],[.37*h,.74,ivory],[.403*h,1.12,gold,'gold'],
      [.438*h,1.15,snow,'snow'],[.504*h,.685,sea,'ice'],[.624*h,.38,teal,'ice'],
      [.787*h,.198,ice,'ice'],[h,.001,gold,'gold']];
    turn(a,r,8,profile);
    env.citadelSpires.push({x,d,r,base:y,tip:y+h,profile:profile.map(([a,b])=>[y+a,r*b])});
    for(let i=0;i<5;i++){
      const m=a.local(0,0,0,tau*i/5);
      m.tri([-.19*r,h*.15,r*.92],[.19*r,h*.15,r*.92],[0,h*.34,.773*r],cream);
    }
    crystal(g,x,y+h+.12,-d,.092*r,.41,light);
  }
  function tower(x,d,r,eave,tip,flag=0,royal=false) {
    // Slender castellated shafts carry a softly flaring corbel and a smaller,
    // recessed upper gallery. The centre lantern is visible above the nave.
    const bays=royal?12:d>74?6:8,n=bays*3,a=g.local(x,0,-d);
    const band=eave*(royal?.585:.474),shift=PI/n,rb=royal?.79:.896;
    env.block(x,-d,r*.98);
    const start=royal?eave+9.3:eave;
    const profile=[[0,r],[band,r],[band+.78,rb*r],[eave-1.26,rb*r],[eave-.38,1.112*r]];
    if(royal)profile.push([eave+.83,1.15*r],[eave+2.8,.616*r],[eave+8.7,.612*r]);
    for(const [v,w] of levels)profile.push([start+v*(tip-start),w*r*1.03*(royal?.678:1)]);
    env.citadelSpires.push({x,d,r,base:0,tip,profile});
    a.disc(0,.067,0,1.092*r,1.092*r,'#8598c9',n,shift);
    turn(a,r,n,[[.01,1.03],[.26,1.04,ink],[.54,1.015,blue],[.71,1,ice,'ice'],[.84,1,gold,'gold'],
      [1.24,.973,shade],[band-.42,.973,ice,'ice'],[band-.28,1.016,blue],[band-.12,1.021,gold,'gold'],
      [band+.21,.988,snow,'snow'],[band+.63,rb,blue],[eave-1.81,rb,'#80beff','ice'],[eave-1.14,rb+.035,pearl],
      [eave-.601,1.067,shade],[eave-.36,1.098,ink],[eave-.226,1.111,gold,'gold'],
      [eave-.115,1.098,teal,'ice'],[eave,1.12,ivory]],shift);
    const upperH=eave-band-2.29,lowerH=band-1.96;
    for(let i=0;i<bays;i++){
      const bay=a.local(0,0,0,tau*i/bays);
      const rib=mat(a.local(0,0,0,tau*(i+.5)/bays),'ice');
      const w=2*r*sin(PI/bays)*.475;
      const face=rb*r+.025;
      lancet(bay,0,band+.81,face,w,upperH,(i+Math.floor(d))%3!==0?frost:light,royal||d<58&&cos(bay.yaw)>.38);
      if(!royal||i>=3&&i<=9)lancet(bay,0,1.44,r*.973+.025,w*1.19,lowerH,i%3?frost:light,d<58&&cos(bay.yaw)>.38);
      // Faceted ice fillets and vertical gilded arrises between windows.
      const spline=[[.18,1.02,.21],[1.7,.99,.153],[band-.38,.987,.14],[band+.28,1.03,.172],
        [band+1.1,rb+.023,.126],[eave-1.56,rb+.027,.12],[eave,1.139,.24]];
      for(let k=1;k<spline.length;k++){
        const [y,z,t]=spline[k-1],[Y,Z,T]=spline[k];
        for(const s of both)rib.quad([s*t,y,z*r-.12],[0,y,z*r+.16],[0,Y,Z*r+.16],[s*T,Y,Z*r-.12],s>0?ice:teal);
        rib.quad([-.032,y,z*r+.17],[.032,y,z*r+.17],[.032,Y,Z*r+.17],[-.032,Y,Z*r+.17],gold);
      }
      if(d<60&&abs(x)<22){
        // A three-stage acanthus foot on each divider. The metal leaf
        // curls around a suspended piece of glass below the spring line.
        const B=mat(rib,'gold'),edge=r*.987+.166,lift=band-.535;
        for(const s of both){
          blade(B,[0,1.369,edge],[s*.319,2.143,edge-.079],-.093*s,.058,ivory,gold);
          blade(B,[0,lift-.77,edge],[s*.351,lift,edge-.034],-.08*s,.072,ice,slate);
          blade(B,[0,lift-.538,edge+.046],[s*.181,lift,edge+.061],-.029*s,.044,gold,'#bc7b5b');
        }
        jewel(rib,0,1.67,edge+.065,.096,.314,false);
        jewel(rib,0,lift-.133,edge+.081,.113,.287,true);
      }
      if(d<58&&cos(rib.yaw)>.12)rime(rib,0,eave-.093,1.119*r,r*.403);
      if(i%2===0||royal){
        const y=eave-.14,z=r*1.135;
        rib.tri([-.31,y,z],[.31,y,z],[0,y+r*.79,z-.24],ice);
        rib.tri([-.14,y,z+.04],[.14,y,z+.04],[0,y+r*.79,z-.24],sun);
        crystal(rib,0,y-.23,z,.107,.52,cream);
      }
    }
    if(royal) {
      turn(a,r,36,[[eave,1.13],[eave+.6,1.15,sea,'ice'],[eave+.83,1.126,snow,'snow'],[eave+2.8,.616,blue,'ice'],
        [eave+3.1,.58,sun,'gold'],[eave+8.7,.58,ink],[eave+9.3,.71,gold,'gold']]);
      for(let i=0;i<12;i++){
        const b=a.local(0,eave,0,tau*i/12);
        lancet(b,0,3.43,.582*r,1.14,5.17,i%2?light:frost,true);
        b.beam([.974,2.63,r*.63],[.91,9.32,r*.583],.151,.093,ivory,5,false);
        b.beam([.939,2.63,r*.65],[.94,8.99,r*.599],.06,.041,gold,4,false);
        if(i%2===0){
          const [X,,Z]=b.p(0,0,r*.951);
          needle(X,-Z,.85,eave+.67,9.7);
        }
      }
      spire(a.local(0,eave+9.3,0),r*.678,tip-eave-9.3,36,sapphire,true);
      const crown=g.local(x,tip+2.47,-d);
      ringXY(crown,0,0,0,2.19,.111,sun,52);
      ringXY(crown,0,0,0,2.01,.075,cream,48);
      star(crown,0,0,.04,3.77,cream);
      star(crown,0,0,.47,2.11,shine);
      pulse(crown,0,0,.84,3.5,'#fff6ad');
      star(crown.local(0,0,0,PI/2),0,0,0,2.69,cream);
      for(let j=0;j<8;j++){
        const a=tau*(j+.5)/8;
        crystal(crown,2.27*cos(a),2.27*sin(a),0,.145,.54,cream);
      }
      pulse(crown,0,0,.38,7.8);
    }else{
      spire(a.local(0,eave,0),r,tip-eave,n,(x>0)===(d<62)?sapphire:lapis,false);
      if(flag)pennant(x,tip+1.27,d,3.58,flag);
    }
  }
  function pier(x,d,r,h) {
    env.block(x,-d,r*1.29);
    g.disc(x,.111,-d,r*1.71,r*1.71,slate,16);
    const a=g.local(x,0,-d);
    turn(a,r,12,[[.04,1.28],[.21,1.28,slate],[.33,1.19,ink],[.51,1.14,gold,'gold'],
      [.81,.872,blue,'ice'],[.945,.961,snow],[1.078,.926,gold,'gold'],[1.24,.887,ice,'ice'],
      [h-1.215,.737,ice,'ice'],[h-1.08,.85,teal,'ice'],[h-.908,.79,pearl],[h-.58,1.13,ivory],
      [h-.437,1.322,ice,'ice'],[h-.318,1.33,gold,'gold'],[h-.118,1.49,shade],[h,1.50,ivory]]);
    for(let j=0;j<8;j++) {
      const rib=mat(a.local(0,0,0,tau*j/8),'ice');
      const c=h-1.15,z=r*.746;
      // The feet echo the upturned flowers at the impost.
      for(const s of both) {
        const u=s*r*.133;
        rib.quad([0,1.21,r*.916],[u,1.21,r*.856],[u,c,z*.974],[0,c,z*1.047],s>0?ice:teal);
        blade(rib,[0,c-.235,z+.052],[.308*s*r,c+.56,r*1.163],-.055*s,.057,ivory,ice);
      }
      // Faceted reeds set into fluted ice. Stems on the upper collar
      // spiral into a shorter cut at the foot of the gallery pillars.
      if(r>.7&&h>6){
        const brass=mat(rib,'gold');
        const edge=(s,y,k)=>{
          const t=(y-1.21)/(c-1.21);
          return [s*r*k,y,r*(.931-.145*t)-k*.22];
        };
        brass.quad(edge(-1,1.21,.018),edge(1,1.21,.018),
          edge(1,c,.012),edge(-1,c,.012),'#dfb789');
        for(const s of both){
          const root=edge(s,1.3,.008),tip=edge(s,1.88,.127);
          blade(brass,root,tip,-.037*s,.025,'#ffd08b','#965b48');
          blade(rib,edge(s,c-.41,.061),edge(s,c-.924,.139),-.031*s,.046,'#84f9ff',sea);
        }
        jewel(brass,0,1.488,.96*r,.041,.125,false);
        const flute=mat(a.local(0,0,0,tau*(j+.5)/8),'glass');
        const profile=(u,y,d=0)=>{
          const t=(y-1.21)/(c-1.21);
          return [u*r*(1-t*.16),y,r*(.882-.149*t+.012*d)];
        };
        const b=profile(0,1.28),m=profile(0,2.04,2),A=profile(0,2.57);
        for(const s of both){
          const e=profile(.109*s,1.773,.6);
          flute.tri(b,e,m,s<0?blue:sea);
          flute.tri(A,e,m,s<0?teal:slate);
          const base=profile(0,c-1.764),lobe=profile(s*.146,c-.454),tip=profile(0,c-.052);
          flute.tri(base,lobe,tip,s<0?sea:teal);
          flute.tri(lobe,profile(s*.1,c-.481),base,'#7ceaff');
        }
      }
      if(h>5){
        blade(rib,[0,1.115,.928*r],[0,1.726,.901*r],0,.088,ivory,ice);
        blade(rib,[0,c-.508,z+.062],[0,c+.607,r*1.186],0,.113,ice,slate);
        jewel(rib,0,c-.118,z+.152,.063,.181,true);
      }
    }
    // The gallery pillars stand on a ring of lapis panels, each with
    // a folded gilded lip at its foot and a recessed glass centre.
    if(h>5)for(let j=0;j<12;j++){
      const m=mat(a.local(0,0,0,tau*(j+.5)/12),'gold');
      const P=(x,y,d=0)=>[x*r,.505+.303*y,r*(1.111-.26*y+d)];
      for(const s of both){
        m.tri(P(.264*s,.04),P(0,.12),P(0,.917,.024),s>0?blue:sea);
        m.tri(P(.227*s,.06),P(0,.12,.003),P(0,.29,.011),gold);
        m.tri(P(0,.24,.017),P(0,.72,.032),P(s*.059,.359,.014),s>0?ice:teal);
      }
    }
    a.disc(0,h,0,1.5*r,1.5*r,pearl,16);
  }
  // The underside is modelled as a real arch. Vault ribs step out toward
  // the light, with a narrow brass fillet following each reveal.
  function arch(a,w,depth,spring,peak,top,trim=gold) {
    const r=w/2,l=depth/2,n=w>10?13:7;
    const sill=mat(a,'stone'),rim=mat(a,'gold'),cold=mat(a,'ice');
    const point=(j,x,y,z)=>{
      const t=1-abs(j/n-1);
      return [(j<=n?1:-1)*(r+x)*(1-t*t),spring+(peak-spring+y)*t,z];
    };
    for(let j=0;j<2*n;j++) {
      const p=point(j,0,0,-l),q=point(j+1,0,0,-l);
      cold.quad(p,q,point(j+1,0,0,l),point(j,0,0,l),ink);
      for(const s of both) {
        const z=s*l;
        const band=(m,r1,y1,d1,r2,y2,d2,c)=>m.quad(
          point(j,r1,y1,z+d1*s),point(j+1,r1,y1,z+d1*s),
          point(j+1,r2,y2,z+d2*s),point(j,r2,y2,z+d2*s),c);
        sill.quad(point(j,0,0,z),point(j+1,0,0,z),[q[0],top,z],[p[0],top,z],pearl);
        band(rim,-.035,-.066,.07,.124,.104,.18,trim);
        band(cold,.124,.104,.18,.234,.208,.115,sea);
        band(sill,.234,.208,.115,.49,.422,.24,ivory);
        if(w>8){
          band(rim,.49,.422,.24,.555,.483,.216,sun);
          band(cold,.555,.483,.216,.678,.594,.091,teal);
        }
      }
    }
    // A scalloped inner edge follows the actual arch. Each cusp supports
    // a drop of crystal, clear of the route into the sanctuary.
    for(const s of both){
      const z=(l+.151)*s;
      const count=w>10?12:8;
      for(let j=0;j<count;j++){
        const pos=(u,b)=>{
          const t=(j+u)*2*n/count;
          const scallop=b+.197*(1-2*u)**2;
          return point(t,-scallop,-scallop*1.3,z);
        };
        for(let i=0;i<5;i++){
          const u=i/5,v=(i+1)/5;
          cold.quad(pos(u,.058),pos(v,.058),pos(v,.121),pos(u,.121),ice);
          rim.quad(pos(u,.124),pos(v,.124),pos(v,.152),pos(u,.152),frost);
        }
        if(j===0||w<=8&&s<0)continue;
        const [x,y]=pos(0,.277);
        const h=j===count/2?.664:j%2?.429:.249;
        crystal(a,x,y-h*.17,z,.079,h,frost);
        if(j%2===0&&w>8){
          const knot=a.local(x,y,z,s>0?0:PI);
          lily(mat(knot,'ice'),0,.167,.052,.399,true);
          star(knot,0,-h*.745,.021,.116,shine,4);
        }
      }
    }
    sill.box(0,top+.074,0,w,.15,depth+.2,ivory);
  }
  // A bridge of blue ice carries the thinner upper tracery above the garden
  // gates. Its central span remains completely open to frame the mountains.
  env.citadelArcs=[];
  function buttress(a,len,y,Y,bend,w) {
    env.citadelArcs.push({x:a.x,z:a.z,u:cos(a.yaw),v:sin(a.yaw),len,y,Y,bend,w});
    const stone=mat(a,'stone'),crust=mat(a,'snow'),trim=mat(a,'gold'),frosted=mat(a,'ice');
    const p=(k,j,z)=>{
      const t=k/14,v=4*t*(1-t),base=y+(Y-y)*t+bend*v;
      return [t*len,base+j*(w+.84*(1-v)),z];
    };
    for(let i=0;i<14;i++){
      crust.quad(p(i,1,-.381),p(i,1,.381),p(i+1,1,.381),p(i+1,1,-.381),snow);
      frosted.quad(p(i,0,-.287),p(i,0,.287),p(i+1,0,.287),p(i+1,0,-.287),sea);
      for(const s of both){
        const u=.29*s,v=.383*s;
        stone.quad(p(i,0,u),p(i+1,0,u),p(i+1,1,v),p(i,1,v),ivory);
        trim.quad(p(i,.15,u*1.16),p(i+1,.15,u*1.16),p(i+1,.29,u*1.16),p(i,.29,u*1.16),gold);
      }
    }
  }
  function banner(a,x,y,z,h,w) {
    a=mat(a,'fabric');
    const hook=(offset)=>[x+offset,y,z];
    a.beam(hook(-w*.62),hook(w*.62),.087,.087,gold,5);
    a.quad([x-w/2,y-h*.8,z],[x+w/2,y-h*.8,z],[x+w/2,y,z],[x-w/2,y,z],ruby);
    a.tri([x-w/2,y-h*.8,z],[x+w/2,y-h*.8,z],[x,y-h,z],ruby);
    a.quad([x-w/2,y-h*.75,z+.03],[x+w/2,y-h*.75,z+.03],[x+w/2,y-h*.75+.12,z+.03],[x-w/2,y-h*.75+.12,z+.03],sun);
    for(const s of both) {
      const p=(u,v)=>[x+u*s*w,y-h*v,z+.047];
      a.quad(p(.412,0),p(.45,0),p(.45,.78),p(.412,.78),gold);
      a.quad(p(.45,.78),p(.412,.78),p(0,.937),p(0,.957),gold);
      a.tri(p(.16,.02),p(.042,.017),p(.05,.152),sun);
    }
    for(const v of both) {
      const anchor=y-h*.41;
      for(const s of both){
        blade(a,[x,anchor+v*.53*w,z+.083],[x+s*.307*w,anchor+v*.873*w,z+.079],
          -.107*s*v*w,.038*w,'#ff9e66',gold);
        blade(a,[x,anchor+v*.223*w,z+.066],[x+s*.208*w,anchor+v*.571*w,z+.078],
          -.041*s*v*w,.023*w,cream,gold);
      }
      jewel(a,x,anchor+v*.741*w,z+.11,.058*w,.128*w,true);
    }
    ringXY(a,x,y-h*.41,z+.04,w*.286,.039,gold,16);
    star(a,x,y-h*.41,z+.05,w*.39,light);
  }
  // Suspended evergreen swags. Double-sided ribbons read both from the
  // gardens and from beneath the arcade without closing off the passage.
  function swag(a,w,sag,n) {
    const p=(j,dy=0,dz=0)=>[w*(j/n-.5),-sag*4*j*(n-j)/(n*n)+dy,dz+.28*sin(j*PI/n)];
    for(let j=0;j<n;j++){
      a.quad(p(j,-.13),p(j+1,-.13),p(j+1,.16),p(j,.16),'#0c3946');
      a.tri(p(j-.18,.16,.06),p(j+.69,.32,.08),p(j+1.21,-.06,.06),'#008670');
      a.tri(p(j,-.06,.045),p(j+.5,-.33,.06),p(j+1,.02,.04),'#04615b');
      a.quad(p(j,-.08,.13),p(j+1,-.08,.13),p(j+1,-.025,.13),p(j,-.025,.13),sun);
      a.tri(p(j,.18,.09),p(j+.65,.33,.095),p(j+1,.12,.09),snow);
      // Small folded sprigs read from underneath, frosted on the sunward side.
      for(const v of both){
        const branch=p(j+.449,-.035,.105);
        const end=p(j+.449+.678*v,.241,.153);
        a.tri(branch,p(j+.387+.337*v,.173,.171),end,'#217366');
        a.tri(branch,p(j+.481+.471*v,.031,.151),end,'#116658');
        a.tri(branch,p(j+.432+.349*v,-.089,.101),p(j+.417+.556*v,-.237,.128),'#115542');
        a.tri(p(j+.387+.337*v,.173,.171),p(j+.433+.712*v,.304,.173),end,ivory);
      }
      const [x,y,z]=p(j+.5,-.058,.19);
      crystal(a,x,y,z,.098,.218,j%4===0?ruby:cream);
      if(j%4===2) a.glow(x,y,z,'#ffb72b',.85);
    }
    const knot=a.local(...p(n*.5,0,.26));
    for(const s of both){
      const u=s*.4;
      knot.quad([0,0,0],[u*1.52,.38,0],[u*1.55,-.16,0],[0,-.11,.12],ruby);
      knot.tri([0,.05,.035],[1.52*u,.38,.01],[1.52*u,.14,.08],coral);
      knot.quad([0,-.09,0],[.49*u,-.09,-.07],[1.42*u,-.92,-.06],[.64*u,-.74,-.08],ruby);
    }
    knot.ell(0,0,.12,.175,.185,.13,gold,5,3);
    jewel(knot,0,0,.264,.119,.146,true);
    for(const s of both){
      knot.tri([.087*s,.009,.116],[.539*s,.281,.033],[.221*s,.029,.111],velvet);
      knot.tri([.087*s,.009,.116],[.394*s,-.021,.083],[.542*s,-.113,.063],coral);
      knot.tri([.062*s,-.139,.023],[.244*s,-.539,-.015],[.457*s,-.794,-.04],coral);
    }
  }
  // Ice court, main hall foundation and patterned runner.
  for(const s of both) {
    tile(s*19.2,69.5,22.5,32,.052,'#c4d4f3');
    tile(s*19.1,66,22.5,5,.057,'#ece9fd');
    tile(s*23.7,61,4,20,.062,pearl);
    tile(s*23.7,66,4,4,.064,ivory);
    env.step(s*19.1,-69.5,22.5,32,.062);
  }
  tile(0,65,16,36,.075,pearl);
  env.step(0,-65,16,36,.10);
  env.step(0,-64,6,34,.14);
  env.step(0,-65.8,8.1,8.1,.196);
  env.step(0,-65.8,2.31,2.31,.215);
  for(let d=48;d<83;d+=2) for(let x=-7;x<8;x+=2) {
    const c=(d+x+1)%4?'#cfddfa':'#bcd2f6';
    tile(x,d,1.946,1.946,.093,c);
  }
  tile(0,64,6.2,34,.114,ink);
  tile(0,64,5.84,34,.12,gold);
  tile(0,64,5.55,34,.127,velvet);
  tile(0,64,4.77,34,.135,'#c03669');
  for(const s of both) {
    tile(s*2.24,64,.053,34,.149,sun);
    for(let d=48;d<80;d+=1.5) {
      const x=2.57*s;
      g.quad([x-.114,.14,-d],[x,.14,-d+.25],[x+.114,.14,-d],[x,.14,-d-.25],sun);
    }
  }
  // A quatrefoil brocade woven in three shades of madder. Run the cord
  // around the lozenges in gold, leaving the broad centre tone-on-tone.
  const cloth=mat(g,'fabric');
  for(const d of [49,53,57,61,71,75,79]){
    for(const sign of both)for(const s of both) {
      const p=(x,z,y=.142)=>[s*x,y,-d+sign*z];
      const cord=(f,w,c,height,n)=>{
        let prev;
        for(let i=0;i<=n;i++) {
          const t=i/n;
          const [x,z]=f(t);
          const pair=[p(x,z,height),p(x+w,z,height)];
          if(i)cloth.quad(...prev,pair[1],pair[0],c);
          prev=pair;
        }
      };
      // Bent scroll running across each quadrant of a tile.
      cord(t=>[1.917-1.605*t+.208*sin(tau*t),2*t],.078,'#8b245d',.141,16);
      cord(t=>[1.847-1.605*t+.208*sin(tau*t),2*t],.028,'#f08b71',.145,16);
      cord(t=>[1.731-.341*sin(PI*t)**2,2*t],.057,'#e05561',.142,12);
      const petal=(x,z,dx,dz,w,c1,c2,h)=>{
        const pt=(t,u)=>p(x+t*dx-u*dz*w,z+t*dz+u*dx*w,h);
        const tip=pt(1,0),base=pt(0,0),ridge=pt(.437,0);
        for(const v of both){
          const side=pt(.408,v);
          cloth.tri(base,ridge,side,c1);
          cloth.tri(ridge,side,tip,c2);
        }
      };
      petal(.096,.065,.796,.727,.226,'#812252','#ab3263',.141);
      petal(.301,.239,.551,.506,.108,'#f17e71','#ee7576',.147);
      petal(.36,2,.786,-.672,.17,'#841c59','#951547',.143);
      petal(1.01,1.982,.65,-.58,.127,'#ed986b','#cd6166',.146);
      petal(1.799,1.988,.364,-.852,.097,'#bf5a50','#f1a66d',.146);
      petal(1.908,.026,.202,.405,.153,gold,'#e36860',.146);
      cloth.tri(p(.039,.052,.15),p(.492,.109,.15),p(.064,1.588,.15),'#a31d52');
      cloth.tri(p(.032,.043,.15),p(.131,.413,.15),p(1.472,.065,.15),'#a92551');
      cloth.tri(p(0,0,.153),p(.166,.162,.153),p(0,1.136,.153),'#fd9666');
      cloth.tri(p(0,0,.153),p(.166,.162,.153),p(1.047,0,.153),'#f47a71');
      cloth.tri(p(0,1.522,.15),p(0,2,.15),p(.214,2,.15),gold);
      cloth.tri(p(0,1.676,.152),p(0,2,.152),p(.121,2,.152),velvet);
    }
  }
  // A compass rose directly below the chandelier.
  const cd=65.8;
  for(const [r,y,c] of [[4.64,.155,gold],[4.46,.161,ink],[3.91,.167,sea],[3.8,.173,blue],[2.86,.18,ink]]) {
    g.disc(0,y,-cd,r,r,c,16);
  }
  for(let i=0;i<16;i++) {
    const a=g.local(0,.195,-cd,tau*i/16);
    const tip=i%2?2.77:4.33;
    a.tri([0,0,tip],[-.43,0,1],[0,0,.72],i%2?slate:gold);
    a.tri([0,0,.72],[.43,0,1],[0,0,tip],i%2?teal:sun);
  }
  g.disc(0,.203,-cd,1.19,1.19,sun,8);
  g.disc(0,.212,-cd,1.03,1.03,teal,8);
  // Pearlescent inlays around the compass, in the same eight-pointed
  // configuration as the crystal over the belfry.
  for(let j=0;j<8;j++){
    const a=mat(g.local(0,.216,-cd,tau*j/8),'ice');
    const tip=[0,0,.997];
    for(const s of both) {
      a.tri(tip,[s*.163,0,.363],[0,0,.097],s>0?ice:teal);
      for(let i=0;i<3;i++){
        const x=.301+i*.074,y=1.557+.342*i;
        a.quad([s*x,-.026,y-.148],[s*(x+.077),-.026,y],[s*x,-.026,y+.151],[s*(x-.078),-.026,y],frost);
      }
      a.tri([s*.583,-.028,3.56],[s*.29,-.028,3.162],[s*.496,-.028,3.141],teal);
      a.tri([s*.263,-.028,2.893],[s*.372,-.028,3.432],[s*.116,-.028,3.612],ivory);
    }
    a.tri([-.071,.003,.213],[.071,.003,.213],[0,.003,.652],shine);
  }
  // Keep the central tower behind the playable sanctuary.
  tower(0,90.95,6.5,27.2,51,0,true);
  for(const s of both) {
    const east=s>0;
    tower(s*7.75,84.7,2.62,east?22.7:24.8,east?37.3:42.3);
    tower(s*15.9,80.3,3.86,east?24.85:21.65,east?44.55:35.75,s);
    tower(s*24.3,90,4.18,east?17.5:20.1,east?30.6:37.1);
    tower(s*28.76,76.1,3.28,east?12:14.5,east?21.93:27.34);
    tower(s*8.02,52.45,2.93,east?15:16.1,east?26.8:29.44);
    tower(s*16.45,52.33,3.80,east?12.8:12,east?25.9:23.24,s);
    tower(s*28.85,54.94,3.34,east?11.2:9.39,east?21.91:17.69);
    // Angled pinnacles on the shoulders of the keep and its wings.
    needle(s*4.75,85.9,.93,13.65,20.55);
    needle(s*11.6,82.9,1.45,9,17.2);
    needle(s*20.63,84.5,1.4,7.7,15.21);
    needle(s*12,52.36,1.1,9.45,8.8);
    // The deep rear transept joins the flank towers.
    plinth(s*15.2,86.3,21.4,5.9,9.16,shade);
    g.box(s*15.2,9.36,-86.3,21.55,.43,6.3,ice);
    g.box(s*15.2,9.69,-86.3,21.9,.28,6.53,snow);
    const gallery=g.local(s*13.6,0,-89.29,PI);
    gallery.box(0,.61,.04,14.2,1.22,.23,blue);
    gallery.box(0,1.24,.04,14.2,.16,.3,ice);
    gallery.box(0,7.97,.04,14.2,.21,.28,sun);
    for(let j=-2;j<=2;j++) {
      if(j===0)banner(gallery,0,8.02,.26,5.88,1.91);
      else lancet(gallery,2.81*j,2,.045,1.71,4.87,abs(j)===1?frost:light);
    }
    plinth(s*12.3,52.7,6.35,2.9,9.1,ivory);
    g.box(s*12.3,.5,-52.7,6.44,.998,3.13,slate);
    g.box(s*12.3,1.09,-52.7,6.47,.16,3.2,ice);
    g.box(s*12.3,9.23,-52.7,6.55,.31,3.15,ice);
    g.box(s*12.3,9.51,-52.7,6.75,.26,3.52,snow);
    // Sheets of polished blue ice flank the velvet standard. Leave
    // a deep vertical recess behind it to catch the shadow of the hem.
    const recess=mat(g.local(11.86*s,0,-51.235),'stone');
    recess.box(0,5.16,0,2.534,7.81,.09,ink);
    for(const v of both){
      const rib=mat(recess.local(v*1.132,0,.025),'gold');
      rib.box(0,5.17,.041,.075,7.87,.076,teal);
      rib.box(0,5.19,.089,.035,7.81,.033,gold);
      blade(rib,[0,1.384,.142],[.422*v,3.902,.095],-.059*v,.117,ice,sea);
      blade(rib,[0,1.853,.141],[-.787*v,2.35,.153],-.112*v,.08,gold,teal);
      blade(rib,[0,7.072,.123],[.601*v,8.888,.093],-.085*v,.124,ice,blue);
      jewel(rib,0,2.385,.155,.105,.23,true);
    }
    lily(recess,0,1.443,.2,.847,true);
    banner(g,s*11.86,8.96,-50.96,6.28,1.71);
    // The side gates lead to the blossom gardens.
    arch(g.local(s*23.28,0,-53,0),9.33,1.71,4.11,7.65,8.37);
    swag(g.local(s*23.28,8.79,-51.89),7.4,.94,14);
    for(const x of [20,26.56]) pier(s*x,53,.65,4.4);
    const side=mat(g,'ice');
    buttress(side.local(s*18.1,0,-52.995,s<0?PI:0),10.53,11.22,9.03,-1.39,.471);
    buttress(side.local(s*8.29,0,-52.61,s<0?PI:0),8.12,14.23,10.03,-.97,.62);
    buttress(side.local(s*15.99,0,-81.19,s<0?PI+.81:-.81),12.14,19.46,13.02,-1.23,.73);
    for(const t of [-1,1]){
      rime(g,s*(12.3+t*1.95),9.444,-50.989,1.204);
      rime(g,s*(23.28+t*2.15),8.457,-52.098,.958);
    }
    for(let i=0;i<5;i++){
      const x=s*(20.1+1.66*i),h=2.24-.34*i;
      side.tube(x,8.41,-53,.27,.103,h,ivory,9,0,false);
      side.tube(x,8.41+h,-53,.109,0,.71,gold,7);
    }
    plinth(s*28.91,60.13,.99,5.33,2.08,shade);
    plinth(s*28.91,71.66,.99,5.56,2.08,shade);
    for(const d of [60.13,71.66]){
      g.box(s*28.91,2.12,-d,1.16,.27,5.68,snow);
      for(let i=-1;i<=1;i++){
        g.tube(s*28.91,2.23,-d+1.77*i,.19,.157,.43,ice,10);
        crystal(g,s*28.91,2.793,-d+1.77*i,.21,.61,i===0?cream:frost);
      }
    }
    plinth(s*29.03,80.65,1.38,8.87,4.31,pearl);
    g.box(s*29.03,4.46,-80.65,1.61,.36,9.23,snow);
    plinth(s*26.92,84.45,4.55,1.44,4.31,shade);
    // Full-height cloisters. Leave the edges of every bay open.
    const bays=[52.7,59.65,66.6,73.55,80.5];
    for(let i=0;i<bays.length;i++) {
      const d=bays[i];
      if(i>0){
        pier(s*6.55,d,.82,7.5);
        const a=g.local(s*6.55,0,-d,PI*.5);
        arch(a.local(3.475,0,0,0),6.95,1.23,7.21,10.15,11.26);
        g.beam([s*6.04,3.03,-d],[s*5.47,3.39,-d],.085,.12,gold,6);
        lamp(g,s*5.47,3.68,-d,.36);
        for(let j=0;j<24;j++) {
          const p=(k,h)=>{
            const r=.837-.0056*k;
            return [r*cos(k*tau/12),1.078+.19*k+h,r*sin(k*tau/12)];
          };
          a.quad(p(j,0),p(j+1,0),p(j+1,.35),p(j,.35),ruby);
          a.quad(p(j,-.036),p(j+1,-.036),p(j+1,0),p(j,0),gold);
          a.quad(p(j,.35),p(j+1,.35),p(j+1,.405),p(j,.405),sun);
        }
        // Alternate tall and short drips across the gallery to vary
        // the silhouette as seen looking across the garden.
        for(const v of both){
          rime(a,3.475+2.652*v,11.362,.686*s,.913+.142*sin(d+v));
          rime(a,3.475+1.202*v,11.362,.686*s,.65+.139*cos(d+v));
        }
        swag(a.local(3.475,10.77,s*.81,s>0?0:PI),6.95,1.24,12);
      }
      if(i>0&&i<4){
        const standard=g.local(s*4.37,0,-d,s*PI*.5);
        standard.beam([0,9.82,-2.23],[0,9.82,.23],.068,.08,gold,5);
        standard.beam([0,10.68,-1.08],[0,9.82,.21],.051,.051,sun,5);
        banner(standard,0,9.82,.19,4.33,1.46);
        for(const v of both) {
          g.beam([s*6.51,7.18,-d+v*.24],[s*4.9,11.03,-d+v*.18],.28,.21,ice,6,false);
        }
      }
    }
    // The nave reads as a single vaulted chamber from inside, but its roof
    // changes colour from the snowy eaves to the crystalline high ridge.
    const roof=mat(g,'ice'), inlay=mat(g,'gold');
    const vault=(k,d,h)=>{
      const t=k/9;
      return [8.47*s*(1-t)*(1+.24*t),11.24+4.99*(1-(1-t)**1.73)+h,-d];
    };
    for(let j=0;j<9;j++){
      const layer=(h,c)=>roof.quad(vault(j,50,h),vault(j+1,50,h),vault(j+1,85,h),vault(j,85,h),c);
      layer(0,j===0?snow:j<4?sea:blue);
      layer(-.162,j<3?blue:ink);
    }
    inlay.box(s*7.16,11.19,-67.35,2.72,.33,34.8,gold);
    for(let i=0;i<6;i++) {
      const d=51.59+i*6.3;
      for(let j=0;j<9;j++) {
        roof.beam(vault(j,d,-.217),vault(j+1,d,-.217),.172,.17,ice,5,false);
        inlay.quad(vault(j,d-.063,-.39),vault(j+1,d-.063,-.39),
          vault(j+1,d+.063,-.39),vault(j,d+.063,-.39),sun);
        roof.quad(vault(j,d-.132,.061),vault(j+1,d-.132,.061),
          vault(j+1,d+.132,.061),vault(j,d+.132,.061),snow);
        if(i<5)for(const sign of both){
          const p=(k,width)=>vault(k,d+3.15+sign*(1-k/9)*3.15+width,-.234);
          inlay.quad(p(j,-.056),p(j+1,-.056),p(j+1,.056),p(j,.056),gold);
        }
      }
      if(i>0&&i<5)needle(7.17*s,d,.55,11.26,i%2?5.09:6.38);
    }
    // Tall gold and crystal entrance portal.
    pier(s*5.45,48.84,.77,7.4);
    const gate=g.local(s*6.88,0,-48.85);
    env.wall(s*6.88,-48.85,3.61,1.99);
    // Rounded portal jambs catch the reflected light from the ice bridge.
    const jamb=mat(gate,'stone');
    jamb.box(0,5.93,0,3.58,11.86,1.91,pearl);
    for(const side of both) {
      const u=1.42*side;
      turn(jamb.local(u,0,.94),.453,12,[[.02,1.54],[.71,1.41,ink],[.97,1.21,slate],
        [1.09,1.18,gold,'gold'],[1.31,.87,ice,'ice'],[9.16,.79,ivory],[9.38,1.1,gold,'gold'],
        [9.694,1.16,snow],[10.037,.97,ice,'ice'],[11.83,.83,ivory]]);
    }
    gate.box(0,.46,.08,3.72,.91,2.15,slate);
    gate.box(0,.98,.08,3.764,.173,2.23,ice);
    needle(s*5.41,47.91,.755,10.34,7.72);
    ringXY(g,6.954*s,9.90,-47.796,.762,.067,gold,24);
    star(g,6.954*s,9.90,-47.708,.62,light);
    lancet(g,6.954*s,2.01,-47.84,1.41,6.92,frost,true);
    const ribs=mat(gate,'ice');
    for(const v of both){
      const x=1.419*v;
      for(const p of both) {
        const u=x+p*.112;
        ribs.quad([x,1.3,1.377],[u,1.3,1.314],[u,9.18,1.284],[x,9.18,1.343],p>0?ice:teal);
        blade(ribs,[x,8.21,1.372],[x+p*.318,9.231,1.357],-.062*p,.069,ice,teal);
      }
      lily(ribs,x,1.328,1.395,.518,true);
      jewel(ribs,x,8.473,1.42,.114,.338,true);
    }
    rime(gate,0,1.814,1.154,.51);
    rime(gate,1.41,9.679,1.38,.762);
    rime(gate,-1.41,9.679,1.38,.823);
    lily(ribs,0,10.685,1.353,.79,true);
    g.beam([s*5.45,2.39,-48.63],[s*5.16,2.89,-47.77],.087,.16,gold,6);
    lamp(g,s*5.16,3.21,-47.77,.48);
    swag(g.local(s*3.78,11.45,-47.07),7.42,1.29,16);
  }
  arch(g.local(0,0,-48.88,0),10.39,2.13,6.37,10.53,11.55);
  g.box(0,11.69,-49.12,17.28,.29,2.57,ice);
  // The central gable is built from concentric lancets and a faceted
  // crown. The outer curve steepens as it approaches the ridge.
  const facade=g.local(0,0,-47.66),glass=mat(facade,'ice'),lime=mat(facade,'stone'),
    trim=mat(facade,'gold'),cap=mat(facade,'snow');
  for(const s of both){
    const curve=(i,k=0,z=0)=>{
      const u=i/16;
      return [s*(8.81+k)*(1-u)**1.63,11.81+u*(11.43+k),z];
    };
    for(let j=0;j<16;j++) {
      const p=curve(j),q=curve(j+1);
      for(const z of [-3.41,-.16]){
        const [u,v]=curve(j,-.96),[x,y]=curve(j+1,-.96);
        if(j===15){
          lime.tri([0,p[1],z],[0,q[1],z],curve(j,0,z),ivory);
          glass.tri([0,v,z+.079],[0,y,z+.079],[u,v,z+.079],teal);
          continue;
        }
        lime.quad([0,p[1],z],[0,q[1],z],curve(j+1,0,z),curve(j,0,z),ivory);
        glass.quad([0,v,z+.079],[0,y,z+.079],[x,y,z+.079],[u,v,z+.079],j<7?sea:teal);
      }
      cap.quad(curve(j,.248,.27),curve(j+1,.248,.27),curve(j+1,.248,-3.59),curve(j,.248,-3.59),snow);
      const band=(m,s1,z1,s2,z2,c)=>m.quad(curve(j,s1,z1),curve(j+1,s1,z1),curve(j+1,s2,z2),curve(j,s2,z2),c);
      band(lime,.248,.27,.248,-.177,pearl);
      band(lime,.248,-3.59,.248,-3.18,ivory);
      band(lime,.248,.27,-.105,.33,snow);
      band(trim,-.105,.33,-.313,.29,gold);
      band(glass,-.313,.29,-.73,.14,ice);
      band(trim,-.73,.14,-.824,.14,sun);
      band(lime,-.824,.14,-1.21,.05,ivory);
      band(glass,-1.21,.05,-1.31,-.121,teal);
      if(j<13) {
        const [X,Y]=curve(j+.5,-.233),length=.37+.4*(.5+.5*sin(j*2.4));
        glass.tube(X,Y-length,.309,0,.087,length,j%2?ice:snow,5,0,false);
        crystal(facade,X,Y+.139,.383,.071,.157,cream);
      }
    }
    // A spray of ice grows around the outer edge of the rose.
    for(let j=0;j<13;j++){
      const t=PI*j/12;
      const leaf=(t,r,z)=>[s*r*sin(t),15.18+r*cos(t),z];
      const dist=3.41+(j%3===0?.427:.251);
      blade(glass,leaf(t,3.08,.167),leaf(t,dist,.268),0,.092,ice,teal);
      if(j%3===0)crystal(facade,...leaf(t,dist-.086,.325),.091,.275,frost);
      if(j===12)break;
      for(let k=0;k<6;k++){
        const bud=(u,b)=>leaf(t+PI*u/72,3.335+.11*sin(PI*u/6)+b,.126);
        glass.quad(bud(k,0),bud(k,.046),bud(k+1,.046),bud(k+1,0),frost);
      }
    }
    for(let i=0;i<4;i++){
      const x=3.57+.75*i,y=12.047;
      blade(glass,[s*x,y,.213],[s*(x+.365),y+1.667-.372*i,.245],-.113*s,.102,ice,teal);
    }
    // Slender peripheral panes echo the petals of the larger rose.
    for(const [x,h] of [[4.07,2.54],[4.9,1.76],[5.61,1.08]]) {
      lancet(facade,s*x,11.969,-.035,.456,h,frost);
    }
    for(let k=0;k<4;k++){
      const y=18.224+k*.656;
      crystal(facade,.81*s*(1-k/4),y,.02,.136-.017*k,.574,cream);
    }
  }
  star(facade,0,19.5,.202,.92,frost,6);
  glass.tube(0,22.33,-1.43,.32,.012,2.31,ice,8);
  crystal(facade,0,24.68,-1.43,.11,.65,light);
  g.box(0,16.18,-67.61,.39,.4,34.62,snow);
  function rose(x,y,z,r,back=false) {
    const a=mat(g.local(x,y,z,0,r),'glass'),b=mat(a,'gold'),f=mat(a,'ice');
    const point=(t,u,d)=>[u*cos(t),u*sin(t),d];
    const panel=(m,i,u,v,h,H,c)=>m.quad(point(i*tau/60,u,h),point((i+1)*tau/60,u,h),
      point((i+1)*tau/60,v,H),point(i*tau/60,v,H),c);
    for(let i=0;i<60;i++) {
      panel(f,i,1.091,1.016,-.052,.036,ivory);
      panel(b,i,1.016,.962,.036,.061,gold);
      panel(f,i,.962,.895,.061,.052,i%3?'#73dfff':ivory);
      panel(b,i,.895,.863,.052,.067,sun);
      a.tri([0,0,.067],point(i*tau/60,.863,.067),point((i+1)*tau/60,.863,.067),i%2?ink:blue);
    }
    // Twelve faceted panes, each bordered with brass and a glass cabochon.
    for(let j=0;j<12;j++){
      const t=tau*j/12,amber=!back&&j%3===0;
      const center=point(t,.547,.095);
      const petal=(i,k,d)=>point(t+.216*k*sin(i*tau/10),.544+.305*k*cos(i*tau/10),d);
      for(let i=0;i<10;i++) {
        const u=petal(i,1,.102),v=petal(i+1,1,.102);
        b.quad(u,v,petal(i+1,1.126,.085),petal(i,1.126,.085),gold);
        const edge=amber?[255,i%2?148:182,64]:i%3?[45,133,255]:[72,79,219];
        const side=amber?[255,215,111]:i%2?[96,237,255]:[122,169,255];
        const core=amber?[255,255,218]:[193,255,255];
        a.sink.add(a.p(...u),a.p(...v),a.p(...center),edge,side,core,emissive);
      }
      const tip=point(t,.711,.124);
      for(const s of both){
        const arm=point(t+s*.103,.558,.132),heel=point(t,.394,.124);
        f.tri(tip,arm,point(t,.566,.143),amber?light:'!6889fd');
        f.tri(arm,heel,point(t,.566,.143),amber?cream:frost);
        b.tri(arm,heel,point(t+s*.129,.588,.125),sun);
      }
      jewel(a,...point(t,.574,.144),.023,.036,!amber);
      const p=point(t+PI/12,.742,.111);
      crystal(a,...p,.034,.097,amber?frost:cream);
    }
    ringXY(b,0,0,.118,.281,.042,sun,36);
    ringXY(f,0,0,.121,.209,.027,ice,24);
    star(a,0,0,.123,.347,back?frost:light,6);
    pulse(a,0,0,.21,1.47,back?'#47e1ff':'#89efff');
  }
  rose(0,15.18,-47.528,2.94);
  // The belfry wall has a smaller prismatic rose, visible from the entire aisle.
  plinth(0,84,12.75,1.15,15.6,slate);
  // The sanctuary windows and their projecting frames stand proud
  // of the main wall. Keep both hero and camera in front of the glass.
  env.wall(0,-83.12,12.75,.88);
  g.box(0,7.38,-83.31,8.25,14.18,.33,ink);
  for(const s of both) {
    // Prismatic ribs frame the stained glass without closing the side aisles.
    for(let i=0;i<3;i++) {
      const x=s*(1.58+.84*i), y=13.86-i*.64;
      g.beam([x,10.33,-83.02],[x,y-.21,-83.02],.056,.069,gold,5,false);
      crystal(g,x,y,-83.02,.135,.53,cream);
    }
    const veil=mat(g.local(s*4.31,0,-83.112),'ice');
    turn(veil,.244,8,[[.052,1.59],[.557,1.487,slate],[.718,1.56,gold,'gold'],
      [1.143,1.168,ice,'ice'],[12.961,1.011,teal,'ice'],[13.368,1.411,ice,'ice'],
      [13.531,1.444,gold,'gold'],[14.851,.004,ice,'ice']]);
    for(const u of both){
      veil.quad([u*.093,.871,.232],[0,.871,.338],[0,13.355,.325],[u*.093,13.355,.223],u>0?frost:teal);
      blade(veil,[0,10.527,.342],[u*.249,12.978,.261],-.101*u,.059,ivory,ice);
    }
    lily(veil,0,.734,.371,.622,true);
    jewel(veil,0,10.489,.35,.166,.536,true);
    lancet(g,5.32*s,2.17,-82.988,1.09,9.33,light,true);
    lancet(g,2.82*s,1.12,-83.06,1.42,5.3,frost,true);
    banner(g,s*8.52,8.17,-83.22,5.15,1.96);
  }
  // Radiating frost veins behind the sanctuary window.
  for(const s of both){
    for(let i=0;i<7;i++){
      const x=(.275+.54*i)*s,y=12.44-i*.245;
      const v=14.387-.944*abs(sin(.95*i+.2));
      blade(mat(g,'ice'),[x,y-.501,-82.929],[x,v,-82.914],0,.16,teal,blue);
      jewel(g,x,v-.485,-82.73,.092,.331,true);
    }
    for(let i=0;i<4;i++){
      const x=s*(.429+.451*i);
      blade(mat(g,'ice'),[x,1.347,-82.947],[x,5.201+i*.129,-82.912],-.179*s,.16,teal,blue);
    }
  }
  rose(0,8.52,-83.01,3.59,true);
  // Heart of winter. The nearest point of the dais is north of the path.
  env.block(0,-81,1.8);
  g.tube(0,0,-81,1.85,1.68,.53,ink,12);
  g.tube(0,.53,-81,1.68,1.44,.14,gold,12);
  g.tube(0,.67,-81,1.44,1.44,.27,ice,12);
  g.tube(0,.94,-81,1.28,.64,.94,sea,8);
  g.tube(0,1.88,-81,.64,1.11,.32,gold,8);
  for(let i=0;i<8;i++) {
    const a=g.local(0,0,-81,tau*i/8);
    a.beam([0,1.02,.5],[0,2.54,1.03],.22,.03,ice,6);
  }
  // Double terminated reliquary crystal. The facets catch the skylight
  // in two different colours where they meet the narrow middle girdle.
  const gem=mat(g,'glass');
  const cut=(i,l)=>{
    const [r,h,twist]=[[.642,-.572,.40],[.872,-.079,0],[.828,.252,0],[.521,.827,.40]][l];
    const t=tau*(i+twist)/8;
    return gem.p(r*sin(t),3.86+h,-81+r*cos(t));
  };
  for(let j=0;j<8;j++){
    const blue=[30,81,237],bright=[124,255,255],lit=[229,255,247],aquamarine=[31,190,251],lilac=[121,144,254];
    const deep=j%2===0?blue:lilac;
    const brightTip=gem.p(0,5.132,-81),end=gem.p(0,2.513,-81);
    gem.sink.add(cut(j,0),cut(j+1,0),end,deep,bright,lit,emissive);
    for(let i=0;i<3;i++){
      const a=cut(j,i),b=cut(j+1,i),c=cut(j+1,i+1),d=cut(j,i+1);
      gem.sink.add(a,b,c,i===0?deep:aquamarine,i===2?aquamarine:bright,i===1?lit:deep,emissive);
      gem.sink.add(a,d,c,j%2?aquamarine:bright,i===0?bright:lit,i===0?lilac:bright,emissive);
    }
    gem.sink.add(cut(j,3),cut(j+1,3),brightTip,bright,deep,lit,emissive);
  }
  for(const s of both){
    const stem=mat(g.local(0,0,-81),'ice');
    blade(stem,[.683*s,.902,.872],[1.272*s,1.713,.673],-.098*s,.175,ice,slate);
    blade(stem,[.73*s,1.114,.693],[1.022*s,2.081,.592],-.144*s,.145,frost,teal);
    for(let i=0;i<3;i++) {
      const x=s*(.974+.11*i),y=3.369+.482*i;
      star(g,x,y,-80.636,i===1?.133:.061,frost,4);
    }
  }
  g.glow(0,3.88,-80.72,'#61faff',3.36);
  // The wishing crystal is suspended inside a gold astrolabe.
  const orb=g.local(0,3.86,-81);
  ringXY(orb,0,0,0,1.53,.047,sun,36);
  ringXY(orb,0,0,0,1.398,.023,frost,36);
  for(let i=0;i<12;i++) {
    const a=i*tau/12,x=1.52*sin(a),y=1.52*cos(a);
    star(orb,x,y,.04,i%3===0?.33:.145,cream,4);
    if(i%3===0)pulse(orb,x,y,.08,.81);
    const b=g.local(0,0,-81,a);
    b.tri([0,2.39,1.03],[-.185,2.12,1.142],[.185,2.12,1.142],sun);
    b.tri([0,1.98,1.121],[-.098,2.14,1.139],[.098,2.14,1.139],light);
  }
  // Concentric chandelier, a falling ribbon of crystal pendants.
  g.beam([0,15.97,-cd],[0,9.07,-cd],.127,.123,gold,6,false);
  for(const [r,y,n] of [[3.48,9.4,12],[1.94,7.98,8]]) {
    g.tube(0,y,-cd,r+.094,r+.094,.224,gold,n,0,false);
    g.tube(0,y+.224,-cd,r+.094,r-.076,.159,ice,n,0,false);
    for(let i=0;i<n;i++) {
      const x=cos(i*tau/n)*r,z=-cd+sin(i*tau/n)*r;
      if(i%2===0)g.beam([0,13.63,-cd],[x,y,z],.045,.045,sun,4,false);
      g.beam([x,y,z],[0,y,-cd],.036,.036,gold,4,false);
      lamp(g,x,y+.3,z,.265);
      crystal(g,x,y-.39,z,.235,i%2?.94:1.36);
      // A string of facets suspended between each pair of candles.
      let previous=[x,y,z];
      for(let k=1;k<=4;k++) {
        const arc=tau*(i+k/4)/n;
        const u=cos(arc)*r,v=-cd+sin(arc)*r,h=y-.59*sin(k*PI/4);
        const [px,py,pz]=previous;
        g.quad(previous,[u,h,v],[u,h+.032,v],[px,py+.032,pz],sun);
        previous=[u,h,v];
        if(k===4)break;
        crystal(g,u,h,v,k===2?.087:.063,k===2?.46:.176,k%2?frost:light);
        if(k===2&&i%2===0)pulse(g,u,h,v,.88);
      }
    }
  }
  g.tube(0,7.66,-cd,.33,.91,.51,ice,8);
  crystal(g,0,6.97,-cd,.56,1.88,light);
  g.glow(0,7,-cd,'#ffda74',2.9);
  // Gardens. The western garden glows blue and the eastern one rose.
  for(const s of both) {
    const gx=20.86*s,gz=-73.17, petals=s<0?frost:'!ffaac8';
    env.block(gx,gz,2.61);
    g.tube(gx,.04,gz,2.72,2.56,.65,slate,12);
    g.tube(gx,.69,gz,2.56,2.68,.17,ivory,12);
    g.disc(gx,.87,gz,2.43,2.43,teal,12);
    for(let i=0;i<7;i++){
      const a=g.local(gx,0,gz,tau*i/7);
      a.beam([0,.88,.3],[0,2.35,1.34],.46,.025,ice,5);
      crystal(a,0,1.49,1.84,.25,.97,petals);
    }
    crystal(g,gx,2.62,gz,.83,3.26,petals);
    g.glow(gx,2.93,gz,s<0?'#70ffff':'#ffaece',3.24);
    for(const [x,d,h] of [[13,58.65,5.62],[15.97,60.96,3.62],[26.11,58.4,4.52],
      [11.94,71.34,4.25],[13.72,74.04,3.94],[26.67,72.5,3.32]]) {
      const a=(firs||g).local(s*x,0,-d,0,h);
      env.block(s*x,-d,.73,true);
      a.disc(0,.025,0,.3,.3,'#7690b8',8);
      tree(a.local(0,.036,0,d,.13),'fir',Math.round(x*2309+d));
      const trim=a.mat('gold');
      trim.tube(0,.031,0,.133,.154,.086,'#87554e',10);
      trim.tube(0,.113,0,.161,.162,.013,gold,10);
      for(let j=0;j<16;j++){
        const yaw=2.38*j,H=.243+.036*j,len=.272*(1.12-H);
        const b=trim.local(len*cos(yaw),H,len*sin(yaw),yaw);
        b.ell(0,0,0,.014,.019,.014,j%3?cream:petals,5,3);
        if(j%4===0)b.glow(0,0,0,j%3?cream:petals,.13);
      }
    }
    // A pair of benches facing each other across the path.
    for(const d of [62.34,69.4]){
      const xx=15.1*s;
      const a=g.local(xx,0,-d,d<65?0:PI);
      env.wall(xx,-d,3.08,.88);
      a.disc(0,.095,0,2.02,.9,'#a0b1da',10);
      a.box(0,.55,0,3.14,.19,.81,'#b34b59');
      a.box(0,.98,-.4,3.14,.72,.13,'#d37167');
      a.box(0,1.37,-.4,3.21,.1,.16,snow);
      for(const k of both){
        a.box(1.38*k,.54,0,.18,.96,.72,ink);
        a.box(1.38*k,1.06,0,.21,.105,.77,sun);
      }
    }
    for(const d of [63.11,69.06]) {
      const x=s*28.89;
      pier(x,d,.67,3.5);
      lamp(g,x,3.62,-d,.37);
    }
  }
};
