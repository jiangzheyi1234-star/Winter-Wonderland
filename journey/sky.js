// A baked sky dome, seen through the same orbit camera as the rest of the world.
// Longitudes wrap at north. The moon, stars and meteor are projected separately
// at screen resolution, so fine detail survives the low-cost panorama lookup.
(() => {
  'use strict';
  const {PI,sin,cos,abs,sqrt,floor,max,min,round,exp}=Math;
  const tau=2*PI,N=2048,R=N/4,scale=N/tau,rows=297;
  // Give the narrow band of clouds twice the vertical resolution. Broad
  // gradients need fewer samples, especially near the zenith.
  const rowAngle=j=>(j<54?j:j<202?54+(j-54)*.5:128+(j-202)*1.9)/scale;
  const angleRow=t=>t<54?t:t<128?54+(t-54)*2:202+(t-128)/1.9;
  const sky=new Uint32Array(N*(rows+1));
  const pack=(r,g,b)=>0xff000000|(min(255,b)<<16)|(min(255,g)<<8)|min(255,r);
  const stops=[
    [0,176,180,228],[.06,246,182,199],[.115,255,178,178],[.16,209,146,191],
    [.212,127,118,193],[.275,61,82,165],[.35,29,48,125],[.45,17,31,91],
    [.60,15,24,70],[.80,12,16,57],[.91,11,14,49],[1,11,14,49]
  ];
  const clamp=n=>n<0?0:n>1?1:n;
  const bell=new Float32Array(2048);
  for(let i=0;i<2048;i++)bell[i]=exp(-((i/512)**2));
  const glow=x=>bell[min(2047,abs(x*512)|0)];
  let seed=284145;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function panorama(){
    // Periodic lattice. Every octave spans an integer number of turns, so
    // the cloud brushstrokes meet at north without a visible texture seam.
    const paper=new Float32Array(128*128);
    for(let j=0;j<paper.length;j++)paper[j]=2*rand()-1;
    function wash(x,y){
      const l=floor(x),b=floor(y),f=x-l,g=y-b;
      const u=f*f*(3-2*f),v=g*g*(3-2*g);
      const L=l&127,R=(l+1)&127,B=(b&127)*128,T=((b+1)&127)*128;
      return (paper[B+L]*(1-u)+paper[B+R]*u)*(1-v)+(paper[T+L]*(1-u)+paper[T+R]*u)*v;
    }
    const tones=new Float32Array(3*(rows+1));
    for(let y=0,s=1;y<=rows;y++){
      const el=rowAngle(y);
      while(el>stops[s][0])s++;
      const a=stops[s-1],b=stops[s],f=(el-a[0])/(b[0]-a[0]);
      for(let k=0;k<3;k++)tones[y*3+k]=a[k+1]*(1-f)+b[k+1]*f;
    }
    // Vary the envelope and fold spacing rather than repeating a ray pattern.
    // Everything is a whole number of cycles to keep the meridian invisible.
    for(let i=0;i<N;i++){
      const a=i/scale;
      const warp=a+.041*sin(a*8+.42)+.022*cos(13*a+.81)+.006*sin(32*a);
      const ridge=.365-.101*cos(4*a+1.10)+.043*sin(9*a-1.95)+.015*cos(warp*20+.4);
      const mag=.59+.34*cos(5*a+.76)+.09*cos(14*a);
      const second=ridge+.027+.02*cos(8*a-2)+.016*sin(warp*24);
      const folds=.77+.133*sin(warp*32)+.072*cos(warp*51)+.039*cos(warp*94+.4)+.021*sin(warp*161+1.3);
      const ray=.24*sin(92*warp)+.26*cos(131*warp)+.17*sin(179*a)+.15*cos(320*a)+.12*sin(487*a);
      const filament=ridge-.013+.008*cos(27*warp)+.002*sin(74*a);
      const thread=second+.018+.007*cos(54*a+.4);
      const nebula=.72+.32*sin(2*a+.49);
      const x=128*i/N;
      const ht=.08+.081*folds+.036*sin(warp*13);
      const violet=.526+.057*sin(4*a+.72)+.042*cos(10*a);
      const ink=.53+.28*cos(4*a+.92)+.12*sin(warp*20);
      const warmth=.52+.4*cos(3*a+.9)+.08*sin(11*a);
      const moon=glow(min(abs(a-.252),tau+.252-a)*5.75);
      // Cloud banks: irregular nested contours, a cool shadow, and thin
      // peach-coloured undersides catching the last light below the horizon.
      const twirl=a+.018*sin(18*a)+.006*sin(48*a);
      const brush=(.004*sin(45*twirl)+.002*sin(94*a)+.0012*sin(142*a+.79)+.0006*sin(287*a));
      const cl=.185+.023*sin(5*a-.8)+.011*sin(13*a)+.005*cos(twirl*31)+brush*.36;
      const thick=.021+.019*cos(8*a-.82)+.019*sin(13*a-2.1)+.012*sin(27*twirl)+brush;
      const thin=.24+.022*sin(5*a-1)+.017*sin(12*a+.6)+brush*.26;
      const tw=.004+.002*cos(a*28)+.006*sin(9*a+.8)+brush*.28;
      const billow=.6*sin(85*a)+.4*cos(122*twirl)+.55*sin(33*a);
      const veil=.68+.34*cos(26*a)+.29*sin(63*twirl);
      const cloudHeight=.258+.026*sin(4*a+.71)+.019*cos(12*a+.53)+.01*cos(twirl*25);
      const cloudDepth=1.46+.5*cos(a*13-1.44)+.37*cos(a*21);
      const cloudWarp=1.92*sin(5*a),wispLift=.053+.008*sin(twirl*19),wisps=.26-.33*cos(28*a);
      for(let j=rows;j>=0;j--){
        const t=rowAngle(j),k=j*3;
        let r=tones[k],g=tones[k+1],b=tones[k+2];
        if(t>.29&&abs(t-nebula)<.21){
          // Soft stardust beneath the stars of the galactic band.
          const v=(t-nebula)*19;
          const w=.53*wash(x,v)+.33*wash(2*x,v*2)+.21*wash(x*4,v*4);
          const haze=glow((v+w)*.52)*(.48+.41*w)*clamp(min(.91-t,t-.29,.21-abs(t-nebula))*14);
          r+=haze*23;g+=haze*24;b+=haze*43;
        }
        if(t<.86){
          const d=t-ridge,s=t-second;
          const fade=clamp((.86-t)*5)*(1-moon*.83);
          const light=mag*fade*(.32*glow(d/.021)+.18*glow(d/.009)+
            .57*glow(d/(d<0?.031:ht))*folds+.22*glow(s/(s<0?.013:ht))+.13*glow((d-.095)/.18));
          // A narrow, green lower rim and the fine rays above the curtain.
          const rayGlow=mag*fade*(.24*glow((t-filament)/.005)+.15*glow((t-thread)/.008)+
            (.31*ray+.114*cos(53*warp+7*t))*glow((d-.06)/.097)*clamp(31*d));
          const blue=ink*glow((t-violet)/.09)*fade*(.8+.38*sin(18*a+3*t));
          const haze=glow((t-.19)/.089)*(warmth-.45);
          r+=light*38+blue*46+haze*65+rayGlow*62;
          g+=light*147+blue*32+haze*17+rayGlow*145;
          b+=light*79+blue*77-haze*9+rayGlow*79;
          if(t<.379&&t>.151){
            const y=t*57-cloudWarp;
            const n=wash(x,y)+.48*wash(2*x,2*y)+.27*wash(4*x,4*y)+.136*wash(8*x,8*y)+.064*wash(16*x,16*y);
            // Peach rims on the indigo bank and thin pieces of cirrus torn
            // away by the wind. Vertically compressed noise follows the bank.
            const path=t-cloudHeight;
            const edge=cloudDepth-abs(path*46)+n;
            const envelope=clamp(54*min(.379-t,t-.151))*(1-.75*moon);
            const cloud=clamp(edge*2.8)*clamp(.47*edge+.14)*envelope;
            const relief=clamp(.5-9*path-.34*n);
            const trim=clamp(.43-18*path)*glow((edge-.33)*2.72)*clamp(edge*4)*envelope;
            const wisp=glow((path-wispLift+.011*n)*193)*clamp(wisps+n)*envelope;
            r+=(113+130*relief-r)*cloud*.78+trim*63+31*wisp;
            g+=(115+43*relief-g)*cloud*.78+trim*29+19*wisp;
            b+=(192+17*relief-b)*cloud*.75+trim*26+22*wisp;
          }
          if(t<.34){
            const arc=t-cl;
            const puff=sin(a*38+arc*261)+.5*cos(87*a-arc*380)+.27*sin(254*a+arc*180);
            const u=arc+.004*(puff+billow),v=t-thin+.003*puff;
            const low=clamp((.004+min(u*.93,thick+.005*billow-u))*174)*clamp(21*thick+.14*billow);
            const top=clamp((.002+min(v,tw-v))*280)*clamp(75*tw);
            const depth=clamp(u*21);
            const filigree=glow((v+.004)*730)*clamp(61*tw)+glow((u+.008)*412)*clamp(16*thick);
            const trim=(low*glow(u*116)+top*.65+filigree*.41)*clamp(veil-.32*puff);
            const shade=low*(.56+depth*.24)+top*.16;
            r+=(233-115*depth-r)*shade+trim*64;
            g+=(157-39*depth-g)*shade+trim*45;
            b+=(203-11*depth-b)*shade+trim*21;
          }
        }
        sky[j*N+i]=pack(r,g,b);
      }
    }
  }
  const sphere=(az,el)=>[sin(az)*cos(el),sin(el),cos(az)*cos(el)];
  const moon=sphere(.252,.35),stars=[];
  for(let i=0;i<4200;i++){
    const a=rand()*tau;
    const t=i<3000?Math.asin(rand()):.72+.32*sin(2*a+.49)+.23*(rand()+rand()-1);
    if(t<.148)continue;
    const q=rand(),kind=q>.969?2:q>.78?1:0;
    stars.push([...sphere(a,t),kind,(.26+rand()*.74)*clamp((t-.148)*8.2),rand()*tau]);
  }
  function sheet(w,h=w){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function halo(ctx,x,y,r,stops){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [t,c] of stops)g.addColorStop(t,c);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function paintMoon(){
    const c=sheet(1024),ctx=c.getContext('2d');
    ctx.translate(512,512);
    halo(ctx,0,0,511,[[0,'#fffde7ee'],[.196,'#ffead4ab'],[.223,'#fff0d972'],[.31,'#ffebd93f'],[.53,'#dcd8ff20'],[.81,'#c4cbff09'],[1,'#c4cbff00']]);
    const disc=(x,y,r,fill)=>{
      ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    };
    const pearl=ctx.createLinearGradient(-62,-94,42,88);
    pearl.addColorStop(0,'#fffffa');pearl.addColorStop(.52,'#fffde5');pearl.addColorStop(1,'#ffe7c6');
    disc(0,0,100,pearl);
    ctx.save();ctx.clip();
    // Overlapping basins make a few barely visible, irregular lunar seas.
    for(const [x,y,r] of [[-52,-24,19],[-33,-43,17],[-69,8,13],[-13,14,12],[48,-37,20],[69,-14,13],[40,25,20],[6,61,14]]){
      for(let i=0;i<17;i++){
        const k=rand()*r*1.3,a=rand()*tau;
        disc(x+sin(a)*k,y+cos(a)*k,r*(.2+rand()*.78),'#dda87a09');
      }
    }
    for(let i=0;i<75;i++)disc(185*rand()-92,185*rand()-92,rand()*4+.66,i%3?'#fffdfd8c':'#dcb4972b');
    ctx.restore();ctx.strokeStyle='#fffefaff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,99,0,tau);ctx.stroke();
    return c;
  }
  function paintStar(){
    const c=sheet(96),ctx=c.getContext('2d');
    halo(ctx,48,48,48,[[0,'#fcfdffed'],[.09,'#e5f8ffbb'],[.23,'#bae2ff5a'],[.56,'#92ceff1c'],[1,'#7cbaff00']]);
    ctx.fillStyle='#f9faff';ctx.beginPath();
    for(const [x,y] of [[0,-40],[3,-4],[26,0],[3,4],[0,40],[-3,4],[-26,0],[-3,-4]])ctx.lineTo(48+x,48+y);
    ctx.closePath();ctx.fill();return c;
  }
  const atan=new Float32Array(4097),asin=new Float32Array(16385);
  for(let i=0;i<atan.length;i++)atan[i]=Math.atan(i/4096)*scale;
  for(let i=0;i<asin.length;i++)asin[i]=min(rows,angleRow(Math.asin(i/16384)*scale));
  let buffer,ctx,img,pixels,norm,focus,W,H,mosaic,luna,star,photo;
  let w,h,sy,cy,cp,sp,big=[],lastTime=-1;
  function resize(width,height,focal){
    w=width;h=height;focus=focal;
    const factor=min(1,792/max(w,h));
    W=max(1,round(w*factor));H=max(1,round(h*factor));
    if(!buffer){
      panorama();luna=paintMoon();star=paintStar();
      buffer=sheet(W,H);ctx=buffer.getContext('2d',{alpha:false});
      mosaic=sheet(w,h);photo=mosaic.getContext('2d',{alpha:false});
    }
    buffer.width=W;buffer.height=H;mosaic.width=w;mosaic.height=h;
    img=ctx.createImageData(W,H);pixels=new Uint32Array(img.data.buffer);
    norm=new Float32Array(W*H);
    for(let j=0,k=0;j<H;j++){
      const dy=(H*.5-j-.5)*h/H/focal;
      for(let i=0;i<W;i++,k++){
        const dx=(i+.5-W*.5)*w/W/focal;
        norm[k]=16384/sqrt(1+dx*dx+dy*dy);
      }
    }
  }
  function project(s,pad){
    const z=cy*s[2]+sy*s[0],depth=z*cp+sp*s[1];
    if(depth<.08)return null;
    const d=focus/depth,x=w*.5+d*(cy*s[0]-sy*s[2]),y=h*.5-d*(cp*s[1]-sp*z);
    const e=pad*d;
    if(x< -e||x>w+e||y< -e||y>h+e)return null;
    return [x,y,d];
  }
  window.drawSky=function drawSky(canvas,cam){
    const f=cam.focal;
    if(w!==canvas.width||h!==canvas.height||f!==focus)resize(canvas.width,canvas.height,f);
    sp=sin(cam.pitch);cp=cos(cam.pitch);sy=sin(cam.yaw);cy=cos(cam.yaw);
    const yaw=cam.yaw*scale,step=w/W/f;
    for(let j=0;j<H;++j){
      const dy=(.5*H-j-.5)*h/H/f;
      const vertical=sp+dy*cp,forward=cp-dy*sp;
      const k=j*W;
      if(vertical<=0){pixels.fill(sky[0],k,k+W);continue;}
      const z=abs(forward);
      for(let i=0;i<W*.5;i++){
        const x=(W*.5-i-.5)*step;
        let az=x<=z?atan[(4096*x/z)|0]:R-atan[(4096*z/x)|0];
        if(forward<0)az=N*.5-az;
        const row=((asin[min(16384,vertical*norm[k+i])|0]+.5)|0)*N;
        pixels[k+i]=sky[row+(floor(yaw-az+.5)&(N-1))];
        pixels[k+W-1-i]=sky[row+(floor(yaw+az+.5)&(N-1))];
      }
    }
    ctx.putImageData(img,0,0);photo.drawImage(buffer,0,0,w,h);
    const p=max(.7,min(2,f/735)),m=project(moon,.25);
    big.length=0;
    for(let i=0;i<stars.length;i++){
      const s=stars[i],q=project(s,.02);
      if(!q)continue;
      const [x,y]=q;
      if(m&&(x-m[0])**2+(y-m[1])**2<(.058*m[2])**2)continue;
      const a=s[4],k=s[3];
      if(k===2){
        const r=(6.5+5*a)*p;
        big.push([x,y,r,a,s[5]]);
        photo.globalAlpha=a*.65;
        photo.drawImage(star,x-r,y-r,r*2,r*2);
      }else if(k===1){
        photo.globalAlpha=a;
        photo.drawImage(star,x-4*p,y-4*p,8*p,8*p);
      }
      photo.globalAlpha=a;
      photo.fillStyle=i%9===0?'#ffefae':'#f0f9ff';
      const size=(k===0?.94:1.56)*p;
      photo.fillRect(x-size*.5,y-size*.5,size,size);
    }
    photo.globalAlpha=1;
    if(m){
      const [x,y,d]=m,r=.046*d*5.12;
      photo.drawImage(luna,x-r,y-r,r*2,r*2);
    }
    canvas.getContext('2d').drawImage(mosaic,0,0);
    lastTime=-1;
  };
  let dirty=null;
  function meteor(out,t){
    const u=((t+8)%14)/1.42;
    if(u>=1)return;
    const angle=-.34+(floor((t+8)/14)-1)*2.39;
    const at=k=>sphere(angle+k*.46,.416-k*.188+.015*sin(angle));
    const a=project(at(u),.22),b=project(at(u-.33),.22);
    if(!a||!b)return;
    const [x,y,d]=a,[x0,y0]=b,r=max(6,d*.014);
    const grad=out.createLinearGradient(x,y,x0,y0);
    grad.addColorStop(0,'#ffffedfa');grad.addColorStop(.3,'#d3fdffa0');grad.addColorStop(1,'#82c4ff00');
    out.globalAlpha=.85*sin(u*PI);out.strokeStyle=grad;out.lineWidth=max(1,d*.0017);
    out.beginPath();out.moveTo(x,y);out.lineTo(x0,y0);out.stroke();
    out.drawImage(star,x-r,y-r,r*2,r*2);
    dirty=[min(x,x0)-r-2,min(y,y0)-r-2,abs(x-x0)+2*r+4,abs(y-y0)+2*r+4];
  }
  // Repaint just the previous sparkle footprints, not the whole sky dome.
  window.animateSky=function(canvas,t){
    if(!mosaic||!Number.isFinite(t)||abs(t-lastTime)<.04)return;
    const out=canvas.getContext('2d');
    out.save();
    const restore=(x,y,d,e)=>{
      const a=max(0,floor(x)),b=max(0,floor(y)),u=min(w,Math.ceil(x+d))-a,v=min(h,Math.ceil(y+e))-b;
      if(u>0&&v>0)out.drawImage(mosaic,a,b,u,v,a,b,u,v);
    };
    if(lastTime>=0){
      if(dirty)restore(...dirty);
      for(const [x,y,r] of big)restore(x-r-1,y-r-1,r*2+2,r*2+2);
    }
    dirty=null;lastTime=t;
    for(const [x,y,r,a,p] of big){
      out.globalAlpha=a*(.36+.28*sin(p+t*1.92));
      out.drawImage(star,x-r,y-r,r*2,r*2);
    }
    meteor(out,t);
    out.restore();
  };
})();
