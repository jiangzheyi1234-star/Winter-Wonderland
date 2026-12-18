// A baked sky dome, seen through the same orbit camera as the rest of the world.
// Longitudes wrap at north. The moon, stars and meteor are projected separately
// at screen resolution, so fine detail survives the low-cost panorama lookup.
(() => {
  'use strict';
  const {PI,sin,cos,abs,sqrt,floor,max,min,round,exp}=Math;
  const tau=2*PI,bits=11,N=1<<bits,R=N/4,scale=N/tau,rows=297;
  // Give the narrow band of clouds twice the vertical resolution. Broad
  // gradients need fewer samples, especially near the zenith.
  const rowAngle=j=>(j<54?j:j<202?54+(j-54)*.5:128+(j-202)*1.9)/scale;
  const angleRow=t=>t<54?t:t<128?54+(t-54)*2:202+(t-128)/1.9;
  const sky=new Uint32Array(N*(rows+1)),opacity=new Uint8Array(N*(rows+1));
  const pack=(r,g,b)=>0xff000000|(min(255,b)<<16)|(min(255,g)<<8)|min(255,r);
  const stops=[
    [0,204,174,237],[.06,244,181,204],[.115,255,189,196],[.173,255,170,172],
    [.221,196,126,190],[.269,95,74,171],[.325,42,47,133],[.418,18,29,94],
    [.56,9,20,68],[.78,10,12,54],[.91,11,11,51],[1,11,11,51]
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
    // Everything is a whole number of cycles to keep the meridian invisible.
    for(let i=0;i<N;i++){
      const a=i/scale;
      const nebula=.72+.32*sin(2*a+.49);
      const x=128*i/N;
      const warmth=.52+.4*cos(3*a+.9)+.08*sin(11*a);
      const moon=glow(min(abs(a-.252),tau+.252-a)*5.75);
      // Cloud banks: irregular nested contours, a cool shadow, and thin
      // peach-coloured undersides catching the last light below the horizon.
      const draught=sin(a*3.0-1.81)*1.9+.86*cos(a*12.0-.6);
      const horizon=.278+.059*sin(a*3.0+2.4)+.013*sin(a*7.0);
      const depthMask=.54+.27*sin(7*a-1.82)+.19*sin(4*a+.66);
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
        let r=tones[k],g=tones[k+1],b=tones[k+2],fog=0;
        if(t>.29&&abs(t-nebula)<.21){
          // Soft stardust beneath the stars of the galactic band.
          const v=(t-nebula)*19;
          const w=.53*wash(x,v)+.33*wash(2*x,v*2)+.21*wash(x*4,v*4);
          const haze=glow((v+w)*.52)*(.48+.41*w)*clamp(min(.91-t,t-.29,.21-abs(t-nebula))*14);
          r+=haze*23;g+=haze*24;b+=haze*43;
        }
        if(t<.86){
          const haze=glow((t-.203)/.089)*(warmth-.45);
          const dawn=glow((t-.261)/.103)*moon;
          r+=haze*48+dawn*57;
          g+=haze*17+dawn*26;
          b+=dawn*5-haze*9;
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
            r+=(127+122*relief-r)*cloud*.78+trim*63+31*wisp;
            g+=(102+66*relief-g)*cloud*.78+trim*36+28*wisp;
            b+=(194+31*relief-b)*cloud*.75+trim*26+22*wisp;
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
        // Thin banks of cirrus in front of the polar light. Their wind
        // shear increases with altitude. Light reaches the underside of
        // each bank from the warm horizon and scatters at the thinner rim.
        if(t>.134&&t<.448){
          const u=x+1.8*t+.54*draught,v=(t-horizon)*69;
          const lead=wash(u,v*.32),drag=wash(u*2-.47*lead,v*1.58);
          const U=u+lead*.3,V=v+.86*lead+.14*drag;
          const billows=.54*wash(U,V)+.33*wash(2*U,2*V)+.19*wash(4*U,4*V)+.105*wash(8*U,8*V);
          const shape=.38*lead+.46*drag+billows;
          const shelf=glow((t-horizon)*11.6);
          const fade=clamp(32*min(t-.134,.448-t))*clamp((.448-t)*7.3)*(1-.7*moon);
          const density=shape+.78*shelf-.81;
          const crest=clamp(density*6);
          const core=clamp(1.41*density);
          const weight=fade*depthMask*crest;
          const silver=glow((density-.10)*8)*weight;
          const thickness=weight*(.48+.4*core);
          const amber=glow((t-.247)*15.8);
          r+=(141+69*amber-44*core-r)*thickness+silver*(26+37*amber);
          g+=(128+24*amber-44*core-g)*thickness+silver*(21+24*amber);
          b+=(218-21*core-b)*thickness+silver*22;
          fog=thickness*.81;
          // Raking light passing through gaps in the lower cloud bank.
          const ray=a+(.35-t)*.16*sin(2*a+.1);
          const beam=.57+.25*sin(23*ray)+.15*sin(49*ray+.4)+.09*sin(106*ray);
          const warmth=fade*beam*glow((t-.218)*14.2);
          r+=warmth*49;g+=warmth*24;b+=warmth*6;
        }
        sky[j*N+i]=pack(r,g,b);
        opacity[j*N+i]=min(255,255*fog);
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
    const texel=min(rows,floor(angleRow(t*scale)))*N+(floor(a*scale)&(N-1));
    stars.push([...sphere(a,t),kind,(.26+rand()*.74)*clamp((t-.148)*8.2),rand()*tau,texel]);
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
    halo(ctx,0,0,502,[[0,'#ffcfb180'],[.29,'#ffdbb72a'],[.49,'#ffe6d30b'],[.57,'#ffc9bb14'],[.58,'#ffc9bb07'],[.72,'#fcceec07'],[1,'#efbbec00']]);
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
  // Evaluate the aurora along longitude, then sample the luminous profile
  // using the camera rays already mapped onto the celestial sphere. The two
  // curtains travel at different speeds and the folds lean into the wind.
  const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const column=new Float32Array(N*8);
  const seen=new Uint8Array(N);
  function curtains(t){
    const p=t*.37;
    for(let i=0,j=0;i<N;i++,j+=8){
      if(!seen[i])continue;
      const a=i/scale,v=a+.021*sin(11*a+.83*p)+.018*cos(6*a-.65*p);
      const w=v+.009*sin(26*v+.52*p)+.004*cos(49*v-.37*p);
      const rim=.389+.084*sin(6*v-.36+.52*sin(p*.63))-.042*cos(10*v+.27*p)+.023*sin(3*v+p*.55);
      const fly=sin(37*w-p*1.21),green=.5+.5*cos(5*v+1.18-.62*p);
      const light=.69+.24*cos(3*w+1.34-.37*p)+.1*sin(19*w+p);
      const flute=.41*sin(91*w+.87*p)+.22*cos(163*w-.73*p)+.28*sin(249*w+1.28*p)+.09*sin(434*w-.92*p);
      const ray=.22*flute+.14*fly+.061*cos(59*w-.91*p);
      column[j]=rim+.003*fly;
      column[j+1]=rim+.047*cos(8*v+.43*p)+.029*sin(15*v-.46*p)+.018;
      column[j+2]=green;
      column[j+3]=light;
      column[j+4]=.86+ray;
      column[j+5]=6.5+2.6*cos(15*w+.6*p)+1.61*fly;
      column[j+6]=.483-.117*sin(4*a+.29*p+.61)+.035*cos(11*v-.32*p);
      column[j+7]=.48+.36*sin(3*a-.73*p-.31)+.11*sin(9*w-.92*p);
    }
  }
  function ribbon(t){
    if(active)curtains(t);
    for(let j=0;j<active;j++){
      const i=indices[j],idx=links[j],k=(idx&(N-1))*8,h=angles[j];
      const x=h-column[k],y=h-column[k+1],z=h-column[k+6];
      const hue=column[k+2],pow=column[k+3],ray=column[k+4];
      const soft=glow(x*(x<0?26:column[k+5]));
      const fold=pow*(.47*soft*ray+.29*glow(x*42)+.21*glow(x*128)+.24*glow(y*(y<0?72:12))*ray);
      const crest=pow*(.46*glow(y*110)+.17*glow(y*68-1))*ray;
      const trace=column[k+7]*(.78*glow(z*(z<0?39:8))+.27*glow(z*89))*(.59+.54*ray);
      const fade=clamp((h-.19)*16)*clamp((.865-h)*7)*(1-occlusion[j]/255);
      const red=(fold*(96-53*hue)+crest*89+trace*142)*fade;
      const green=(fold*(109+84*hue)+crest*146+trace*58)*fade;
      const blue=(fold*(159-39*hue)+crest*103+trace*127)*fade;
      const c=backdrop[j];
      pixels[i]=pack((c&255)+red,((c>>8)&255)+green,((c>>16)&255)+blue);
    }
    ctx.putImageData(img,0,0);
  }
  const atan=new Float32Array(4097),asin=new Float32Array(16385);
  for(let i=0;i<atan.length;i++)atan[i]=Math.atan(i/4096)*scale;
  for(let i=0;i<asin.length;i++)asin[i]=min(rows,angleRow(Math.asin(i/16384)*scale));
  let buffer,ctx,img,pixels,norm,focus,W,H,mosaic,luna,star,photo;
  let w,h,sy,cy,cp,sp,big=[],lastTime=-1;
  let angles,indices,links,backdrop,occlusion,active,clock=0,projected=false;
  function resize(width,height,focal){
    w=width;h=height;focus=focal;
    const factor=min(1,624/max(w,h));
    W=max(1,round(w*factor));H=max(1,round(h*factor));
    if(!buffer){
      panorama();luna=paintMoon();star=paintStar();
      buffer=sheet(W,H);ctx=buffer.getContext('2d',{alpha:false});
      mosaic=sheet(w,h);photo=mosaic.getContext('2d');
    }
    buffer.width=W;buffer.height=H;mosaic.width=w;mosaic.height=h;
    img=ctx.createImageData(W,H);pixels=new Uint32Array(img.data.buffer);
    backdrop=new Uint32Array(W*H);occlusion=new Uint8Array(W*H);
    angles=new Float32Array(W*H);indices=new Uint32Array(W*H);links=new Uint32Array(W*H);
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
  // Smooth the narrow cloud rims while orbiting. The packed red/blue
  // fields are far enough apart to interpolate both with one multiply.
  function blend(a,b,t){
    const p=0xff00ff,q=0xff00;
    const rb=((a&p)*(256-t)+(b&p)*t)>>>8;
    const green=((a&q)*(256-t)+(b&q)*t)>>>8;
    return 0xff000000|(rb&p)|(green&q);
  }
  function sample(row,az,fy,k){
    const x=floor(az),f=((az-x)*256)|0;
    const a=row+(x&(N-1)),b=row+((x+1)&(N-1));
    const low=opacity[a]*(256-f)+opacity[b]*f;
    const high=opacity[a+N]*(256-f)+opacity[b+N]*f;
    occlusion[k]=(low*(256-fy)+high*fy)>>>16;
    return blend(blend(sky[a],sky[b],f),blend(sky[a+N],sky[b+N],f),fy);
  }
  window.drawSky=function drawSky(canvas,cam){
    const f=cam.focal;
    if(w!==canvas.width||h!==canvas.height||f!==focus)resize(canvas.width,canvas.height,f);
    sp=sin(cam.pitch);cp=cos(cam.pitch);sy=sin(cam.yaw);cy=cos(cam.yaw);
    const yaw=cam.yaw*scale,step=w/W/f;
    seen.fill(0);active=0;
    const base=angleRow(.19*scale)*N,top=angleRow(.865*scale)*N,cloud=angleRow(.448*scale)*N;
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
        const q=asin[min(16384,vertical*norm[k+i])|0],row=((q+.5)|0)*N;
        const a=row+(floor(yaw-az+.5)&(N-1)),b=row+(floor(yaw+az+.5)&(N-1));
        pixels[k+i]=sky[a];pixels[k+W-1-i]=sky[b];
        if(row>=base&&row<top){
          seen[a&(N-1)]=seen[b&(N-1)]=1;
          if(row<cloud){
            const y=floor(q),fy=((q-y)*256)|0;
            backdrop[active]=sample(y*N,yaw-az,fy,active);
            backdrop[active+1]=sample(y*N,yaw+az,fy,active+1);
          }else{
            occlusion[active]=occlusion[active+1]=0;
            backdrop[active]=sky[a];backdrop[active+1]=sky[b];
          }
          angles[active]=angles[active+1]=rowAngle(q);
          indices[active]=k+i;links[active++]=a;
          if(i!==W-1-i){indices[active]=k+W-1-i;links[active++]=b;}
        }
      }
    }
    photo.clearRect(0,0,w,h);
    const p=max(.7,min(2,f/735)),m=project(moon,.25);
    big.length=0;
    for(let i=0;i<stars.length;i++){
      const s=stars[i],q=project(s,.02);
      if(!q)continue;
      const [x,y]=q;
      if(m&&(x-m[0])**2+(y-m[1])**2<(.06*m[2])**2)continue;
      const a=s[4]*(1-opacity[s[6]]/255),k=s[3];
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
      const [x,y,d]=m,r=.059*d*5.12;
      photo.drawImage(luna,x-r,y-r,r*2,r*2);
    }
    paint(canvas,clock);
    projected=true;
  };

  function meteor(out,t){
    const u=((t+7)%10)/1.78;
    if(u>=1)return;
    const angle=-.32+(floor((t+7)/10)-1)*PI+.064*sin(t*.034);
    const at=k=>sphere(angle+k*.46,.483-k*.161+.015*sin(angle));
    const a=project(at(u),.22),b=project(at(u-.33),.22);
    if(!a||!b)return;
    const [x,y,d]=a,[x0,y0]=b,r=max(6,d*.014);
    const grad=out.createLinearGradient(x,y,x0,y0);
    grad.addColorStop(0,'#ffffedfa');grad.addColorStop(.3,'#d3fdffa0');grad.addColorStop(1,'#82c4ff00');
    out.globalAlpha=.85*sin(u*PI);out.strokeStyle=grad;out.lineWidth=max(1,d*.0017);
    out.beginPath();out.moveTo(x,y);out.lineTo(x0,y0);out.stroke();
    out.drawImage(star,x-r,y-r,r*2,r*2);
  }
  function paint(canvas,t){
    const out=canvas.getContext('2d');
    out.save();
    ribbon(t);
    out.drawImage(buffer,0,0,w,h);
    out.drawImage(mosaic,0,0);
    for(const [x,y,r,a,p] of big){
      out.globalAlpha=a*(.42+.32*sin(p+t*1.92));
      out.drawImage(star,x-r,y-r,r*2,r*2);
    }
    if(!calm)meteor(out,t);
    out.restore();
    lastTime=t;
  }
  window.animateSky=function(canvas,t){
    if(!mosaic||!Number.isFinite(t)||calm)return;
    clock=t;
    // A turn has just reprojected the sky at the previous animation tick.
    // Don't redraw the entire dome twice in one frame when orbiting.
    if(abs(t-lastTime)>(projected?.133:.067))paint(canvas,t);
    projected=false;
  };
})();
