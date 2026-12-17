// The Moonwell.  Local plans use positive distance north of the lake (d = -z).
// All openings at street level are physical, including the side cloisters.
window.buildCitadel = function buildCitadel(g, env) {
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
    a.tube(x,y,z,r,r,1.55*r,cream,facets,0,false);
    a.tube(x,y+1.55*r,z,1.19*r,.098*r,r*1.35,blue,facets);
    a.tube(x,y+1.48*r,z,1.19*r,1.17*r,.12*r,gold,facets,0,false);
    if(r>.3)for(let k=0;k<5;k++) {
      const X=x+r*cos(k*tau/5),Z=z+r*sin(k*tau/5);
      a.tube(X,y,Z,.057*r,.057*r,1.51*r,gold,4,0,false);
    }
    a.glow(x,y+r*.74,z,'#ffb548',r*5.5);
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
  // Rounded stained lancets. The shoulders turn gently at the impost and
  // tighten into a point. The gilding follows that same curve all the way.
  function lancet(a,x,y,z,w,h,c=light,rich=false) {
    const cold=c===frost, line=cold?'#144786':'#8b3a22';
    // Each window is a different room. The light behind the leadwork ranges
    // from dim blue glass to the glow of candles and a roaring hearth.
    const tone=.5+.5*sin(a.x*63.92+a.z*41.14+y*.79+a.yaw*11.15+x*7.67);
    const dim=tone<.12&&!rich;
    const edge=dim?[34,55,121]:cold?[41,156+44*tone,238]:[255,119+91*tone,28+52*tone];
    const core=dim?[74,156,209]:cold?[182,250,255]:[255,213+42*tone,130+109*tone];
    const glass=mat(a,'glass'),rim=mat(a,'gold'),deep=mat(a,'stone');
    const shoulder=h-min(.48*h,.97*w), detail=rich?6:3;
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
      glass.sink.add(glass.p(...p),glass.p(...q),lead,edge,edge,core,dim?glass.kind:emissive);
      if(rich)deep.quad(point(j,1.44,.025),point(k,1.44,.025),point(k,1.31,0),point(j,1.31,0),ivory);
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
    for(let i=0;i<n;i++){
      for(let j=0;j<levels.length-1;j++) {
        const a=ring(i,j),b=ring(i+1,j),c=ring(i+1,j+1),d=ring(i,j+1);
        const glass=tint[min(5,Math.floor((j+(i%3===1?2:0))*.46))];
        if(j===0)bands.quad(a,b,c,d,gold);
        else if(j===1)rim.quad(a,b,c,d,snow);
        else cap.quad(a,b,c,d,glass);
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
      [1.24,.973,shade],[band-.42,.973,pearl],[band-.28,1.016,blue],[band-.12,1.021,gold,'gold'],
      [band+.21,.988,snow,'snow'],[band+.63,rb,blue],[eave-1.81,rb,ivory],[eave-1.14,rb+.035,pearl],
      [eave-.601,1.067,shade],[eave-.36,1.098,ink],[eave-.226,1.111,gold,'gold'],
      [eave-.115,1.098,teal,'ice'],[eave,1.12,ivory]],shift);
    const upperH=eave-band-2.29,lowerH=band-1.96;
    for(let i=0;i<bays;i++){
      const bay=a.local(0,0,0,tau*i/bays);
      const rib=mat(a.local(0,0,0,tau*(i+.5)/bays),'ice');
      const w=2*r*sin(PI/bays)*.475;
      const face=rb*r+.025;
      lancet(bay,0,band+.81,face,w,upperH,(i+Math.floor(d))%3===0?frost:light,royal||d<58&&cos(bay.yaw)>.38);
      if(!royal||i>=3&&i<=9)lancet(bay,0,1.44,r*.973+.025,w*1.19,lowerH,i%3?light:frost,d<58&&cos(bay.yaw)>.38);
      // Faceted ice fillets and vertical gilded arrises between windows.
      const spline=[[.18,1.02,.21],[1.7,.99,.153],[band-.38,.987,.14],[band+.28,1.03,.172],
        [band+1.1,rb+.023,.126],[eave-1.56,rb+.027,.12],[eave,1.139,.24]];
      for(let k=1;k<spline.length;k++){
        const [y,z,t]=spline[k-1],[Y,Z,T]=spline[k];
        for(const s of both)rib.quad([s*t,y,z*r-.12],[0,y,z*r+.16],[0,Y,Z*r+.16],[s*T,Y,Z*r-.12],s>0?ice:ivory);
        rib.quad([-.032,y,z*r+.17],[.032,y,z*r+.17],[.032,Y,Z*r+.17],[-.032,Y,Z*r+.17],gold);
      }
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
      [h-1.215,.737,ivory],[h-1.08,.85,teal,'ice'],[h-.908,.79,pearl],[h-.58,1.13,ivory],
      [h-.437,1.322,ice,'ice'],[h-.318,1.33,gold,'gold'],[h-.118,1.49,shade],[h,1.50,ivory]]);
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
    banner(g,s*11.86,8.96,-50.96,6.28,1.71);
    // The side gates lead to the blossom gardens.
    arch(g.local(s*23.28,0,-53,0),9.33,1.71,4.11,7.65,8.37);
    swag(g.local(s*23.28,8.79,-51.89),7.4,.94,14);
    for(const x of [20,26.56]) pier(s*x,53,.65,4.4);
    const side=mat(g,'ice');
    buttress(side.local(s*18.1,0,-52.995,s<0?PI:0),10.53,11.22,9.03,-1.39,.471);
    buttress(side.local(s*8.29,0,-52.61,s<0?PI:0),8.12,14.23,10.03,-.97,.62);
    buttress(side.local(s*15.99,0,-81.19,s<0?PI+.81:-.81),12.14,19.46,13.02,-1.23,.73);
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
            const r=.76-.0048*k;
            return [r*cos(k*tau/12),1.078+.19*k+h,r*sin(k*tau/12)];
          };
          a.quad(p(j,0),p(j+1,0),p(j+1,.35),p(j,.35),ruby);
          a.quad(p(j,.35),p(j+1,.35),p(j+1,.405),p(j,.405),sun);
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
    lancet(g,6.954*s,2.01,-47.84,1.41,6.92,light,true);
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
        lime.quad([0,p[1],z],[0,q[1],z],curve(j+1,0,z),curve(j,0,z),ivory);
        glass.quad([0,v,z+.079],[0,y,z+.079],[x,y,z+.079],[u,v,z+.079],j<7?blue:sea);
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
        a.tri(u,v,center,amber?(i%2?cream:light):i%3===0?'!b8ffff':i%2?'!3dcdff':'!608eff');
      }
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
  g.box(0,7.38,-83.31,8.25,14.18,.33,ink);
  for(const s of both) {
    // Prismatic ribs frame the stained glass without closing the side aisles.
    for(let i=0;i<3;i++) {
      const x=s*(1.58+.84*i), y=13.86-i*.64;
      g.beam([x,10.33,-83.02],[x,y-.21,-83.02],.056,.069,gold,5,false);
      crystal(g,x,y,-83.02,.135,.53,cream);
    }
    g.box(s*4.31,7.45,-83.12,.32,14.9,.54,sun);
    lancet(g,5.36*s,2.17,-83.31,1.23,9.33,light);
    lancet(g,2.82*s,1.12,-83.06,1.42,5.3,frost);
    banner(g,s*8.52,8.17,-83.22,5.15,1.96);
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
  crystal(g,0,3.86,-81,.87,2.47,frost);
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
      const a=g.local(s*x,0,-d,0,h);
      env.block(s*x,-d,.73);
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
