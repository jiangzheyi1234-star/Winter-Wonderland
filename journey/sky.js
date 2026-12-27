// Morning light over the valley. Build the equirectangular painting once;
// camera movement only changes which part of the dome each pixel looks at.
(() => {
  'use strict';
  const {PI,sin,cos,atan,tan,abs,sqrt,floor,max,min,round,exp}=Math;
  const tau=2*PI,N=window.matchMedia?.("(pointer: coarse)")?.matches?4096:6144,scale=N/tau,rows=round(scale*.82);
  const sunAz=.411,sunEl=.251;
  let sky;
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const mix=(a,b,k)=>a+(b-a)*k;
  const pack=(r,g,b)=>0xff000000|(min(255,b+.5)<<16)|(min(255,g+.5)<<8)|min(255,r+.5);
  const rowAt=t=>t*scale;
  // Three paintings meet on the dome of the sky. A few degrees of
  // overlap hide the joins. The terrain and all trees within the valley
  // are still 3D, so they travel in front of the peaks as the viewer moves.
  async function loadPlate(url){
    async function read(src){
      const image=new Image();
      image.src=src;
      await image.decode();
      return image;
    }
    try{return await read(url);}
    catch(error){
      // If a connection closes halfway through a download, keep the two
      // decoded neighbours and retry only this plate. Offline never fetches.
      if(!/^https?:/.test(url))throw error;
      const second=new URL(url);
      second.searchParams.set('retry','1');
      return read(second.href);
    }
  }
  window.alpineReady=Promise.all((window.sunrisePlates||[]).map(loadPlate)).then(plates=>{
    if(plates.length!==3)throw Error('Expected three mountain plates');
    const cv=document.createElement('canvas');
    const W=cv.width=N,H=cv.height=rows+2;
    const ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true});
    const part=W/3,blend=round(W*.028),offset=round(-.19*scale-part*.5),bw=part+blend;
    ctx.imageSmoothingQuality='high';
    const layer=document.createElement('canvas');layer.width=bw;layer.height=H;
    const c=layer.getContext('2d');
    for(let i=0;i<=3;i++){
      const source=plates[i%3];
      c.globalCompositeOperation='source-over';
      c.drawImage(source,0,0,bw,H);
      if(i>0){
        c.globalCompositeOperation='destination-in';
        const ramp=c.createLinearGradient(0,0,blend,0);
        ramp.addColorStop(0,'rgba(0,0,0,0)');ramp.addColorStop(.2,'rgba(0,0,0,.09)');
        ramp.addColorStop(.78,'rgba(0,0,0,.91)');ramp.addColorStop(1,'#000');
        c.fillStyle=ramp;c.fillRect(0,0,bw,H);
      }
      const x=offset+i*part-round(blend*.5);
      if(i<3)ctx.drawImage(layer,x,0);
      if(x<0||i===3)ctx.drawImage(layer,x+(i===3?0:W),0);
    }
    // Taper only the outer edge of the sky at the zenith.
    const air=ctx.createLinearGradient(0,0,0,.18*H);
    air.addColorStop(0,'#3873b0');air.addColorStop(1,'rgba(59,119,185,0)');
    ctx.fillStyle=air;ctx.fillRect(0,0,W,.18*H);
    window.alpineDome=cv;
    const rgba=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer);
    sky=new Uint32Array(W*H);
    for(let j=0;j<H;j++)sky.set(rgba.subarray((H-1-j)*W,(H-j)*W),j*W);
  }).catch(error=>{
    console.warn('Using the analytic daylight fallback',error);
    sky=new Uint32Array(N*(rows+2));
    for(let j=0;j<rows+2;j++){
      const t=smooth(j/rows);
      sky.fill(pack(236-171*t,218-86*t,218-14*t),j*N,(j+1)*N);
    }
  }).finally(()=>{window.sunrisePlates=null;});
  // Bilinear sampling keeps the painted edges steady during an orbit.
  function blend(a,b,t){
    const p=0xff00ff,q=0xff00;
    const rb=((a&p)*(256-t)+(b&p)*t+0x800080)>>>8;
    const green=((a&q)*(256-t)+(b&q)*t+0x8000)>>>8;
    return 0xff000000|(rb&p)|(green&q);
  }
  function sample(row,az,fy){
    const x=floor(az),f=((az-x)*256)|0;
    const i=(x+N*2)%N,a=row+i,b=i+1===N?row:a+1;
    return blend(blend(sky[a],sky[b],f),blend(sky[a+N],sky[b+N],f),fy);
  }
  const azimuth=new Float32Array(8193),height=new Float32Array(16385);
  for(let i=0;i<azimuth.length;i++)azimuth[i]=atan(i/8192)*scale;
  for(let i=0;i<height.length;i++)height[i]=min(rows,rowAt(Math.asin(i/16384)));
  let buffer,focus,w,h,sp,cp,yaw;
  let sharp,quick,settling,lastTurn=-1,fullDetail=false;
  // The camera spends most of its time moving without turning. Cache a
  // full-size painting for those frames and use a smaller one during a pan.
  function projection(limit){
    const factor=min(1,limit/max(w,h));
    const sheet=document.createElement('canvas');
    const W=sheet.width=max(1,round(w*factor)),H=sheet.height=max(1,round(h*factor));
    const ctx=sheet.getContext('2d',{alpha:false});
    const img=ctx.createImageData(W,H),norm=new Float32Array(Math.ceil(W*.5)*H);
    return {sheet,ctx,img,norm,pixels:new Uint32Array(img.data.buffer)};
  }
  function dome(canvas,cam,draft){
    const f=cam.focal;
    const target=draft?quick:sharp;
    const {sheet,ctx,img,pixels,norm}=target;
    const W=sheet.width,H=sheet.height;
    buffer=sheet;
    const stride=Math.ceil(W*.5);
    if(target.focal!==f){
      target.focal=f;
      for(let j=0,k=0;j<H;j++){
        const dy=(H*.5-j-.5)*h/H/f;
        for(let i=0;i<stride;i++,k++){
          const dx=(i+.5-W*.5)*w/W/f;
          norm[k]=16384/sqrt(1+dx*dx+dy*dy);
        }
      }
    }
    sp=sin(cam.pitch);cp=cos(cam.pitch);yaw=cam.yaw;focus=f;
    const center=(yaw%tau)*scale,step=w/W/f;
    const ridges=1+.19*(cam.macro||0);
    for(let j=0;j<H;++j){
      const dy=(.5*H-j-.5)*h/H/f;
      const vertical=sp+dy*cp,forward=cp-dy*sp;
      const k=j*W;
      if(vertical<=0){pixels.fill(sky[0],k,k+W);continue;}
      const z=abs(forward);
      for(let i=0;i<stride;i++){
        const x=(W*.5-i-.5)*step;
        let az=x<=z?azimuth[(8192*x/z)|0]:N*.25-azimuth[(8192*z/x)|0];
        if(forward<0)az=N*.5-az;
        const q=height[min(16384,vertical*ridges*norm[j*stride+i])|0],row=floor(q);
        const fy=((q-row)*256)|0;
        pixels[k+i]=sample(row*N,center-az,fy);
        pixels[k+W-1-i]=sample(row*N,center+az,fy);
      }
    }
    ctx.putImageData(img,0,0);
    // A veil of cool skylight through the portrait lens. Retain the warm
    // edge of the painted clouds and let it fade down to the tree line.
    if(cam.macro>0){
      const mist=ctx.createLinearGradient(0,0,0,buffer.height*.46);
      mist.addColorStop(0,'#859fd7');mist.addColorStop(.48,'#b0bde995');mist.addColorStop(1,'#b2bfea00');
      ctx.save();ctx.globalAlpha=.79*cam.macro;ctx.fillStyle=mist;
      ctx.fillRect(0,0,buffer.width,buffer.height);ctx.restore();
    }
    const out=canvas.getContext('2d');
    out.drawImage(buffer,0,0,w,h);
    paintFlock(out,clock);
    lastTime=clock;
  }
  window.drawSky=function drawSky(canvas,cam){
    const changed=w!==canvas.width||h!==canvas.height||fullDetail!==!!cam.fine;
    if(changed){

      w=canvas.width;h=canvas.height;fullDetail=!!cam.fine;
      sharp=projection(2048);
      const limit=fullDetail?1576:920;
      quick=max(w,h)>limit?projection(limit):sharp;
    }
    const now=performance.now(),draft=!changed&&quick!==sharp&&now-lastTurn<170;
    lastTurn=now;
    settling=draft?{focal:cam.focal,pitch:cam.pitch,yaw:cam.yaw,macro:cam.macro}:null;
    dome(canvas,cam,draft);
  };
  // Only these distant birds move. Refresh a small patch of the cached sky
  // as they glide, without projecting or uploading the dome a second time.
  const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const flock=[[0,0,1],[-.024,-.009,.9],[-.046,-.013,.79],[-.07,-.022,.84],
    [-.018,.013,.95],[-.045,.021,.86],[-.084,.033,.68]];
  let previous=null,lastTime=0,clock=0;
  function paintFlock(out,t){
    let x0=w,y0=h,x1=0,y1=0;
    out.save();out.fillStyle='rgba(57,88,115,.64)';
    for(let j=0;j<flock.length;j++){
      const [a,b,s]=flock[j],v=t*.018+.054+a-yaw;
      const el=.366+b+.022*sin(t*.1)+.002*sin(j+t*.8);
      const z=cos(v)*cos(el),depth=z*cp+sp*sin(el);
      if(depth<.15)continue;
      const f=focus/depth;
      const x=w*.5+f*sin(v)*cos(el),y=h*.5-f*(cp*sin(el)-sp*z),r=f*.007*s;
      const pad=2*r+3;
      if(x< -pad||x>w+pad||y< -pad||y>h+pad)continue;
      x0=min(x0,x-pad);x1=max(x1,x+pad);y0=min(y0,y-pad);y1=max(y1,y+pad);
      const flap=.24+sin(10*t+j*1.76)*.38*smooth(.71+sin(t*1.5+j));
      out.save();out.translate(x,y);out.scale(r,r);out.rotate(-.1+.24*sin(t*.69+j));
      out.beginPath();out.moveTo(-1,-flap);
      out.quadraticCurveTo(-.55,-flap-.14,0,-.042);
      out.quadraticCurveTo(.39,-flap-.12,1,-flap);
      out.quadraticCurveTo(.51,-flap+.08,.11,.12);
      out.lineTo(-.09,.16);out.quadraticCurveTo(-.45,-flap+.05,-1,-flap);out.fill();
      out.restore();
    }
    out.restore();
    previous=x1>x0?[floor(x0),floor(y0),Math.ceil(x1-x0)+2,Math.ceil(y1-y0)+2]:null;
  }
  window.animateSky=function(canvas,t){
    if(!buffer||!Number.isFinite(t))return;
    if(settling&&performance.now()-lastTurn>130){
      dome(canvas,settling,false);
      settling=null;
    }
    if(calm)return;
    clock=t;
    if(abs(t-lastTime)<.06)return;
    const out=canvas.getContext('2d');
    if(previous){
      out.save();out.beginPath();out.rect(...previous);out.clip();
      out.drawImage(buffer,0,0,w,h);out.restore();
    }
    paintFlock(out,t);
    lastTime=t;
  };
})();
