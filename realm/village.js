// Snowbell Square. Dimensions are in whole blocks. The road from the north
// bridge meets the square at z=35. All ground and thresholds share y=4.
window.buildVillage = function (v) {
  'use strict';
  const put = (x,y,z,b) => v.put(x,y,z,b);
  const fill = (...args) => v.fill(...args);
  const sides = [-1, 1];
  const tau = 2*Math.PI;

  // Paved lanes. Keep the footprint of the bridge approach untouched.
  for (let z=21; z<=52; z++) for (let x=-34; x<=34; x++) {
    const a=Math.abs(x), d=Math.abs(z-44);
    if (z<35 && a<8) continue;
    let road;
    if (z>=34 && z<=36 && a<=31) road=Math.abs(z-35);
    if (a>=23 && a<=25 && z<=35) road=Math.abs(a-24);
    if (z>=26 && z<=28 && a>=8 && a<=30) road=Math.abs(z-27);
    if (d<=1 && a<=14) road=d;
    if (a<=1 && z>=35 && z<=44) road=a;
    if (road!==undefined) put(x,4,z,road?'frost':(x+z)%5?'slate':'ice');
    if (z>=35 && a<=10) {
      const r=Math.max(a,d)+Math.floor(Math.min(a,d)/2);
      if (r>8) continue;
      let surface=r===8?'slate':r===7?'ice':r===6?'frost':'lilac';
      if (a===0 || d===0 || a===d) surface=r===7?'gold':'snow';
      if (r<=2) surface='bark';
      if (r===8 && a+d===10) surface='lamp';
      put(x,4,z,surface);
    }
  }

  // A house's local coordinates run across its gable (u) and from
  // doorstep to back wall (d). Both rows open towards the central street.
  function chalet(x,z,r,depth,role,paint,roof,trim) {
    const side=Math.sign(x);
    const p=(u,y,d,m)=>put(x+side*d,y,z+u,m);
    const box=(u,y,d,a,b,c,m)=>{
      const x1=x+side*d, x2=x+side*c;
      fill(Math.min(x1,x2),y,z+u,Math.max(x1,x2),b,z+a,m);
    };
    const library=role==='library', inn=role==='inn';
    const beam=library?12:inn?11:10;
    const center=Math.floor(depth/2);

    box(-r,4,0,r,4,depth,'wood');
    box(-1,4,-1,1,4,depth-2,trim);
    for (const k of [-1,1]) for (let d=1;d<depth-1;d++)
      p(k,4,d,d%3===0?'gold':trim);
    for (const d of [0,depth]) {
      box(-r,5,d,r,beam-1,d,paint);
      box(-r,5,d,r,5,d,'slate');
      box(-r,beam,d,r,beam,d,'bark');
      for (let h=1;h<r;h++) {
        box(h-r,beam+h,d,r-h,beam+h,d,paint);
        p(0,beam+h,d,'bark');
        if (2*h<r+1) for(const k of sides) p(k*h,beam+h,d,'wood');
      }
      // Golden attic tracery in the snow-covered gable.
      if (r>=5) {
        box(-1,beam+2,d,1,beam+2,d,'window');
        p(0,beam+1,d,'window'); p(0,beam+3,d,'light');
        p(0,beam+2,d,'gold');
      } else p(0,beam+2,d,'window');
    }
    for (const k of sides) {
      const wall=k*r;
      box(wall,5,0,wall,beam-1,depth,paint);
      box(wall,5,0,wall,5,depth,'slate');
      box(wall,beam,0,wall,beam,depth,'bark');
      for (const d of [0,center,depth]) box(wall,5,d,wall,beam,d,'bark');
      for (const d of [2,depth-3]) {
        box(wall,6,d,wall,8,d+1,'window');
        box(wall,7,d,wall,7,d+1,'gold');
        box(wall+k,5,d,wall+k,5,d+1,'wood');
        p(wall+k,6,d,'pine');p(wall+k,6,d+1,'leaf');
        if (d+1===center) box(wall,5,center,wall,beam,center,'bark');
      }
      for (const d of [0,depth]) {
        box(2*k,5,d,2*k,beam-1,d,'bark');
        for (let a=3;a<r;a++) {
          p(k*a,6,d,'window');p(k*a,7,d,'window');
          p(k*a,8,d,'wood');
          if (beam>=11) p(k*a,9,d,'window');
        }
      }
      if (r>4) {
        box(Math.min(k*3,k*(r-1)),5,-1,Math.max(k*3,k*(r-1)),5,-1,'wood');
        p(3*k,6,-1,'leaf');p(4*k,6,-1,trim);
      }
      p(k*2,8,-1,'lamp');
      p(k*2,9,-1,'wood');
    }
    box(-1,5,0,1,8,0,'air');
    box(-2,9,0,2,9,0,'bark');
    box(-1,9,-1,1,9,-1,'pine');
    p(0,9,-1,trim);
    // Overhanging stepped snow tiles, carved pine verge and pendant ice.
    for (let u=-r-1;u<=r+1;u++) {
      const top=beam+r-Math.abs(u);
      box(u,top,-1,u,top,depth+1,roof);
      box(u,top+1,-1,u,top+1,depth+1,'snow');
      p(u,top,-1,Math.abs(u)%3===0?'wood':roof);
      if (Math.abs(u)===r+1) for (let d=0;d<=depth;d++) {
        if((d+r)%3===0) p(u,top-1,d,'glass');
      }
    }
    p(0,beam+r,-1,'gold');
    if (r>=5) p(0,beam+r+1,-1,'lamp');

    // The chimney and hearth line up with one another.
    const fire=3-r;
    const flue=beam+r-Math.abs(fire)+3;
    box(fire,5,depth,fire,flue,depth,'slate');
    p(fire,flue,depth,'snow');
    box(fire-1,5,depth-1,fire+1,8,depth-1,'stone');
    p(fire,5,depth-1,'lamp');p(fire,6,depth-1,'light');
    box(fire-1,8,depth-1,fire+1,8,depth-1,'bark');
    p(fire,9,depth-1,'gold');
    box(-r+1,beam,center,r-1,beam,center,'bark');
    p(0,beam-1,center,'gold');p(0,beam-2,center,'lamp');
    if (r===6) for (const k of sides) {
      p(k,beam-2,center,'gold');p(2*k,beam-2,center,'light');
      p(0,beam-2,center+k,'gold');p(0,beam-2,center+k*2,'light');
    }

    function shelf(u,d1,d2,high) {
      box(u,5,d1,u,high,d2,'book');
      for (let y=5;y<=high;y+=3) box(u,y,d1,u,y,d2,'bark');
      for (const d of [d1,d2]) box(u,5,d,u,high,d,'wood');
      box(u,high,d1,u,high,d2,'wood');
    }
    function table(u,d) {
      const sign=Math.sign(u);
      p(u,5,d,'wood');
      p(u,6,d,'lamp');
      for (const k of sides) {
        p(u,5,d+k*2,'wood');
        p(u+sign,5,d+k*2,trim);p(u+sign,6,d+k*2,trim);
      }
    }
    function bed(u,d) {
      for (let i=0;i<3;i++) {
        p(u,5,d+i,i===2?'snow':trim);
        p(u-1,5,d+i,i===2?'snow':trim);
      }
      box(u-1,5,d+3,u,6,d+3,'bark');
    }
    if (library) {
      for (const k of sides) {
        shelf(k*(r-1),1,depth-1,11);
        shelf(k*(r-3),2,5,8);
        p(k*(r-3),9,3,'lamp');
      }
      box(0,5,depth-1,r-2,11,depth-1,'book');
      for(const y of [5,8,11]) box(0,y,depth-1,r-2,y,depth-1,'bark');
      table(3,8);table(-3,8);
    } else if (inn || role==='lodge') {
      table(-3,center-1);
      bed(r-2,depth-5);
      box(r-1,5,2,r-1,7,3,'wood');
      p(r-1,8,2,'lamp');
      if(inn) {
        p(2,5,2,'wood');p(2,6,2,'book');
        p(3,5,2,'wood');p(3,6,2,'lamp');
      }
    } else {
      // Open shop with a low display counter and rear stock shelves.
      shelf(1-r,1,depth-2,8);
      box(r-2,5,2,r-2,5,depth-2,'bark');
      for(let d=2;d<=depth-2;d+=2)
        p(r-2,6,d,role==='bakery'?(d%4?'gold':'wood'):(d%4?'crystal':'lilac'));
      box(1,5,depth-1,r-1,7,depth-1,'wood');
      p(1,8,depth-1,'lamp');
    }
  }
  chalet(-11,27,5,9,'bakery','frost','plum','carpet');
  chalet(11,27,5,9,'lodge','wood','blue','mint');
  chalet(27,27,4,6,'workshop','lilac','roof','blue');
  chalet(-14,44,6,12,'library','lilac','roof','plum');
  chalet(14,44,6,12,'inn','frost','blue','carpet');

  // Broad snow-laden firs along the western lane and the back of the inn.
  function pine(x,z,h) {
    fill(x,5,z,x,5+h,z,'bark');
    for(let y=0;y<h-1;y++) {
      const r=Math.min(3,Math.ceil((h-1-y)*.38))-(y%3===2?1:0);
      for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) {
        if(Math.abs(a)+Math.abs(b)>r*1.5) continue;
        put(x+a,7+y,z+b,y%3===2?'snow':y%3?'leaf':'pine');
      }
    }
    put(x,h+6,z,'snow');
  }
  pine(-30,25,10);pine(-26,31,7);pine(-31,44,12);
  pine(31,40,10);pine(30,49,8);pine(-10,49,7);

  // The lanterns across the square frame the path without blocking it.
  for(const side of sides) for(const [a,z] of [[9,23],[9,31],[12,35],[10,47],[30,35]]) {
    const x=side*a;
    put(x,5,z,'slate');fill(x,6,z,x,8,z,'bark');
    put(x,9,z,'lamp');put(x,10,z,'roof');put(x,11,z,'snow');
  }

  // Cocoa kiosk with a striped awning. The south side is open to walk in.
  for(const x of [6,11]) for(const z of [37,40]) fill(x,5,z,x,8,z,'bark');
  fill(7,5,37,10,5,37,'wood');
  for(let x=6;x<=11;x++) {
    fill(x,9,37,x,9,40,x%2?'pink':'snow');
    put(x,8,36,x%2?'pink':'snow');
  }
  put(7,6,37,'gold');put(8,6,37,'wood');put(10,6,37,'lamp');

  // A scarf, coal buttons, carrot and a lopsided hat.
  fill(-9,5,38,-7,6,40,'snow');
  fill(-9,7,38,-7,7,40,'pink');
  put(-7,6,37,'pink');put(-7,5,37,'carpet');
  fill(-9,8,38,-7,9,40,'snow');
  put(-8,6,38,'bark');put(-8,8,37,'gold');
  for(const k of sides) {
    put(-8+k,9,38,'roof');put(-8+2*k,7,39,'bark');
    put(-8+3*k,8,39,'bark');put(-8+3*k,9,39,'wood');
  }
  fill(-10,10,38,-6,10,40,'roof');
  fill(-9,11,38,-8,12,40,'roof');
  put(-9,11,38,'carpet');put(-8,11,38,'carpet');put(-7,11,39,'lamp');

  // The festival fir. Separate diamond-shaped branch fans create deeply
  // scalloped edges. Snow only settles on exposed upper surfaces.
  fill(-1,5,43,1,13,45,'bark');
  const top = new Map();
  for (const [base,r] of [[9,6],[12,5],[15,4],[18,3],[21,2],[23,1]]) {
    for(let layer=0;layer<Math.min(4,r+1);layer++) {
      const width=r-layer;
      for(let dx=-width;dx<=width;dx++) for(let dz=-width;dz<=width;dz++) {
        const large=Math.max(Math.abs(dx),Math.abs(dz));
        const small=Math.min(Math.abs(dx),Math.abs(dz));
        if(large+small*.5>width+.15) continue;
        const y=base+layer;
        put(dx,y,44+dz,((dx*17+dz*23+y)&3)===0?'leaf':'pine');
        top.set(dx+','+dz,[dx,y,44+dz]);
      }
    }
    const ornaments=['light','pink','crystal','gold','lamp','lilac'];
    const n=Math.round(r*4.25);
    for(let i=0;i<n;i++){
      const angle=tau*i/n+base*.73;
      const dx=Math.cos(angle), dz=Math.sin(angle);
      const reach=r/(Math.max(Math.abs(dx),Math.abs(dz))+.5*Math.min(Math.abs(dx),Math.abs(dz)));
      const x=Math.round(dx*reach), z=44+Math.round(dz*reach);
      put(x,base,z,ornaments[(i+base)%ornaments.length]);
    }
  }
  for (const [x,y,z] of top.values()) {
    if (v.get(x,y+1,z)==='air' && (Math.abs(13*x+z*7+y*3)%5)<3) put(x,y+1,z,'snow');
  }
  for(let i=-2;i<=2;i++) {
    const mat=Math.abs(i)===2?'light':'gold';
    put(i,27,44,mat);put(0,27,44+i,mat);put(0,27+i,44,mat);
  }
  put(0,27,44,'lamp');

  // Small parcels for the player. The central gold ribbon is the anchor.
  for(const [x,z,wrap,ribbon] of [[0,39,'carpet','gold'],[-4,41,'blue','crystal'],
      [4,41,'plum','light'],[-4,45,'mint','gold'],[2,47,'pink','snow']]) {
    fill(x-1,5,z,x+1,6,z+1,wrap);
    fill(x,5,z,x,6,z+1,ribbon);
    put(x,7,z+1,ribbon);
  }
  v.spawn('gift',.5,7.15,39.5);
};
