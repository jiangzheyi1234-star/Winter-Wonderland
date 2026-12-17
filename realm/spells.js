// Particles and bloom share the player's projection. Occlusion queries only run
// when the player or the world changes, leaving an idle scene inexpensive.
window.createSpells = function(canvas,world) {
  'use strict';
  const ctx=canvas.getContext('2d'), {sin,cos,max,min,abs,PI,random,hypot,floor}=Math;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const snow=Array.from({length:reduced?30:330},()=>[random(),random(),random(),random()*PI*2]);
  const colors=['#8eeeff','#ffb246','#ffda84','#c39bff','#f5fdff','#ffa8d1'];
  const spots=colors.map(c=>{
    const sprite=document.createElement('canvas');sprite.width=sprite.height=96;
    const b=sprite.getContext('2d'),g=b.createRadialGradient(48,48,0,48,48,48);
    for(const [pos,a] of [[0,'ff'],[.15,'ba'],[.32,'69'],[.59,'21'],[1,'00']])g.addColorStop(pos,c+a);
    b.fillStyle=g;b.fillRect(0,0,96,96);return sprite;
  });
  let W,H,F,cam,sy,cy,sp,cp,exterior=true,outline=null;
  const lights=[],motifs=[],bursts=[];
  function project(p){
    const x=p.x-cam.x,y=p.y-cam.y,z=p.z-cam.z;
    const t=x*sy-z*cy,d=t*cp+y*sp;
    if(d<.16)return null;
    const s=F/d;
    return [W*.5+s*(x*cy+z*sy),H*.5-s*(y*cp-t*sp),s];
  }
  function visible(pt,block) {
    const x=pt.x-cam.x,y=pt.y-cam.y,z=pt.z-cam.z,d=hypot(x,y,z);
    if(d<.01)return true;
    const it=world.ray(cam,x/d,y/d,z/d,d-.01);
    return !it||block&&it.x===floor(pt.x)&&it.y===floor(pt.y)&&it.z===floor(pt.z);
  }
  function camera(c,hit){
    cam=c;W=canvas.width;H=canvas.height;F=c.focal;
    sy=sin(c.yaw);cy=cos(c.yaw);sp=sin(c.pitch);cp=cos(c.pitch);
    lights.length=motifs.length=0;outline=null;
    exterior=!world.ray(cam,0,1,0,60);
    for(const l of world.glows) {
      const p=project(l);
      if(!p||p[0]<-50||p[0]>W+50||p[1]<-50||p[1]>H+50||p[2]<F/95||!visible(l,true))continue;
      lights.push([p[0],p[1],min(H*.42,p[2]*(abs(l.power)>7?2.8:1.65)+4),l.power,l.x*11+l.z+l.y]);
    }
    for(const place of world.places){
      const p=project(place);
      if(!p||p[2]<F/19||!visible(place,false))continue;
      motifs.push(p);
    }
    if(hit) {
      const {x,y,z,px,py,pz}=hit;
      const a=x+(px>x),b=y+(py>y),d=z+(pz>z);
      outline=[[0,0],[0,1],[1,1],[1,0]].map(([i,j])=>
        project({x:a+(px===x?i:0),y:b+(py===y?j:0),z:d+(pz===z?(px===x?j:i):0)}));
      if(outline.some(q=>!q))outline=null;
    }
  }
  function spark(x,y,r,c=4) {
    ctx.fillStyle=colors[c];
    ctx.fillRect(x-r,y-r*.15,2*r,r*.3);
    ctx.fillRect(x-r*.15,y-r*1.38,r*.3,2.76*r);
    ctx.fillRect(x-r*.32,y-r*.32,.64*r,.64*r);
  }
  function glow(x,y,r,id){ctx.drawImage(spots[id],x-r,y-r,r*2,r*2);}
  function burst(depth=7,kind='cast',delay=0,side=0,height=0) {
    const t=performance.now()*.001+delay,d=depth;
    const pos={x:cam.x+(sy*cp+cy*side-sy*sp*height)*d,
      y:cam.y+(sp+cp*height)*d,z:cam.z+(-cy*cp+sy*side+cy*sp*height)*d};
    const flakes=[];
    const shift=kind==='gold'?2:kind==='rose'?5:0;
    const n=kind==='dig'?20:reduced?28:102;
    for(let i=0;i<n;i++) {
      const a=2*PI*random(),r=.04+.20*random()**.6;
      flakes.push([cos(a)*r,sin(a)*r*1.1,random()<.65?shift:random()<.4?3:4,random()]);
    }
    bursts.push({pos,t,flakes,shift,kind,d});
    if(bursts.length>16)bursts.shift();
  }
  function festival(){
    burst(4,'gold');
    for(let i=0;i<8;i++)burst(5+random()*5,['rose','cast','gold'][i%3],.36+i*.53,
      (random()-.5)*min(.96,W/F*.64),random()*.36);
  }
  function magic(a,time){
    const p=project(a.pos);if(!p)return;
    const age=time-a.t, dig=a.kind==='dig', delay=dig?0:.22;
    if(age<0)return;
    const size=min(a.d*p[2],H*1.6);
    if(age<delay){
      for(let k=0;k<16;k++){
        const q=max(0,1-age/delay+k*.021);
        const x=p[0]+q*(W*.85-p[0]),y=p[1]+q*(H*.8-p[1])-sin(q*PI)*H*.16;
        ctx.globalAlpha=.8-k*.046;glow(x,y,H*.052,a.shift);spark(x,y,H*.009);
      }
      return;
    }
    const f=(age-delay)/(dig?.55:1.74); if(f>1)return;
    const e=1-(1-f)**4;
    if(!dig){
      ctx.globalAlpha=.66*(1-f)**2;glow(p[0],p[1],size*.29,a.shift);
      ctx.strokeStyle=colors[a.shift];ctx.lineWidth=max(1,H*.0025);
      ctx.beginPath();ctx.arc(p[0],p[1],size*.23*e,0,2*PI);ctx.stroke();
      ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(f*1.1);
      const r=size*(.115+.04*f)*e;
      ctx.strokeStyle='#fffce8';ctx.beginPath();
      for(let i=0;i<6;i++) {
        ctx.rotate(PI/3);ctx.moveTo(0,0);ctx.lineTo(0,r);
        for(const t of [.46,.68]){ctx.moveTo(-r*.18,r*(t+.16));ctx.lineTo(0,r*t);ctx.lineTo(r*.18,r*(t+.16));}
        ctx.moveTo(0,r*.53);ctx.lineTo(r*.28,r*.16);ctx.lineTo(r*.46,r*.265);
      }
      ctx.stroke();ctx.restore();
    }
    for(const [u,v,c,k] of a.flakes){
      const x=p[0]+u*e*size,y=p[1]+(v*e+f*f*.17)*size;
      ctx.globalAlpha=max(0,1-f)*(.6+.37*sin(k*100+f*12));
      glow(x,y,H*(.008+k*.024),c);
      if(dig){ctx.fillStyle=colors[c];ctx.fillRect(x,y,5,5);}
      else spark(x,y,H*(.002+k*.005),c);
    }
  }
  function frame(t,showSelection){
    if(!cam)return;
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation='lighter';
    for(const [x,y,r,l,k] of lights){
      const amber=l>0;
      ctx.globalAlpha=(l===6?.32:l===9?.61:.37)+.06*sin(t*2+k);
      glow(x,y,r,amber?1:0);
      if((l===9||l===-7&&r>32)&&sin(t*2.4+k*12)>.16){
        ctx.globalAlpha=.7*sin(k*12+t*2.4)**3;
        spark(x+.13*r,y-.12*r,min(r*.095,9),4);
      }
    }
    for(const [x,y,s] of motifs){
      const h=y+5*sin(t*2);
      ctx.globalAlpha=.88;glow(x,h,34,1);spark(x,h,11,2);
      ctx.strokeStyle='#ffea9b';ctx.lineWidth=1.4;ctx.beginPath();
      ctx.moveTo(x-12,h);ctx.lineTo(x,h-17);ctx.lineTo(x+12,h);ctx.lineTo(x,h+17);ctx.closePath();ctx.stroke();
    }
    const count=exterior?min(snow.length,roundCount()):min(snow.length,50);
    const wrap=x=>x-floor(x);
    for(let i=0;i<count;i++){
      const [u,v,r,k]=snow[i],speed=.25+r*r;
      const x=W*wrap(u+.034*sin(t*.58+k)-cam.yaw*.63-cam.x*.009*speed);
      const y=H*wrap(v+(reduced?.012:.071)*speed*t+cam.pitch*.75+cam.y*.013*speed);
      const a=.75+r*r*H/315;
      ctx.globalAlpha=.28+.45*(.5+.5*sin(k+t*1.55));
      const col=exterior?4:i%2?0:2;
      if(i%15===0){glow(x,y,a*5,col);spark(x,y,a*2,col);}
      else {ctx.fillStyle=colors[col];ctx.fillRect(x,y,a,a);}
    }
    for(let i=bursts.length-1;i>=0;i--) {
      if(t-bursts[i].t>2.1)bursts.splice(i,1);
      else magic(bursts[i],t);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(showSelection&&outline) {
      ctx.beginPath();for(const p of outline)ctx.lineTo(p[0],p[1]);ctx.closePath();
      ctx.strokeStyle='#082859b8';ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle='#caffff';ctx.lineWidth=1.7;ctx.stroke();
      ctx.fillStyle='#86faff23';ctx.fill();
    }
  }
  function roundCount(){return Math.round(W*H/5000)+50;}
  return {camera,frame,burst,festival};
};
