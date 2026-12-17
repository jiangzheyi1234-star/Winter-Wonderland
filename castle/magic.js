// The artwork stays visible even without Canvas or WebGL.
(() => {
  'use strict';
  const canvas=document.getElementById('magic'), c=canvas.getContext('2d');
  if (!c) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {PI,sin,cos,random,min,max,floor}=Math, turn=PI*2;
  const sample=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const limit=(a,cap=1)=>min(cap,max(0,a));
  const mod=(x,n)=>((x%n)+n)%n;
  const hues=['#66ddff','#c1a1ff','#ffbb54','#edfaff','#ff96d0'];
  function sprite(color,soft) {
    const el=document.createElement('canvas');
    el.width=el.height=96;
    const b=el.getContext('2d');
    const g=b.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,soft?color:'#fff');
    g.addColorStop(soft ? 0.16 : .09,soft?color+'ae':'#ffffffe0');
    g.addColorStop(soft ? 0.5 : .25,color+(soft?'4b':'87'));
    g.addColorStop(1,color+'00');
    b.fillStyle=g; b.fillRect(0,0,96,96);return el;
  }
  const dots=hues.map(x=>sprite(x,false)), fog=hues.map(x=>sprite(x,true));
  function light(x,y,r,color,opacity,soft=false,ry=r) {
    if (opacity<.01 || r<.3) return;
    c.globalAlpha=min(1,opacity);
    c.drawImage((soft?fog:dots)[color],x-r,y-ry,r*2,ry*2);
  }
  let w,h,dpr,scene=0,snow=!reduced.matches,t=0,last=0;
  let flakes=[],motes=[],sparks=[],spells=[],comets=[],lanterns=[],dance=-20;
  const sky=sample(70,()=>[random(),random()*.42,random()*50,random()*4]);
  let box, pulse = -1;
  function resize(){
    w=innerWidth; h=innerHeight;
    dpr=min(devicePixelRatio||1,1.8,max(1,Math.sqrt(2800000/(w*h))));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);
    const narrow=(scene===0 || scene===3) && w/h<=.8;
    const a=narrow ? (scene===3 ? 2/3 : 863/1823) : 1672/941;
    const width=max(w,h*a),height=width/a;
    box={x:(w-width)*.5,y:(h-height)*(scene===0 ? (narrow ? .46 : .05) : .5),width,height,narrow};
    const area=min(1.9,w*h/950000);
    flakes=sample(Math.round(72+area*158),()=>({
      x:random()*(w+60), y:random()*(h+60), z:random()**2, phase:random()*turn
    }));
    motes=sample(Math.round(24+area*40),()=>[random(),random(),random()*10]);
  }
  resize();addEventListener('resize',resize);
  function spark(x,y,vx,vy,col=0,size=7,life=1,gravity=22) {
    if (sparks.length>=560) return;
    sparks.push({x,y,vx,vy,col,size,life,age:0,gravity});
  }
  function burst(x,y,col,count=42) {
    if (reduced.matches) count=6;
    for(let j=0;j<count;j++){
      const a=random()*turn,s=(random()**2*175+25)*(reduced.matches ? 0.15 : 1);
      spark(x,y,s*cos(a),s*sin(a),random()<.33?3:col,4+random()*11,.48+random()*1.25,80);
    }
  }
  const anchor=(x,y)=>[box.x+x*box.width,box.y+y*box.height];
  function illumination(){
    const k=sin(t*2.2);
    if(scene!==1){
      for(const [px,py,p,r] of sky) {
        const a=sin(t*.9+p)*.5+.5;
        light(px*w,py*h,r+2,3,.78*a**5);
      }
    }
    if (!scene) {
      const {narrow}=box;
      // Light dancing over the aurora and over the face of the ice.
      for (let j=0;j<26;j++){
        const x=(j+.5)/26;
        const y=(narrow ? 0.26 : .167)+sin(x*11+.48*t)*.038+cos(x*27-t*.29)*.015;
        light(x*w,y*h,.058*w,j%4?0:1,.10*(1+sin(t*.65+j)),true,h*(.15+sin(j*19+t*.5)*.045));
      }
      const torches=narrow?[[.103,.72],[.266,.617],[.386,.594]]:[[.054,.69],[.329,.67],[.398,.66],[.427,.655]];
      for(let i=0;i<torches.length;i++){
        const [x,y]=torches[i];
        for(const fx of [x,1-x]) {
          const [px,py]=anchor(fx,y),size=box.height*(i===0 ? 0.095 : .053);
          if(px<-size||px>w+size)continue;
          light(px,py,size,2,.31+.12*sin(2*t+i)+.045*sin(t*7-i),true);
        }
      }
      const [cx,cy]=anchor(.5,narrow ? 0.53 : .572);
      light(cx,cy,h*.114,2,.26+.12*k,true);
      const [sx,sy]=anchor(.5,narrow ? 0.425 : .376);
      light(sx,sy,h*.07,0,.42+.24*sin(t*1.5));
      for (let i=0;i<42;i++) {
        const p=mod(t*.24+i*.024,1),x=cx+sin(i*4.4+t+p*7)*p*.083*h;
        light(x,cy+h*(.085+p*.32),h*(.008+.025*p),i%3?3:2,.36*sin(PI*p),false,1.6+.9*sin(i+t));
      }
    } else if (scene===3) {
      const yTop=box.narrow ? .137 : .099;
      const foot=box.narrow ? .565 : .614;
      const [sx,sy]=anchor(.5,yTop);
      light(sx,sy,h*.135,0,.42+.19*k,true);
      for (let j=0;j<96;j++){
        const p=j/96, a=p*turn*6+t*.32;
        const x=w*.5+sin(a)*p*box.height*(box.narrow ? .133 : .18);
        const y=box.y+(yTop+p*(foot-yTop))*box.height;
        light(x,y,3+(1+cos(a))*4,j%2?0:2,(.47+.38*sin(t*2.3+j))*(cos(a)>0?1:.26));
      }
      light(w*.5,anchor(.5,foot+.018)[1],box.height*.116,2,.25+.12*k,true,box.height*.052);
    } else if (scene===1) {
      light(w*.5,anchor(.5,.13)[1],h*.23,2,.13+.06*k,true);
      light(w*.5,h*.769,w*.29,1,.19+.05*k,true,.062*h);
    } else {
      const [x,y]=anchor(.5,.48);
      light(x,y,h*.127,2,.35+.27*k,true);
      for(let i=0;i<32;i++){
        const a=t*.67+i*turn/32;
        light(x+cos(a)*h*.143,y+sin(a-.74)*h*.089,4+3.8*sin(i*2+t),2,.82);
      }
    }
    for(const [px,py,seed] of motes) {
      const a=(sin(seed*9.32+t*.98)+1)*.5;
      light(px*w+16*sin(t*.5+seed),(.87-mod(py*.62+t*.018,.62))*h,4+seed*.9,seed>4?2:0,a*.8);
    }
  }
  function snowfall(dt){
    const wind=sin(t*.45)*13;
    for (const f of flakes){
      const z=f.z, speed=18+z*52;
      f.y=mod(f.y+dt*speed,h+60);
      f.x=mod(f.x+dt*(wind-9+sin(t*.85+f.phase)*(9+18*z)),w+60);
      const x=f.x-30,y=f.y-30,alpha=.4+.4*z+.18*sin(f.phase+t);
      if(z>.94) light(x,y,z*8.2,3,alpha*.86,true);
      else {
        c.globalAlpha=alpha; c.fillStyle='#f2fcff';
        c.beginPath();c.arc(x,y,.62+z*1.78,0,turn);c.fill();
      }
    }
  }
  // Grow each arm and its two tiers of lateral ice branches from the touch.
  function crystal({x,y,angle,radius,age,col}) {
    const k=limit(age/.78),grow=reduced.matches?1:1-(1-k)**3;
    const opacity=limit((2.45-age)/1.35);
    const r=radius*grow;
    light(x,y,r*1.65,col,.39*opacity,true);
    c.save();c.translate(x,y);c.rotate(angle+(reduced.matches?0:k*.13));
    c.globalAlpha=opacity;
    c.lineCap=c.lineJoin='round';
    c.beginPath();
    for(let i=0;i<6;i++) {
      c.rotate(PI/3);c.moveTo(0,0);c.lineTo(0,-r);
      for(const p of [.19,.48,.71]){
        const b=radius*min(.21,max(0,grow-p)*.78),y0=-radius*p;
        for(const sign of [-1,1]){
          c.moveTo(0,y0);c.lineTo(sign*b,y0-b);
          if (p===.48){
            c.moveTo(sign*b*.6,y0-b*.6);c.lineTo(sign*b*1.15,y0-b*.58);
            c.moveTo(sign*b*.6,y0-b*.6);c.lineTo(sign*b*.6,y0-b*1.25);
          }
        }
      }
      c.moveTo(0,-r*.16);c.lineTo(r*.18,-r*.312);c.lineTo(r*.139,-r*.08);
    }
    c.strokeStyle=hues[col]+'a3';c.lineWidth=5;c.shadowColor=hues[col];c.shadowBlur=13;c.stroke();
    c.shadowBlur=0;c.strokeStyle='white';c.lineWidth=1.6;c.stroke();
    c.restore();
    light(x,y,r*.32,3,opacity);
  }
  function butterflies(dt) {
    const a=t-dance, extra=a<6&&scene===1;
    const count=extra?10:scene===1?5:scene===0?3:2;
    const size=min(w,h);
    for(let i=0;i<count;i++){
      const b=i*2.49+t*(.39+.06*(i%4)),z=.5+.5*sin(b*1.51);
      let x=w*(.5+.34*cos(b)),y=h*(.56+.155*sin(b*1.42)+.018*cos(t*2+i));
      if (extra) {
        const k=limit(a*1.2)*limit(6-a),p=b*2.1;
        x+=(w*.5+size*.223*sin(p)**3-x)*k;
        y+=(h*.444-size*.015*(13*cos(p)-5*cos(2*p)-2*cos(3*p)-cos(4*p))-y)*k;
      }
      // Give the couple's faces room even during the heart formation.
      const faceWidth=min(h,w*1.87)*.09;
      if (scene===1 && Math.abs(x-w*.5)<faceWidth*1.7) {
        const q=limit(1.7-Math.abs(x-w*.5)/faceWidth);
        const yFace=h*.77-min(h*.44,w*.84)*.84;
        const p=limit(1.7-Math.abs(y-yFace)/faceWidth);
        y-=q*p*faceWidth*1.1;
      }
      const tone=scene===1?(i%2?1:2):i%3;
      const s=min(54,max(29,size*.062))*(.45+z*.55);
      if(random()<dt*16) spark(x,y,(random()-.5)*23,8+random()*12,tone,random()*6+2,.94,8);
      light(x,y,s*.95,tone,.38,true);
      c.globalAlpha=.95;
      window.frostWings?.(c,x,y,s,t+i*.57,.37*sin(b*2.8)+.16*sin(3*t+i),tone);
    }
    if (extra) {
      const k=limit(a)*limit(6-a);
      for (let i=0;i<136;i++) {
        const p=i/136*turn+a*.3;
        light(w*.5+size*.223*sin(p)**3,h*.444-size*.015*(13*cos(p)-5*cos(2*p)-2*cos(3*p)-cos(4*p)),3+4*(1+sin(p*11+t*4)),i%2?4:2,k*.75);
      }
    }
  }
  function meteor(x,y,age=0) {
    if(comets.length<24)comets.push({x,y,age,speed:min(840,w*.6)*(random()*.45+.85),dir:x>w*.5?-1:1});
  }
  function stars(dt){
    for(const f of comets) {
      f.age+=dt;if(f.age<0) continue;
      const len=min(f.age,.32)*f.speed;
      const x=f.x+f.speed*f.age*f.dir,y=f.y+f.speed*f.age*.49;
      const tx=x-len*f.dir,ty=y-len*.49;
      const g=c.createLinearGradient(x,y,tx,ty);
      g.addColorStop(0,'#ffffff');g.addColorStop(.28,'#c1e9ff80');g.addColorStop(1,'#73deff00');
      c.globalAlpha=limit((1.12-f.age)*1.6);
      c.strokeStyle=g;c.lineWidth=1.8;
      c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();
      light(x,y,12,3,c.globalAlpha);
    }
    comets=comets.filter(f=>f.age<1.12);
  }
  function lantern(dt) {
    for(const l of lanterns) {
      l.age+=dt;const a=l.age;
      if (a<0) continue;
      const x=w*(l.x+sin(a*.65+l.x*7)*.046),y=h*(l.y-a*l.v);
      const s=l.size*(1-.064*a);
      if(y<-h*.1||s<=0)continue;
      if (random()<dt*28) spark(x,y+15*s,random()*18-9,15,2,random()*9+3,.9);
      light(x,y,s*112,2,.69,true);
      c.save(); c.translate(x,y);c.scale(s,s);c.rotate(sin(a*1.5)*.10);
      const g=c.createLinearGradient(0,-36,0,32);
      g.addColorStop(0,'#fe7638');g.addColorStop(.48,'#ffd163');g.addColorStop(.87,'#fffeb4');g.addColorStop(1,'#e68529');
      c.globalCompositeOperation="source-over";c.fillStyle=g;c.strokeStyle='#fff8c7';c.lineWidth=1.4;
      c.globalAlpha=1;c.beginPath();c.moveTo(-24,-28);c.quadraticCurveTo(0,-40,24,-28);c.lineTo(15,26);c.quadraticCurveTo(0,33,-15,26);c.closePath();c.fill();c.stroke();
      c.strokeStyle='#ffa334';c.beginPath();c.ellipse(0,26,15,3,0,0,turn);c.stroke();
      c.beginPath();c.moveTo(-14,-31);c.lineTo(-8,25);c.moveTo(14,-31);c.lineTo(8,25);c.stroke();
      c.restore();light(x,y+s*19,s*34,2,.76);
    }
    lanterns=lanterns.filter(l=>l.age<14);
  }
  function render(dt) {
    c.clearRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    illumination();
    if(!reduced.matches) {
      if(scene!==1 && random()<dt*.093) meteor(random()*w,h*random()*.18);
      stars(dt);lantern(dt);
    }
    // Curl light into the gate until the new scene takes its place.
    if(pulse>=0) {
      const k=limit((performance.now()-pulse)/630);
      if(k===1) pulse=-1;
      const radius=(1-k)**2*Math.hypot(w,h)*.59;
      for(let arm=0;arm<5;arm++){
        for(let j=0;j<32;j++){
          const a=arm*turn/5+4*k-.018*j;
          const r=radius+j*h*.0035;
          light(w*.5+r*cos(a),h*.54+r*sin(a),5+(32-j)*.35,arm%2?0:3,(1-j/32)*k);
        }
      }
    }
    c.globalCompositeOperation='source-over';
    if (snow) snowfall(dt);
    if (!reduced.matches) butterflies(dt);
    for (const spell of spells){ spell.age+=dt;crystal(spell); }
    spells=spells.filter(s=>s.age<2.45);
    c.globalCompositeOperation='lighter';
    for (const p of sparks) {
      p.age+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=p.gravity*dt;
      const a=limit(1-p.age/p.life);
      light(p.x,p.y,p.size*(.5+.7*a),p.col,a);
    }
    sparks=sparks.filter(p=>p.age<p.life);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  let loop;
  function tick(now){
    if(document.hidden) return;
    const quiet=reduced.matches&&!snow;
    const diff=now-last;
    if(diff>=(quiet?55:1000/60-1)){
      const dt=limit(diff/1000,.075);last=now;t+=dt;render(dt);
    }
    if(!quiet||spells.length||sparks.length) loop=requestAnimationFrame(tick);
    else loop=null;
  }
  function wake(){ if(!loop&&!document.hidden){last=performance.now()-65;loop=requestAnimationFrame(tick);} }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){ cancelAnimationFrame(loop);loop=null; }
    else wake();
  });
  reduced.addEventListener?.('change',()=>{ snow=!reduced.matches;wake(); });
  addEventListener('resize',wake);
  wake();
  let lastMark=-1,px,py;
  window.winterMagic={
    get snow(){return snow;},
    set snow(value){snow=value;wake();},
    portal() { pulse=performance.now();wake(); },
    setScene(n) {
      pulse=-1;
      scene=n;sparks=[];spells=[];comets=[];lanterns=[];dance=-20;
      resize();wake();
      if(n===1) dance=t;
      if(n===2) meteor(w*.32,h*.14);
    },
    touch(x,y){ px=x;py=y;burst(x,y,scene,13);wake(); },
    trail(x,y,down){
      if (reduced.matches) return;
      const dx=x-px,dy=y-py;
      const count=min(12,Math.ceil(Math.hypot(dx,dy)/(down?4:12)));
      for(let i=1;i<=count;i++){
        spark(px+dx*i/count,py+dy*i/count,random()*24-12,-random()*25,random()>.45?scene:3,3+random()*(down?11:6),down ? 0.96 : .55,43);
      }
      if(down&&t-lastMark>.17){ lastMark=t;this.freeze(x,y,16+random()*18); }
      px=x;py=y;
    },
    freeze(x,y,radius) {
      if(spells.length>=14) spells.shift();
      spells.push({x,y,age:0,angle:random()*turn,radius,col:scene===2?2:floor(random()*2)});
      wake();
    },
    cast(x,y){
      burst(x,y,scene);
      if (scene===1 && Math.abs(x-w/2)<min(w*.44,h*.27) && y>h*.32 && y<h*.79 && !reduced.matches) dance=t;
      else if(scene===2 && !reduced.matches) {
        for(let i=0;i<6;i++) meteor(i?random()*w:x,i?random()*h*.23:y,-.23*i);
      } else this.freeze(x,y,min(w,h)*.084+18);
      wake();
    },
    launch() {
      if(reduced.matches){ this.freeze(w/2,h*.48,85);return; }
      burst(w*.5,h*.48,2,65);
      lanterns=sample(11,i=>i?{x:random(),y:.79,v:.086+random()*.064,size:.24+random()*.38,age:-.3*i}:{x:.5,y:.52,v:.071,size:1.1,age:0});
      for(let i=0;i<14;i++) meteor(random()*w,random()*h*.22,-1.75-i*.32);
      wake();
    }
  };
})();
