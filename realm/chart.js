// North is -z. Each atlas texel comes from one editable column in the realm.
(() => {
  'use strict';
  const cache = new WeakMap();
  const W = 181, H = 185, scale = 3.04, dx = 310 - W*scale/2, dz = 310 - H*scale/2;
  const clamp = (v, lo, hi) => Math.max(lo,Math.min(hi,v));
  const position = o => ({x: dx + (o.x+90)*scale, y: dz + (o.z+104)*scale});

  function relief(world) {
    const {get, changes} = world;
    const old = cache.get(world);
    if (old && old.tiles.size===changes.size) {
      let valid = true;
      for (const [key, value] of changes) if (old.tiles.get(key)!==value) { valid=false; break; }
      if (valid) return old.sheet;
    }
    const sheet = document.createElement('canvas');
    sheet.width=W; sheet.height=H;
    const pen=sheet.getContext('2d'), pixels=pen.createImageData(W,H);
    const colors={}, heights=new Int8Array(W*H), materials=[];
    const palette = {...world.swatches, snow:'cce9fa', pine:'106574', leaf:'218681', frost:'99cced',
      lake:'2371af', slate:'45609a', stone:'637ca5', roof:'322e72', blue:'264eba', lilac:'988ef0'};
    for (const [key,hex] of Object.entries(palette)) colors[key]=parseInt(hex,16);
    const roofs = new Set(['roof','blue','plum','wood','carpet','pink','pine','leaf','mint']);
    for (let j=0, k=0; j<H; ++j) for (let i=0; i<W; ++i,++k) {
      const x=i-90, z=j-104;
      let h=72, m;
      while (h>=-5 && (m=get(x,h,z))==='air') --h;
      heights[k]=h;
      // Read through the snow caps so cabins and firs stay distinguishable.
      if (m==='snow') {
        let below=get(x,h-1,z);
        if (below==='snow') below=get(x,h-2,z);
        if (roofs.has(below)) m=below;
      }
      materials[k]=m;
    }
    for (let j=0,k=0; j<H; ++j) for (let i=0;i<W; ++i,++k) {
      const m = materials[k], value=colors[m], h=heights[k];
      const east=heights[k+(i<W-1?1:0)], west=heights[k-(i>0?1:0)];
      const south=heights[k+(j<H-1?W:0)], north=heights[k-(j>0?W:0)];
      const slope=clamp((east-west)*.085+(south-north)*.063,-.36,.24);
      let shadow=0;
      for(let d=1;d<=Math.min(i,j,8);++d) {
        if(heights[k-d*(W+1)]>h+d) { shadow=.26-.022*d; break; }
      }
      let light = .94+slope-shadow+Math.min(h,32)*.002;
      if(m==='lake') light = 1 + .075*Math.sin((i>>1)+j*1.6) - shadow + (Math.max(north,east,south,west)>0?.35:0);
      if(m==='gold' || m==='lamp' || m==='light' || m==='crystal') light=1.18;
      const shade = Math.max(0,1-light);
      const data = pixels.data;
      data[4*k]=(value>>16)*light;
      data[4*k+1]=((value>>8)&255)*light + 26*shade;
      data[4*k+2]=(value&255)*light + 100*shade;
      data[4*k+3]=m==='air'?0:255;
    }
    pen.putImageData(pixels,0,0);
    if (changes) cache.set(world,{sheet, tiles:new Map(changes)});
    return sheet;
  }

  // Reserve all the diamonds and the moving compass arrow before laying out names.
  function labels(ctx,player,pins,northX) {
    const occupied = [{...player,w:60,h:60},{x:northX,y:82,w:93,h:108},
      ...pins.map(({x,y})=>({x,y,w:32,h:32}))];
    const boxes=[];
    for (const pin of pins) {
      const w=Math.ceil(ctx.measureText(pin.title).width)+30, h=42;
      const side=pin.x<310?-1:1;
      let best=Infinity, box;
      for (let r=0;r<=4;r++) {
        const u=w/2+24+r*29, v=h/2+24+r*29;
        for (const [a,b] of [[side*u,0],[-side*u,0],[0,-v],[0,v],[side*u,-v],[side*u,v],[-side*u,-v],[-side*u,v]]) {
          const x=clamp(pin.x+a,43+w/2,577-w/2), y=clamp(pin.y+b,37+h/2,583-h/2);
          let score= Math.hypot(a,b)+Math.abs(x-pin.x-a)+Math.abs(y-pin.y-b);
          if (!a) score+=pin.id==='wish'?0:53;
          for(const q of occupied) {
            const dw=(w+q.w)/2+7-Math.abs(x-q.x), dh=(h+q.h)/2+7-Math.abs(y-q.y);
            if(dw>0 && dh>0)score+=500+dw*dh;
          }
          if(score<best) { best=score; box={x,y,w,h,pin}; }
        }
      }
      occupied.push(box);
      boxes.push(box);
    }
    return boxes;
  }

  window.drawChart = function(canvas,world,p,targets,trackedId) {
    const ctx=canvas.getContext('2d'), player=position(p);
    const pins=targets.map(t=>({...t,...position(t),active:t.id===trackedId}));
    ctx.save();
    ctx.setTransform(canvas.width/620,0,0,canvas.height/620,0,0);
    function line(x,y,u,v,col,width=1) {
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v);
      ctx.lineWidth=width; ctx.strokeStyle=col; ctx.stroke();
    }
    function disk(x,y,r,col) {
      ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fillStyle=col; ctx.fill();
    }
    function shape(points,fill,stroke,width) {
      ctx.beginPath();
      for(const [x,y] of points) ctx.lineTo(x,y);
      ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
      if(stroke) {ctx.lineWidth=width; ctx.strokeStyle=stroke; ctx.stroke();}
    }
    const night='#101e46', gold='#ffdc7f', white='#ecfbff';
    ctx.fillStyle='#0b1537'; ctx.fillRect(0,0,620,620);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(relief(world),dx,dz,W*scale,H*scale);
    const shade=ctx.createRadialGradient(310,310,193,310,310,376);
    shade.addColorStop(0,'#0d144400'); shade.addColorStop(1,'#0d144488');
    ctx.fillStyle=shade; ctx.fillRect(dx,dz,W*scale,H*scale);
    ctx.lineWidth=2; ctx.strokeStyle='#78a9d4'; ctx.strokeRect(dx-3,dz-3,W*scale+6,H*scale+6);
    for(let t=-4;t<=4;t++) {
      const u=310+t*20*scale, ink='#132c601e';
      line(u,dz,u,620-dz,ink,1.5); line(dx,u,620-dx,u,ink,1.5);
      for(const edge of [-1,1]) {
        line(u,310+edge*289,u,310+edge*296,'#6c96be',2);
        line(310+edge*283,u,310+edge*290,u,'#6c96be',2);
      }
    }
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    // An engraved north rose on a translucent disc.
    const northX=Math.hypot(player.x-541,player.y-82)<78 ? 79 : 541;
    disk(northX,82,36,'#0a194bbf');
    ctx.font='bold 21px sans-serif'; ctx.fillStyle=white; ctx.fillText('N',northX,63);
    shape([[northX,74],[northX+11,105],[northX,98],[northX-11,105]],white);
    shape([[northX,74],[northX,98],[northX-11,105]],'#68c5e3');

    ctx.font='bold 24px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    const slots=labels(ctx,player,pins,northX);
    for(const {x,y,pin} of slots) {
      line(pin.x,pin.y,x,y,night,6);
      line(pin.x,pin.y,x,y,pin.active?gold:white,2);
    }
    for(const {x,y,w,h,pin} of slots) {
      ctx.beginPath();
      ctx.roundRect(x-w/2,y-h/2,w,h,h/2);
      ctx.fillStyle=pin.active?'#392d4b':'#0b1b43ef'; ctx.fill();
      ctx.lineWidth=pin.active?3:1.5; ctx.strokeStyle=pin.active?gold:'#b1dfff'; ctx.stroke();
      ctx.fillStyle=pin.active?gold:white; ctx.fillText(pin.title,x,y);
    }
    for(const {x,y,active} of pins) {
      const r=active?15:12;
      if(active) disk(x,y,21,'#ffb65285');
      shape([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],active?gold:'#77f2ff',night,4);
      disk(x,y,3,night);
    }
    ctx.translate(player.x,player.y); ctx.rotate(p.yaw);
    ctx.shadowColor='#ffbc31'; ctx.shadowBlur=17;
    disk(0,0,21,'#0b1e49ee'); ctx.shadowBlur=0;
    const needle=[[0,-25],[16,15],[0,8],[-16,15]];
    shape(needle,'#ffbf3b',night,7);
    shape(needle,'#ffc644','#fffbe0',3);
    shape([[0,-21],[0,7],[-13,12]],'#ffee8c');
    ctx.restore();
  };
})();
