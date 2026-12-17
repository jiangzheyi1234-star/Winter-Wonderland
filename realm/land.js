// A glacial valley. Every shape, including the grotto, is made of editable cells.
window.buildLand = function buildLand(v) {
  'use strict';
  const { abs, min, max, floor, round, hypot, sin, cos } = Math;
  const clamp = (x, a, b) => max(a, min(x, b));
  const sx = 181, sz = 185;
  const idx = (x,z) => (z+104)*sx + x+90;
  const height = new Int16Array(sx*sz);
  const top = (x,z) => height[idx(x,z)];
  const clear = (x,z) => (abs(x)<=32 && z>=-64 && z<=-15)
    || (abs(x)<=34 && z>=21 && z<=52)
    || (abs(x)<=8 && z>=-14 && z<=20);
  const level = (x,z) => (abs(x)<=32 && z>=-64 && z<=-15)
    || (abs(x)<=42 && z>=21 && z<=52);
  function hash(x,z) {
    let h = Math.imul(0x8da6b343,x)^Math.imul(0xd8163841,z);
    h = Math.imul((h ^ (h >>> 16)),0x7feb352d);
    h = Math.imul((h ^ (h >>> 15)),0x846ca68b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function noise(u,w) {
    const x=floor(u), z=floor(w);
    let tx=u-x, tz=w-z;
    tx *= tx*(3-2*tx); tz *= tz*(3-2*tz);
    return (hash(x,z)*(1-tx)+hash(x+1,z)*tx)*(1-tz)
      + (hash(x,z+1)*(1-tx)+hash(x+1,z+1)*tx)*tz;
  }

  // Hand placed crests leave the high, central silhouette to the ice palace.
  // Each row defines the crest, its two slopes and the direction of its ridge.
  const peaks = [
    [-83,-88,37,1.15,1.5,.45],[-57,-91,45,1.5,1.7,-.34],[-45,-96,33,1.4,1.4,.45],
    [-22,-91,25,1.2,1.35,.15], [4,-98,32,1.2,1.5,-.4],[31,-92,28,1.1,1.4,.18],
    [56,-94,40,1.22,1.75,.23],[76,-92,34,1.3,1.6,-.4],
    [-71,-59,30,1.45,1.1,.15],[-82,-46,39,1.4,1.05,-.4],[-63,-32,25,1.4,1.2,.5],
    [73,-60,37,1.38,1.05,-.32],[82,-40,44,1.66,1.28,.36],[68,-25,24,1.27,1.25,.4],
    [-80,-16,25,1.3,1.12,-.48],[-77,4,31,1.16,1.02,.25],[-82,27,30,1.18,1.14,-.25],
    [81,0,33,1.25,1.1,-.32],[70,20,25,1.3,1.1,.46],[83,34,36,1.6,1.15,-.46],
    [-73,56,31,1.2,1.3,.5],[-52,69,34,1.1,1.75,.32],[-25,73,30,1.3,1.7,-.12],
    [4,75,25,1.18,1.42,.13],[39,73,38,1.28,1.68,-.37],[65,62,26,1.4,1.25,.35],
    [81,54,40,1.45,1.3,-.52]
  ];
  const islets = [
    [-12,14,3.7,3.5,2.6],[12,13,3.8,3.5,2.7],
    [-19,0,5.6,5.2,3.8],[21,1,6.8,4.2,3.3],[-31,-7,4.6,4,3.9],[32,-6,5,4,3.8],
    [-38,9,6,5,2.8],[44,9,6,6,3.2], [54,-5,6,7,3.8]
  ];
  function elevation(x,z) {
    if (level(x,z)) return 4;
    if (abs(x)<=8 && z>=-14 && z<=20) return 0;
    const ax=abs(x), swell=noise(x/11,z/11), detail=noise(x/4,z/4);
    // Frozen water with several small shoals and walkable, terraced beaches.
    const bank = max(0,4-max(0,min(max(ax-32,-64-z,z+15),max(ax-42,21-z,z-52))));
    const shore = max(ax-(52+9*swell), abs(z-3-3*sin(x*.18))-(14+6*detail));
    let h = max(min(bank,ax-8), min(shore*.63, 4+5*swell+2*detail));
    if (ax<9 && z<-64) h=max(h,bank);
    if (z>-14 && z<20 && ax<62) {
      for (const [ix,iz,rx,rz,peak] of islets) {
        if (abs(x-ix)>rx+1 || abs(z-iz)>rz+1) continue;
        h=max(h,(1-hypot((x-ix)/rx,(z-iz)/rz))*peak+.5*detail);
      }
    }
    // Slightly warped angular ridges with smooth rolling foothills.
    const a = x+4*(swell-.5)+2.6*(detail-.5);
    const b = z+4*(noise(x/9+40,z/9)-.5);
    let ridge=0;
    for (const [px,pz,alt,dx,dz,lean] of peaks) {
      const az=abs(b-pz)*dz;
      if (az>alt) continue;
      const u=abs(a-px+(b-pz)*lean)*dx;
      ridge=max(ridge,alt-max(u,az)-.48*min(u,az));
    }
    if (ridge>4) h=max(h,ridge+(noise(x/3,z/3)-.5)*4);
    h=max(h,.34*max(ax-58,-z-74,z-58)+5*swell+2*detail-2.5);
    if (ax<=36 && z>=-14 && z<=20) h=min(h,4);
    // The grotto approach crosses the lake at the waterline.
    if (x<=-45 && x>=-66 && abs(z-1)<=5) {
      const passage=max(0,abs(z-1)-2);
      h=min(h,max(passage,(-x-58)*.8+passage));
    }
    return max(0,round(h));
  }
  for (let z=-104;z<=80;z++) for (let x=-90;x<=90;x++) {
    height[idx(x,z)]=elevation(x,z);
  }
  for (let z=-104;z<=80;z++) for (let x=-90;x<=90;x++) {
    const y=top(x,z);
    if (!y) {
      v.fill(x,-5,z,x,-2,z,'stone');
      v.put(x,-1,z,'ice');
      v.put(x,0,z,'lake');
      continue;
    }
    const rise=y-min(y,top(max(-90,x-1),z),top(min(90,x+1),z),top(x,max(z-1,-104)),top(x,min(z+1,80)));
    const rock = noise(x/5,z/5)>.51?'stone':'slate';
    const face = y<=4?'ice':rise>1?rock:'frost';
    v.fill(x,-5,z,x,y-3,z,rock);
    v.fill(x,y-2,z,x,y-1,z,face);
    const cap = rise>1 && y>9 && (y<20 || hash(x,z)<.4) ? rock : 'snow';
    v.put(x,y,z,cap);
  }

  // A crooked passage from the western bank into the heart of the mountain.
  for (let x=-83;x<=-55;x++) for (let z=-9;z<=11;z++) {
    const distance=hypot((x+74)/9,(z-1)/8);
    const entrance = x>=-74 && abs(z-1)<=2;
    if (distance>=1 && !entrance) continue;
    const roof=max(entrance?6-abs(z-1):0,round(11-8*distance*distance));
    v.fill(x,1,z,x,roof,z,'air');
    v.put(x,0,z,abs(z-1)<2?'lake':'frost');
    if (top(x,z)>=roof+1) {
      v.put(x,roof+1,z,'ice');
      if (hash(x,z)>.84 && roof>=6) {
        v.put(x,roof,z,'glass');
        if (noise(x/3,z/3)>.5) v.put(x,roof-1,z,'crystal');
      }
    }
    if (distance<.65 && hash(x,z)>.86) v.put(x,0,z,'crystal');
  }
  for(const [x,z,h] of [[-75,6,4],[-70,-3,3],[-76,-4,3],[-81,0,3],[-65,-1,2],[-61,3,2]]){
    v.fill(x,1,z,x,h,z,'ice');v.put(x,h,z,'crystal');
    v.put(x+1,1,z,'crystal');v.put(x,1,z+1,'lilac');
  }
  v.put(-79,1,1,'gold');v.put(-79,2,1,'lamp');

  // Snow clings to the exposed upper edges of separately spaced boughs.
  const trees=[];
  function fir(x,z,h,lit=false) {
    const y=top(x,z), r=h>=10?3:h>=6?2:1;
    if (y<1 || y>16 || clear(x,z) || (x<=-53 && abs(z-1)<7)) return;
    if (trees.some(([u,w,s])=>hypot(u-x,w-z)<(r+s)*.91)) return;
    for (let a=-r;a<=r;a++) for (let b=-r;b<=r;b++) {
      if (clear(x+a,z+b) || abs(x+a)>90 || z+b<-104 || z+b>80) return;
    }
    trees.push([x,z,r]);
    v.fill(x,y+1,z,x,y+h-1,z,'bark');
    const shade=hash(z,x)>.54?'pine':'leaf';
    for (let j=0;j<r;j++) {
      const radius=r-j, layer=y+h-2-j*3;
      for(let a=-radius;a<=radius;a++) for(let b=-radius;b<=radius;b++){
        const d=abs(a)+abs(b);
        if(!d || d>radius+(radius>>1)) continue;
        const X=x+a,Z=z+b;
        const low=layer-(d>radius?1:0);
        if(top(X,Z)>=low) continue;
        const q=hash(X+layer,Z);
        v.put(X,low,Z,lit&&q>.87?(q>.94?'lamp':'crystal'):shade);
        if(d<radius) v.put(X,low+1,Z,shade);
        if(q>.17||d<=radius) v.put(X,low+1+(d<radius?1:0),Z,'snow');
      }
    }
    v.put(x,y+h-1,z,shade); v.put(x,y+h,z,'snow');
    if (h>=10) v.put(x,y+h+1,z,'snow');
  }
  for (const [x,z,h] of [[-12,14,11],[12,13,10],[-19,0,11],[21,1,12],[-16,1,5],[17,2,6],
    [-31,-7,8],[32,-6,10],[-38,9,12],[44,9,10],[54,-5,10],
    [-39,24,12],[39,25,11],[-39,46,9],[39,45,11]]) fir(x,z,h,true);
  // A deterministic, spaced tree line leaves broad clearings for new builds.
  for(let i=0;i<1100 && trees.length<117;i++) {
    const x=floor(hash(i,994)*175)-87,z=floor(hash(662,i)*179)-101;
    const y=top(x,z);
    if(y<3 || y>13 || abs(top(x-1,z)-top(x+1,z))>2 || abs(top(x,z-1)-top(x,z+1))>2) continue;
    fir(x,z,5+floor(hash(174,i)*7),i%5===1);
  }

  function shard(x,z,h) {
    const y=top(x,z);
    if (clear(x,z) || y>12 || (x<=-53 && abs(z-1)<7) || trees.some(([u,w,r])=>hypot(u-x,w-z)<=r)) return;
    v.fill(x,y+1,z,x,y+h,z,'ice');
    v.put(x,y+h,z,'crystal');
    if(h>2) v.put(x,y+h-1,z,'glass');
  }
  for (const [x,z] of [[-10,12],[10,11],[-15,-4],[14,0],[-25,8],[27,11],[-35,1],[41,-3],
    [-51,4],[-51,-2],[53,15],[-36,-30],[38,-41],[0,-72],[-17,58],[18,61]]) {
    shard(x,z,3);shard(x+Math.sign(x||1),z,2);shard(x,z+1,1);
  }
};
