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
    c.fillStyle=ramp(0,0,0,714,[[0,'#b77c73'],[.19,'#d49a8e'],[.36,'#ecc1ac'],
      [.61,'#f1c9b9'],[.85,'#f3cebc'],[1,'#e1a99e']]);
    c.fillRect(0,0,1024,1024);
    for(const s of [-1,1]){
      c.save();c.translate(458,0);c.scale(s,1);
      c.fillStyle=ramp(220,0,427,0,[[0,'#be6b6400'],[.69,'#bb726e2a'],[1,'#8f425a9b']]);
      c.fillRect(0,0,471,724);
      mark('#a24f5738',[374,0],[380,152,330,308,329,344],[376,295,355,395,340,407],
        [355,412,404,390,462,309],[465,0]);
      wash(182,194,138,74,'#af5b5c',.26,-.095);
      wash(220,300,100,68,'#dc8b7f',.17,-.11);
      wash(168,272,86,56,'#fff1dd',.33);
      c.restore();
    }
    wash(482,427,192,168,'#ffdbbf',.17,-.1);
    wash(458,431,56,27,'#e37461',.175);
    // A single short stroke beneath the tip and a small patch of reflected snow.
    mark('#a7525253',[450,360],[452,385,464,399,460,415],
        [467,409,470,406,471,401],[462,390,455,374,450,360]);
    mark('#ffe9d8c7',[452,384],[451,395,454,404,460,407],[458,404,460,399,452,384]);
    stroke('#6a383bec',459,417,460,425,464.3,438,3.52);
    wash(450,524,103,37,'#da7867',.19);
    wash(473,601,117,48,'#ffebcf',.27);
    // Cool reflected shade under the jaw. Only the lower plane receives it.
    mark('#9c555c36',[0,406],[138,464,163,629,409,676],[450,697,499,690,573,658],
        [691,609,786,472,930,397],[930,709],[0,709]);
    c.fillStyle=ramp(38,124,174,6,[[0,'#ce958b'],[.61,'#f4c5ac'],[1,'#f9d7bc']]);
    c.fillRect(0,0,243,151);
    mark('#ac665eae',[87,91],[106,28,144,17,162,33],[175,49,157,85,139,96],
      [157,54,121,43,101,81],[117,79,115,101,102,111]);
    stroke('#874749',97,79,140,-16,175,46,3.55);
    stroke('#8e4d50',131,43,158,64,136,97,2.85);
    stroke('#925252',178,46,193,78,153,105,2.7);
    stroke('#ffd9b6',155,106,181,78,174,55,5);
    wash(166,107,44,30,'#eb9a80',.31);
    // Flat swatches keep the variable-width ink strokes mip-safe.
    ['#332533','#52303a','#663d45','#583740','#733b3b','#a45350',
      '#a8665c','#d78576','#ffe7cc','#e7a08b','#8c4c4e','#503442'].forEach((tone,i)=>{
      c.fillStyle=tone;c.fillRect(949,13+i*56,74,56);
    });
  }
  function pupil(s,x,y,ratio,p){
    c.save();c.translate(x,y);
    const r=1-.054*p.surprise+.019*p.shy;
    c.scale(1.29*r,1.44*r*ratio);
    oval(0,0,51.3,52.6,ramp(0,-43,0,54,[[0,'#251e2a'],[.67,'#392d38'],[1,'#5f4242']]));
    oval(0,0,47.4,49,ramp(0,-39,1,49,[[0,'#322734'],[.31,'#423442'],
      [.51,'#79554c'],[.76,'#b27a4b'],[.93,'#d39d6a'],[1,'#f1bd78']]));
    c.save();c.clip();
    mark('#33223894',[-54,13],[-30,-8,17,-15,51,4],[51,-56],[-54,-56]);
    mark('#c77e4663',[-49,30],[-38,11,-3,31,4,30],[23,30,32,13,48,15],[54,55],[-51,56]);
    for(let i=0;i<19;i++){
      const t=.084+PI*i/20+.04*sin(i*3.89);
      const d=19+9.17*sin(i*4.57+.7),e=33+11.87*cos(i*7.1+.6);
      stroke(i%3?'#ffbe7942':'#77443487',d*cos(t),d*sin(t),(d+5)*cos(t+.058),(d+5)*sin(t),
        e*cos(t),e*sin(t),1.24+1.39*sin(i*5.24));
    }
    oval(.3,-2,19.6,26.7,'#3f293976');
    oval(0,-3.2,14.6,20.6,ramp(0,-19,0,17,[[0,'#1b1923'],[.78,'#29202e'],[1,'#452a36']]));
    mark('#ffce80bc',[-32,34],[-17,42,3,43,27,33],[16,46,-4,48,-21,42]);
    mark('#8296bb65',[-50,-14],[-32,-25,4,-42,47,-25],[49,-38],[3,-58],[-46,-34]);
    mark('#35243681',[-48,-12],[14,-27,31,-11,50,-9],[20,-25,-14,-25,-48,-17]);
    c.restore();
    // A reflected bank of snow, the sky and one small moving point of light.
    wash(-14,-17,18.1,13.4,'#ffeadd',.36,-.35);
    oval(-14.2,-16.1,10.15,6.55,'#fff9ed',-.23);
    oval(-23.8,-13,3.7,3.5,'#fff5df');
    oval(-31.8,-8.2,1.96,1.86,'#fffdf5');
    mark('#bbc6de82',[26.5,-15],[39,-12,47,-3,45,7],[36,5,31,5,25,2]);
    oval(30.8,12.2,3.6,3.1,'#fff0cf');
    oval(36,16.4,1.53,1.59,'#ffd993');
    oval(-18,34.1,2.29,1.88,'#fff1b7');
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
    const height=127.96+10.5*p.gazeY+1.29*p.joy+.32*p.surprise;
    const center=5*((top+bottom)*.5-height)*ratio-4.1;
    if(closed<.994)pupil(s,-4.05*s+40*p.gazeX,center,ratio,p);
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
      const cheek=clamp(.15+.255*p.blush+.063*p.shy);
      const y=353-8*p.joy;
      wash(458+s*202,y,157,79,'#df695f',cheek,-s*.125);
      wash(458+s*197,y,106,66,'#ed745e',cheek*.27);
      c.save();c.globalAlpha=clamp(.175+.269*p.blush+.14*p.shy);
      for(let i=0;i<12;i++){
        const x=458+s*(129+12.3*i+1.9*cos(i*2.33)),v=y+6.5*sin(4.84*i+s)-i*.24;
        stroke('#a7424c',x+6,v-19,x,v-1,x-6,v+16+sin(i)*7,2.16);
      }
      c.restore();
      oval(458+s*223,y-24,2.29,1.57,'#ffe3c7bf',-.43);
    }
    sclera(0,p);sclera(1,p);mouth(p);plate.serial++;
    return plate;
  };
})();
