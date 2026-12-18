// The Lunarium. An enamel compass rose over the lake, with six ice organ
// pipes and five open bays. +Z is the arrival side of the staircase.
(() => {
  'use strict';
  const {sin,cos,min,max,PI,sqrt}=Math,tau=2*PI;
  const sides=[-1,1],arches=[39,90,141,219,270,321].map(a=>a*PI/180);
  const ink=[21,40,122],blue=[47,115,244],jade=[19,197,215],violet=[162,112,245],
    lily=[197,234,255],white=[248,255,255],gold=[251,171,60],honey=[255,241,151];
  const gleam='!fffacd',sun='!ffcb60',teal='!7efcff',metal='#efad53';
  const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t);};
  const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  function face(m,a,b,c,A,B,C,mat=7){
    m.sink.add(m.p(...a),m.p(...b),m.p(...c),A,B,C,mat);
  }
  function pane(m,a,b,c,d,A,B,C,D,mat=7){
    const x=m.p(...a),y=m.p(...b),z=m.p(...c),w=m.p(...d);
    m.sink.add(x,y,z,A,B,C,mat);m.sink.add(x,z,w,A,C,D,mat);
  }
  // A double-cut stone, with bright pin facets catching on the tips.
  function jewel(m,x,y,z,w,h,lit=false){
    const top=[x,y+h,z],bottom=[x,y-h,z];
    let a=[x+w,y,z];
    for(let j=1;j<=5;j++){
      const b=[x+w*cos(tau*j/5),y,z+w*sin(tau*j/5)];
      const c=lit?(j%2?honey:gold):j%2?jade:violet;
      face(m,a,b,top,c,j===4?blue:white,white,13);
      face(m,a,b,bottom,c,j===4?blue:white,lit?honey:blue,6);
      a=b;
    }
  }
  // Tapered, pentagonal ice pipe, lit along one edge, leaning away from its root.
  function prism(m,x,z,y,h,r,lean=0,tilt=0){
    if(Math.abs(h)<.005)return;
    const tip=[x+lean,y+h,z+tilt];
    const point=(a,u,w)=>[x+lean*u+r*w*cos(a),y+h*u,z+tilt*u+r*w*sin(a)];
    let l=point(0,0,.78),k=point(0,.69,1);
    for(let j=1;j<=5;j++){
      const a=tau*j/5,b=point(a,0,.78),c=point(a,.69,1);
      const color=[null,blue,jade,violet,ink,blue][j];
      pane(m,l,b,c,k,j===3?lily:color,ink,j===2?white:color,j===1?jade:lily);
      face(m,c,k,tip,color,j===5?white:lily,white,j===4?13:6);
      l=b;k=c;
    }
  }
  function platform(m,rise){
    const n=72,facet=tau/n;
    for(let i=0;i<n;i++){
      const a=i*facet,b=a+facet;
      const l=(r,y)=>polar(a,r,y),r=(x,y)=>polar(b,x,y);
      face(m,[0,-.008,0],l(7,-.008),r(7,-.008),blue,i%2?blue:ink,i%3?ink:violet);
      pane(m,l(7,-.008),r(7,-.008),r(7.08,-.16),l(7.08,-.16),white,jade,blue,white,6);
      pane(m,l(7.08,-.16),r(7.08,-.16),r(6.67,-.58),l(6.67,-.58),blue,jade,violet,ink);
      face(m,l(6.67,-.58),r(6.67,-.58),[0,-1.76,0],i%2?blue:lily,ink,jade);
      for(const [radius,width,c] of [[1.29,.044,gleam],[4.92,.06,sun],[5.22,.025,teal],[6.69,.075,gleam]]){
        m.quad(l(radius,.005),r(radius,.005),r(radius+width,.005),l(radius+width,.005),c);
      }
      if(i%2===0)m.quad(l(7.08,-.156),polar(a+facet*2,7.08,-.156),
        polar(a+facet*2,7.054,-.216),l(7.054,-.216),sun);
      if(i%2===0){
        const taper=ease((rise-.12)/.45);
        const length=(i%6?.75:1.69)+.29*sin(i*9.6);
        prism(m,sin(a)*6.54,cos(a)*6.54,-.48,-length*taper,.22+.058*cos(i),.11*sin(a),.11*cos(a));
      }
    }
    // The enamel rose has twelve lanceolate leaves. Every other leaf has
    // two pairs of barbs. The engraved lattice glows between their tips.
    for(let i=0;i<12;i++){
      const angle=tau*i/12,g=m.local(0,0,0,angle),long=i%2===0;
      const tip=long?5.64:4.42;
      for(const s of sides){
        const a=[0,.011,.32],b=[.82*s,.011,2.15],c=[0,.011,tip],d=[0,.011,3.06];
        pane(g,a,b,c,d,blue,long?jade:violet,lily,s>0?blue:ink,13);
        g.quad([0,.016,.32],b,[.77*s,.015,2.15],[0,.015,.54],gleam);
        g.quad(b,c,[0,.016,tip-.16],[.77*s,.016,2.15],teal);
        for(let j=0;j<2;j++){
          const u=2.16+j*.6;
          g.quad([0,.02,u],[.58*s,.02,u+.91],[.57*s,.02,u+1.09],[0,.02,u+.12],long?gleam:teal);
        }
        const p=(a,r)=>polar(s*a,r,.014);
        g.quad(p(0,6.49),p(.258,5.47),p(.258,5.55),p(0,6.57),gleam);
        g.tri(p(0,5.82),p(.038,6.07),p(0,6.36),s>0?teal:sun);
      }
      g.tri([0,.025,.09],[-.092,.025,1.04],[0,.025,tip-.07],sun);
      g.tri([0,.025,.09],[.092,.025,1.04],[0,.025,tip-.07],gleam);
      prism(g,0,2.56,-1.03,-(2.03+1.34*cos(i*PI))*ease((rise-.12)/.51),.69,0,-.43);
    }
    for(let i=0;i<24;i++){
      const u=i*tau/24,g=m.local(0,0,0,u+PI/24);
      g.quad([-.067,.021,4.15],[0,.021,3.81],[.067,.021,4.15],[0,.021,4.49],i%2?teal:gleam);
      const arc=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
      for(const s of sides){
        g.tri(arc(0,7.105,-.171),arc(.084*s,6.925,-.345),arc(0,6.781,-.516),gleam);
        g.tri(arc(0,6.672,-.58),arc(.125*s,6.659,-.588),arc(0,4.7,-1.04),s===1?teal:'#2999cd');
      }
      if(i%2)g.glow(0,-.29,7.09,teal,.88);
    }
    prism(m,0,0,-1.15,-5*ease((rise-.17)/.53),1.19);
  }
  function pier(root,a,index,rise){
    const height=[5.3,7.38,10.42][index],h=height*ease((rise-.16-index*.067)/.51);
    if(h<.016)return;
    const m=root.local(...polar(a,6.77,0),-a);
    const trim=m.mat('gold'),k=h/height;
    prism(m,0,0,0,h,.384,0,.67);
    for(const s of sides){
      prism(m,s*.23,.1,0,h*.71,.212,s*.38,.94);
      prism(m,s*.29,.09,0,h*.47,.129,s*.73,1.48);
      prism(m,s*.205,-.08,0,h*.37,.121,s*.13,-.29);
      const arr=[s*.14,h*.57,-.055];
      m.tri([s*.19,0,-.146],arr,[0,h*.847,.335],teal);
      m.tri([s*.22,0,-.171],[s*.28,h*.38,-.25],[s*.07,h*.151,-.368],sun);
    }
    for(const [y,r,w,H,c] of [[0,.539,.414,.188,metal],[.183,.425,.445,.09,gleam],
      [.283,.446,.374,.325,'#297fc5'],[.606,.377,.415,.064,sun],[.67,.404,.265,.52,metal]]){
      trim.tube(0,y*k,0,r,w,H*k,c,8,0,false);
    }
    // Leaf capitals clasp a twisting pair of gold filaments.
    for(let i=0;i<5;i++){
      const q=m.local(0,0,0,i*tau/5);
      const p=(x,y,z)=>[x,y*k,z];
      face(q,p(0,.83,.32),p(.21,1.31,.39),p(.09,1.36,.49),ink,blue,honey,6);
      for(const s of sides){
        face(q,p(0,.74,.31),p(.21*s,1.31,.396),p(0,1.33,.468),gold,white,honey,5);
        face(q,p(.21*s,1.31,.396),p(0,1.84,.48),p(0,1.33,.468),blue,white,jade,6);
        q.tri(p(0,1.03,.44),p(s*.039,1.34,.51),p(0,2.13,.47),gleam);
      }
    }
    for(const s of sides){
      const spiral=(u,w)=>{
        const a=2.15*PI*u+s*PI*.5,r=.372+.023*sin(3.14*u);
        return [sin(a)*r,h*(.12+.59*u)+w*k,.67*(.12+.59*u)+r*cos(a)];
      };
      for(let j=0;j<23;j++){
        const u=j/23,v=(j+1)/23;
        m.quad(spiral(u,0),spiral(v,0),spiral(v,.048),spiral(u,.048),s>0?sun:teal);
      }
    }
    jewel(m,0,h+.24*k,.67,.096*k,.219*k,true);
    jewel(m,0,1.12*k,-.351,.111*k,.234*k);
    m.glow(0,h,.66,teal,1.34*k);
    m.glow(0,1.12*k,-.32,sun,.741*k);
  }
  // Ogee ribs branch out in both directions. Cut glass along the ridge
  // reflects light between the silver edge and the slender gilt braid.
  function arcade(root,i,rise){
    const end=i===2;
    const start=arches[i],stop=arches[i+1],mid=(start+stop)*.5;
    const fraction=ease((rise-(end?.57:.42))/.35);
    if(fraction<.003)return;
    const peak=end?9.51:(i===1||i===3?7.25:5.59);
    for(const side of sides){
      const angle=side===1?stop:start;
      const h=end?3.32:2.54;
      function rib(u){
        const d=angle+(mid-angle)*u;
        const y=h+(peak-h)*(.71*sqrt(u)+.29*u**4.2);
        const w=.19+.071*sin(PI*u)+.09*cos(2*PI*u);
        const base=6.9+.18*u;
        return [polar(d,base,y+w),polar(d,base-.286,y),polar(d,base,y-w),
          polar(d,base+.265,y),polar(d,base-.162,y-.274-.16*sin(u*PI)),
          polar(d,base-.194,y-.34-.16*sin(u*PI))];
      }
      let prev=rib(0);
      for(let j=1;j<=13;j++){
        const u=j/13*fraction,next=rib(u);
        pane(root,prev[0],next[0],next[1],prev[1],lily,white,blue,jade);
        pane(root,prev[1],next[1],next[2],prev[2],ink,blue,lily,white,6);
        pane(root,prev[2],next[2],next[3],prev[3],violet,lily,white,blue,6);
        pane(root,prev[3],next[3],next[0],prev[0],jade,blue,white,lily);
        root.quad(prev[4],next[4],next[5],prev[5],sun);
        prev=next;
        if(j%3===0){
          const [x,y,z]=next[2],v=j===6?.61:.335;
          jewel(root,x,y-v-.13,z,.087,v*.59);
          root.beam([x,y,z],[x,y-v,z],.024,.011,gleam,3,false);
        }
      }
      if(fraction<.99)root.glow(...prev[1],teal,1.37);
    }
    if(fraction>.89){
      const open=ease((fraction-.89)/.11);
      // Delicate garlands hang entirely outside the walkable circle.
      const bight=end?3.17:1.98,base=peak-.83;
      for(const sign of sides){
        let prev;
        for(let j=0;j<=21;j++){
          const u=j/21,angle=mid+(stop-mid)*sign*u;
          const y=base-(bight+.42)*u-.87*sin(PI*u)-(1-open);
          const a=polar(angle,6.68,y),b=polar(angle,6.68,y+.036*open);
          if(prev)root.quad(prev[0],prev[1],b,a,gleam);
          prev=[a,b];
          if(j%3===1)jewel(root,a[0],y-.132*open,a[2],.053*open,(j%2?.112:.168)*open,true);
        }
      }
    }
    if(fraction>.9){
      const m=root.local(...polar(mid,7.075,peak),-mid,ease((fraction-.9)*10));
      prism(m,0,0,-.14,1.42,.221,0,.19);
      for(const s of sides)prism(m,s*.087,0,0,.886,.16,s*.43,.28);
      jewel(m,0,-.29,-.24,.168,.368,true);
      m.glow(0,-.34,-.24,sun,1.3);
    }
  }
  // Moon disc with concave inner arc. A suspended star rises through the
  // crescent while its separate outer halo turns.
  function moon(root,t,u){
    const m=root.local(0,6.01+.107*sin(1.4*t),-6.68,.13*sin(t*.42),1.33*u);
    const n=52;
    for(let j=0;j<n;j++){
      function point(k,r,depth=0){
        const a=tau*k/n;
        return [r*cos(a),r*sin(a),depth];
      }
      m.quad(point(j,1.301),point(j,1.322),point(j+1,1.322),point(j+1,1.301),sun);
      if(j%2===0)m.quad(point(j,1.354),point(j,1.412),point(j+.27,1.412),point(j+.27,1.354),gleam);
      const curve=k=>{
        const a=-1.76+5.13*k/n,thick=.416*sin(PI*k/n);
        return [[cos(a),-sin(a),0],[(1-thick)*cos(a),-(1-thick)*sin(a),0],
          [(1-thick*.57)*cos(a),-(1-thick*.57)*sin(a),thick*.45]];
      };
      const a=curve(j),b=curve(j+1);
      pane(m,a[0],b[0],b[2],a[2],gold,gold,white,honey,13);
      pane(m,a[2],b[2],b[1],a[1],honey,honey,white,honey,5);
    }
    const star=m.local(-.24,.31,.1,.18*cos(t));
    for(let j=0;j<8;j++){
      const p=(k,r,z=0)=>[r*sin(k*PI/4+t*.41),r*cos(k*PI/4+t*.41),z];
      const a=p(j,j%2?.373:.59),b=p(j+.5,.139),c=p(j+1,j%2?.59:.373);
      face(star,a,b,[0,0,.18],jade,lily,white,13);
      face(star,b,c,[0,0,.18],violet,lily,white,13);
      face(star,a,b,[0,0,-.18],jade,blue,lily,6);
      face(star,b,c,[0,0,-.18],white,jade,lily,6);
    }
    for(let j=0;j<8;j++){
      const a=tau*j/8+t*.129;
      jewel(m,cos(a)*1.32,sin(a)*1.32,.056,.069,j%2?.097:.144,j%2===0);
    }
    m.glow(-.24,.31,.1,teal,1.23);m.glow(.47,-.62,.08,sun,1.4);
  }
  window.drawCrown=function(g,t,rise){
    if(!(rise>0))return;
    const extent=ease(rise/.42);
    const m=g.local(0,0,0,0,extent);
    platform(m,rise);
    for(let i=0;i<6;i++)pier(m,arches[i],min(i,5-i),rise);
    for(let i=0;i<5;i++)arcade(m,i,rise);
    if(rise>.77)moon(m,t,ease((rise-.77)/.23));
  };
})();
