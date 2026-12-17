// Alpine forest. Each seed has its own sequence, independent of placement order.
(() => {
  'use strict';
  const {sin,cos,PI} = Math, TAU=2*PI;
  function random(seed) {
    let k=(seed|0)^0x76e45b29;
    return () => {
      k=(k+0x9e3779b9)|0;
      let x=Math.imul(k^(k>>>16),0x21f0aaad);
      x=Math.imul(x^(x>>>15),0x735a2d97);
      return ((x^(x>>>15))>>>0)/4294967296;
    };
  }
  function trunk(g,r,h,c) {
    g.tube(0,-.66,0,r,.65*r,h+.66,c,6,0,false);
    // Splayed roots fade into the surrounding meadow, including on slopes.
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      const p=[2*r*cos(a),-.10,2*r*sin(a)], t=[.55*r*cos(a),r*2,.55*r*sin(a)];
      const l=[r*cos(a-.8),-.22,r*sin(a-.8)], b=[r*cos(a+.8),-.22,r*sin(a+.8)];
      g.tri(l,t,p,c);g.tri(p,t,b,c);
    }
  }

  // A single scalloped snow line follows the silhouette of every bough.
  function spruce(g,r) {
    trunk(g,.32,4.6,'#704950');
    const twist=r()*TAU, bend=r()*.34-.17;
    for(let tier=0;tier<4;tier++){
      const radius=[2.02,1.68,1.29,.88][tier]*(.945+.10*r());
      const h=[2.65,2.55,2.30,2.14][tier];
      const y=1.72+1.08*tier;
      const dx=bend*tier*.3;
      const base=[dx,y+.29,0], tip=[dx+bend*.45,y+h,0];
      const low=[],rim=[];
      for(let i=0;i<12;i++){
        const a=i*TAU/12+twist+tier*.40;
        const size=radius*(i%2===0?1:.77)*(.93+.12*r());
        const lift=i%2===0?-.14:.19;
        low.push([dx+size*cos(a),y+lift+.14*r(),size*sin(a)]);
        rim.push([dx+.87*size*cos(a),y+.51+lift*1.41+.11*r(),.87*size*sin(a)]);
      }
      for(let i=0;i<12;i++){
        const j=(i+1)%12;
        g.tri(low[i],low[j],base,'#104958');
        g.quad(low[i],rim[i],rim[j],low[j],i%2?'#187875':'#266465');
        g.tri(rim[i],tip,rim[j],i%2?'#d8efff':'#f3f8ff');
      }
    }
  }

  const groves={
    green:  ['#73434c','#247976','#38ab80','#54c881','#82db8b','#a1e49a'],
    autumn: ['#77424b','#ba5052','#ee734a','#ff9945','#ffc150','#ffdb7c'],
    rose:   ['#663e5b','#bb568c','#ec7ea6','#ff9fc0','#ffb6ca','#ffdadc'],
    snow:   ['#555181','#6497c9','#8ccbe8','#b6e5fa','#d4f5ff','#fffaff']
  };
  // Offset upper and lower rings give each branch an irregular rounded crown.
  function puff(g,x,y,z,w,h,p,shade,r) {
    const a=r()*TAU,lo=[],hi=[];
    const top=[x+w*(r()-.5)*.3,y+h,z], bottom=[x,y-h,z];
    for(let i=0;i<6;i++){
      const angle=a+i*TAU/6, angle2=angle+TAU/12;
      const width=w*(.88+.14*r());
      lo.push([x+width*cos(angle),y-h*(.29+.17*r()),z+width*sin(angle)]);
      hi.push([x+.93*width*cos(angle2),y+h*(.40+.17*r()),z+.93*width*sin(angle2)]);
    }
    for(let i=0;i<6;i++){
      const j=(i+1)%6;
      g.tri(lo[i],lo[j],bottom,p[shade-1]);
      g.tri(lo[i],hi[i],lo[j],p[shade]);
      g.tri(hi[i],hi[j],lo[j],p[shade]);
      g.tri(hi[i],top,hi[j],p[shade+1]);
    }
  }
  function crown(g,type,r) {
    const p=groves[type]||groves.green;
    const rose=type==='rose', spread=rose?1.40:1, rise=rose?1.16:1;
    const twist=r()*TAU;
    trunk(g,rose?.45:.36,3.54*rise,p[0]);
    for(let i=0;i<5;i++){
      const a=twist+i*TAU/5+.13*r(), d=spread*(.95+.39*r());
      const x=d*cos(a), z=d*sin(a), y=rise*(3.04+.62*r());
      const w=spread*(1.15+.23*r()),h=rise*(.89+.34*r());
      const start=[0,rise*(1.21+.9*r()),0],middle=[x*.76,y-1.02,z*.76];
      g.beam(start,middle,.19,.139,p[0],4,false);
      g.beam(middle,[x,y,z],.139,.062,p[0],4,false);
      puff(g,x,y,z,w,h,p,2+(i%2),r);
      if(type==='snow'&&i%2===0){
        g.tube(x,y-h-.33,z,0,.125,.6,'!afffff',4,a,false);
        g.glow(x,y-h-.14,z,'#93faff',.62);
      }
    }
    puff(g,.14*cos(twist),4.02*rise,.14*sin(twist),1.58*spread,1.26*rise,p,4,r);
  }
  window.tree=function(g,type,seed){
    const r=random(seed);
    if(type==='fir')spruce(g,r);
    else crown(g,type,r);
  };

  // Blades lean outward at different angles, so they have volume from all sides.
  const greens=['#3f9c69','#72c657','#56b679','#92d763','#3d9868'];
  function grass(g,r,tall){
    const phase=r()*TAU;
    for(let i=0;i<(tall?8:11);i++) {
      const a=i*2.40+phase,dx=cos(a),dz=sin(a);
      const d=.36*r(),x=d*dx,z=d*dz;
      const h=tall?.32+.32*r():.13+.16*r(),w=tall?.054+.045*r():.044+.025*r();
      const pl=[x-dz*w,-.12,z+dx*w],pr=[x+dz*w,-.12,z-dx*w];
      const tip=[x+dx*h*.47,h,z+dz*h*.47];
      if(tall) {
        const l=[x+dx*h*.11-dz*w*.72,h*.57,z+dz*h*.11+dx*w*.72];
        const b=[x+dx*h*.11+dz*w*.72,h*.57,z+dz*h*.11-dx*w*.72];
        g.quad(pl,pr,b,l,greens[i%5]);
        g.tri(l,b,tip,i%3===1?'#b3df63':'#8dda69');
      }else g.tri(pl,pr,tip,greens[i%5]);
    }
  }
  function flowers(g,r,pink){
    grass(g,r,false);
    const phase=r()*TAU;
    for(let i=0;i<3;i++){
      const a=phase+TAU*i/3,d=.17+.19*r(),x=d*cos(a),z=d*sin(a);
      const h=.25+.18*r(),w=.092+.047*r();
      const c=pink?['#ff83b3','#ffb6db','#ff799a'][i]:i===1?'#ffce54':'#fffadc';
      const mid=[x,h,z];
      g.tri([x*.7-.025,-.11,z*.74-.02],mid,[x*.7+.025,-.11,z*.74+.02],'#518255');
      const point=(t,s,f)=>[x+cos(t)*w*s,h+w*(f+.41*sin(a-t)*s),z+sin(t)*w*s];
      for(let j=0;j<5;j++){
        const t=j*TAU/5+a;
        g.quad(mid,point(t+.57,.67,.17),point(t,1,.32),point(t-.57,.67,.17),c);
      }
      for(let j=0;j<3;j++)
        g.tri(point(j*TAU/3,.37,.11),[x,h+.043,z],point((j+1)*TAU/3,.37,.11),'!ffb62d');
    }
  }
  function crystals(g,r){
    const phase=r()*TAU;
    const colors=['#55d1f7','#4587ed','#33badf','#a7f2ff','#80aaff','#4c81da'];
    for(let i=0;i<3;i++){
      const a=phase+i*2.85,dx=cos(a),dz=sin(a),lean=i?.42:.12;
      const h=i?.63+r()*.32:1.25+r()*.12, w=i?.16:.24;
      const cap=[lean*dx,h,lean*dz], lo=[],hi=[];
      for(let j=0;j<6;j++){
        const b=j*TAU/6+a;
        lo.push([(i?.15:0)*dx+.72*w*cos(b),-.24,(i?.15:0)*dz+.72*w*sin(b)]);
        hi.push([.86*lean*dx+w*cos(b),.74*h,.86*lean*dz+w*sin(b)]);
      }
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        g.quad(lo[j],hi[j],hi[k],lo[k],colors[j]);
        g.tri(hi[j],cap,hi[k],j%2?'!b3ffff':'#88d6ff');
      }
      if(!i)g.glow(cap[0],h-.17,cap[2],'#68faff',1.02);
    }
  }
  function boulder(g,r,x,z,w,h,n){
    const foot=[],waist=[],lip=[],a=r()*TAU,top=[x-w*.16,h,z];
    for(let i=0;i<n;i++){
      const t=a+i*TAU/n, s=.89+.18*r(), dx=w*cos(t)*s,dz=w*.82*sin(t)*s;
      foot.push([x+dx*.89,-.54,z+dz*.89]);
      waist.push([x+dx,h*(.19+.31*r()),z+dz]);
      lip.push([x+.76*dx-.1*w,h*(.65+.22*r()),z+.7*dz]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      g.quad(foot[i],waist[i],waist[j],foot[j],'#676f93');
      g.quad(waist[i],lip[i],lip[j],waist[j],'#818cac');
      g.tri(lip[i],top,lip[j],'#a5b5c6');
    }
  }
  window.patch=function(g,type,seed){
    const r=random(seed);
    if(type==='tall')grass(g,r,true);
    else if(type==='flower'||type==='pink')flowers(g,r,type==='pink');
    else if(type==='crystal')crystals(g,r);
    else if(type==='rock'){
      const a=r()*TAU;
      boulder(g,r,0,0,1.49,1.09+.24*r(),7);
      boulder(g,r,1.2*cos(a),1.18*sin(a),.59,.38+.24*r(),5);
    }
  };
})();
