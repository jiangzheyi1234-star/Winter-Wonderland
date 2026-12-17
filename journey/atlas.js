// A north-up field guide. Both zoom levels read the same cached survey.
(() => {
  'use strict';
  const {sin,cos,abs,hypot,PI,round,floor,max,min} = Math;
  const TAU=2*PI, scale=672/260, ink='#273b60',cream='#fffcdf',gold='#ffdb6a';
  const clamp=(n,l,h)=>min(h,max(l,n));
  function disk(c,x,y,r,color,stroke,w=1) {
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
  }
  function lines(c,points,stroke,w=1,fill) {
    c.beginPath();for(const p of points)c.lineTo(...p);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
  }
  function paper(n) {
    const canvas=document.createElement('canvas');
    canvas.width=n;canvas.height=n;return canvas;
  }
  function survey(env) {
    const n=390, k=260/n, canvas=paper(n), ctx=canvas.getContext('2d');
    const image=ctx.createImageData(n,n), rgb=image.data;
    const height=new Float32Array(n*n), snow=new Float32Array(n*n);
    const lake=new Uint8Array(n*n), road=new Uint8Array(n*n);
    for(let j=0,t=0;j<n;j++)for(let i=0;i<n;i++,t++){
      const x=(i+.5)*k-130,z=(j+.5)*k-136;
      height[t]=env.height(x,z);
      snow[t]=clamp(env.snow(x,z),0,1);
      lake[t]=+!!env.lake(x,z);
      road[t]=+!!env.road(x,z);
    }
    // Distance to the shoreline, in map texels. Two passes suffice for this wash.
    const coast=new Uint16Array(n*n);
    for(let t=0;t<n*n;t++)if(lake[t])coast[t]=1+min(t%n?coast[t-1]:n,t>=n?coast[t-n]:n);
    for(let t=n*n-1;t>=0;t--)if(lake[t])coast[t]=min(coast[t],1+min(t%n<n-1?coast[t+1]:n,t<n*n-n?coast[t+n]:n));
    for(let j=0,t=0;j<n;j++)for(let i=0;i<n;i++,t++){
      const e=t+(i<n-1?1:0),w=t-(i?1:0),u=t-(j?n:0),v=t+(j<n-1?n:0);
      const grain=sin(i*564.1+j*323.2)*1.9;
      let r,g,b;
      if(road[t]){
        const edge=!road[u]||!road[e]||!road[v]||!road[w];
        r=edge?208:255;g=edge?164:224;b=edge?109:159;
      }else if(lake[t]){
        const rim=coast[t]===1?1:.74*Math.exp(-coast[t]*.14);
        r=72+137*rim;g=165+78*rim;b=226+27*rim;
      }else{
        const h=height[t], snowy=snow[t];
        const slope=(height[e]-height[w])*.46+(height[v]-height[u])*.54;
        const fall=clamp(slope*44,-64,29);
        const wash=sin(i*.051+j*.071)*7+cos(i*.084-j*.093)*6+sin(j*.16)*2;
        const contour=h>2&&floor(h/4)!==floor(height[v]/4)?-11:0;
        const shadow=fall+contour+wash*(1-snowy);
        r=106+snowy*126+shadow;
        g=202+snowy*44+shadow*.76;
        b=159+snowy*96+shadow*.42;
      }
      rgb[t*4]=r+grain;rgb[t*4+1]=g+grain;rgb[t*4+2]=b+grain;rgb[t*4+3]=255;
    }
    ctx.putImageData(image,0,0);
    const sheet=paper(1040),c=sheet.getContext('2d');
    c.drawImage(canvas,0,0,1040,1040);
    c.setTransform(4,0,0,4,520,544);c.lineCap=c.lineJoin='round';
    // Short brush marks distinguish water from ice on the summit trails.
    let hash=387;
    const rand=()=>((hash=Math.imul(hash,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<1360;i++){
      const x=rand()*258-129,z=rand()*258-135;
      const t=floor((x+130)/k)+floor((z+136)/k)*n;
      if(road[t])continue;
      if(coast[t]>4){
        lines(c,[[x-1.3,z],[x-.6,z+.26],[x,z],[x+.6,z+.26],[x+1.3,z]],'#d7ffffc2',.38);
      } else if(!lake[t]){
        if(snow[t]<.5)lines(c,[[x-.55,z-.44],[x,z+.29],[x+.41,z-.55]],'#26866545',.29);
        else disk(c,x,z,.48,'#ffffff82');
      }
    }
    const fills={
      rose:['#c05f89','#ff92ad','#ffd0e0'],green:['#28766a','#32a478','#9ada88'],
      snow:['#5b90b3','#a2deed','#ffffff'],autumn:['#c87438','#f4a83d','#ffe289']
    };
    for(const t of [...(env.trees||[])].sort((a,b)=>a.z-b.z)){
      const {x,z,type}=t;
      c.save();c.translate(x,z);
      const s=type==='rose'?1.28:1;
      c.scale(s,s);
      disk(c,.44,.38,1.85,'#31567944');
      if(type==='christmas'){
        disk(c,0,0,3.12,'#ad2744','#ffe29d',.63);c.scale(1.32,1.32);
        lines(c,[[-1.9,1.24],[-.84,-.41],[-1.46,-.41],[0,-3.0],[1.46,-.41],[.84,-.41],[1.9,1.24]],'#fff7dc',.32,'#46ae86');
        disk(c,0,-2.76,.66,'#ffe052');
      }else if(type==='fir'||type==='hero'||type==='snow'){
        lines(c,[[-1.9,1.24],[-.84,-.41],[-1.46,-.41],[0,-3.4],[1.46,-.41],[.84,-.41],[1.9,1.24]],'#30617a',.39,'#38858c');
        lines(c,[[-1.1,-1],[0,-3.25],[1.1,-1],[0,-1.46]],null,0,'#e9ffff');
      }else{
        const [dark,mid,light]=fills[type]||fills.green;
        disk(c,0,-.59,1.97,mid,dark,.45);
        disk(c,-.45,-1.28,1.11,light);
        disk(c,.62,-.75,.63,light);
      }
      c.restore();
    }
    // Alpine relief around the rim, plus the two northern crystal circles.
    for(const [x,z] of [[-111,-112],[-92,-119],[-21,-122],[36,-116],[107,-78],[-110,-34],[116,-24]]){
      for(const [a,b,r] of [[-6,2,6],[5,3,5],[0,1,8]]){
        const u=x+a,v=z+b;
        lines(c,[[u-r,v],[u,v-1.24*r],[u+r,v]],'#7192b3',.54,'#adc5dc');
        lines(c,[[u,v],[u,v-1.24*r],[u+r,v]],null,0,'#89a2c3');
        lines(c,[[u-r*.53,v-r*.56],[u,v-1.22*r],[u+r*.53,v-r*.56],[u+r*.24,v-r*.67],[u,v-r*.44],[u-r*.2,v-r*.67]],null,0,'#fcfdff');
      }
    }
    for(const [x,z] of [[-78,-69],[84,-92]]){
      disk(c,x,z,6,'#abe3f8','#5886b2',.53);
      for(let i=0;i<8;i++){
        const t=i*TAU/8,u=cos(t),v=sin(t);
        lines(c,[[x+u*3,z+v*3],[x+u*8,z+v*8]],'#687ec2',.38);
        lines(c,[[x+u*6,z+v*6],[x+u*8+v*1.67,z+v*8-u*1.67],[x+u*11,z+v*11],[x+u*8-v*1.67,z+v*8+u*1.67]],'#517bb0',.45,'#89d8fc');
      }
    }
    // Amber lanterns of the causeway and a path of moonstones.
    for(const d of [-3.45,3.45]){
      lines(c,[[d,-39],[d,3]],'#576d9b',.79);
      for(let z=-34;z<=2;z+=6)disk(c,d,z,.81,'#ffef96',ink,.29);
    }
    disk(c,62,75,9,'#c4caed','#7764a0',.65);
    for(let i=0;i<10;i++)disk(c,62+cos(i*TAU/10)*7.5,75+sin(i*TAU/10)*7.5,1.4,'#7d75aa',cream,.45);
    // The garden's tiled octagon and the windmill sails.
    const tiles=[];
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      tiles.push([74+7*cos(a),-2+7*sin(a)]);
      disk(c,74+10.2*cos(a),-2+10.2*sin(a),1.6,'#ff92b6','#dc679e',.43);
    }
    lines(c,tiles,'#b05487',.6,'#ffaacc');
    for(const q of tiles)lines(c,[[74,-2],q],'#c76791',.46);
    disk(c,-83,26,5,'#fa9f51','#90494a',.6);
    c.save();c.translate(-83,26);c.rotate(.69);
    for(let i=0;i<4;i++){
      c.rotate(PI/2);lines(c,[[0,0],[0,-11],[3.1,-11],[2,-5.3],[0,-5.3]],'#9c664f',.55,'#fff5cc');
    }
    c.restore();
    // Floor plan of the central keep, towers and open flanking courtyards.
    c.fillStyle='#d0e4ff';c.fillRect(-28,-86,56,33);
    for(const s of [-1,1]){
      c.fillStyle='#91ceb0';c.fillRect(s*18-9,-79,18,20);
      c.strokeStyle='#5778a9';c.lineWidth=1.3;c.strokeRect(s*18-11,-85,22,32);
      for(let j=0;j<4;j++)disk(c,s*10,-58-j*7,1.4,'#96acd9',ink,.4);
    }
    c.fillStyle='#b1cef1';c.fillRect(-6,-83,12,33);
    c.fillStyle='#ffdb95';c.fillRect(-1.6,-83,3.2,36);
    for(const s of [-1,1])for(const [x,z,r] of [[7.8,-52,3],[16,-52,3.8],[29,-54,3.3],[29,-76,3.4],[24,-89,4],[16,-81,4],[8,-85,2.8]]){
      disk(c,s*x,z,r,'#537dbe','#334d82',.59);disk(c,s*x-.5,z-.63,r*.64,'#87dcf3');disk(c,s*x,z,.75,cream);
    }
    disk(c,0,-89,6.3,'#5887ca',ink,.7);disk(c,0,-89,4.7,'#a3ddff',cream,.69);
    disk(c,0,-89,1.3,gold);
    // An open post office has no single blocking rectangle.
    const houses=[...(env.houses||[])];
    if(!houses.some(q=>hypot(q.x-20,q.z-58)<3))houses.push({x:20,z:58,w:10,d:11.3});
    for(const {x,z,w,d} of houses){
      if(z<-46&&abs(x)<33)continue;
      const l=x-w/2,t=z-d/2;
      c.fillStyle='#44647d70';c.fillRect(l+.8,t+.83,w,d);
      c.fillStyle='#dd7962';c.fillRect(l,t,w,d);
      c.fillStyle='#ffb682';c.fillRect(l,t,w,d*.5);
      c.lineWidth=.72;c.strokeStyle='#784b5a';c.strokeRect(l,t,w,d);
      lines(c,[[l,z],[x+w/2,z]],'#985766',.39);
      lines(c,[[l,t],[l+w*.32,z],[l,t+d]],'#985766',.39);
      lines(c,[[l+w,t],[l+w*.68,z],[l+w,t+d]],'#985766',.39);
    }
    return sheet;
  }
  function arrow(c,x,y,yaw,s) {
    c.save();c.translate(x,y);c.rotate(yaw);c.scale(s,s);
    disk(c,0,0,20,'#183753b0',cream,1);
    const p=[[0,-25],[15,14],[0,8],[-15,14]];
    lines(c,p,ink,8,gold);lines(c,p,'#fffbe4',3,'#ffb92c');
    lines(c,[[0,-21],[0,7],[-12,11]],null,0,'#fff193');c.restore();
  }
  function marker(c,x,y,active) {
    const r=active?14:10;
    if(active)disk(c,x,y,r+8,'#ffe65b80',cream,1.4);
    lines(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],ink,4,active?gold:cream);
    disk(c,x,y,3.5,active?'#a44c31':'#3b98b0');
  }
  function north(c,x,y){
    disk(c,x,y,26,'#273d63ce','#ffefcc',1.7);
    for(let i=0;i<4;i++){
      const dx=cos(i*PI/2),dy=sin(i*PI/2);
      lines(c,[[x+dx*26,y+dy*26],[x+dx*31,y+dy*31]],ink,2.8);
    }
    lines(c,[[x-10,y+15],[x,y-4],[x+10,y+15],[x,y+11]],cream,1.3,gold);
    c.font='bold 17px Georgia,serif';c.fillStyle=cream;c.fillText('N',x,y-12);
  }
  const pos=p=>({x:350+p.x*scale,y:350+(p.z+6)*scale});
  // Keep both the player and all markers free when laying out large labels.
  function layout(c,pins,hero,n) {
    const busy=[{...hero,w:62,h:62},{...n,w:72,h:72},...pins.map(p=>({...p,w:35,h:35}))];
    return pins.map(p=>{
      const w=Math.ceil(c.measureText(p.site.name).width)+26,h=42;
      let best=Infinity,slot;
      for(let i=0;i<20;i++){
        const side=(i%2?1:-1)*(p.x<=350?-1:1);
        const k=floor(i/4),vertical=i%4<2;
        const center=abs(p.x-350)<35;
        const a=vertical?0:side*(w/2+(center?96:22)+k*15), b=vertical?side*(h/2+21+k*17):0;
        const x=clamp(p.x+a,22+w/2,678-w/2),y=clamp(p.y+b,22+h/2,678-h/2);
        let score=k*13+abs(p.x+a-x)+abs(p.y+b-y)+(vertical===center?16:0);

        for(const q of busy){
          const u=(w+q.w)/2+5-abs(q.x-x),v=(h+q.h)/2+5-abs(q.y-y);
          if(u>0&&v>0)score+=300+u*v;
        }
        if(score<best){best=score;slot={x,y,w,h,p};}
      }
      busy.push(slot);return slot;
    });
  }
  function miniMap(c,sheet,p,yaw,target,creatures,sites) {
    const r=149,s=150/36;
    c.beginPath();c.arc(150,150,r,0,TAU);c.clip();
    c.fillStyle='#506787';c.fillRect(0,0,300,300);
    const sx=(130+p.x-36)*4,sy=(136+p.z-36)*4;
    const left=max(0,sx),top=max(0,sy);
    const w=min(sheet.width,sx+288)-left,h=min(sheet.height,sy+288)-top;
    if(w>0&&h>0)c.drawImage(sheet,left,top,w,h,(left-sx)*s/4,(top-sy)*s/4,w*s/4,h*s/4);
    const point=q=>[150+(q.x-p.x)*s,150+(q.z-p.z)*s];
    for(const site of sites){
      const [x,y]=point(site);
      if(hypot(x-150,y-150)<132)marker(c,x,y,false);
    }
    for(const q of creatures){
      const [x,y]=point(q);
      if(hypot(x-150,y-150)>138)continue;
      disk(c,x,y,7.8,'#42305e','#fff7e4',2.7);
      disk(c,x,y,4.2,'#ff7897');
    }
    const edge=c.createRadialGradient(150,150,104,150,150,151);
    edge.addColorStop(0,'#152a4700');edge.addColorStop(1,'#172d558f');
    c.fillStyle=edge;c.fillRect(0,0,300,300);
    if(target){
      let [x,y]=point(target);
      const d=hypot(x-150,y-150);
      if(d>114){
        c.save();c.translate(150,150);c.rotate(Math.atan2(x-150,150-y));c.translate(0,8);
        lines(c,[[0,-119],[12,-99],[0,-104],[-12,-99]],ink,4,gold);c.restore();
      }else marker(c,x,y,true);
    }
    arrow(c,150,150,yaw,1.04);
    c.font='bold 26px Georgia,serif';c.lineWidth=5;c.strokeStyle=ink;c.fillStyle=cream;
    c.strokeText('N',150,24);c.fillText('N',150,24);
    c.beginPath();c.arc(150,150,146,0,TAU);c.strokeStyle='#fef7ce';c.lineWidth=3;c.stroke();
  }
  window.makeAtlas=function(env,sites) {
    const sheet=survey(env);
    let labels=[];
    function draw(canvas,player,yaw,trackedId,mini=false,creatures=[]) {
      const c=canvas.getContext('2d'), n=mini?300:700;
      const target=trackedId&&typeof trackedId==='object'?trackedId:sites.find(q=>q.id===trackedId);
      c.save();c.setTransform(canvas.width/n,0,0,canvas.height/n,0,0);
      c.clearRect(0,0,n,n);c.lineJoin=c.lineCap='round';
      c.textAlign='center';c.textBaseline='middle';
      if(mini){miniMap(c,sheet,player,yaw,target,creatures,sites);c.restore();return;}
      c.fillStyle=ink;c.fillRect(0,0,700,700);c.drawImage(sheet,14,14,672,672);
      c.strokeStyle='#ffe4a0';c.lineWidth=2;c.strokeRect(11,11,678,678);
      for(let i=-6;i<=6;i++){
        const t=350+i*20*scale;
        lines(c,[[t,14],[t,686]],'#21446e17');
        lines(c,[[14,t],[686,t]],'#21446e17');
        for(const d of [-1,1]){
          lines(c,[[t,350+d*340],[t,350+d*345]],cream,1.5);
          lines(c,[[350+d*340,t],[350+d*345,t]],cream,1.5);
        }
      }
      const hero=pos(player);
      const compass={x:hypot(hero.x-642,hero.y-58)<75?58:642,y:58};
      north(c,compass.x,compass.y);
      const pins=sites.map(site=>({site,...pos(site),active:target===site}));
      if(target&&!pins.some(q=>q.active))pins.push({site:{...target,name:'标记'},...pos(target),active:true});
      c.font='600 24px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
      labels=layout(c,pins,hero,compass);
      if(target){
        const end=pos(target);
        c.setLineDash([4,10]);lines(c,[[hero.x,hero.y],[end.x,end.y]],'#8c532996',6);
        lines(c,[[hero.x,hero.y],[end.x,end.y]],gold,3.3);c.setLineDash([]);
      }
      for(const {x,y,p} of labels){
        lines(c,[[p.x,p.y],[x,y]],ink,5);
        lines(c,[[p.x,p.y],[x,y]],p.active?gold:cream,2);
      }
      for(const {x,y,w,h,p} of labels){
        c.fillStyle=p.active?'#553451':'#203456f0';c.strokeStyle=p.active?gold:'#fff8e0';
        c.lineWidth=p.active?3:1.6;
        c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,11);c.fill();c.stroke();
        c.fillStyle=p.active?gold:'#ffffff';c.fillText(p.site.name,x,y+1);
      }
      for(const p of pins)marker(c,p.x,p.y,p.active);
      arrow(c,hero.x,hero.y,yaw,1);c.restore();
    }
    draw.pick=(u,v)=>{
      const x=u*700,y=v*700;
      for(const a of labels){
        if((abs(a.x-x)<=a.w/2&&abs(a.y-y)<=a.h/2)||hypot(a.p.x-x,a.p.y-y)<13)
          return {x:a.p.site.x,z:a.p.site.z};
      }
      return {x:clamp((x-350)/scale,-130,130),z:clamp((y-350)/scale-6,-136,124)};
    };
    return draw;
  };
})();
