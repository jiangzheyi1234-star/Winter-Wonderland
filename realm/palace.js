// Aurora Court. The plans use depth d = -z, measured into the palace from the lake.
// Ground and gallery have walkable surfaces at y=5 and 13 respectively.
window.buildPalace = function buildPalace(v) {
  'use strict';
  const set = (x,y,d,t) => v.put(x,y,-d,t);
  const box = (x,y,d,X,Y,D,t) => v.fill(Math.min(x,X),Math.min(y,Y),-Math.max(d,D),
    Math.max(x,X),Math.max(y,Y),-Math.min(d,D),t);
  const post = (x,y,d,h,t) => box(x,y,d,x,h,d,t);
  const signs = [-1,1];
  const dirs = [[1,0],[0,1],[-1,0],[0,-1]];
  const axial = Math.abs;
  const oct = (x,z,r) => Math.max(axial(x),axial(z)) <= r &&
    axial(x)+axial(z) <= r+Math.floor(0.56*r);
  function course(x,y,d,r,inner,mat) {
    for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) {
      if(oct(a,b,r) && !oct(a,b,inner))
        set(x+a,y,d+b,typeof mat==='string'?mat:mat(a,b));
    }
  }
  function lantern(x,y,d) {
    set(x,y,d,'slate');set(x,y+1,d,'gold');set(x,y+2,d,'lamp');set(x,y+3,d,'frost');
  }
  // A stepped lancet, expressed in its own local wall coordinates.
  function lancet(x,y,d,dx,dz,h,twin) {
    const pos = (u,j,t) => set(x+dx*u,y+j,d+dz*u,t);
    const r=twin?1:0;
    for(let j=0;j<h;j++) {
      pos(-r-1,j,'lilac');pos(r+1,j,'lilac');
      for(let i=-r;i<=r;i++) pos(i,j,twin&&i===0&&j<h-1?'frost':'window');
    }
    for(let i=-r;i<=r;i++) pos(i,h,'ice');
    if(twin) pos(0,h,'light');
    pos(0,h+1,'gold');
    for(let i=-r-1;i<=r+1;i++) pos(i,-1,'blue');
  }

  // Paved approach and hall. Leave the large central inlay uncarpeted.
  box(-7,4,15,7,4,54,'frost');
  for(const s of signs) {
    box(s*7,4,17,s*13,4,53,'ice');
    box(s*13,4,23,s*27,4,51,'frost');
    box(s*18,4,38,s*28,4,42,'ice');
    box(s*10,4,20,s*12,4,51,'frost');
    box(s*4,4,24,s*6,4,48,'lilac');
    for(let d=25;d<=49;d+=4) for(let x=14;x<=25;x+=4) set(s*x,4,d,'ice');
  }
  for(const [a,b] of [[15,26],[42,48]]) {
    box(-2,4,a,2,4,b,'carpet');
    for(const s of signs) for(let d=a;d<=b;d++){
      set(s*2,4,d,d%4?'gold':'light');
      set(s,4,d,d%4?'carpet':'pink');
    }
  }
  for(let a=-6;a<=6;a++) for(let b=-6;b<=6;b++) {
    const r=a*a+b*b,x=axial(a),z=axial(b);
    if(r>44) continue;
    const arm=x===0||z===0||x===z||x+z===5&&Math.min(x,z)<2;
    set(a,4,34+b,r>34?(arm?'crystal':'gold'):arm?(r<3?'gold':'glass'):r<=16?'blue':'ice');
  }

  // Ground-level outer gallery with an open way through each side to the gardens.
  for(const s of signs) {
    const X=n=>s*n;
    box(X(7),5,23,X(27),11,23,'frost');
    box(X(7),5,51,X(27),11,51,'frost');
    box(X(27),5,23,X(27),11,51,'frost');
    box(X(7),5,18,X(13),11,18,'frost');
    box(X(13),5,18,X(13),11,23,'ice');
    box(X(7),12,23,X(27),12,51,'ice');
    box(X(7),12,15,X(13),12,23,'frost');
    box(X(8),12,23,X(9),12,50,'frost');
    // Portico windows and a small raised triangular front on each wing.
    for(const x of [9,12]) lancet(X(x),7,18,1,0,3,false);
    for(const d of [23,51]) for(const x of [15,18,21]) lancet(X(x),7,d,1,0,3,false);
    for(const d of [31,35,45]) lancet(X(27),7,d,0,1,3,false);
    for(let j=-2;j<=2;j++) post(X(27),5,40+j,10-axial(j),'air');
    for(const d of [37,43]) {
      post(X(28),5,d,12,'blue');
      lantern(X(28),12,d);
    }
    // The edge rail is outside the circulation lane. Glass deck markers
    // align with the two flights so the way down is visible from the towers.
    for(let x=7;x<=13;x++) {
      set(X(x),13,15,x%3?'ice':'frost');
      if(x===7||x===13) lantern(X(x),13,15);
    }
    for(let x=14;x<=27;x++) for(const d of [23,51]) {
      set(X(x),13,d,'frost');
      if(x%3===0) set(X(x),14,d,'ice');
    }
    for(let d=15;d<=23;d++)set(X(13),13,d,'ice');
    for(let d=23;d<=51;d++) {
      set(X(27),13,d,'frost');
      if(d%4===0) set(X(27),14,d,'ice');
    }
    for(let dx=-4;dx<=4;dx++){
      const h=16-axial(dx);
      post(X(18+dx),12,22,h,'lilac');
      set(X(18+dx),h,22,'blue');
      set(X(18+dx),h+1,22,'snow');
    }
    post(X(18),13,22,15,'window');set(X(18),17,22,'gold');
    for(const x of [14,22]) {
      box(X(x),5,21,X(x),12,22,'ice');
      box(X(x-1),5,21,X(x+1),5,22,'blue');
      post(X(x),8,20,10,'crystal');
      lantern(X(x),12,21);
    }
    // Tiered flying buttresses between the forward gate and each wing.
    for(let j=0;j<5;j++) {
      const y=16-j;
      box(X(11+j),y,20,X(11+j),y+1,21,'ice');
      box(X(11+j),y+2,20,X(11+j),y+2,21,'snow');
    }
    // Library bays and desks on the lower level.
    for(const d of [26,27,28,47,48,49]){
      box(X(20),5,d,X(21),8,d,'wood');
      post(X(20),6,d,8,'book');
      for(const h of [5,7,9])set(X(20),h,d,'wood');
    }
    for(const d of [29,46]){
      box(X(22),5,d,X(24),5,d,'wood');
      set(X(22),6,d,'lamp');
      set(X(23),6,d,'book');
    }
    // Two reflections of the comet, at the ends of the east and west transepts.
    for(const d of [35,45]){
      course(X(17),5,d,2,-1,'blue');
      course(X(17),6,d,1,-1,'gold');
      post(X(17),7,d,8,'crystal');
    }
  }
  // Ring of arcades. The lower and upper galleries share the same pillars.
  for(const s of signs) {
    const x=s*7;
    box(x,5,18,x,12,22,'frost');
    box(x,5,50,x,12,53,'frost');
    box(x,12,22,x,13,50,'frost');
    for(const d of [22,29,36,43,50]){
      post(x,5,d,15,'ice');
      for(const y of [5,10,11]){
        const width=y===11?2:1;
        box(x,y,d-width,x,y,d+width,'frost');
      }
      for(const y of [5,9,11,13]){
        set(x,y,d,'gold');
        if(y===9||y===13)set(x-s,y,d,'lamp');
      }
      post(x-s,6,d,8,'lilac');
      set(x-s,5,d,'blue');
    }
    for(let d=22;d<=50;d++) {
      const m=(d-22)%7;
      if (m===3||m===4)set(x,12,d,'crystal');
      if(m===1||m===6)set(x,14,d,'frost');
    }
    // A full 3-block-wide flight with four blocks of vertical clearance.
    box(s*10,5,30,s*12,15,38,'air');
    for(let j=0;j<8;j++) {
      box(s*10,5,30+j,s*12,5+j,30+j,'frost');
      set(s*11,5+j,30+j,'carpet');
      set(s*13,6+j,30+j,j%2?'gold':'ice');
    }
    box(s*10,12,38,s*12,12,39,'frost');
    box(s*11,12,38,s*11,12,39,'carpet');
    for(const d of [29,38]) {
      lantern(s*13,d===29?5:13,d);
      set(s*10,12,d,'gold');
      set(s*12,12,d,'gold');
    }
  }

  // The nave has a continuous stepped vault. Transverse gilded ribs and
  // light wells are visible all the way through the gate.
  for(let x=-7;x<=7;x++) {
    const n=axial(x), h=21-Math.floor(n*.88);
    box(x,h,18,x,h+1,53,n===0?'glass':n===2?'blue':'ice');
    for (const d of [19,22,29,36,43,50,53]) {
      set(x,h-1,d,n===0?'light':n===5?'gold':'frost');
    }
    post(x,5,53,h,'frost');
    if(n<=2)post(x,5,53,11-n,'air');
    if(n===4)lancet(x,7,53,1,0,6,true);
  }
  // Minstrel gallery across the rear of the nave, with a view back to the lake.
  box(-8,12,48,8,12,51,'frost');
  box(-6,13,48,6,13,48,'ice');
  box(-6,13,51,6,13,51,'ice');
  for(const s of signs) {
    box(s*7,13,48,s*7,15,50,'air');
    lantern(s*5,13,48);
  }
  // Gate: three concentric pointed voussoirs and a gold-framed rose window.
  for(let x=-7;x<=7;x++){
    const n=axial(x), h=22-Math.floor(n*.85);
    const opening=[16,15,14,12,0,0,0,0][n];
    post(x,5,18,h,'frost');
    post(x,5,17,h,n===5?'lilac':'ice');
    if(opening){
      box(x,5,17,x,opening,18,'air');
      set(x,opening+1,17,'gold');
      set(x,opening+2,17,'crystal');
      set(x,opening+1,18,'lamp');
    }
    if(n===4) {
      post(x,5,17,13,'gold');
      post(x,5,16,13,'blue');
      post(x,6,16,11,'crystal');
    }
    if(n===5||n===6){
      box(x,5,16,x,14,16,'frost');
      box(x,5,15,x,6,16,'blue');
      box(x,7,16,x,7,16,'gold');
      post(x,9,15,12,n===5?'plum':'blue');
      set(x,13,15,'gold');set(x,8,15,'gold');
      if(n===5)set(x,11,15,'light');
    }
    set(x,h,16,'blue');set(x,h+1,16,'snow');
    set(x,h+1,17,'snow');
  }
  for(let x=-2;x<=2;x++) for(let y=-2;y<=2;y++){
    const n=axial(x)+axial(y);
    if(n<=2)set(x,20+y,16,n===2?'gold':n===1?'crystal':'light');
  }
  for(const s of signs) {
    for(let n=0;n<3;n++){
      set(s*(n+1),18-n,16,'blue');
      set(s*(n+1),17-n,16,'glass');
    }
    set(s*3,14,16,'blue');
    post(s*5,14,16,16,'ice');set(s*5,17,16,'crystal');
    post(s*6,14,16,15,'ice');
    // Low snowy walls lead the eye towards the passable entrance.
    for(const d of [16,20]) {
      set(s*5,5,d,'gold');set(s*5,6,d,'lamp');
    }
  }

  function spire(x,d,r,y,length,variant) {
    const radius=j=>Math.max(0,Math.ceil((r+1)*(1-j/length)**1.45));
    for(let j=0;j<length;j++){
      const a=radius(j),next=radius(j+1);
      course(x,y+j,d,a,Math.min(a-1,next-1),(u,w)=>{
        const corner=axial(u)+axial(w)>a;
        if(j===0) return 'frost';
        if(j===1) return 'roof';
        if(u===0||w===0) return j%5===0?'crystal':variant?'frost':'ice';
        if(j===length-2) return 'gold';
        if(j===3&&corner) return 'ice';
        return corner?(variant?'blue':'roof'):(variant?'ice':'blue');
      });
    }
    post(x,y+length,d,y+length+1,'gold');
    set(x,y+length+2,d,'light');
  }
  // Octagonal drums with open stepped portals; recessed amber lancets and
  // contrasting eaves keep each silhouette readable from the far shore.
  function turret(x,d,r,base,top,length,style) {
    const raised=base>=15;
    const gate=style==='gate', crown=style==='crown';
    const twin=r>=4;
    for(let y=base;y<=top;y++){
      course(x,y,d,r,r-1,(u,w)=>{
        if(y===top-1||y===base) return 'blue';
        if(y===top-2||y===base+1) return 'ice';
        if(axial(u)+axial(w)>r) return (y%8===0?'lilac':'ice');
        return 'frost';
      });
    }
    if(raised)course(x,base,d,r,-1,'frost');
    // Tracery bands sit behind the parapets.
    for(const [a,b] of dirs){
      const X=x+a*r, D=d+b*r, height=crown?6:twin?4:3;
      lancet(X,top-2-height,D,b,a,height,twin);
      if(top>=22&&!raised)lancet(X,7,D,b,a,4,false);
      if(crown)post(X,base+2,D,base+4,'glass');
      if(!raised) {
        for(const u of [-1,0,1]){
          const q=X+b*u, p=D+a*u;
          // Open only the gallery-floor doors that face the walkable deck.
          if(gate||top>=18||b===1||a*x<0)
            post(q,13,p,16-axial(u),'air');
          if(b===-1||b===1||a*x<0)post(q,5,p,9-axial(u),'air');
        }
      }
      set(X,top,D,'gold');
      set(X+a,top,D+b,'frost');
      set(X+a,top+1,D+b,'crystal');
    }
    course(x,top-1,d,r+1,r,'lilac');
    course(x,top,d,r+1,r-1,'frost');
    // Small alternating parapet teeth.
    for(const sx of signs) for(const sz of signs){
      const u=r, w=Math.floor(r*.56);
      for(const [a,b] of [[u,w],[w,u]]) {
        const A=x+sx*a,B=d+sz*b;
        set(A,top,d+sz*b,'ice');
        if(r>=3) {
          set(A+sx,top+1,B,'frost');
          set(A+sx,top+2,B,'gold');
        }
      }
    }
    spire(x,d,r,top+1,length,style==='spire'||style==='watch');
  }
  // The longer angle to the rear pair makes the star keep rise above them.
  for(const s of signs) {
    turret(s*26,50,4,5,20,10,'watch');
    turret(s*26,26,3,5,17,8,'watch');
    turret(s*17,32,4,5,22,10,'duke');
    turret(s*9,21,2,5,18,7,'gate');
    turret(s*8,45,3,15,26,15,'spire');
    // Guard tower balconies. Keep a straight passage across the upper deck.
    box(s*8,13,17,s*11,16,24,'air');
    for(const d of [19,23]) {
      post(s*7,13,d,17,'ice');
      post(s*11,13,d,17,'ice');
      set(s*7,16,d,'gold');set(s*11,16,d,'gold');
      set(s*9,17,d,'lamp');
    }
    set(s*7,13,22,'gold');
    // Doors at both levels of the inner tower lead to a sheltered window seat.
    box(s*16,5,28,s*18,8,36,'air');
    box(s*16,13,28,s*18,16,36,'air');
    box(s*14,13,32,s*15,13,34,'wood');
    for(const x of [14,15])set(s*x,14,34,'lamp');
    // A banner from each of the tall guard towers.
    const flagRoot=35;
    for(let j=1;j<=4;j++) {
      set(s*(17+j),flagRoot-1,32,j===1?'gold':'pink');
      if(j<4)set(s*(17+j),flagRoot-2,32,'carpet');
    }
    // Garden lanterns and symmetrical glacial outcrops.
    for(const [x,d,h] of [[30,19,6],[24,17,3],[20,20,4],[30,39,5],[22,55,5],[11,57,4]]) {
      const X=s*x;
      for(const [a,b] of dirs) {
        const H=h-2+(a===1?1:0);
        post(X+a,5,d+b,5+H-1,'ice');
        set(X+a,5+H,d+b,'glass');
      }
      post(X,5,d,5+h,'blue');
      set(X,5+h,d,'crystal');set(X,6+h,d,'glass');
    }
    for(const [x,d] of [[17,18],[24,38],[24,42],[6,55],[17,52]]) lantern(s*x,5,d);
  }
  turret(0,44,5,22,32,16,'crown');
  // The crown's four gold prongs and suspended blue star.
  for(const [a,b] of dirs){
    set(a,49,44+b,'gold');
    set(a*2,50,44+b*2,'crystal');
    set(a,50,44+b,'glass');
  }
  post(0,49,44,52,'crystal');set(0,53,44,'light');

  // Amber chandelier on a gold chain, tiered so it can be seen from below.
  post(0,11,34,20,'gold');
  for(const [a,b] of dirs) {
    for(let j=1;j<=3;j++) post(a*j,16-j,34+b*j,17-j,'gold');
    post(a*3,11,34+b*3,12,'crystal');
    set(a*3,13,34+b*3,'lamp');
    set(a*2,15,34+b*2,'light');
  }
  course(0,13,34,3,1,(a,b)=>a*b?'gold':'lamp');
  course(0,12,34,2,1,(a,b)=>a*b?'crystal':'light');
  course(0,11,34,1,-1,'gold');
  post(0,9,34,10,'light');
  set(0,8,34,'crystal');

  // Letter stand just inside the threshold, with a matching candle opposite.
  for(const s of signs){
    set(s*4,5,25,'wood');
    set(s*4,6,25,s===-1?'book':'lamp');
    set(s*5,5,25,'wood');
  }
  v.spawn('letter',-3.5,7.4,-24.5);

  // Raised wish dais and the five crystals of the apse.
  course(0,5,46,3,-1,(a,b)=>axial(a)+axial(b)>3?'gold':'ice');
  set(0,6,46,'crystal');
  for(const s of signs) {
    for(let i=0;i<2;i++){
      const x=s*(2-i);
      post(x,6,47,7+i,'blue');
      set(x,8+i,47,'glass');
    }
    lantern(s*4,5,45);
  }
  post(0,6,47,9,'frost');set(0,10,47,'crystal');
  v.spawn('wish',.5,7.65,-45.5);
  // The bell hangs over the balcony at the end of the east stair.
  for(const s of signs){
    post(s*10,13,16,16,'slate');post(s*12,13,16,16,'slate');
    box(s*10,17,16,s*12,17,16,'gold');
    set(s*11,16,16,s>0?'gold':'ice');
    set(s*11,15,16,s>0?'lamp':'crystal');
    set(s*11,14,16,s>0?'gold':'ice');
  }
  v.spawn('bell',11.5,15.35,-16.32);
};
