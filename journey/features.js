// The traveller's painted features, in a single continuous face UV chart.
// The lids and lips are redrawn as paths. The pupils travel *inside* the eye
// opening, independently of the skin, nose, eyelashes and reflections.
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
  function paper(){
    base=canvas();c=base.getContext('2d',{alpha:false});
    c.fillStyle=ramp(0,240,0,955,[[0,'#e5ab98'],[.21,'#f8cdb4'],[.38,'#ffe0c4'],
        [.62,'#ffe4ca'],[.88,'#ffddbe'],[1,'#e9b19e']]);
    c.fillRect(0,0,1024,1024);
    // A little reflected blue at the temples. Broad peach planes run
    // along the jaw, with a soft edge where they meet the scarf.
    for(const s of [-1,1]){
      c.save();c.translate(512,0);c.scale(s,1);
      const shade=ramp(212,633,440,636,[[0,'#bd6c5900'],[.41,'#cb80741d'],[.83,'#b766635e'],[1,'#934c5b87']]);
      c.fillStyle=shade;c.fillRect(0,0,515,1024);
      mark('#ad5b5832',[397,180],[440,585,350,780,284,804],[370,791,418,678,489,636],[520,0]);
      wash(224,425,161,92,'#c26a67',.21,-.19);
      wash(236,559,110,48,'#e78676',.16);
      wash(175,665,105,72,'#fff2cf',.24);
      c.restore();
    }
    mark('#b464643b',[0,813],[183,809,273,915,414,929],[666,976,790,826,1024,772],[1024,1024],[0,1024]);
    // Gentle broken shadows drawn under the light fringe.
    mark('#c36b5d45', [0,180],[0,721],[96,697],[135,584,136,429,205,392],
      [193,432,200,462,216,490],[214,420,257,363,296,323],
      [288,358,267,392,254,410],[319,353,337,328,375,266],
      [410,349,439,386,488,408],[467,386,449,354,444,324],
      [485,379,495,420,502,461],[533,411,513,374,511,346],
      [584,442,602,445,622,456],[576,400,575,365,572,335],
      [637,400,671,400,712,413],[677,387,661,349,650,337],
      [731,408,771,404,810,443],[861,511,877,634,918,713],[1024,840],[1024,0],[0,0]);
    wash(478,592,162,168,'#fff0d0',.18);
    wash(512,650,55,27,'#db846a',.21);
    mark('#d38268b9',[512,609],[519,631,528,639,525,644],[522,649,512,652,504,654],[523,645,517,638,512,609]);
    stroke('#a85f56c7',496,651,501,648,507,651,2.1);
    oval(512,637,5.6,3.3,'#ffeed8ed',-.6);
    wash(503,633,32,20,'#fffbe5',.39);
    wash(488,850,145,57,'#fff0d6',.46);
  }
  function iris(s,x,y,p){
    c.save();c.translate(x,y);c.scale(1-.051*p.surprise,1-.046*p.surprise);
    // An indigo limbal ring turns warm along the lower lid. The dark
    // upper reflection ties into the lashes instead of floating on white.
    const ring=ramp(0,-50,0,48,[[0,'#271c30'],[.5,'#3b242c'],[1,'#754633']]);
    oval(0,0,51.1,53.9,ring);
    const hazel=ramp(-4,-41,1,50,[[0,'#241c2c'],[.24,'#342338'],[.48,'#563039'],[.68,'#965335'],[.85,'#c48343'],[1,'#f5bd70']]);
    oval(0,0,47.4,50,hazel);
    c.save();c.clip();
    mark('#39243896',[-53,8],[-21,-6,26,-14,51,9],[58,-60],[-62,-60]);
    mark('#e0964640',[-49,29],[-32,15,-14,44,2,40],[21,40,40,27,53,17],[32,62],[-31,62]);
    for(let i=0;i<25;i++){
      const t=i*PI/24+.017*sin(37.76*i);
      const r=29+5*sin(7.32*i),length=9+6*sin(3.81*i+.7);
      stroke(i%3?'#efac5d92':'#733e3d75',r*cos(t),1.05*r*sin(t),
        (r+length*.44)*cos(t+.017),(r+length*.47)*sin(t),(r+length)*cos(t),
        (r+length)*sin(t),1.45+.61*cos(i*11));
    }
    oval(.8,-3,21.2,33.3,'#50283974');
    oval(.4,-4.3,18.2,29,ramp(0,-23,0,25,[[0,'#211a2b'],[.68,'#23182c'],[1,'#442535']]));
    mark('#ffe398b7',[-26,36],[-13,42,1,44,23,36],[16,46,1,48,-12,46],[-21,43]);
    mark('#b9cce35e',[-47,-11],[-18,-27,9,-34,45,-24],[41,-44],[-14,-54],[-42,-40]);
    c.restore();
    // Both corneas reflect the same winter sky, not mirrored glints.
    const k=-s;
    wash(23*k,-18,23,17,'#fffbe6',.28);
    oval(21*k,-16,8.9,6.95,'#fff9ed',.24*k);
    oval(34*k,-11,3.1,2.5,'#fffbf6');
    oval(-25*k,16,4.35,3.8,'#ffebbe');
    oval(-32*k,14,1.7,1.9,'#fff9e6');
    oval(12*k,42,2.3,1.65,'#fff4b8');
    c.restore();
  }
  function eye(s,p){
    const {smile,joy,surprise,shy,sad,focus,gazeX,gazeY}=p;
    const closed=s<0?p.blinkL:p.blinkR;
    const op=(1-closed)*(1-.178*joy-.154*shy-.161*sad-.15*focus+.235*surprise);
    const tilt=s*(.8+1.3*shy)-5.1*sad+1.3*joy;
    c.save();c.translate(512+172.5*s,484+s*1.14);c.scale(s,1);c.rotate(-tilt*.012);
    const x0=-104, x1=103, b=8+5*sad-3*focus, e=-3+11*sad-1.8*joy;
    // The inner brow lifts in sadness, but contracts and descends in focus.
    const inner=-126-21*sad-9*shy-23*surprise+46*focus-8*joy;
    const outer=-95+18*sad+8*shy-12*surprise-12*focus+2*joy;
    const arch=-135-24*surprise-6*joy-4*sad+15*focus;
    const brow=ramp(-107,0,114,0,[[0,'#73433599'],[.31,'#533137ed'],[.87,'#593335'],[1,'#8b5642ca']]);
    mark(brow,[-111,inner-2],[-74,inner-6,-23,arch-7,20,arch-5],
      [57,arch-6,94,outer-18,115,outer+7],[86,outer-17,52,arch-1,19,arch+2],
      [-27,arch+3,-75,inner+7,-105,inner+6],[-111,inner+4,-111,inner-2]);
    stroke('#6139347c',-90,inner+7,-25,arch+3,27,arch+2,2);
    stroke('#a1604c82',-108,inner-6,-99,inner-2,-86,inner-7,1.7);
    const center=13-17*joy-4*shy+4*sad;
    const ctrl=(center-(b+e)/8)/.75;
    const high=ctrl-op*(84+10*focus),low=ctrl+op*(29+6*shy+18*joy);
    const a=high-1+14*focus+4*sad+3.7*s, q=high-14-12*focus+13*sad-2*s;
    const d=low-1-8*joy, f=low+3-13*joy;
    const lash='#321f29';
    const line=[x0,b],up=[-60,a,34,q,x1,e];
    const outerLid=[72,f,-42,d,x0,b];
    wash(9,-36,124,46,'#c47467',.17);
    if(op>.015){
      mark(ramp(4,-42,10,38,[[0,'#a38a91'],[.34,'#e2c9c2'],[.61,'#f7ece2'],[1,'#fffbf2']]),line,up,outerLid);
      c.save();c.clip();
      // Keep a visible sclera on a glance, even at the edge of its range.
      const turn=43*gazeX*s;
      iris(s,clamp(-4+turn,-48,43),-6-clamp(34*gazeY,-19,24)-9*joy-3*shy,p);
      mark('#381e372b',[x0-3,b+2],[-58,a+13,34,q+18,x1+3,e+7],[109,-94],[-115,-94]);
      c.restore();
      const v=.125*b+.375*d+.375*f+.125*e;
      stroke('#8a49418a',-58,v+7,-34,v+15,1,v+7,1.8);
      stroke('#6c3934b0',35,v+1,87,v-3,104,e-1,2.3);
      stroke('#fff3e2',-42,v+1,-19,v+5,-4,v+3,2.1);
      mark('#c77a6b94',[x0-3,b],[x0+16,b-6],[x0+9,b+3]);
    }
    // Calligraphic upper lid and three distinct, irregular outer lashes.
    const weight=1-.2*closed;
    mark(lash,[x0-3,b+.3],[-63,a-10*weight,33,q-14*weight,99,e-10*weight],
       [113,e-6,118,e-13,128,e-21],[123,e-5,110,e+4,98,e+5.4],
       [38,q+8.3*weight,-61,a+4.6*weight,x0-3,b+.3]);
    mark('#38212b',[65,e-20*op],[81,e-13*op,98,e-17,106,e-31],
       [104,e-18,96,e-12,91,e-10],[97,e-8,111,e-16,117,e-27],
       [114,e-12,102,e-4,91,e-4]);
    stroke('#583037',90,e+3,111,e+6,124,e-6,3.8);
    if(op>.24){
      stroke('#713839b5',84,e+17,94,e+18,103,e+12,2.7);
      stroke('#793937b4',77,e+23,86,e+22,91,e+18,1.8);
      stroke('#974f4a75',-76,-35+closed*23,-25,high-22,49,-56*op-9,3.3);
      stroke('#84403977',48,-63*op-9,79,-59*op-6,90,-37*op-6,2.3);
    }
    c.restore();
  }
  function mouth(p){
    const {smile,joy,surprise,shy,sad,focus,open}=p;
    const w=65+28*smile+13*joy-31*surprise-8*sad-3*shy-8*focus;
    const slope=2.4+14*smile+6*joy-13*sad-3*focus;
    const gap=max(0,open-.066)*73+max(0,joy-.22)*24;
    const tone='#834637';
    c.save();c.translate(512+2*shy,751-.8*smile+5*surprise+1.4*sad);c.scale(w/86,1);
    wash(0,8,93,36,'#d67263',.17+smile*.10);
    const l=-slope+2.3*shy, r=-slope-2*smile, cup=3.1+6.3*joy-3*focus;
    if(gap>2.3){
      const spread=surprise*.47+joy*.34;
      const off=gap*(.31+spread*.22);
      mark('#76353b',[-86,l],[-45,-off-2,-16,-off+2.7,0,-off+1.9],
        [23,-off+1.3,55,-off-1,86,r],[66,gap-off-1,31,gap-off+4,0,gap-off+4],
        [-34,gap-off+4,-65,gap-off-2,-86,l]);
      c.save();c.clip();
      wash(0,gap-off+1,71,gap*.51,'#f78d86',.76);
      oval(4,gap-off+5,53,gap*.49,'#e48980');
      if(smile>.25&&gap>6){
        mark('#fff5df',[-90,-off-16],[86,-off-16],[63,-off+2],[21,-off+9,-23,-off+9,-63,-off+2]);
      }
      c.restore();
      stroke('#743538',-82,l,-39,-off+1,0,-off+1.7,2.1);
      stroke('#743538',4,-off+1.7,58,-off+1,86,r,2.1);
    }else{
      mark(tone,[-88,l],[-63,l+.3,-36,cup-.7,-9,.9],[-25,cup+3.8,-76,l+8,-88,l]);
      mark(tone,[2,.8],[33,cup-1,58,r+3.6,88,r-1],[76,r+6,43,cup+3,2,2.6]);
      stroke('#994b4697',-44,-.9,3,5,53,-2.5,1.9);
    }
    const chin=17+.59*gap;
    stroke('#cc7661b9',-34,chin,6,chin+6.1,36,chin-.7,3.4);
    stroke('#fff3daea',-21,chin-6,5,chin-3,19,chin-6,2.6);
    c.restore();
  }

  window.snowPortrait=function snowPortrait(p=neutral){
    if(!plate){paper();plate=canvas();plate.serial=0;}
    const stamp=[p.smile,p.joy,p.surprise,p.shy,p.sad,p.focus,p.open,p.blush,
      p.gazeX,p.gazeY,p.blinkL,p.blinkR].map((v,j)=>round(v*(j>7?160:j===6?145:82))).join('/');
    if(stamp===prev)return plate;
    prev=stamp;
    c=plate.getContext('2d',{alpha:false});
    c.drawImage(base,0,0);
    for(const s of [-1,1]){
      const cheek=clamp(.086+.243*p.blush+.048*p.shy);
      const y=591-16*p.joy;
      wash(512+s*234,y,165,88,'#e86a60',cheek,s*-.067);
      wash(512+s*249,y-10,101,55,'#fe9866',cheek*.6);
      c.save();c.globalAlpha=clamp(.11+.28*p.blush+.14*p.shy);
      for(let i=0;i<8;i++){
        const x=512+s*(158+15*i+3.7*cos(i*2.3)),v=y+6.8*sin(4.71*i+s);
        stroke('#cc655b',x+6,v-9,x-1,v+4,x-4,v+8+sin(i)*6,2.9);
      }
      c.restore();
      oval(512+s*208,y-22,4,2.8,'#fff0c8ce',-.54);
      eye(s,p);
    }
    mouth(p);
    plate.serial++;
    return plate;
  };
})();
