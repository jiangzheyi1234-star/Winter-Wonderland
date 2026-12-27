// Pigment atlas for the animated face, lathed corneas, mouth and ink strokes.
(()=>{
  'use strict';
  const {sin,cos,PI,min,max,abs,sqrt,round}=Math;
  const clamp=(a,l=0,r=1)=>min(r,max(l,a));
  const neutral={smile:.32,joy:.085,open:.012,shy:0,focus:0,blush:.18,
    sad:0,surprise:0,gazeX:0,gazeY:0,blinkL:0,blinkR:0,breath:.5};
  let plate,c,prev='',base;
  const canvas=()=>{
    const img=document.createElement('canvas');
    img.width=img.height=1024;return img;
  };
  const gradient=(g,colors)=>{
    for(const [offset,v] of colors)g.addColorStop(offset,v);
    return g;
  };
  const ramp=(x,y,X,Y,stops)=>gradient(c.createLinearGradient(x,y,X,Y),stops);
  function fill(color){
    c.fillStyle=color;c.fill();
  }
  function mark(color,a,...path){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(const p of path){
      if(p.length===6)c.bezierCurveTo(...p);
      else if(p.length===4)c.quadraticCurveTo(...p);
      else c.lineTo(...p);
    }
    fill(color);
  }
  function oval(x,y,w,h,color,a=0){
    c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);fill(color);
  }
  function wash(x,y,w,h,color,opacity=.3,a=0){
    c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);
    const g=gradient(c.createRadialGradient(0,0,0,0,0,1),[[0,color],[.39,color+'b2'],[.76,color+'37'],[1,color+'00']]);
    c.globalAlpha*=opacity;oval(0,0,1,1,g);c.restore();
  }
  // A tapered pencil mark follows a quadratic arc. Pressure and curvature
  // may each be signed, so a line can start dry and finish dark.
  function stroke(col,x,y,mx,my,endX,endY,width=2,k=.5){
    const dx=endX-x,dy=endY-y,inv=width/(Math.hypot(dx,dy)||1);
    const sx=-dy*inv,sy=dx*inv;
    mark(col,[x,y],[mx-sx*(1-k),my-sy*(1-k),endX,endY],[mx+sx*(1+k),my+sy*(1+k),x,y]);
  }
  // Project only the paint, not the face. Skin UVs are separate from the
  // two curved corneas and oral cavity, so no eyes are painted onto the lids.
  function paper(){
    base=canvas();c=base.getContext('2d',{alpha:false});
    c.fillStyle=ramp(0,0,0,714,[[0,'#c38f7b'],[.19,'#f2c9b5'],[.36,'#e8bcab'],
      [.61,'#ebc0af'],[.825,'#eabda9'],[.944,'#f8d0b7'],[1,'#f7d2bb']]);
    c.fillRect(0,0,1024,1024);
    for(const s of [-1,1]){
      c.save();c.translate(458,0);c.scale(s,1);
      c.fillStyle=ramp(220,0,427,0,[[0,'#be6b6400'],[.69,'#bb726e2a'],[1,'#8f425a9b']]);
      c.fillRect(0,0,471,724);
      mark('#a24f5738',[374,0],[380,152,330,308,329,344],[376,295,355,395,340,407],
        [355,412,404,390,462,309],[465,0]);
      wash(182,194,138,74,'#af5b5c',.15,-.095);
      wash(220,300,100,68,'#dc8b7f',.17,-.11);
      wash(168,272,86,56,'#ffe9db',.22);
      c.restore();
    }
    wash(482,427,192,168,'#ffdbca',.082,-.1);
    wash(467,424,46,33,'#c66d66',.092);
    // A single short stroke beneath the tip and a small patch of reflected snow.
    mark('#85525959',[463,344],[463,369,457,381,471,398],
        [474,394,478,388,478,385],[474,376,467,358,463,344]);
    mark('#ffead6da',[466,356],[466,377,467,389,474,398],
      [480,392,483,385,482,381],[479,373,472,365,466,356]);
    stroke('#6e41416a',463,345,464,356,463,368,1.9);
    stroke('#503039',471,412,473,426,477.8,440,3.02);
    wash(493,527,96,31,'#d36c63',.14,-.07);
    wash(489,592,108,46,'#ffe8db',.09);
    // Cool reflected shade under the jaw. Only the lower plane receives it.
    wash(683,698,171,74,'#8f6067',.29,-.04);
    wash(256,698,171,74,'#8f6067',.29,.04);
    // Follow the sculpted helix down into a folded concha. The rim is
    // translucent in the sky light, with a narrow dark crease behind it.
    c.fillStyle=ramp(35,87,183,53,[[0,'#e6b29d'],[.58,'#f9d2ba'],[1,'#ffe0cb']]);
    c.fillRect(0,0,243,151);
    c.save();c.translate(0,4);
    mark(ramp(134,27,159,68,[[0,'#c78173'],[1,'#edb19a']]),
      [106,64],[140,13,172,21,178,45],[182,53,180,61,174,70],
      [169,53,165,43,148,40],[138,49,121,52,106,64]);
    stroke('#643f48',102,70,132,22,165,31,4.07,.24);
    stroke('#5c3c45',158,29,192,34,175,70,3.32);
    stroke('#73454b',133,39,167,35,173,69,2.78);
    stroke('#714449',106,59,117,48,145,49,2.23);
    c.restore();
    mark(ramp(96,76,156,94,[[0,'#be8b7c'],[1,'#e5aea0']]),[76,115],
      [116,95,104,83,111,69],[121,50,144,64,149,75],[154,91,133,105,76,115]);
    mark('#f7d4ba',[87,109],[102,99,106,89,108,81],[107,94,117,100,104,103]);
    stroke('#64404a',111,68,138,49,149,77,3.1);
    stroke('#69414b',152,74,164,101,76,116,3.48,.13);
    stroke('#5f3845',108,76,119,94,84,109,2.74);
    stroke('#83525b',175,77,165,99,125,111,2.06);
    stroke('#ffe2c5',130,112,171,98,171,83,4.17);
    wash(156,108,38,27,'#eb9a80',.18);
    // Flat swatches keep the variable-width ink strokes mip-safe.
    ['#4e3935','#765049','#8d5e53','#744e4a','#5f363a','#af6a5e',
      '#b37971','#e99d8f','#f8cdb7','#e7a08b','#8c4c4e','#503442'].forEach((tone,i)=>{
      c.fillStyle=tone;c.fillRect(949,13+i*56,74,56);
    });
  }
  function pupil(s,x,y,ratio,p){
    c.save();c.translate(x,y);
    const r=1-.054*p.surprise+.019*p.shy;
    c.scale((1.358-.028*s)*r,1.2*r*ratio);
    oval(0,0,51.3,52.6,ramp(0,-43,0,54,[[0,'#352630'],[.67,'#44333d'],[1,'#714d49']]));
    oval(0,0,47.4,49,ramp(0,-39,1,49,[[0,'#463538'],[.31,'#725951'],
      [.51,'#a56e58'],[.76,'#e4a674'],[.93,'#e7b784'],[1,'#efb680']]));
    c.save();c.clip();
    mark('#51344682',[-54,13],[-30,-8,17,-15,51,4],[51,-56],[-54,-56]);
    mark('#c77e4663',[-49,30],[-38,11,-3,31,4,30],[23,30,32,13,48,15],[54,55],[-51,56]);
    for(let i=0;i<19;i++){
      const t=.084+PI*i/20+.04*sin(i*3.89);
      const d=19+9.17*sin(i*4.57+.7),e=33+11.87*cos(i*7.1+.6);
      stroke(i%3?'#ffbe7942':'#77443487',d*cos(t),d*sin(t),(d+5)*cos(t+.058),(d+5)*sin(t),
        e*cos(t),e*sin(t),1.24+1.39*sin(i*5.24));
    }
    oval(.3,-1,18.2,18.9,'#4a313968');
    oval(0,-.66,12.64,14.82,ramp(0,-16,0,14,[[0,'#443537'],[.78,'#544341'],[1,'#69453d']]));
    mark('#ffce80bc',[-32,34],[-17,42,3,43,27,33],[16,46,-4,48,-21,42]);
    mark('#8999b452',[-50,-14],[-32,-25,4,-42,47,-25],[49,-38],[3,-58],[-46,-34]);
    mark('#8e92a951',[-49,12],[-45,-2,-31,-23,-10,-23],[-22,-11,-32,7,-31,17]);
    mark('#35243681',[-48,-12],[14,-27,31,-11,50,-9],[20,-25,-14,-25,-48,-17]);
    c.restore();
    // A reflected bank of snow, the sky and one small moving point of light.
    wash(1,-23,18.4,13.6,'#fff1e4',.24,-.35);
    mark('#f1e7e3ce',[-10,-27],[-3,-31,11,-36,14,-27],
      [15,-21,6,-16,-6,-17],[-12,-18,-14,-22,-10,-27]);
    oval(-13.2,-20.1,3.05,2.77,'#d7d4ea95');
    mark('#b5bdd585',[26.5,-15],[39,-12,47,-3,46,8],[36,5,31,5,25,2]);
    oval(33.8,8.2,2.81,2.58,'#fff0cfea');
    oval(21,17.4,1.53,1.59,'#ffd993c4');
    oval(-23,31.1,1.94,1.88,'#fff1b79a');
    c.restore();
  }
  function sclera(i,p){
    const s=i?1:-1,x=i?537:185;
    c.save();c.beginPath();c.rect(x-172,712,344,304);c.clip();c.translate(x,863);
    c.fillStyle=ramp(0,-75,0,54,[[0,'#88767d'],[.28,'#a58d90'],[.55,'#d6c5bf'],[1,'#f0e3da']]);
    c.fillRect(-180,-158,360,316);
    const closed=i?p.blinkR:p.blinkL;
    // Compensate the pupil for the change of scale of the cornea chart.
    // A dropping lid wipes across the iris instead of flattening it.
    const {data,current}=window.snowFaceRig;
    const [a,b]=data.eyes[i],top=current[a[6]*3+1],bottom=current[b[6]*3+1];
    const ratio=clamp(22/(top-bottom),.66,9);
    const height=130.48+.42*s+10.5*p.gazeY+1.29*p.joy+.32*p.surprise;
    const center=5*((top+bottom)*.5-height)*ratio-4.1;
    if(closed<.994)pupil(s,-4.1*s-3.4+38*p.gazeX,center,ratio,p);
    c.scale(s,1);
    mark('#38273d33',[-155,3],[-74,-57,38,-74,144,-8],[146,-133],[-162,-133]);
    wash(126,4,39,29,'#ce7468',.24);
    wash(-119,10,37,33,'#c97a7a',.17);
    c.restore();
  }
  function mouth(p){
    c.save();c.beginPath();c.rect(711,720,312,300);c.clip();c.translate(865,748);
    const open=clamp(p.joy*1.33+p.surprise*.68+p.sad*.32);
    c.fillStyle=ramp(0,-3,0,241,[[0,'#592938'],[.37,'#763742'],[1,'#a25355']]);
    c.fillRect(-165,-41,330,316);
    c.globalAlpha=1-clamp((p.open-.035)*20+open*.13);
    c.fillStyle=ramp(-142,0,142,0,[[0,'#623439'],[.32,'#a75b54'],[.45,'#dc9182'],
      [.5,'#edb1a1'],[.55,'#ce796c'],[.72,'#925052'],[1,'#62343a']]);
    c.fillRect(-165,-41,330,316);
    c.globalAlpha=clamp((p.open-.08)*3+p.joy*.46);
    oval(2,261,163,136,ramp(0,126,0,232,[[0,'#bd5d62'],[1,'#ed9084']]));
    wash(-3,192,103,50,'#ffb39a',.34);
    c.globalAlpha=clamp((p.joy-.12)*2.2)*clamp((p.open-.09)*8);
    mark('#f7e1d4',[-128,-21],[123,-21],[98,20],[53,39,-71,42,-106,18]);
    c.restore();
  }
  window.snowPortrait=function snowPortrait(p=neutral){
    if(!plate){paper();plate=canvas();plate.serial=0;}
    const stamp=[p.smile,p.joy,p.surprise,p.shy,p.sad,p.focus,p.open,p.blush,
      p.gazeX,p.gazeY,p.blinkL,p.blinkR].map((v,j)=>round(v*(j>7?134:j===6?121:71))).join('/');
    if(stamp===prev)return plate;
    prev=stamp;
    window.snowFaceRig.deform(p,false);
    c=plate.getContext('2d',{alpha:false});
    c.drawImage(base,0,0);
    for(const s of [-1,1]){
      const cheek=clamp(.104+.231*p.blush+.063*p.shy);
      const y=364-9*s-8*p.joy;
      wash(465+s*195,y,174,95,'#df6e67',cheek,-s*.125);
      wash(465+s*191,y,108,72,'#ed745e',cheek*.23);
      c.save();c.globalAlpha=clamp(.134+.257*p.blush+.14*p.shy);
      for(let i=0;i<10;i++){
        const x=465+s*(132+13.2*i+1.93*cos(i*2.33)),v=y+5.5*sin(4.84*i+s)-i*.32;
        const h=19.4+11*sin(PI*i/10)+3.8*sin(i);
        stroke('#b54f52',x+12.2,v-h,x-.29,v-1,x-10.82,v+h+sin(i)*7,2.18);
      }
      c.restore();
    }
    sclera(0,p);sclera(1,p);mouth(p);plate.serial++;
    return plate;
  };
})();
