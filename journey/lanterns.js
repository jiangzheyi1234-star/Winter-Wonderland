// The lanterns follow the wind above the lake and beyond the market square.
// The two ends of each flight taper away before the lantern loops back.
(() => {
  'use strict';
  const {sin,cos,PI,min,max,hypot}=Math;
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const routes=[
    // x, z, initial phase, wind across X, drift along Z, launch height
    [-7,-14,.14,-5.4,-9,3.1], [7,-21,.07,7.4,-8,3.9],
    [-21,-24,.32,-14,-10,4.1],[23,-11,.27,11,-13,4.4],
    [-18,84,.15,9,9,6.8],[14,82,.39,-11,11,6.6]
  ];
  const rose=[248,63,50],blush=[255,104,59],flame=[255,222,109],gold=[255,159,35];
  const ribs=Array.from({length:6},(_,i)=>[cos(i*PI/3),sin(i*PI/3)]);
  function light(g,phase,close){
    const ring=(r,y)=>ribs.map(([c,s])=>g.p(c*r,y,s*r));
    const base=ring(.212,-.369),waist=ring(.31,-.162),rim=ring(.35,.299);
    const peak=g.p(0,.387,0),ember=g.p(0,-.446,0);
    const pane=(a,b,c,x,y,z)=>g.sink.add(a,b,c,x,y,z,13);
    for(let i=0;i<6;i++){
      const j=(i+1)%6,paper=i%2?rose:blush;
      pane(ember,base[j],base[i],flame,gold,gold);
      pane(base[i],base[j],waist[j],gold,gold,flame);
      pane(base[i],waist[j],waist[i],gold,flame,flame);
      pane(waist[i],waist[j],rim[j],flame,flame,paper);
      pane(waist[i],rim[j],rim[i],flame,paper,paper);
      pane(rim[i],rim[j],peak,paper,paper,gold);
      if(close){
        // Four-point apertures cut into the silk of each panel.
        const a=g.local(0,0,0,(i-1)*PI/3);
        const lo=[0,-.138,.273],hi=[0,.217,.301],left=[-.034,.066,.288],right=[.034,.066,.288];
        a.quad(lo,left,hi,right,'!fffbbe');
        a.quad([-.126,.055,.289],[0,.085,.293],[.126,.055,.289],[0,.029,.287],'!fff7ae');
      }
    }
    g.glow(0,-.09,0,'#ff942f',2.37+.17*sin(phase));
    const dx=.10*sin(phase),dz=.10*cos(phase);
    g.tri([-.023,-.4,0],[.023,-.4,0],[dx,-.81,dz],'!ffb03b');
    g.tri([0,-.4,-.023],[0,-.4,.023],[dx,-.81,dz],'!ffcc47');
    if(close){
      g.tube(0,-.394,0,.214,.227,.046,'#cd8832',6,0,false);
      g.ell(dx,-.776,dz,.046,.096,.046,'!fff3a0',4,2);
    }
  }
  window.drawWishes=function(g,cam,time){
    if(cam.macro>.8)return;
    const t=calm?5:time,sy=sin(cam.yaw),cy=cos(cam.yaw),sp=sin(cam.pitch),cp=cos(cam.pitch);
    let n=0;
    for(const [x,z,start,dx,dz,alt] of routes)for(let i=0;i<5;i++){
      const seed=(++n)*2.39996;
      const u=(start+i*.2+.053*cos(seed)+t*(.015+.002*sin(seed)))%1;
      const phase=seed+t*.67;
      const X=x+dx*u+3.29*sin(seed)+.67*sin(phase*.61);
      const Y=alt+28*u+.22*sin(phase);
      const Z=z+dz*u+3.72*cos(seed)+.56*cos(phase*.59);
      const a=X-cam.x,b=Y-cam.y,c=Z-cam.z;
      if((a*sy-c*cy)*cp+b*sp<.6)continue;
      const d=hypot(a,b,c);
      const k=min(1,u*10,(1-u)*7,(157-d)/25,(d-1)/2);
      if(k<=0)continue;
      const size=(1.04+.205*sin(seed*2.07))*k*k*(3-2*k);
      light(g.local(X,Y,Z,seed+t*.21,size),phase,d<22);
    }
  };
})();
