// The sky is fixed to the same axes as the terrain. Precompute a seamless
// cylindrical aurora, then follow view rays into it when the camera turns.
(() => {
  'use strict';
  const { PI,sin,cos,abs,sqrt,floor,max,min,round }=Math;
  const TAU=2*PI, degree=PI/180;
  const N=2048, R=N/4, scale=N/TAU;
  const sky=new Uint32Array(N*(R+1));
  const colors=[
    [0,198,222,255],[4,255,191,187],[8,222,167,231],[13,118,127,216],
    [20,49,95,184],[27,35,65,144],[38,11,19,64],[56,12,17,54],[90,6,12,40]
  ];
  const base=new Float32Array((R+1)*3);
  const pack=(r,g,b)=>0xff000000|(min(255,b)<<16)|(min(255,g)<<8)|min(255,r);
  const gaussian=new Float32Array(2048);
  for(let i=0;i<2048;++i) gaussian[i]=Math.exp(-((i/512)**2));
  const glow=q=>gaussian[min(2047,abs(q*512)|0)];
  let seed=19194;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  function panorama(){
    let stop=1;
    for(let j=0;j<=R;j++){
      const el=j*90/R;
      while(el>colors[stop][0])stop++;
      const from=colors[stop-1],to=colors[stop];
      const k=(el-from[0])/(to[0]-from[0]);
      for(let c=0;c<3;c++)base[j*3+c]=from[c+1]*(1-k)+to[c+1]*k;
    }
    for(let i=0;i<N;i++){
      const a=i/scale;
      // Two differently coloured curtains undulate at different altitudes.
      const wave=.305-.089*cos(5*a+.28)+.036*sin(11*a-.65)+.015*sin(20*a+.18);
      const upper=.44-.09*cos(4*a-1.15)+.037*sin(10*a+1.25)+.011*sin(17*a);
      const phase=a+.023*sin(9*a)+.004*sin(37*a);
      const comb=.56+.2*sin(74*phase)+.12*sin(174*phase)+.09*sin(321*phase);
      const ray=.44+.23*sin(103*a+.4)+.195*sin(170*a)+.121*sin(212*a-.6);
      const intensity=.72-.15*cos(a*6)+.14*sin(9*a);
      const height=.105+.061*comb+.029*sin(23*a);
      const pink=.69+.29*sin(a*5-1.4);
      const plume=.54+.21*sin(a*7)+.14*cos(a*13);
      const cloud=.24+.21*cos(7*a)+.22*sin(20*a)+.15*cos(a*31);
      const moonlight=glow((a-21*degree)*6);
      for(let j=0;j<=R;j++){
        const t=j/scale, d=t-wave, v=t-upper;
        // A soft lower bloom, a concentrated rim and long upward filaments.
        const edge=glow(d*(d<0?39:18));
        const stream=glow(d/(d<0?.057:height));
        const shade=1-.81*moonlight*glow((t-16*degree)*9);
        const body=intensity*(.40*edge+stream*(.37+.72*comb))*shade;
        const tail=glow((d-.097)/.152)*comb*intensity;
        const violet=plume*(.50*glow(v*23)+(.47+ray)*glow(v/(v<0?.077:.164)))*shade;
        const mist=glow((t-.117)*12)*cloud;
        const k=3*j;
        sky[j*N+i]=pack(base[k]+body*15+tail*10+violet*pink*100+mist*25,
          base[k+1]+body*173+tail*32+violet*32+mist*9,
          base[k+2]+body*101+tail*41+violet*128+mist*14);
      }
    }
  }

  // Points sampled directly on the celestial sphere, including a narrow
  // stream of distant stardust. The larger stars have a tiny diamond bloom.
  const stars=[];
  for(let i=0;i<3100;i++){
    const a=rand()*TAU;
    const el=i<2350 ? Math.asin(rand()) :
      .77+.36*sin(a*2+1.9)+.27*(rand()+rand()-1);
    if(el<.12)continue;
    const size=rand();
    stars.push([sin(a)*cos(el),sin(el),cos(a)*cos(el),
      size>.982?2:size>.81?1:0, (.28+rand()*.72)*min(1,(el-.12)*4)]);
  }
  const moon=[sin(21*degree)*cos(16*degree),sin(16*degree),cos(21*degree)*cos(16*degree)];
  function crescent(ctx,x,y,r){
    const glow=ctx.createRadialGradient(x,y,0,x,y,4*r);
    glow.addColorStop(0,'#fff5c563');
    glow.addColorStop(.22,'#ffedcd55');
    glow.addColorStop(.53,'#bdcfff30');
    glow.addColorStop(1,'#a2aeff00');
    ctx.fillStyle=glow;ctx.fillRect(x-4*r,y-4*r,r*8,r*8);
    const size=r/14;
    // Offset occluder leaves the upper and lower horns of a pixel crescent.
    for(let j=-14;j<14;j++){
      ctx.fillStyle=j>10?'#ffe5ad':j>5?'#fff6d4':'#fffef2';
      for(let i=-14;i<14;i++){
        const u=i+.5,v=j+.5;
        if(u*u+v*v>196||(u+4.8)**2+(v+3.6)**2<171)continue;
        ctx.fillRect(round(x+i*size),round(y+j*size),
          round(x+(i+1)*size)-round(x+i*size),round(y+(j+1)*size)-round(y+j*size));
      }
    }
  }
  const atan=new Float32Array(4097), asin=new Float32Array(16385);
  for(let i=0;i<atan.length;i++)atan[i]=Math.atan(i/4096)*scale;
  for(let i=0;i<asin.length;i++)asin[i]=Math.asin(i/16384)*scale;
  let buffer,ctx,img,pixels,norm,focus,W,H;
  function resize(canvas,focal){
    const factor=min(1,704/max(canvas.width,canvas.height));
    W=max(1,round(canvas.width*factor));H=max(1,round(canvas.height*factor));
    focus=focal;
    if(!buffer){
      panorama();
      buffer=document.createElement('canvas');
      ctx=buffer.getContext('2d',{alpha:false});
    }
    buffer.width=W;buffer.height=H;
    img=ctx.createImageData(W,H);
    pixels=new Uint32Array(img.data.buffer);
    norm=new Float32Array(W*H);
    for(let j=0,k=0;j<H;j++){
      const dy=(H*.5-j-.5)*canvas.height/H/focal;
      for(let i=0;i<W;i++,k++){
        const dx=(i+.5-W*.5)*canvas.width/W/focal;
        norm[k]=16384/sqrt(1+dx*dx+dy*dy);
      }
    }
  }
  let lastWidth,lastHeight;
  window.drawSky=function drawSky(canvas,cam){
    const w=canvas.width,h=canvas.height,f=cam.focal;
    if(w!==lastWidth||h!==lastHeight||f!==focus) {
      resize(canvas,f);lastWidth=w;lastHeight=h;
    }
    const out=canvas.getContext('2d');
    const sp=sin(cam.pitch),cp=cos(cam.pitch),sy=sin(cam.yaw),cy=cos(cam.yaw);
    const yaw=cam.yaw*scale;
    const step=w/W/f;
    for(let j=0;j<H;++j){
      const dy=(.5*H-j-.5)*h/H/f;
      const vertical=sp+dy*cp,forward=cp-dy*sp;
      const k=j*W;
      if(vertical<=0){
        pixels.fill(sky[0],k,k+W);
        continue;
      }
      const z=abs(forward);
      // Opposite pixels share an elevation and mirrored azimuths.
      for(let i=0;i<W*.5;i++){
        const x=(W*.5-i-.5)*step;
        let az=x<=z ? atan[(4096*x/z)|0] : R-atan[(4096*z/x)|0];
        if(forward<0)az=N*.5-az;
        const row=((asin[min(16384,vertical*norm[k+i])|0]+.5)|0)*N;
        pixels[k+i]=sky[row+(floor(yaw-az+.5)&(N-1))];
        pixels[k+W-1-i]=sky[row+(floor(yaw+az+.5)&(N-1))];
      }
    }
    ctx.putImageData(img,0,0);
    out.save();out.imageSmoothingEnabled=true;
    out.drawImage(buffer,0,0,w,h);
    const starScale=max(1,round(f/540));
    let mx=null,my=null,mr=null;
    for(let i=-1;i<stars.length;i++){
      const s=i<0?moon:stars[i],z=cy*s[2]+sy*s[0],depth=z*cp+sp*s[1];
      if(depth<.08)continue;
      const x=round(w*.5+f*(cy*s[0]-sy*s[2])/depth);
      const y=round(h*.5-f*(cp*s[1]-sp*z)/depth);
      if(i<0){mx=x;my=y;mr=.037*f/depth;continue;}
      if(x<0||x>w||y<0||y>h)continue;
      if(mx!==null && (x-mx)**2+(y-my)**2<mr*mr*1.35)continue;
      const p=starScale;
      out.globalAlpha=s[4];
      if(s[3]===2) {
        out.fillStyle='#92ccff52';
        out.fillRect(x-4*p,y-p,9*p,3*p);
        out.fillRect(x-p,y-4*p,3*p,9*p);
        out.fillStyle='#d5eeff';
        out.fillRect(x-3*p,y,7*p,p);out.fillRect(x,y-3*p,p,7*p);
      }
      out.fillStyle=i%7===0?'#ffeac1':'#f0f9ff';
      const r=s[3]?p*2:p;
      out.fillRect(x,y,r,r);
    }
    out.globalAlpha=1;
    if(mx!==null && mx>=-4*mr&&mx<=w+4*mr&&my>=-4*mr&&my<=h+4*mr) crescent(out,mx,my,mr);
    out.restore();
  };
})();
