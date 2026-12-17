// The Moonwell.  Local plans use positive distance north of the lake (d = -z).
// All openings at street level are physical, including the side cloisters.
window.buildCitadel = function buildCitadel(g, env) {
  'use strict';
  const { PI, cos, sin, max, min, abs } = Math;
  const tau = PI * 2, both = [-1,1];
  const snow='#fffdf4', ivory='#f2f7ff', pearl='#d9e8ff', shade='#b2c7ed', ice='#88dffc',
    slate='#6087c8', ink='#273b87', blue='#4264ad', sea='#2386b8', teal='#41c3d3',
    gold='#ffb74e', sun='#ffe499', ruby='#d42662', velvet='#7d255f', coral='#ff6380',
    light='!ffcb61', cream='!fff2a1', frost='!8cfaff', shine='!fffbd9';
  function tile(x,d,w,l,y,c) {
    g.quad([x-w/2,y,-d+l/2],[x+w/2,y,-d+l/2],[x+w/2,y,-d-l/2],[x-w/2,y,-d-l/2],c);
  }
  function plinth(x,d,w,l,h,c) {
    g.box(x,h/2,-d,w,h,l,c);
    env.wall(x,-d,w,l);
  }
  function lamp(a,x,y,z,r) {
    a.tube(x,y-r*.8,z,r*.36,r,r*.8,gold,6,0,false);
    a.tube(x,y,z,r,r,1.55*r,cream,6,0,false);
    a.tube(x,y+1.55*r,z,1.19*r,0,r*1.35,blue,6);
    a.glow(x,y+r*.74,z,'#ffb548',r*5.5);
  }
  function crystal(a,x,y,z,r,h,c=frost) {
    a.tube(x,y-h*.55,z,0,r,h*.55,c,5,0,false);
    a.tube(x,y,z,r,0,h*.45,shine,5,0,false);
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
  // A glass lancet has an inset, bright rim and two facets of honeyed light.
  function lancet(a,x,y,z,w,h,c=light) {
    const arch = (u,b,face,width,height,col) => {
      const e=b+height-width*.84;
      a.quad([u-width,b,face],[u+width,b,face],[u+width,e,face],[u-width,e,face],col);
      a.tri([u-width,e,face],[u+width,e,face],[u,b+height,face],col);
    };
    arch(x,y-.12*w,z,w*.67,h+.27*w,blue);
    arch(x,y,z+.048,w*.5,h,c);
    arch(x,y,z+.087,w*.26,h*.89,c===frost?shine:cream);
  }
  function pennant(x,y,d,len,s) {
    const k=len/3.6;
    const point=(u,v,w)=>[x+s*u*k,y+v*k,-d+w*k];
    g.tube(x,y-1.6*k,-d,.078,.048,1.96*k,gold,5,0,false);
    g.quad(point(0,-1.18,0),point(1.55,-1.45,.42),point(1.55,-.08,.42),point(0,0,0),ruby);
    g.quad(point(1.55,-1.45,.42),point(2.42,-1.03,-.18),point(2.42,.21,-.18),point(1.55,-.08,.42),coral);
    g.tri(point(2.42,.21,-.18),point(3.6,-.12,-.06),point(2.42,-.65,-.18),ruby);
    g.tri(point(2.42,-.54,-.18),point(3.32,-1.2,-.04),point(2.42,-1.03,-.18),ruby);
    crystal(g,x,y+.39*k,-d,.14*k,.63*k,light);
  }
  // Polygonal towers taper in three stages. Staggering the roof line leaves
  // space between the spires from the southern approach.
  function tower(x,d,r,eave,tip,flag=0,main=false) {
    const n=main?12:8, yaw=PI/n, wallFace=cos(yaw);
    const ring=(y,R,S,h,c)=>g.tube(x,y,-d,r*R,r*S,h,c,n,yaw,false);
    const wallY=eave*.49;
    env.block(x,-d,r*.98);
    g.disc(x,.105,-d,r*1.23,r*1.23,'#8598c9',n,yaw);
    ring(.01,1.09,1.06,.84,blue);
    ring(.85,1.06,1,.39,ice);
    ring(1.24,1,1,wallY-1.24,pearl);
    ring(wallY,1,1.047,.21,slate);
    ring(wallY+.21,1.047,1,.17,sun);
    ring(wallY+.38,1,1,eave-wallY-1.61,ivory);
    ring(eave-1.23,1,1.095,.71,shade);
    ring(eave-.52,1.095,1.095,.29,ink);
    ring(eave-.23,1.095,1.22,.23,gold);
    for(let i=0;i<n;i++) {
      const y0=i*tau/n;
      const a=g.local(x,0,-d,y0);
      const face=r*wallFace+.044;
      const windowW=2*r*sin(yaw)*.53;
      const high=min(eave-wallY-2.2,main?5.1:3.7);
      lancet(a,0,eave-1.72-high,face,windowW,high,i%4===2?frost:light);
      if(eave>17.9)lancet(a,0,wallY+.82,face,windowW*.74,min(eave-2.86-high-wallY-1.1,3.91),i%2?light:frost);
      if(eave>12.2||i%2===0)lancet(a,0,2.03,face,windowW*.85,min(3.9,wallY-2.6),i%3?light:frost);
      if(main||r>3.2) {
        const xx=r*sin(yaw);
        a.tri([-xx,wallY+.4,face],[-xx*.66,wallY+.4,face],[-xx,eave-1.16,face],shade);
        a.tri([xx*.66,wallY+.4,face],[xx,wallY+.4,face],[xx,eave-1.16,face],shade);
        a.tri([-xx*.5,eave-.12,face*1.19],[xx*.5,eave-.12,face*1.19],[0,eave-.98,face*1.095],sun);
      }
    }
    const h=tip-eave;
    ring(eave,1.22,.88,h*.16,ink);
    ring(eave+h*.16,.88,.69,h*.2,sea);
    ring(eave+h*.36,.69,.54,h*.19,teal);
    ring(eave+h*.55,.54,.51,h*.028,sun);
    ring(eave+h*.578,.51,.165,h*.264,ice);
    ring(eave+h*.842,.165,0,h*.158,gold);
    for(let i=0;i<n;i++) {
      const a=g.local(x,eave,-d,tau*i/n);
      const b=r*sin(yaw),f=r*wallFace;
      // Snow scallops and slim gilded ridges sit on the curved-in roof.
      a.tri([-b*1.2,.01,1.22*f+.04],[b*1.2,.01,1.22*f+.04],[0,h*.145,.94*f+.04],snow);
      a.tri([-b*.5,h*.605,.48*f+.04],[b*.5,h*.605,.48*f+.04],[0,h*.373,.68*f+.04],ivory);
      if(main||i%2===0) {
        a.tri([-.075,h*.175,.875*f+.04],[.075,h*.175,.875*f+.04],[0,h*.34,.71*f+.04],sun);
      }
    }
    if(main) {
      star(g,x,tip+.49,-d,1.76,light);
      star(g.local(x,0,-d,PI/2),0,tip+.49,0,1.28,cream);
      g.glow(x,tip+.55,-d,'#ffdc83',4.6);
    } else if(flag)pennant(x,tip+.84,d,3.35,flag);
    else crystal(g,x,tip+.12,-d,.18,.81);
  }
  function needle(x,d,r,y,h) {
    g.tube(x,y,-d,r,r*.76,h*.5,ivory,6,0,false);
    g.tube(x,y+h*.5,-d,r*.76,r*1.11,h*.04,gold,6,0,false);
    g.tube(x,y+h*.54,-d,r*1.11,r*.21,h*.39,sea,6,0,false);
    g.tube(x,y+h*.93,-d,r*.21,0,h*.07,sun,6,0,false);
  }
  function pier(x,d,r,h) {
    env.block(x,-d,r*1.29);
    g.disc(x,.111,-d,r*1.71,r*1.71,slate,8);
    const part=(base,rb,rt,l,c)=>g.tube(x,base,-d,r*rb,r*rt,l,c,8,PI/8,false);
    part(.04,1.28,1.28,.55,ink);
    part(.59,1.28,.88,.36,slate);
    part(.95,.88,.88,.15,gold);
    part(1.1,.88,.74,h-2.56,ivory);
    part(h-1.46,.74,.86,.22,teal);
    part(h-1.24,.86,1.29,.64,shade);
    part(h-.6,1.29,1.31,.22,gold);
    part(h-.38,1.31,1.52,.38,ivory);
  }
  // Both the soffit and archivolts of each arcade are visible when passing
  // underneath. The two ends rest on the neighbouring pillars.
  function arch(a,w,depth,spring,peak,top,trim=gold) {
    const r=w/2, l=depth/2;
    const curve=[[-1,0],[-.87,.35],[-.61,.67],[0,1],[.61,.67],[.87,.35],[1,0]]
      .map(([k,t])=>[k*r,spring+t*(peak-spring)]);
    for(let j=1;j<curve.length;j++) {
      const [x,y]=curve[j-1],[u,v]=curve[j];
      a.quad([x,y,-l],[u,v,-l],[u,v,l],[x,y,l],blue);
      for(const s of both) {
        const z=s*l, edge=s*(l+.04);
        a.quad([x,y,z],[u,v,z],[u,top,z],[x,top,z],pearl);
        a.quad([x,y,edge],[u,v,edge],[u,v+.23,edge],[x,y+.23,edge],trim);
      }
    }
    a.box(0,top+.075,0,w,.15,depth+.2,ivory);
  }
  function banner(a,x,y,z,h,w) {
    const hook=(offset)=>[x+offset,y,z];
    a.beam(hook(-w*.62),hook(w*.62),.087,.087,gold,5);
    a.quad([x-w/2,y-h*.8,z],[x+w/2,y-h*.8,z],[x+w/2,y,z],[x-w/2,y,z],ruby);
    a.tri([x-w/2,y-h*.8,z],[x+w/2,y-h*.8,z],[x,y-h,z],ruby);
    a.quad([x-w/2,y-h*.75,z+.03],[x+w/2,y-h*.75,z+.03],[x+w/2,y-h*.75+.12,z+.03],[x-w/2,y-h*.75+.12,z+.03],sun);
    star(a,x,y-h*.41,z+.05,w*.39,light);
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
  tower(0,90.95,6.5,27.7,40.73,0,true);
  // The north trail looks onto a gallery, rather than a blank rear wall.
  const north=g.local(0,0,-90.95,PI);
  for(let i=-1;i<=1;i++){
    const a=north.local(0,0,0,i*PI/6);
    lancet(a,0,7.81,6.37,1.41,4.89,i===0?frost:light);
    star(a,0,7.03,6.49,.44,light);
  }
  for(const s of both) {
    tower(s*7.75,84.7,2.62,21.62,31.8);
    tower(s*15.9,80.3,3.86,20.1,32.4,s);
    tower(s*24.3,90,4.18,13.6,24.4);
    tower(s*28.76,76.1,3.28,12.4,21.95);
    tower(s*8.02,52.45,2.93,16.17,25.17);
    tower(s*16.45,52.33,3.80,12.47,21.93,s);
    tower(s*28.85,54.94,3.34,10.36,18.76);
    // Angled pinnacles on the shoulders of the keep and its wings.
    needle(s*4.75,85.9,.93,20,14.2);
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
    for(const x of [20,26.56]) pier(s*x,53,.65,4.4);
    for(let n=0;n<7;n++)g.box(s*(19.24+1.32*n),8.85,-53,.76,.78,1.71,ivory);
    plinth(s*28.91,60.13,.99,5.33,2.08,shade);
    plinth(s*28.91,71.66,.99,5.56,2.08,shade);
    for(const d of [60.13,71.66]){
      g.box(s*28.91,2.12,-d,1.16,.27,5.68,snow);
      for(let i=-1;i<=1;i++)g.box(s*28.91,2.58,-d+1.77*i,1.05,.68,1.06,ivory);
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
    // Vertical facets make a sloped lapis-and-snow roof, with a ribbed soffit.
    for(const [u,v,h,H,c] of [[8.53,7.14,11.24,11.86,snow],[7.14,4.92,11.86,13.32,sea],
      [4.92,0,13.32,16.21,blue]]) {
      g.quad([u*s,h,-50],[v*s,H,-50],[v*s,H,-85],[u*s,h,-85],c);
      g.quad([u*s,h-.16,-50],[v*s,H-.16,-50],[v*s,H-.16,-85],[u*s,h-.16,-85],ink);
    }
    g.box(s*7.16,11.19,-67.35,2.72,.33,34.8,gold);
    for(let i=0;i<6;i++) {
      const d=51.59+i*6.3;
      const a=[7.42*s,11.22,-d],b=[0,15.8,-d];
      g.beam(a,b,.17,.11,sun,5,false);
      g.beam([7.45*s,11.85,-d],[0,16.26,-d],.13,.11,snow,5,false);
      if(i>0&&i<5)needle(7.17*s,d,.55,11.26,i%2?5.09:6.38);
    }
    // Tall gold and crystal entrance portal.
    pier(s*5.45,48.84,.77,7.4);
    plinth(s*6.88,48.85,3.61,1.99,11.69,pearl);
    g.box(s*6.94,.46,-48.85,3.87,.91,2.13,slate);
    g.box(s*6.94,.98,-48.85,3.93,.175,2.23,ice);
    g.box(s*5.38,8.6,-47.74,.51,5.3,.57,ivory);
    needle(s*5.36,48,.64,10.93,4.26);
    star(g,s*7.05,9.56,-47.79,.71,light);
    lancet(g,s*7.05,2.52,-47.79,1.44,5.77,frost);
    g.beam([s*5.45,2.39,-48.63],[s*5.16,2.89,-47.77],.087,.16,gold,6);
    lamp(g,s*5.16,3.21,-47.77,.48);
  }
  arch(g.local(0,0,-48.88,0),10.65,2.13,7.13,11.15,11.81);
  g.box(0,11.76,-49.1,17.3,.42,2.54,ice);
  for(const face of [-47.9,-50.41]) {
    g.tri([-8.51,11.82,face],[8.51,11.82,face],[0,18.24,face],ivory);
    g.tri([-6.12,12.02,face+.07],[6.12,12.02,face+.07],[0,17.24,face+.07],slate);
  }
  for(const s of both){
    g.quad([s*8.86,11.66,-47.54],[0,18.54,-47.54],[0,18.54,-51.03],[s*8.86,11.66,-51.03],sea);
    g.beam([s*8.86,11.66,-47.54],[0,18.54,-47.54],.29,.29,snow,6);
    g.beam([s*8.73,11.34,-47.48],[0,18.2,-47.48],.135,.135,gold,6);
  }
  g.box(0,16.18,-67.61,.39,.4,34.62,snow);
  function rose(x,y,z,r,back=false) {
    const a=g.local(x,y,z,0,r);
    const p=(i,R,z)=>[R*cos(tau*i/16),R*sin(tau*i/16),z];
    for(let i=0;i<16;i++) {
      a.quad(p(i,.85,.02),p(i,1,0),p(i+1,1,0),p(i+1,.85,.02),i%2?gold:sun);
      a.tri([0,0,.045],p(i,.86,.04),p(i+1,.86,.04),i%2?ink:sea);
    }
    star(a,0,0,.08,.87,back?frost:light);
    g.glow(x,y,z+r*.18,'#ffdc7d',r*1.22);
  }
  rose(0,13.93,-47.71,2.38);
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
      a.tube(0,0,0,.047,.033,.25,'#6b4973',6);
      for(let i=0;i<3;i++){
        const r=.26-.049*i;
        a.tube(0,.19+i*.206,0,r,0,.4,i===0?'#246286':'#249caf',7);
        a.tube(0,.256+i*.206,0,r*.93,0,.375,snow,7);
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
