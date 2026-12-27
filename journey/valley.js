// One heightfield shared by the camera, feet, wildlife and chart.
window.buildValley=function() {
  'use strict';
  const {abs,max,min,hypot,sin,cos,exp,floor,PI,round}=Math;
  const clamp=(n,a=0,b=1)=>max(a,min(b,n)),soft=n=>clamp(n)**2*(3-2*clamp(n));
  const g=artist(true),small=artist(true),trees=[],houses=[],steps=[],walls=[];
  let state=1563;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const pick=a=>a[floor(random()*a.length)];
  const snow=(x,z)=>clamp(.94+.1*sin(x*.097+z*.07)-.51*soft(1-hypot(x-74,z+2)/52));
  const lakeD=(x,z)=>1-((x-2)/56)**2-((z+18+sin(x*.12)*2)/16)**2;
  const lake=(x,z)=>lakeD(x,z)>.09;
  const sites=[[-83,26],[74,-2],[62,75],[-78,-69],[84,-92]];
  function surface(x,z){
    const ax=abs(x),l=lakeD(x,z);
    if(l>-.27)return -.99*soft((l+.05)/.29);
    const clearance=min(hypot(max(0,ax-46),max(0,22-z,z-83)),hypot(max(0,ax-36),max(0,z+44,-103-z)),
      hypot(max(0,ax-12),max(0,-52-z,z-58)),...sites.map(([X,Z])=>hypot(x-X,z-Z)-12));
    const hills=2.45+1.1*sin(x*.14+z*.065)+1.2*sin(z*.173)+1.3*cos(x*.225-z*.058);
    const ridge=max(0,ax-103,-z-108,z-98);
    return soft(clearance/19)*(max(0,hills)*.69+ridge*ridge*.0042);
  }
  const W=145,L=147,S=2,A=144,B=152,grid=new Float32Array(W*L);
  for(let j=0;j<L;j++)for(let i=0;i<W;i++)grid[i+j*W]=surface(i*S-A,j*S-B);
  function terrain(x,z) {
    const a=clamp((x+A)/S,0,W-1.001),b=clamp((z+B)/S,0,L-1.001),i=floor(a),j=floor(b),k=i+j*W;
    const u=a-i,v=b-j;
    return u>=v?grid[k]*(1-u)+grid[k+1]*(u-v)+grid[k+1+W]*v:grid[k]*(1-v)+grid[k+W]*(v-u)+grid[k+1+W]*u;
  }
  let shoreline;
  function height(x,z){
    let h=terrain(x,z);
    if(h<-.39)h=-.39;
    if(shoreline&&abs(x-34)<14&&abs(z+6)<10)h=max(h,shoreline(x,z));
    if(h<=0&&abs(x)<3.84&&z>-39&&z<3)h=.082;
    for(const s of steps)if(abs(x-s.x)<=s.w&&abs(z-s.z)<=s.d)h=max(h,s.y);
    return h;
  }
  // An irregular network of paths, large enough to choose a different route back.
  const path=(z)=>z>5&&z<44?1.22*sin((z-37)*.19)*soft((44-z)/9)*soft((z-5)/10):0;
  const legs=[
    [[0,38],[-18,34],[-38,32],[-55,23],[-78,29],[-89,25],[-99,1],[-88,-27],[-77,-48],[-78,-69]],
    [[0,46],[18,42],[36,40],[59,27],[71,9],[74,-2],[81,-24],[74,-55],[84,-92]],
    [[0,60],[14,60]],[[0,60],[-14,60]],[[0,70],[0,92],[31,94],[62,75],[59,27]],
    [[0,-43],[-26,-42],[-54,-50],[-77,-48]],[[0,-43],[33,-42],[55,-49],[74,-55]],
    [[0,5],[29,6],[50,11],[71,9]],[[0,5],[-29,4],[-52,12],[-55,23]]
  ],lines=[];
  for(const arr of legs)for(let i=1;i<arr.length;i++) {
    const [x,z]=arr[i-1],dx=arr[i][0]-x,dz=arr[i][1]-z;
    lines.push([x,z,dx,dz,dx*dx+dz*dz]);
  }
  function road(x,z) {
    if(z>=-48&&z<=78&&abs(x-path(z))<(z>20?2.55:2.25)||x*x+(z-60)**2<90)return true;
    for(let j=0;j<lines.length;j++) {
      const [a,b,u,v,l]=lines[j],k=clamp(((x-a)*u+(z-b)*v)/l);
      if((x-a-k*u)**2+(z-b-k*v)**2<2.4)return true;
    }
    return false;
  }
  function block(x,z,r,fir=false){walls.push({x,z,r,fir,h:height(x,z)+8});}
  function wall(x,z,w,d){walls.push({x,z,w:w/2,d:d/2,h:height(x,z)+14});if(w>3&&d>3)houses.push({x,z,w,d});}
  function step(x,z,w,d,y){steps.push({x,z,w:w/2,d:d/2,y});}
  function blocked(x,z,r=.32,y=0,orbit=false){
    if(abs(x)>130-r||z>124-r||z< -136+r)return true;
    for(let j=walls.length-1;j>=0;j--){
      const w=walls[j],a=abs(w.x-x);
      if(a>40||y>w.h+.02||(orbit&&w.fir))continue;
      if(w.r){
        const range=w.r+r+(orbit&&y>w.cap?.43:0);
        if(a<range&&a*a+(z-w.z)**2<range*range)return true;
      }else if(a<r+w.w&&abs(z-w.z)<r+w.d)return true;
    }
    return false;
  }
  const env={height,terrain,snow,lake,road,block,wall,step,blocked,trees,houses,walls};
  const lanterns=[];
  function lamp(x,z,h=3.1){
    const y=height(x,z),b=g.local(x,y,z);
    lanterns.push([x,z]);
    const metal=b.mat('gold'),snow=b.mat('snow'),fine=small.local(x,y+h,z).mat('gold');
    const iron='#282741',blue='#424760',bronze='#af6333',gold='#ffbf56',rim='#ffdf90';
    // Turn the foot, stem and flared crown from continuous profiles. The
    // outside lip of each molding meets the next without hidden end caps.
    function turn(mesh,offset,rings,n=6){
      for(let i=1;i<rings.length;i++){
        const [y0,r0]=rings[i-1],[y1,r1,c]=rings[i];
        mesh.tube(0,offset+y0,0,r0,r1,y1-y0,c,n,0,false);
      }
    }
    turn(metal,0,[
      [0,.294],[.1,.29,iron],[.14,.266,gold],[.18,.223,blue],[.37,.178,iron],
      [.435,.221,bronze],[.478,.22,gold],[.55,.133,blue],[.68,.1,iron],
      [.72,.126,gold],[.753,.098,bronze],[h-.76,.069,iron],[h-.68,.132,blue],
      [h-.64,.13,gold],[h-.54,.089,bronze],[h-.38,.118,iron]
    ]);
    turn(snow,0,[[.474,.217],[.504,.226,'#bdd7f7'],[.571,.132,'#f2fbff']]);
    turn(metal,h,[
      [-.38,.118],[-.306,.164,gold],[-.225,.276,iron],[-.167,.315,blue],
      [-.135,.315,gold],[-.105,.212,bronze]
    ],12);
    // Amber rims frame a white-hot centre. Interpolating across bowed
    // panes leaves a single continuous glow even at arm's length.
    const panes=[[-.11,.211,[255,139,30]],[.032,.293,[255,205,78]],
      [.276,.346,[255,248,174]],[.473,.314,[255,166,41]]];
    const glass=b.mat('glow');
    let last;
    for(const [dy,r,c] of panes){
      const ring=Array.from({length:12},(_,j)=>glass.p(r*cos(j*PI/6),h+dy,r*sin(j*PI/6)));
      if(last)for(let j=0;j<12;j++){
        const k=(j+1)%12,[low,v]=last;
        glass.sink.add(low[j],ring[j],ring[k],v,c,c,glass.kind);
        glass.sink.add(low[j],ring[k],low[k],v,c,v,glass.kind);
      }
      last=[ring,c];
    }
    for(let j=0;j<6;j++){
      const side=metal.local(0,h,0,j*PI/3);
      for(let i=1;i<panes.length;i++){
        const [a,u]=panes[i-1],[b,v]=panes[i];
        side.beam([u,a,0],[v,b,0],i===1?.042:.021,i===3?.045:.021,iron,3,false);
      }
      const filigree=fine.local(0,0,0,j*PI/3);
      for(const s of [-1,1]){
        filigree.tri([.326,.306,0],[.337,.478,0],[.285,.478,s*.155],bronze);
        filigree.tri([.304,.065,0],[.266,-.1,0],[.212,-.1,s*.102],gold);
      }
    }
    turn(metal,h,[[.47,.302],[.496,.41,iron],[.533,.448,gold],[.573,.449,iron],[.624,.311,blue]],12);
    turn(snow,h,[[.562,.44],[.602,.459,'#b9d5f7'],[.655,.415,'#effaff'],
      [.722,.234,'#fcffff'],[.786,.145,'#edf8ff'],[.886,.082,'#e1f4ff']],12);
    turn(metal,h,[[.874,.081],[.907,.09,bronze],[.942,.052,rim],[.995,.076,gold],[1.123,0,rim]]);
    // Small curls and hanging crystal drops only draw in nearby chunks.
    const curl=[[.086,-.658],[.184,-.612],[.308,-.46],[.408,-.387],
      [.496,-.396],[.545,-.466],[.518,-.538],[.453,-.55],[.429,-.505],[.454,-.48]];
    for(const s of [-1,1]){
      for(let i=1;i<curl.length;i++){
        const [a,u]=curl[i-1],[b,v]=curl[i];
        fine.beam([s*a,u,0],[s*b,v,0],.042-i*.002,.04-i*.002,i<4?bronze:gold,3,false);
      }
      fine.beam([s*.49,-.54,0],[s*.49,-.634,0],.012,.009,gold,3,false);
      fine.tube(s*.49,-.794,0,0,.057,.159,'#f14145',5,0,false);
      fine.tube(s*.49,-.635,0,.057,0,.048,rim,5,0,false);
    }
    b.glow(0,h+.22,0,'#ff8d26',2.15);
    b.glow(0,h+.22,0,'#ffe476',.98);
    b.sink.lights.at(-1).twinkle=true;
    block(x,z,.18);Object.assign(walls.at(-1),{h:y+h+1.16,cap:y+h-.85});
    if(z>2&&z<60){
      holidayBow(b.mat('fabric'),0,h-.4,.176,1.22);

    }
  }
  g.box(0,-.135,-18,7.7,.42,42,'#9cb6d3');
  for(let i=0;i<21;i++){
    const z=2-i*2;
    g.box(0,.075,z,6.6,.014,1.982,i%2?'#bfcde1':'#b0c6df');
    g.box(0,.084,z,.56,.012,.56,i%3?'#e4eef2':'#ffdf93',.785);
    for(const s of [-1,1]){
      g.box(3.38*s,.1,z,.18,.18,2,'#ffe89e');
      if(i%3!==0)continue;
      const x=3.55*s;
      g.tube(x,0,z,.44,.32,1.15,'#7690b4',8);
      g.tube(x,1.13,z,.38,.31,.19,'#f8d293');
      if(i%6===0)lamp(x,z,2.57);else g.ell(x,1.48,z,.24,.29,.24,'!a6f5ff');
      if(i<18) {
        g.box(x,.83,z-3,.19,.24,6,'#5780a7');
        g.box(x,1,z-3,.22,.14,6,'#f9efd9');
        for(let k=1;k<6;k++)g.tube(x,.08,z-k,.093,.078,.75,'#87a8ca',5);
        wall(x,z-3,.28,6);walls.at(-1).h=1.31;
      }
    }
  }
  // A pierced metal railing and inlaid travertine keep the long bridge
  // readable both from the surface of the lake and high on the stair.
  const rim=small.mat('gold'),ice=g.mat('ice'),baluster=g.mat('stone');
  for(const side of [-1,1]){
    const x=side*3.55;
    ice.box(side*3.84,-.187,-18,.086,.39,42,'#5185a9');
    rim.box(side*3.82,-.014,-18,.151,.057,41.98,'#e9c48b');
    for(let j=0;j<7;j++){
      const z=2-6*j;
      for(const [y,a,b,h,tone] of [[-.46,.556,.48,.41,'#4d6798'],[-.052,.502,.468,.134,'#ad7a45'],[.08,.467,.421,.131,'#a5d4ef'],[.211,.423,.348,.096,'#e5bc7c'],[.903,.346,.397,.068,'#e4c58d'],[.967,.419,.437,.102,'#a7c8dd'],[1.22,.39,.436,.077,'#fcdf99']])
        baluster.tube(x,y,z,a,b,h,tone,12,PI/12,false);
      for(const outward of [-1,1]){
        const crest=rim.local(x+outward*.395,.632,z,outward*PI*.5);
        crest.quad([0,.264,0],[.173,0,0],[0,-.26,0],[-.173,0,0],'#ecc879');
        crest.quad([0,.192,-.016],[.102,0,-.016],[0,-.19,-.016],[-.102,0,-.016],'#427291');
        crest.quad([0,.145,-.026],[.043,0,-.026],[0,-.142,-.026],[-.043,0,-.026],'!a4f9ff');
      }
      if(j===6)break;
      const rail=rim.local(x,0,z);
      for(let k=0;k<6;k++){
        const span=rail.local(0,.46,-.5-k,PI/2);
        for(const sign of [-1,1]){
          const root=[0,sign*.187,0];
          span.beam(root,[.44,sign*.016,0],.021,.032,'#fbd791',4,false);
          span.beam(root,[-.44,sign*.016,0],.021,.032,'#e4ac61',4,false);
        }
        span.ell(0,0,0,.053,.094,.042,'#d69848',5,3);
        span.ell(0,.59,0,.085,.027,.153,'#fff1bd',7,3);
      }
      // Rounded wind-blown cap, seated on the existing stone coping.
      const top=g.mat('snow').local(x,1.056,z);
      for(let k=0;k<5;k++){
        const a=k*PI/5,b=(k+1)*PI/5;
        const p=(alpha,s)=>[.141*cos(alpha),.06*sin(alpha)+.009*cos(z+s*.4),s];
        top.quad(p(a,-.28),p(a,-5.72),p(b,-5.72),p(b,-.28),'#e9f6ff');
      }
    }
    for(let k=0;k<21;k++){
      const z=2-2*k;
      const band=rim.local(side*2.63,.084,z);
      for(const a of [-.094,.094])band.quad([a-.011,0,-1],[a+.011,0,-1],[a+.011,0,1],[a-.011,0,1],'#d3b478');
      for(const a of [-1,1])band.quad([0,.001,.56*a],[.075,.001,.771*a],[0,.001,.98*a],[-.075,.001,.771*a],'#f3d387');
      if(k%3===0){
        const rosette=rim.local(0,.098,z);
        for(let n=0;n<8;n++){
          const ray=rosette.local(0,0,0,n*PI*.25);
          const length=n%2?.558:.764;
          ray.quad([0,0,.072],[.053,0,.251],[0,0,length],[-.053,0,.251],'#fbdea4');
        }
        rosette.disc(0,.004,0,.142,.142,'#407391',8);
        rosette.disc(0,.006,0,.078,.078,'!9deaff',8);
      }
    }
  }
  // Draw tree crowns and ornaments separately so the orbit can pass through their
  // low branches. The full mesh still casts shadows and appears in the lake.
  const firs=artist(true),parcels=[];
  // Keep each wrapped present intact when its bow crosses the sightline.
  env.present=(x,y,z,yaw,size)=>{
    const piece=artist(true);
    parcels.push({piece,center:[x,y+.5*size,z]});
    return piece.local(x,y,z,yaw,size);
  };
  buildTown(g,env,firs);
  buildStarFir(firs,env);
  trees.push({x:-7.55,z:18.6,type:'christmas'});
  buildCitadel(g,env,firs);
  buildIsles(g,env);
  // Ridge and northern sanctuary.
  for(const [x,z] of sites.slice(3)){
    for(let i=0;i<13;i++){
      const a=i*PI*2/13;
      const X=x+sin(a)*9,Z=z+cos(a)*9;
      if(i===0||i===1||i===12||i===6||i===7)continue;
      const h=1.2+random()*2.1;
      patch(g.local(X,0,Z,a,h),'crystal',i);block(X,Z,h*.46);
    }
    g.disc(x,.042,z,5,5,'#85c8e4',12);
    g.disc(x,.046,z,4.68,4.68,'#fbefc1',12);
    g.disc(x,.052,z,4.5,4.5,'#b3d9f5',12);
    for(let i=0;i<6;i++)g.box(x,.058,z,.13,.01,8.62,'!feffff',i*PI/6);
  }
  const openings=(x,z)=>sites.some(([a,b])=>(x-a)**2+(z-b)**2<138);
  const reserve=(x,z)=>abs(x)<37&&z>-104&&z<-44||abs(x)<43&&z>=22&&z<=83||
    abs(x)<6&&z>=-48&&z<=48||openings(x,z)||lake(x,z)||road(x,z);
  function plant(x,z,type,s){
    const y=terrain(x,z);
    const seed=round(random()*999999);
    const yaw=random()*6;
    // A windward clearing above the old mooring.
    if(z<5&&z> -6&&x>24&&x<43)return;
    if(x>40&&x<57&&z> -30&&z< -15&&abs(terrain(x,z))>.001)return;
    if(type==='rose'&&z<0&&x<59)type='snow';
    tree(firs.local(x,y,z,yaw,s),type,seed);
    trees.push({x,z,type});
    block(x,z,(type==='rose'?.47:.36)*s,true);walls.at(-1).h=y+5.2*s;
  }
  for(const [x,z,k,s] of [[-8.07,31.5,'hero',1.23],[-9.8,36,'snow',1.21],[7.7,16.1,'hero',1.32],[18.5,31,'fir',1.8],[-15,11,'fir',1.65],[14,5,'snow',1.46],[-22,17,'fir',1.2],[-8.5,8,'fir',1.4],[8.6,5,'fir',1.3],[-12.3,9.1,'snow',1.33],[-18,-1,'fir',1.55],[17.5,-3,'fir',1.32],[-12,50,'rose',1.3],[13,49,'green',1.4],[-14,67,'fir',1.1],[14,66,'rose',1.21],[-8.8,-41,'snow',1.1],[9.2,-42,'snow',1.3]])plant(x,z,k,s);
  for(let i=0;i<565;i++){
    const x=random()*262-131,z=random()*260-136;
    if(reserve(x,z)||trees.some(t=>(x-t.x)**2+(z-t.z)**2<15)||blocked(x,z,1))continue;
    const k=z<-40?pick(['snow','fir','fir']):x>45&&z<33?pick(['rose','rose','snow']):pick(['snow','fir','fir','fir','green']);
    plant(x,z,k,.72+.93*random());
  }
  for(const [x,z] of [[-4.76,32.2],[4.84,31.36],[4.31,21],[-4.72,10.8],[4.3,8],[-3.8,51],[3.7,55],[-11,60],[12,61],[-46,29],[44,35],[-55,-51],[54,-51]])lamp(x,z);
  for(let i=0;i<430;i++){
    const x=random()*246-123,z=random()*244-128;
    if(reserve(x,z)||blocked(x,z,1))continue;
    const k=z< -38?(random()<.38?'crystal':'rock'):(random()<.4?'tall':random()<.54?'flower':'pink');
    const s=.45+random()*.77;
    patch((k==='rock'||k==='crystal'?g:small).local(x,terrain(x,z),z,random()*6,s),k,i);
    if(k==='rock'){block(x,z,1*s);walls.at(-1).h=height(x,z)+s*.87;}
  }
  for(const side of [-1,1]) {
    for(let i=0;i<195;i++){
      const z=3+random()*39,x=path(z)+side*(2.45+random()*(z>23?4.3:7.7));
      if(hypot(x+7.55,z-18.6)<4.1||x>6.6&&z>19&&z<30||i%3!==0)continue;
      const kind=i%4===0?'tall':i%4===1?'pink':'flower';
      patch(small.local(x,0,z,random()*6,.46+random()*.63),kind,17*i+side);
    }
    // Rustic interrupted fences along the garden edges.
    for(const start of (side===1?[15,26,35]:[26,35])){
      const x=side*(start===35?5.83:5.2);
      for(let j=0;j<3;j++){
        const z=start+j*1.6;
        g.box(x,.48,z,.16,.94,.16,'#9c6555');
        g.tube(x,.95,z,.164,.064,.142,'#e6f3ff',4,.785);
        if(j!==2){g.box(x,.86,z+.8,.15,.06,1.61,'#e3f2ff');garland(g,[x-side*.12,.89,z],[x-side*.12,.89,z+1.6],.25,7);}
        if(j!==2)for(const h of [.38,.78])g.box(x,h,z+.8,.12,.12,1.61,'#cb8e5b');
      }
      wall(x,start+1.6,.17,3.32);walls.at(-1).h=1;
    }
  }
  // Broken drifts, copper sedge and winter berries settle in the lee of
  // trees and along bends in the paths. Use the ground mesh at every root.
  function winterBanks(){
    let seed=96341;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const wind=small.mat('pine');
    const frost=small.mat('snow');
    function tuft(x,z,size,berry){
      const y=terrain(x,z);
      if(y<-.079||blocked(x,z,.06))return;
      const count=5+floor(rand()*4),cool=sin(x*.27+z*.43)>.03;
      const root=cool?[32,62,103]:[79,48,89];
      const stem=cool?[81,163,188]:[186,127,114];
      const tip=cool?[192,237,246]:[255,215,181];
      for(let i=0;i<count;i++){
        const yaw=2.4*i+rand(),h=size*(.267+rand()*.616),k=.29+.94*rand();
        const a=wind.local(x,y-.036,z,yaw,h);
        const u=.032+rand()*.039;
        const A=a.p(-u,0,0),B=a.p(u,0,0),C=a.p(-u*.72,.58,.31*k),D=a.p(u*.63,.58,.31*k);
        const E=a.p(-u,.756+.275*rand(),k);
        wind.sink.add(A,B,C,root,root,stem,8);
        wind.sink.add(B,D,C,root,stem,stem,8);
        wind.sink.add(C,D,E,stem,stem,tip,8);
        if(berry&&i===1){
          const pivot=wind.local(x,y,z,yaw,size);
          pivot.beam([0,0,0],[-.18,.769,0],.027,.008,'#854342',3,false);
          pivot.ell(-.18,.77,0,.125,.118,.125,'#e8475a',6,3);
          pivot.ell(-.184,.868,.012,.095,.037,.095,'#fff7df',5,2);
        }
      }
    }
    function bank(cx,cz,width,berry){
      const y=terrain(cx,cz);
      if(y<-.04||blocked(cx,cz,.38)||road(cx,cz)||hypot(cx-34,cz+6)<11)return;
      const angle=rand()*.8-.4;
      if(rand()<.45)frost.ell(cx,y-.098,cz,.76*width,.31*width,.47*width,'#b7cce0',8,4,angle);
      for(let i=0;i<4;i++){
        const dx=(.44+i*.087)*width*(i%2?1:-1)+rand()-.5;
        const dz=sin(angle)*dx+.83*rand()-.26;
        tuft(cx+dx,cz+dz,(.21+.45*rand())*width,berry&&i===0);
      }
    }
    for(const [x,z,dx,dz,q] of lines){
      const length=Math.sqrt(q);
      for(let i=1;i<length;i+=2.1+5*rand()){
        const side=(rand()<.5?1:-1)*(2.01+rand()*1.21);
        bank(x+(dx*i-dz*side)/length,z+(dz*i+dx*side)/length,.54+rand()*.82,rand()<.27);
      }
    }
    for(const tree of trees){
      if(rand()>.72||tree.type==='christmas')continue;
      bank(tree.x-1.16+rand()*.54,tree.z+.64+rand()*.73,.76+.6*rand(),rand()<.53);
    }
    for(let i=0;i<92;i++){
      const a=i*2.4,r=1.023+.033*rand(),x=2+56*r*cos(a);
      bank(x,-18+16*r*sin(a)-2*sin(.12*x),.68+.83*rand(),false);
    }
    // Clumps of young willows grow where the eastern shore flattens.
    // The angle, spread and height differ among the lee pockets.
    const willow=small.mat('wood');
    for(const [a,span,count,crest] of [[-.958,.022,6,1.29],[-.887,.017,4,1.68],
      [-.843,.041,11,1.49],[-.776,.024,6,1.36],[-.613,.04,7,1.06],[-.521,.037,5,1.46],
      [-.476,.022,6,1.06],[-.426,.013,7,1.68],[-.359,.007,2,.71],[-.261,.058,14,1.83],[-.148,.032,5,1.37]]){
      for(let j=0;j<count;j++){
        const t=a+span*(2*rand()-1),r=1.008+.033*rand();
        const x=2+56*r*cos(t),z=-18+16*r*sin(t)-2*sin(.12*x),y=terrain(x,z);
        if(y<-.16||road(x,z)||blocked(x,z,.13))continue;
        const size=crest*(.52+.93*rand()),sway=.021+.195*rand();
        const bush=willow.local(x,y-.04,z,rand()*6.28,size);
        bush.beam([0,0,0],[sway,1.14,0],.029,.007,'#635974',3,false);
        for(let k=0;k<8;k++){
          const v=.14+.104*k,reach=.061+.122*rand(),angle=2.4*k;
          const qx=sway*v+reach*cos(angle),qz=reach*sin(angle);
          const b=[sway*v,1.14*v,0],end=[qx,1.14*v+.16+.21*rand(),qz];
          bush.beam(b,end,.016,.004,'#625475',3,false);
          if(k===2||k===5){
            const tip=[qx+.09*cos(angle+1.),end[1]+.127,qz+.11*sin(angle+1.)];
            bush.beam(end,tip,.012,.002,'#706075',3,false);
            bush.ell(...end,.067,.034,.043,k===2?'#d4cbd0':'#ecd9cc',4,2,angle);
          }
        }
      }
    }
    // Soft, overlapping lips of powder around the willow roots.
    for(const [a,w] of [[-.869,.67],[-.803,.47],[-.75,.84],[-.469,.61],[-.429,.34],
      [-.357,.71],[-.34,.49],[-.298,.31],[-.262,.85],[-.237,.41]]){
      const x=2+56*cos(a),z=-18+16*sin(a)-2*sin(.12*x);
      frost.ell(x,terrain(x,z)-.112,z,w,.14+.12*w,.52*w,'#efebef',8,4,.47);
    }
    // Powder caught in the reed stubs on the sheltered side of the ice.
    // Only a few centimetres of the low drifts rise above the ice plane.
    const crust=small.mat('paint');
    for(const [x,z,w,d] of [[39.74,-10.24,1.43,.53],[39.43,-10.58,.75,.37],
      [40.84,-10.39,1.02,.31],[39.97,-10.75,.34,.17],[40.31,-10.85,.12,.08]]){
      crust.ell(x,-.412,z,w,.063,d,'#e6d6dc',13,5,.13);
    }
    for(const [x,z,k] of [[39.6,-10.53,1],[39.26,-10.42,.63],[39.95,-10.35,.57]]){
      const tuft=willow.local(x,-.391,z,rand()*4,k);
      for(let i=0;i<8;i++){
        const p=2.39*i,h=.113+.153*rand(),r=.066+.142*rand();
        const tip=[cos(p)*r,h,sin(p)*r];
        const joint=[tip[0]*.34,.58*h,tip[2]*.48];
        tuft.beam([0,0,0],joint,.011,.007,'#94757a',3,false);
        tuft.beam(joint,tip,.007,.003,'#ae8886',3,false);
        if(i%3===0)tuft.ell(...tip,.036,.019,.028,'#f4ded5',5,2,p);
      }
    }
  }
  winterBanks();
  winterFestival(g,small,env,lanterns);
  env.garden=makeIceGarden(g,firs,env);
  shoreline=env.garden.snowHeight;
  const chunks=g.build(),details=small.build(),lights=g.lights.slice();
  for(const {piece,center} of parcels)for(const ch of piece.build()){
    ch.parcel=center;chunks.push(ch);
  }
  parcels.length=0;delete env.present;
  for(const ch of firs.build()){ch.fir=true;chunks.push(ch);}
  for(const l of firs.lights){l.fir=true;lights.push(l);}
  const ground=artist(true);
  snowValley(ground,env,chunks,path,lakeD,lanterns);
  chunks.push(...ground.build());
  function visible(cam,w,h) {
    const {yaw,pitch,focal}=cam,sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch);
    const a=w*.5/focal,b=h*.5/focal,ra=hypot(a,1),rb=hypot(b,1),out=[];
    const take=(ch,near)=>{
      if(ch.parcel&&cam.behindFirCut?.(...ch.parcel))return;
      const X=ch.x-cam.x,Y=ch.y-cam.y,Z=ch.z-cam.z,t=X*sy-Z*cy,d=t*cp+Y*sp,r=ch.r;
      if(d+r<0||d-r>near||abs(X*cy+Z*sy)>d*a+r*ra||abs(Y*cp-t*sp)>d*b+r*rb)return;
      ch.depth=d;out.push(ch);
    };
    for(const ch of chunks)take(ch,max(abs(ch.x),abs(ch.z))>136?440:225);
    for(const ch of details)take(ch,38);
    return out.sort((a,b)=>a.depth-b.depth);
  }
  // Query the reflected frustum separately. A low angle can reveal the
  // underside of the bridge and chandeliers invisible in the main view.
  function mirrors(cam,w,h) {
    const lake=cam.z> -42,level=lake?-.39:.093;
    const range=lake?min(63-abs(cam.x),16-cam.z,cam.z+42):min(37-abs(cam.x),-42-cam.z,cam.z+97);
    const strength=clamp(range/6)*clamp((cam.y-level)*4)*clamp((26-cam.y)/6);
    cam.mirrorWeight=strength;
    if(!strength)return;
    cam.mirrorLevel=level;
    cam.mirrorParts=visible({...cam,behindFirCut:null,y:2*level-cam.y,pitch:-cam.pitch},w,h)
      .filter(ch=>ch.y+ch.r>level+.01&&ch.depth-ch.r<(lake?78:42));
  }
  return Object.assign(env,{visible,mirrors,lights,shadowCasters:chunks});
};
