// Three silhouettes on the outer trails. All positions are in world metres.
window.buildIsles = function buildIsles(g,env) {
  'use strict';
  const {cos,sin,PI}=Math, tau=2*PI;
  const oak='#834449', ink='#503555', plaster='#fff1cc', baked='#d05347',
    gold='#ffbd52', lemon='!ffeb98', jade='#279b99';
  const signs=[1,-1];
  function pennant(b,y,c) {
    b.tube(0,y,0,.053,.052,2.23,gold,5);
    b.tube(0,y+2.20,0,.15,0,.38,lemon,5);
    const corner=(i,h)=>[i*.55,y+2.10+.16*sin(i*.99)-h*(.92-.11*i),.29*sin(i*1.31)];
    for(let i=0;i<5;i++)b.quad(corner(i,1),corner(i+1,1),corner(i+1,0),corner(i,0),i===0?gold:c);
  }

  function windmill(){
    // Face the blades slightly towards the town. The whole wheel clears the
    // gallery and all four vanes taper away to hand-stitched linen sheets.
    const b=g.local(-83,0,26,-.54);
    env.block(-83,26,3.76);
    b.tube(0,0,0,3.66,2.38,11.35,plaster,14);
    b.tube(0,0,0,3.81,3.56,1.46,'#ab6459',14);
    for(const y of [1.34,3.17,7.11,10.86]) {
      const radius=3.78-y*.113;
      b.tube(0,y,0,radius,radius-.034,.21,oak,14,0,false);
    }
    for(let j=0;j<7;j++){
      const a=(2*j+1)*PI/7,v=b.local(0,0,0,a);
      for(let k=0;k<2;k++){
        const y=4.95+4.05*k,z=3.70-y*.112;
        v.box(0,y,z-.14,.90,1.36,.36,ink);
        v.quad([-.32,y-.565,z+.05],[.32,y-.565,z+.05],[.32,y+.565,z+.05],[-.32,y+.565,z+.05],'!ffcc61');
        v.quad([-.04,y-.57,z+.06],[.04,y-.57,z+.06],[.04,y+.57,z+.06],[-.04,y+.57,z+.06],oak);
        v.quad([-.34,y-.05,z+.07],[.34,y-.05,z+.07],[.34,y+.05,z+.07],[-.34,y+.05,z+.07],oak);
        v.box(0,y-.74,z+.055,1.18,.13,.38,baked);
        v.glow(0,y,z+.13,'#ffbc56',1.12);
      }
    }
    b.box(0,1.40,3.64,1.93,2.80,.39,ink);
    b.box(0,1.36,3.86,1.56,2.69,.08,jade);
    b.box(0,2.02,3.91,.78,.66,.06,lemon);
    for(const y of [.41,1.45,2.54])b.box(0,y,3.97,1.59,.12,.08,oak);
    b.tube(0,11.01,0,3.15,3.08,.43,ink,14);
    b.tube(0,11.37,0,3.33,2.48,.72,baked,14,0,false);
    b.tube(0,12.06,0,2.59,2.42,.22,gold,14);
    b.tube(0,12.28,0,2.42,1.50,1.58,'#da4649',14,0,false);
    b.tube(0,13.78,0,1.63,0,1.85,baked,14);
    pennant(b,15.15,jade);

    const hub=9.44,Z=4.01;
    b.beam([0,hub,2],[0,hub,Z+.16],.52,.48,oak,10);
    for(let i=0;i<4;i++){
      const a=.60+i*PI/2,u=cos(a),v=sin(a);
      const xy=(r,h,z=0)=>[u*r-v*h,hub+v*r+u*h,Z+z];
      b.beam(xy(.19,0),xy(7.35,0),.16,.085,ink,6);
      b.beam(xy(1.67,.66),xy(7.19,1.39),.068,.063,oak,5,false);
      for(let j=0;j<8;j++) {
        const r=1.67+.69*j,h=.66+.091*j;
        b.beam(xy(r,-.31,.05),xy(r,h+.09,.05),.049,.049,oak,4,false);
        b.quad(xy(r,.12),xy(r+.69,.12),xy(r+.69,h+.092),xy(r,h),
          j===6?baked:j===7?gold:j%2?'#ffeabe':'#fffae2');
      }
      b.beam(xy(7.19,-.32,.04),xy(7.19,1.51,.04),.071,.071,oak,4);
    }
    b.beam([0,hub,Z],[0,hub,Z+.44],.55,.41,gold,9);
    b.beam([0,hub,Z+.42],[0,hub,Z+.59],.31,.21,jade,8);
  }

  function roseGarden() {
    const b=g.local(74,0,-2,0), plum='#91395f', tile='#da5774', trim='#ff9794';
    b.tube(0,-.04,0,5.62,5.62,.13,plum,8,PI/8);
    b.disc(0,.10,0,5.35,5.35,'#f7b797',8,PI/8);
    b.disc(0,.11,0,4.25,4.25,'#f9d2ad',8,PI/8);
    b.disc(0,.12,0,2.41,2.41,'#fe9394',16);
    b.disc(0,.13,0,1.98,1.98,plaster,16);
    for(let i=0;i<8;i++){
      const a=PI/8+i*PI/4,v=b.local(0,0,0,a);
      const x=4.57;
      env.block(74+x*cos(a),-2+x*sin(a),.33);
      v.tube(x,.09,0,.35,.27,.53,plum,7);
      v.tube(x,.60,0,.21,.165,4.48,baked,6,0,false);
      for(const y of [.59,4.25])v.tube(x,y,0,.26,.25,.16,gold,6);
      v.tube(x,4.49,0,.22,.66,.46,plum,7);
      for(const s of signs) v.beam([x,4.01,0],[x-.37,4.96,s*1.09],.098,.12,gold,5,false);
      v.disc(1.14,.142,0,.91,.34,'#f78d9c',8);
      v.tube(5.57,4.52,0,.032,.032,1.30,oak,4,false);
      v.tube(5.57,4.15,0,.21,.34,.26,'!ffb565',6,0,false);
      v.tube(5.57,4.41,0,.34,.20,.26,lemon,6,0,false);
      v.tube(5.57,4.09,0,.20,.21,.13,plum,6);
      v.tube(5.57,3.77,0,.13,.02,.33,tile,5);
      v.glow(5.57,4.36,0,'#ffb05a',1.02);
    }
    b.disc(0,.151,0,.59,.59,gold,12);
    // Upswept edges are sampled separately from the low points at mid-span.
    function roof(s,y,rotation){
      const r=b.local(0,y,0,rotation,s);
      function pt(i,radius,y,k) {
        const a=PI/8+PI*i/16,frac=(i%4-2)/2;
        const reach=radius*(.925+.075*frac*frac);
        return [reach*cos(a),y+k*frac*frac,reach*sin(a)];
      }
      const layers=[[6.64,0,.89],[6.80,.16,.91],[6.64,.34,.91],[5.20,.56,.44],[3.44,1.41,.26],[1.03,3.04,0],[0,3.43,0]];
      for(let i=0;i<32;i++){
        for(let j=0;j<6;j++){
          const low=layers[j],high=layers[j+1],paint=[plum,gold,trim,tile,i%2?tile:'#e96c7e',plum][j];
          if(j===5)r.tri(pt(i,...low),pt(i+1,...low),pt(i,...high),paint);
          else r.quad(pt(i,...low),pt(i+1,...low),pt(i+1,...high),pt(i,...high),paint);
          if(i%4===0&&j>=2&&j<5) r.beam(pt(i,...low),pt(i,...high),.081,.082,gold,4,false);
        }
      }
      r.disc(0,0,0,6.16,6.16,plum,8,PI/8);
    }
    roof(1,5.0,0);roof(.59,7.02,0);
    b.tube(0,8.8,0,.27,.05,1.61,gold,8);
    b.ell(0,9.56,0,.37,.48,.37,lemon,7,3);
    b.glow(0,9.62,0,'#ffde8b',1.30);
  }

  function moonGate(){
    const b=g.local(62,0,75,-.58),grey='#736799',faint='#b5b8d8',
      moon='!a0fbff',quartz='#81b6db';
    b.disc(0,.032,0,5.98,5.98,grey,24);
    b.disc(0,.043,0,5.73,5.73,quartz,24);
    b.disc(0,.054,0,5.38,5.38,'#796fa6',24);
    b.disc(0,.062,0,2.49,2.49,moon,18);
    b.disc(0,.072,0,2.37,2.37,grey,18);
    for(let i=0;i<10;i++){
      const a=PI*.1+i*PI/5,v=b.local(0,0,0,a);
      const H=1.75+.85*cos(i*4);
      const x=5.41;
      env.block(62+x*cos(a-.58),75+x*sin(a-.58),.53);
      v.tube(x,.024,0,.70,.51,.36,grey,5);
      v.tube(x,.35,0,.52,.37,H,faint,5,0,false);
      v.tube(x,H+.34,0,.43,.37,.19,moon,5);
      v.tube(x,H+.51,0,.39,0,.53,quartz,5);
      v.glow(x,H+.43,0,'#97f8ff',.74);
      v.quad([2.7,.08,0],[3.5,.08,-.21],[4.58,.08,0],[3.5,.08,.21],i%2===0?moon:quartz);
    }
    const ring=b.local(0,0,-1,0);
    for(const sign of signs) {
      const x=sign*4.15;
      env.block(62+x*cos(.58)-sin(.58),75-x*sin(.58)-cos(.58),.59);
      ring.tube(x,0,0,.72,.56,1.06,grey,8);
      ring.tube(x,1.01,0,.58,.52,1.60,faint,8);
      ring.tube(x,2.54,0,.62,.60,.21,gold,8);
    }
    function pt(i,r,z) {return [cos(PI*i/18)*r,2.73+sin(PI*i/18)*r,z];}
    for(let i=0;i<18;i++){
      const col=i%2?'#9da6d5':faint;
      ring.beam(pt(i,4.15,0),pt(i+1,4.15,0),.57,.57,col,6);
      for (const s of signs)ring.beam(pt(i,3.96,s*.49),pt(i+1,3.96,s*.49),.071,.071,moon,4,false);
    }
    ring.tube(0,7.12,0,.76,.03,1.89,quartz,6);
    ring.tube(0,7.50,0,.43,0,2.24,moon,6);
    for(const s of signs)ring.beam([s*.84,7.1,0],[s*1.28,8.78,0],.34,0,gold,6);
    ring.tube(0,3.32,0,0,.94,1.72,'#4bcbe7',6);
    ring.tube(0,5.03,0,.94,0,1.26,moon,6);
    ring.glow(0,5,0,'#92eeff',2.50);
    for(let i=0;i<10;i++) {
      const a=i*PI/5;
      ring.ell(1.91*cos(a),4.79+1.82*sin(a),0,.13,.23,.13,'!ffdc88',4,2);
    }
  }
  windmill();roseGarden();moonGate();
};
