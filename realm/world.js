// Coordinates in blocks, y up. Air and a two-cell border surround the world.
window.createRealm = function () {
  'use strict';
  const swatches = {
    air:'000000', snow:'e6f7ff', frost:'a9d8ff', ice:'48b8ea', blue:'2552b6',
    roof:'282d69', slate:'50648e', stone:'797895', lilac:'a693ea', crystal:'58edff',
    gold:'f4ae4d', light:'ffcb75', window:'ffac46', pink:'e84672', carpet:'a32057',
    wood:'b26b4b', bark:'57334a', pine:'123453', leaf:'1d6479', mint:'43cdbb',
    plum:'683995', glass:'9ee8ff', lamp:'ffe297', book:'b94b4c', lake:'368fd4', dirt:'735663'
  };
  const names = Object.keys(swatches), ids = Object.fromEntries(names.map((n,i)=>[n,i]));
  const colors = Object.values(swatches).map(h=>h.match(/../g).map(n=>parseInt(n,16)));
  const {abs, floor, min, max, sin, cos} = Math;
  const row = 185, layer = row*189;
  const index = (x,y,z) => x+92+row*(z+106)+layer*(y+7);
  const inside = (x,y,z) => x>=-90 && x<=90 && z>=-104 && z<=80 && y>=-5 && y<=72;
  const cells = new Uint8Array(layer*82);
  const solid = (x,y,z)=>inside(x,y,z) && cells[index(x,y,z)]!==0;
  const get = (x,y,z)=>solid(x,y,z)?names[cells[index(x,y,z)]]:'air';
  const put = (x,y,z,t)=>{ if(inside(x,y,z)) cells[index(x,y,z)] = ids[t]; };
  function fill(x0,y0,z0,x1,y1,z1,t) {
    for(let y=min(y0,y1);y<=max(y0,y1);y++) for(let z=min(z0,z1);z<=max(z0,z1);z++)
      for(let x=min(x0,x1);x<=max(x0,x1);x++) put(x,y,z,t);
  }
  const places = [];
  const spawn = (id,x,y,z)=>places.push({id,x,y,z});
  const world = {put,fill,get,solid,inside,spawn,places,swatches};
  buildLand(world);
  buildPalace(world);
  buildVillage(world);
  spawn('cave',-78.5,3.2,1.5);
  // Raised causeway with ice arches. The long central pattern points to the gate.
  for(let z=-14;z<=34;z++) {
    const span=abs((z+19)%8-4);
    for(let x=-4;x<=4;x++) {
      const a=abs(x), d=span+a;
      const tile=a===4?'frost':a===3?(span===0?'gold':'snow'):
        d===2 ? 'ice' : d===1 ? 'blue' : d===0?'crystal': a===2?'frost':'lilac';
      put(x,4,z,tile);
      if(z>20)continue;
      if(span>=2)fill(x, max(1,7-span*2),z,x,3,z,'ice');
      put(x,3,z,a===4?'blue':'ice');
      if(a!==4)continue;
      put(x,5,z,span===2?'crystal':'ice');
      if(span===4) {
        put(x,5,z,'blue');put(x,6,z,'gold');put(x,7,z,'lamp');
        put(x,8,z,'roof');put(x,9,z,'crystal');
        put(x+Math.sign(x),4,z,'blue');
      } else if(span===3)put(x,6,z,'frost');
    }
  }
  // Local modifications are a sparse delta against the procedural world.
  const original=cells.slice(), changes=new Map(), history=[];
  const storageKey='winter.snowfall.blocks.v1';
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
    for(const [k,i] of saved) {
      if(!Number.isInteger(k)||!Number.isInteger(i)||!names[i])continue;
      const x=k%row-92,y=floor(k/layer)-7,z=floor(k%layer/row)-106;
      if(inside(x,y,z)&&y>-5){cells[k]=i;changes.set(k,i);}
    }
  }catch{}
  const texture=new Float32Array(names.length*256);
  let seed=4268;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  names.forEach((n,id)=>{
    const icy=['ice','lake','crystal','glass','blue','lilac'].includes(n);
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      let s=.965+.07*rand();
      if(n==='snow')s+=rand()<.07?-.065:0;
      else if(n==='pine'||n==='leaf')s+=rand()*.38-.19;
      else if(n==='wood'||n==='bark')s+=((n==='wood'?y:x)%5===0?-.18:.02)+.08*rand();
      else if(n==='window'||n==='lamp'||n==='light')s+=min(x,y,15-x,15-y)*.053-.095;
      else {
        if(icy) s+=((x-y+16)%16<2?.095:0)+((x-y+16)%16===12?.035:0);
        if(x===0||y===15)s+=.12;
        if(x===15||y===0)s-=.135;
        if(n==='gold'&&min(x,15-x,y,15-y)===2)s+=.17;
      }
      texture[id*256+y*16+x]=s;
    }
  });
  const steps=[1,layer,row,-1,-layer,-row];
  const u=[row,1,1,row,1,1], v=[layer,row,layer,layer,row,layer];
  const warm=new Uint8Array(cells.length), cool=new Uint8Array(cells.length);
  const emit = new Int8Array(names.length);
  emit[ids.light]=7;emit[ids.window]=6;emit[ids.lamp]=9;emit[ids.crystal]=-7;
  const glows=[], queue=new Int32Array(cells.length);
  // Two independent flood passes allow amber sconces and ice to mix at corners.
  function illuminate(){
    warm.fill(0); cool.fill(0); glows.length=0;
    const sources=[];
    for(let k=0;k<cells.length;k++){
      const power=emit[cells[k]];
      if(!power)continue;
      (power>0?warm:cool)[k]=abs(power);
      sources.push(k);
      glows.push({x:k%row-91.5,y:floor(k/layer)-6.5,z:floor(k%layer/row)-105.5,power});
    }
    sources.sort((a,b)=>abs(emit[cells[b]])-abs(emit[cells[a]]));
    for(const map of [warm,cool]){
      let end=0;
      for(const k of sources)if(map[k])queue[end++]=k;
      for(let i=0;i<end;i++){
        const k=queue[i], l=map[k]-1;
        if(l<=0)continue;
        const x=k%row,z=floor(k%layer/row);
        if(x<2||x>182||z<2||z>186||k<2*layer||k>=80*layer)continue;
        for(const step of steps) {
          const n=k+step;
          if(!cells[n]&&map[n]<l){map[n]=l;queue[end++]=n;}
        }
      }
    }
  }
  const light=[[.35,.46,.76],[.70,.82,1.01],[.48,.59,.89],
    [.63,.65,.94],[.31,.32,.57],[.42,.49,.78]];
  const shade=[1,.84,.70,.56];
  function ao(k,a,b) {
    const A=+(cells[k+a]!==0),B=+(cells[k+b]!==0);
    return A&&B?.53:shade[A+B+Number(cells[k+a+b]!==0)];
  }
  const chunks=new Map();
  function mesh(X,Y,Z) {
    const out=[];
    const x1=min(X+16,91),y1=min(Y+16,73),z1=min(Z+16,81);
    for(let y=Y;y<y1;y++) for(let z=Z;z<z1;z++)for(let x=X,k=index(X,y,z);x<x1;x++,k++){
      const id=cells[k]; if(!id)continue;
      const rgb=colors[id],self=emit[id];
      const grain=.968+(((x*239^y*661^z*103)&63)/1000);
      for(let d=0;d<6;d++){
        const n=k+steps[d]; if(cells[n]||d===4&&y===-5)continue;
        const h=u[d],j=v[d], sunlight=light[d];
        const a=warm[n]/9,b=cool[n]/7,w=a*a,c=b*b;
        const r=self?rgb[0]:rgb[0]*sunlight[0]*grain+144*w+8*c;
        const g=self?rgb[1]:rgb[1]*sunlight[1]*grain+75*w+52*c;
        const blue=self?rgb[2]:rgb[2]*sunlight[2]*grain+12*w+89*c;
        out.push(x+(d===0),y+(d===1),z+(d===2),d,r,g,blue);
        if(self) out.push(1,1,1,1);
        else out.push(ao(n,-h,-j),ao(n,h,-j),ao(n,h,j),ao(n,-h,j));
        out.push(id);
      }
    }
    const key=index(X,Y,Z),old=chunks.get(key);
    if(old)world.drop?.(old);
    if(!out.length){chunks.delete(key);return;}
    chunks.set(key,{data:new Float32Array(out),x:(X+x1)*.5,y:(Y+y1)*.5,z:(Z+z1)*.5,
      r:Math.hypot(x1-X,y1-Y,z1-Z)*.5});
  }
  function rebuild(cx,cy,cz){
    illuminate();
    for(let y=-5;y<=72;y+=16)for(let z=-104;z<=80;z+=16)for(let x=-90;x<=90;x+=16){
      if(cx!==undefined&&(abs(x+8-cx)>18||abs(y+8-cy)>18||abs(z+8-cz)>18))continue;
      mesh(x,y,z);
    }
  }
  function change(x,y,z,name,record=true) {
    if(!inside(x,y,z)||y<=-5||!Object.hasOwn(ids,name)||get(x,y,z)===name)return false;
    const k=index(x,y,z);
    if(record){ history.push([x,y,z,get(x,y,z)]); if(history.length>256)history.shift(); }
    put(x,y,z,name);
    if(cells[k]===original[k])changes.delete(k);else changes.set(k,cells[k]);
    rebuild(x,y,z);
    try{localStorage.setItem(storageKey,JSON.stringify([...changes]));}
    catch{world.unsaved=true;}
    return true;
  }
  function undo(intersects){
    const prev=history.at(-1);
    if(!prev)return '还没有可以撤销的改动';
    if(prev[3]!=='air'&&intersects(...prev))return '请先从这里移开一步';
    history.pop(); change(...prev,false);
    return '已撤销';
  }
  function visible(cam,width,height){
    const result=[], sy=sin(cam.yaw),cy=cos(cam.yaw),sp=sin(cam.pitch),cp=cos(cam.pitch);
    const a=width*.5/cam.focal,b=height*.5/cam.focal,ra=Math.sqrt(1+a*a),rb=Math.sqrt(1+b*b);
    for(const ch of chunks.values()){
      const x=ch.x-cam.x,y=ch.y-cam.y,z=ch.z-cam.z,r=ch.r;
      const t=x*sy-z*cy,depth=t*cp+y*sp;
      if(depth+r<0||abs(x*cy+z*sy)>depth*a+r*ra||abs(y*cp-t*sp)>depth*b+r*rb)continue;
      ch.depth=depth; result.push(ch);
    }
    return result.sort((a,b)=>a.depth-b.depth);
  }
  // Grid traversal for selection and the visibility of magical lights.
  function ray(cam,dx,dy,dz,maxDistance=8) {
    let x=floor(cam.x),y=floor(cam.y),z=floor(cam.z);
    const ax=dx>=0?1:-1,ay=dy>=0?1:-1,az=dz>=0?1:-1;
    const ix=abs(1/dx),iy=abs(1/dy),iz=abs(1/dz);
    let tx=dx?(ax>0?x+1-cam.x:cam.x-x)*ix:Infinity;
    let ty=dy?(ay>0?y+1-cam.y:cam.y-y)*iy:Infinity;
    let tz=dz?(az>0?z+1-cam.z:cam.z-z)*iz:Infinity;
    while(min(tx,ty,tz)<=maxDistance){
      const px=x,py=y,pz=z,t=min(tx,ty,tz);
      if(t===tx){x+=ax;tx+=ix;}else if(t===ty){y+=ay;ty+=iy;}else{z+=az;tz+=iz;}
      if(solid(x,y,z))return {x,y,z,px,py,pz,t};
    }
    return null;
  }
  rebuild();
  return Object.assign(world,{texture,glows,visible,change,undo,ray,changes});
};
