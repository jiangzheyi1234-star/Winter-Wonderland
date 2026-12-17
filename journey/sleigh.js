// The Solstice courier: a continuous figure-eight over the lake and village.
(() => {
  'use strict';
  const {atan2,cos,sin,PI,floor,hypot}=Math;
  const both=[-1,1],hoof='#301827',pelt='#8c4121',ivory='#fff2c9',ruby='#e51c38',
        gold='!ffb92d',glint='!fff2ad',leaf='#008c79';
  // Radii keep the team clear of the towers, village rooftops and tree tops.
  // A short passage above the lake meets the moon from the village approach.
  const route=[
    [23,17,-1],[10,18,-1],[0,22,-5],[-14,26,-13],[-34,26,-26],
    [-48,25,-50],[-49,27,-84],[-32,32,-115],[4,36,-121],
    [36,34,-113],[53,28,-81],[50,25,-49],[33,22,-25],[2,21,0],
    [-23,20,24],[-32,21,55],[-13,24,78],[17,20,83],[42,21,63],
    [54,20,35],[40,18,9]
  ];
  // Length-weighted knot spacing avoids changes in speed through bends.
  const knots=[0], n=route.length;
  for(let i=0;i<n;i++) {
    const [x,y,z]=route[i], [u,v,w]=route[(i+1)%n];
    knots.push(knots[i]+hypot(x-u,y-v,z-w));
  }
  function course(t) {
    const d=((t*6.3%knots[n])+knots[n])%knots[n];
    let i=0;
    while (i<n-1&&knots[i+1]<d)i++;
    const span=knots[i+1]-knots[i],u=(d-knots[i])/span;
    const prev=(i+n-1)%n, next=(i+1)%n;
    const a=route[prev],b=route[i],c=route[next],e=route[(i+2)%n];
    const h=u*u*(3-2*u),l=span*u*(1-u)**2/(span+knots[prev+1]-knots[prev]);
    const r=span*u*u*(1-u)/(span+knots[next+1]-knots[next]);
    return b.map((p,k)=>p+(c[k]-p)*h+(c[k]-a[k])*l-(e[k]-p)*r);
  }
  function stag(a,phase) {
    const bob=.049*cos(phase);
    const beam=(a0,a1,r,s,c)=>a.beam(a0,a1,r,s,c,4,false);
    a.ell(0,0,0,.30,.342,.71,pelt,7,4);
    beam([0,.01,-.36],[0,.61+bob,-.72],.327,.158,pelt);
    beam([0,-.16,-.47],[0,.49+bob,-.78],.21,.13,ivory);
    beam([0,.24,-.495],[0,.37,-.572],.277,.263,ruby);
    beam([0,.35,-.57],[0,.39,-.59],.267,.257,gold);
    a.ell(0,.205,-.797,.084,.094,.084,gold,5,3);
    const head=a.local(0,.64+bob,-.77);
    head.ell(0,0,0,.194,.212,.264,'#b16133',7,4);
    head.ell(0,-.069,-.23,.156,.126,.194,ivory,6,3);
    head.ell(0,-.032,-.40,.096,.088,.088,'!ff3134',6,3);
    head.glow(0,-.032,-.41,'#ff4e25',.45);
    beam([0,.117,.514],[0,.33,.822],.126,.021,ivory);
    for(const s of both){
      const x=s*.18;
      head.ell(s*.172,.019,-.08,.035,.051,.044,hoof,4,3);
      head.beam([x,.09,.09],[s*.414,.236,.18],.093,.02,pelt,4);
      const root=[s*.123,.157,.068],base=[s*.206,.445,.14];
      const branch=[s*.286,.624,.415];
      head.beam(root,base,.067,.062,'#6c3124',4,false);
      head.beam(base,branch,.062,.052,'#9e4c24',4,false);
      for(const [p,q] of [[base,[s*.29,.77,.034]],[branch,[s*.393,1.002,.31]],[branch,[s*.36,.89,.73]]]){
        head.beam(p,q,.056,.011,'#bd761c',4,false);
      }
      // Diagonal leg pairs fold in sequence, with a short airborne phase.
      for(const fore of both) {
        const f=phase+(s<0?1.17:0)+(fore>0?PI:0), lean=.63*sin(f)+fore*.44;
        const z=fore*.388,knee=[x,-.126-.391*cos(lean),z+.391*sin(lean)];
        const lower=lean-.49*fore+.43*cos(f);
        const foot=[x,knee[1]-.364*cos(lower),knee[2]+.364*sin(lower)];
        beam([x,-.08,z],knee,.126,.063,pelt);
        beam(knee,foot,.057,.042,'#632b1e');
        a.tube(x,foot[1]-.073,foot[2]-.017,.080,.053,.119,hoof,4);
      }
    }
  }
  function parcel(a,x,y,z,w,h,c) {
    a.box(x,y+h/2,z,w,h,w,c);
    a.box(x,y+h/2,z,.098,h+.018,w+.027,glint);
    a.box(x,y+h/2,z,w+.027,h+.023,.098,glint);
    for(const s of both)a.beam([x,y+h,z],[x+w*s*.273,y+h+.135,z],.045,.078,gold,4);
  }
  function basket(a) {
    a.box(0,-.158,0,1.137,.38,1.99,'#98132a');
    a.box(0,.156,1.04,1.223,.935,.174,ruby);
    a.box(0,.657,1.033,1.27,.112,.215,gold);
    a.box(0,.04,-.966,1.212,.464,.11,ruby);
    for(const s of both) {
      const x=.589*s;
      const runner=[[1.19,-.587],[.92,-.664],[-1.146,-.664],[-1.48,-.525],[-1.552,-.255],[-1.398,-.155],[-1.278,-.251]];
      for(let i=1;i<runner.length;i++){
        const [z,y]=runner[i-1], [w,v]=runner[i];
        a.beam([x,y,z],[x,v,w],.054,.054,gold,5,false);
      }
      for(const k of both)a.beam([x,-.31,k*.612],[x,-.676,k*.817],.047,.061,gold,4,false);
      const edge=[[-1.121,.425],[-.80,.161],[-.35,.071],[.48,.149],[1.14,.67]];
      for(let i=1;i<edge.length;i++) {
        const [z,y]=edge[i-1],[w,v]=edge[i];
        a.quad([x,y,z],[x,v,w],[x,-.344,w],[x,-.344,z],ruby);
        a.beam([x,y,z],[x,v,w],.046,.046,gold,4,false);
        a.beam([x,-.31,z],[x,-.31,w],.033,.033,gold,4,false);
      }
      a.ell(x,.681,1.047,.093,.107,.093,glint,5,3);
      a.glow(x,.68,1.047,'#ffc22a',.66);
      const p=(n,r)=>[x*1.018,-.067+cos(PI*n/2)*r,.25+sin(PI*n/2)*r];
      for(let k=0;k<4;k++){
        a.quad(p(k,.212),p(k+.5,.072),p(k+1,.212),p(0,0),glint);
      }
    }
    parcel(a,0,.02,-.452,.73,.55,leaf);
    parcel(a,.16,.02,.372,.84,.79,'#501b88');
    parcel(a,-.1,.79,.316,.577,.51,ruby);
  }
  window.drawSleigh=function(g,t) {
    const [x,y,z]=course(t),[u,v,w]=course(t+.16);
    const yaw=atan2(u-x,z-w);
    const a=g.local(x,y+.106*sin(2*t),z,yaw,1.10);
    basket(a);
    const incline=(v-y)/hypot(u-x,w-z);
    let from=[0,.22,-.97];
    for(let i=0;i<2;i++){
      const phase=t*5.63-i*1.43, ahead=2.9+2.67*i;
      const dx=i===0?-.18:.18,h=incline*ahead+.22+.109*sin(phase);
      stag(a.local(dx,h,-ahead),phase);
      for(const s of both){
        const p=[from[0]+.256*s,from[1],from[2]],q=[dx+s*.245,h+.26,-ahead-.50];
        const mid=[(p[0]+q[0])*.5,(p[1]+q[1])*.5-.19,(p[2]+q[2])*.5];
        a.beam(p,mid,.022,.022,gold,3,false);
        a.beam(mid,q,.022,.022,gold,3,false);
        a.beam(q,[dx+s*.31,h+.07,-ahead],.033,.033,'#e8a350',4,false);
        a.beam([dx+s*.31,h+.07,-ahead],[dx+s*.256,h+.05,-ahead+.39],.033,.033,'#e8a350',4,false);
      }
      from=[dx,h+.05,-ahead+.39];
    }
    // Each flake follows its own earlier point on the flight path.
    for(let i=0;i<28;i++) {
      const age=(i*.618034+t*.58)%1, a=i*1.85, fade=sin(age*PI);
      const [X,Y,Z]=course(t-.18-age*1.72);
      const px=X+sin(a)*(.33+age),py=Y-.42-age*1.15+sin(a*2)*age*.55,pz=Z+cos(a)*(.35+age);
      const r=(.055+.054*sin(t*4.2+i*4)**2)*fade;
      g.quad([px-r,py,pz],[px,py+r*1.48,pz],[px+r,py,pz],[px,py-r*1.48,pz],i%3?glint:gold);
      g.quad([px,py,pz-r],[px,py+r*1.48,pz],[px,py,pz+r],[px,py-r*1.48,pz],glint);
      g.glow(px,py,pz,'#ffb32d',r*4.9);
    }
  };
})();
