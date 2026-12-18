// Snowbell travellers. Local +Z is the back of a coat, -Z the direction of travel.
(() => {
  'use strict';
  const {sin,cos,PI,abs,max}=Math, both=[-1,1];
  const cream='#fff1ce', gold='#ffbb37',
    ink='#20213e', leather='#713043', boot='#633449';
  const people=[
    null,
    ['#358681','#1b5063','#e2dfda','#ffb431','#663456','#ffcc9c'],
    ['#974aad','#4a357a','#723441','#f7767b','#fc7693','#ffbf91'],
    ['#e98e2f','#a84d31','#352748','#20c7bc','#382e65','#d88b65']
  ];

  // Loft successive oval cross-sections. Offset centres allow a bent boot,
  // the sloping brim of a cap, or a soft pack with gently rounded corners.
  function loft(g,n,rings,caps=false){
    let last;
    for(let k=0;k<rings.length;k++){
      const [y,w,d,c,z=0,x=0]=rings[k], row=[];
      for(let j=0;j<n;j++){
        const a=j*2*PI/n;
        row.push([x+cos(a)*w,y,z+sin(a)*d]);
      }
      for(let j=0;j<n;j++){
        const i=(j+1)%n;
        if(last)g.quad(last[j],row[j],row[i],last[i],c);
        if(caps&&k===0)g.tri([x,y,z],row[j],row[i],c);
        if(caps&&k===rings.length-1)g.tri([x,y,z],row[i],row[j],c);
      }
      last=row;
    }
  }

  // A raised enamel snow-star, faceted around a jewel.
  function badge(g,x,y,z,r,c1,c2,points=5){
    const peak=[x,y,z+.013], star=[];
    for(let j=0;j<points*2;j++){
      const a=j*PI/points,d=j%2?r*.48:r;
      star.push([x+sin(a)*d,y+cos(a)*d,z]);
    }
    for(let j=0;j<star.length;j++)g.tri(peak,star[(j+1)%star.length],star[j],j%2?c1:c2);
  }

  // Lys, the northern bell keeper. Dimensions are in metres. The mesh is
  // generated directly in the animated pose, with one welded ring per section.
  const red='#da2144',wine='#a00e38',ruby='#f6394e',navy='#22243e',fur='#fff6e6',
    flax='!ffd983',ice='!a4ffff',silver='#dae1ff',shade='#8f9dc9',glint='!fff8cc',
    pale='#c3c9ec',pearl='#f2f1ff',rose='#ffdcc4',teal='#14c6c3',gilt='#f5ae47';
  const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const material=(q,name)=>q.mat?.(name)||q;
  const rings=new Map();
  function polar(n){
    if(!rings.has(n))rings.set(n,Array.from({length:n},(_,i)=>[cos(i*2*PI/n),sin(i*2*PI/n)]));
    return rings.get(n);
  }
  function diamond(g,x,y,z,w,h,c){
    g.quad([x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z],c);
  }
  // Cubic interpolation through a small set of sculpted contours.
  function curve(rows,f){
    const last=rows.length-1,j=Math.min(last-1,f|0),u=f-j;
    const a=rows[max(j-1,0)],b=rows[j],c=rows[j+1],d=rows[Math.min(last,j+2)];
    const out=new Array(a.length),u2=u*u,u3=u2*u;
    const k1=(2*u2-u3-u)*.5,k2=(2-5*u2+3*u3)*.5,k3=(u+4*u2-3*u3)*.5,k4=(u3-u2)*.5;
    for(let i=0;i<a.length;i++)out[i]=a[i]*k1+b[i]*k2+c[i]*k3+d[i]*k4;
    return out;
  }
  function band(g,prev,next,center,col){
    for(let j=0;j<next.length;j++){
      const k=(j+1)%next.length,a=next[j],b=next[k];
      const hint=[a[0]+b[0]-2*center[0],a[1]+b[1]-2*center[1],a[2]+b[2]-2*center[2]];
      g.face(prev[j],a,b,prev[k],col,hint);
    }
  }
  function shell(g,N,sections,warp){
    let prev;
    for(let i=0;i<sections.length;i++){
      const [y,w,d,col,z=0,x=0]=sections[i],ring=[];
      for(const [u,v] of polar(N)){
        const p=[x+w*u,y,z+d*v];
        if(warp)warp(p,u,v,i);
        ring.push(g.p(p[0],p[1],p[2]));
      }
      if(prev)band(g,prev,ring,g.p(x,y,z),col);
      prev=ring;
    }
  }
  // Parallel sections follow the tangent of a variable-width sweep. The
  // same construction works for tresses, embroidered piping, and bent limbs.
  function sweep(g,N,rows,base,steps=1,axis=0){
    const n=(rows.length-1)*steps,circle=polar(N);
    let prev,P=rows[0],A=P;
    for(let j=0;j<=n;j++){
      const B=j===n?P:steps===1?rows[j+1]:curve(rows,(j+1)/steps);
      const [x,y,z,r,d=r]=P;
      let X=B[0]-A[0],Y=B[1]-A[1],Z=B[2]-A[2];
      const inv=1/(Math.hypot(X,Y,Z)||1);X*=inv;Y*=inv;Z*=inv;
      let U=axis===2?-Y:axis===1?Z:0,V=axis===2?X:axis===1?0:-Z,W=axis===2?0:axis===1?-X:Y;
      let f=Math.hypot(U,V,W);
      if(f<.0001){U=Y;V=-X;W=0;f=Math.hypot(U,V)||1;}
      U/=f;V/=f;W/=f;
      const R=V*Z-W*Y,S=W*X-U*Z,T=U*Y-V*X;
      const ring=[];
      for(let i=0;i<N;i++){
        const a=circle[i][0]*max(.00006,d),b=circle[i][1]*max(.00006,r);
        ring.push(g.p(x+U*a+R*b,y+V*a+S*b,z+W*a+T*b));
      }
      if(prev){
        // Cool roots keep the crown legible in moonlight.
        const color=steps===1&&P[5]||base;
        const tone=g.kind===3&&y>1.856?(y>1.92?'#8998c5':y>1.883?'#a1b2df':'#b8c3ea'):color;
        band(g,prev,ring,g.p(x,y,z),tone);
      }
      prev=ring;A=P;P=B;
    }
  }
  // The four painted expressions share the same UVs on the sculpted face.
  // Canvas is used as a texture authoring surface, never a billboard.
  let expressions;
  window.snowPortrait=function(){
    if(expressions)return expressions;
    const atlas=document.createElement('canvas');
    atlas.width=atlas.height=1024;
    const c=atlas.getContext('2d');
    const contour=(paint,...path)=>{
      c.beginPath();c.moveTo(...path[0]);
      for(const p of path.slice(1))p.length===6?c.bezierCurveTo(...p):p.length===4?c.quadraticCurveTo(...p):c.lineTo(...p);
      if(paint){c.fillStyle=paint;c.fill();}
    };
    const oval=(x,y,w,h,color,a=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);c.fill();
    };
    const glow=(x,y,w,h,rgb)=>{
      c.save();c.translate(x,y);c.scale(w,h);
      const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgb);g.addColorStop(1,rgb.slice(0,7)+'00');
      oval(0,0,1,1,g);c.restore();
    };
    const fade=(a,b,...cols)=>{
      const g=c.createLinearGradient(0,a,0,b);
      cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
    };
    function iris(side){
      const x=-12;
      oval(x,0,76,84,fade(-76,80,'#1c1229','#253154','#207579'));
      oval(x,0,68,78,fade(-61,67,'#161532','#223059','#186080','#21a7b2','#abfce5'));
      c.save();c.translate(x,0);
      for(let i=0;i<49;i++){
        const angle=i*(PI*2/49);
        c.rotate(PI*2/49);
        const f=sin(angle*12.3)*4;
        contour(i%3?'#7ff9e832':'#13234d40',[-2,63+f],[0,38+f],[3,57+f],[1,70+f]);
      }
      c.restore();
      oval(x,-8,45,56,fade(-42,44,'#17142d','#111f3b','#17475c'));
      oval(x,-8,35,49,fade(-30,40,'#111429','#10223c'));
      contour('#c5fcf9cb',[-68,13],[-61,64,-2,85,34,44],[20,59,-37,64,-68,13]);
      glow(x+22,37,38,22,'#d5ffffaf');
      oval(x+side*31,-31,19,15,'#ffffff',-.31*side);
      oval(x+side*13,-16,6,5,'#e8ffff');
      oval(x-side*39,21,9,7,'#fffbd7');
      oval(x-side*24,35,4,4,'#fff');
      oval(x+side*35,35,7,4,'#b0ffff');
      const h=x-side*11;
      contour('#5afcffba',[h,15],[h+3,25],[h+11,28],[h+3,30],[h,39],[h-2,30],[h-10,28],[h-2,25]);
    }
    function eye(s,k){
      c.save();c.translate(512+189*s,495);c.scale(s,1);
      glow(1,-48,182,82,'#a6546863');
      glow(98,-16,77,82,'#d076838a');
      glow(-74,23,53,39,'#ffedaac0');
      contour('#9d6575',[-135,-111],[-76,-158,52,-153,123,-104],[40,-135,-41,-144,-115,-102],[-134,-99]);
      contour('#735068',[-132,-112],[-62,-156,60,-145,117,-110],[54,-136,-35,-151,-132,-106]);
      contour('#86465985',[-102,-61],[0,-124,68,-77,119,-55],[49,-79,-8,-103,-102,-61]);
      const y0=6+30*(1-k);
      c.translate(0,y0);
      c.save();c.scale(1,k);
      const A=[-122,6],B=[-72,-68,48,-95,121,-22],D=[80,67,-34,80,-122,6];
      if(k>.09){
        contour(fade(-69,46,'#b5869a','#ceb4bb','#fffaf4','#fffdfa'),A,B,D);
        c.save();c.clip();iris(s);c.restore();
        contour('#a56868',A,[-38,81,78,65,121,-22],[82,68,-32,87,-122,6]);
        contour('#622f44',[66,44],[97,25,109,-13,120,-27],[124,-29,125,-23,124,-16],[94,34,66,44]);
        contour('#c46d7282',[-83,40],[-20,78,51,59,77,48],[39,67,-37,77,-83,40]);
      }
      c.restore();
      const a=-22*k,b=-96*k;
      contour('#38213c',[-124,5],[-56,b+2,54,b-3,117,a-10],[141,a-8,152,a-14,162,a-24],
        [153,a+1,137,a+4,119,a+6],[64,b+19,-45,b+14,-124,7]);
      contour('#24172c',[37,b*.64],[116,a-31,146,a-29,153,a-40],[136,a-6,98,a-1,90,a-12]);
      contour('#40263d',[79,b*.45],[122,a-17,130,a-43,131,a-47],[136,a-19,114,a-7,106,a-5]);
      if(k>.62){
        contour('#301d36',[108,4],[133,-5,142,-2],[133,3,109,10]);
        contour('#663e51',[90,26],[110,24,123,17],[107,30,90,30]);
      }
      c.restore();
    }
    for(const [index,k] of [1,.65,.32,.03].entries()){
      c.save();c.translate(index%2*512,(index>>1)*512);c.scale(.5,.5);
      c.fillStyle=fade(100,1014,'#ce8693','#efa9a4','#ffdbc5','#ffe0cd','#ffddc8','#e99e96');
      c.fillRect(0,0,1024,1024);
      glow(510,676,414,324,'#fff5df96');
      glow(507,383,350,176,'#fff2dc7d');
      for(const s of both){
        glow(512+239*s,614,174,87,'#f77e76a4');
        glow(512+254*s,606,106,43,'#ff918a71');
        for(let i=0;i<6;i++){
          const x=512+s*(218+i*12);
          oval(x,617+sin(i*2)*5,1.7,10,'#ff7f8168',.46);
          oval(x,599+sin(i*2.44)*7,i%2+1.1,1.8,'#c978745d');
        }
        eye(s,k);
      }
      glow(513,657,46,43,'#e4777496');
      glow(507,651,16,17,'#fff9eada');
      contour('#cc7673a5',[493,665],[503,679,528,667,531,660],[527,674,513,681,507,677]);
      glow(514,784,100,36,'#ec8c807c');
      contour('#e8807b8f',[441,770],[484,766,500,769,513,774],[530,767,556,768,584,770],[519,799,488,797,441,770]);
      contour('#963b51',[439,767],[475,781,550,786,586,763],[561,782,523,790,512,785],[493,788,452,777,439,767]);
      oval(511,795,28,3.4,'#fff4e29a');
      glow(513,840,81,38,'#fffcec87');
      c.restore();
    }
    return expressions=atlas;
  };

  // A continuous chin, cheekbones and nose bridge. Interpolated tint.xy
  // contains the UV pair and tint.z selects the blink in both renderers.
  function portrait(h,t){
    const skin=material(h,'skin'),blink=abs(((t+.28)%4.79)-.152);
    const tile=blink>.098?0:blink>.064?1:blink>.031?2:3;
    const levels=[
      [1.592,.008,.009,-.087],[1.596,.027,.028,-.075],
      [1.609,.047,.055,-.057],[1.628,.069,.079,-.041],
      [1.652,.092,.097,-.029],[1.678,.108,.107,-.022],
      [1.707,.117,.111,-.021],[1.736,.12,.116,-.017],
      [1.772,.122,.12,-.013],[1.803,.116,.123,-.01],
      [1.831,.114,.109,0],[1.863,.091,.082,0],[1.889,.015,.025,0]];
    let prev;
    const emit=(a,b,d)=>h.sink.add(a[0],b[0],d[0],a[1],b[1],d[1],16);
    for(let i=0;i<=30;i++){
      const [y,w,depth,center]=curve(levels,i*.4);
      const row=[];
      for(let j=0;j<=34;j++){
        const a=(j-17)*PI/34,x=w*sin(a),z=cos(a);
        const tip=Math.exp(-((x/.015)**2+((y-1.675)/.013)**2));
        const ridge=Math.exp(-((x/.010)**2+((y-1.694)/.032)**2));
        const nose=.011*tip+.006*ridge;
        const cheek=.005*Math.exp(-(((abs(x)-.064)/.032)**2+((y-1.69)/.032)**2));
        const mouth=.0029*Math.exp(-((x/.041)**2+((y-1.641)/.017)**2));
        const point=h.p(x,y,center-z*(depth+nose+cheek+mouth));
        row.push([point,[(.5-x/.26)*255,Math.max(.01,(1.86-y)/.29)*255,64*tile]]);
        if(prev&&j){
          emit(prev[j-1],prev[j],row[j]);emit(prev[j-1],row[j],row[j-1]);
        }
      }
      prev=row;
    }
    for(const s of both){
      skin.ell(.113*s,1.695,-.002,.019,.034,.013,'#f9c6af',10,6);
      skin.ell(.119*s,1.695,-.011,.011,.023,.01,'#ec9782',9,5);
      const point=[s*(.144+.007*sin(t*2.41)),1.596,-.037+.006*cos(t*3)];
      h.mat('gold').beam([s*.124,1.675,-.016],point,.0028,.002,flax,6,false);
      badge(h.local(...point,PI),0,0,0,.019,flax,glint,4);
      diamond(h,point[0],point[1]-.021,point[2]-.004,.01,.023,ice);
    }
  }
  // The silver fall has three distinct layers: a sculpted cap, curls
  // falling ahead of the shoulders, and a fan of long wind-swept tresses.
  function hairdo(h,t,m,stride){
    const g=h.mat('hair'),orn=h.mat('gold'),gem=h.mat('glass');
    g.ell(0,1.769,.051,.127,.162,.131,'#8995c0',10,6);
    shell(g,12,[[1.766,.134,.143,shade,.017],[1.807,.142,.148,'#a2adce',.011],
      [1.842,.135,.144,pale,.018],[1.877,.11,.119,pale,.019],
      [1.905,.083,.095,'#acbadc',.015],[1.924,.052,.063,'#9ba6ca',.021],
      [1.932,.003,.004,shade,.026]]);
    // Rolled locks have a pale ridge and a narrow blue undercut. Their
    // sections turn with the centre line, including wind deflection.
    const profile=[[-1,0,-68],[-.59,.77,-8],[.11,1,17],[.74,.57,-4],[1,0,-51],[.08,-.74,-65]];
    const draw=g.sink;
    function lock(rows,side,steps,tone,stroke=false){
      const n=(rows.length-1)*steps;
      let prev=hairRings[0],prevColor=hairRings[1],row=hairRings[2],colors=hairRings[3];
      let left,right,A=rows[0],P=A;
      const sheen=.011*sin(tone*.71);
      for(let j=0;j<=n;j++){
        const B=j===n?P:curve(rows,(j+1)/steps);
        const [x,y,z,r,d]=P;
        let dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];
        const a=1/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1);
        dx*=a;dy*=a;dz*=a;
        // Above the ears, turn the section to follow the round of the skull.
        const k=Math.min(1,max(0,(y-1.64)*10));
        const nx=x*k,ny=(y-1.766)*k,nz=(z-.016)*k+.16*side*(1-k);
        let X=ny*dz-nz*dy,S=nz*dx-nx*dz,T=nx*dy-ny*dx;
        const b=1/(Math.sqrt(X*X+S*S+T*T)||1);
        X*=b;S*=b;T*=b;
        const U=dy*T-dz*S,Y=dz*X-dx*T,Z=dx*S-dy*X;
        const u=j/n;
        const root=max(0,(y-1.842)*11.7);
        const shine=max(0,1-21*abs(y-1.808+sheen));
        const base=210+tone-68*root*root+22*shine+12*u*u;
        const blue=max(0,2.5*u-1.52);
        for(let i=0;i<6;i++){
          const section=profile[i],v=max(r,.00013)*section[0],q=max(d,.00013)*section[1];
          const px=x+v*X+q*U,py=y+v*S+q*Y,pz=z+v*T+q*Z,p=row[i];
          p[0]=g.x+px*g.a-pz*g.b;p[1]=g.y+py*g.s;p[2]=g.z+px*g.b+pz*g.a;
          const color=base+section[2],rgb=colors[i];
          rgb[0]=Math.min(255,color-22*blue);
          rgb[1]=Math.min(255,color+9+blue*13);
          rgb[2]=Math.min(255,221+(color-167)*.58+blue*15);
        }
        if(j){
          for(let i=0;i<6;i++){
            const k=(i+1)%6;
            draw.add(prev[i],row[i],row[k],prevColor[i],colors[i],colors[k],g.kind);
            draw.add(prev[i],row[k],prev[k],prevColor[i],colors[k],prevColor[k],g.kind);
          }
        }
        if(stroke&&u>.09&&u<.94){
          const v=sin(PI*u),l=between(row[1],row[2],.33),r=between(row[1],row[2],.33+.116*v*v);
          for(const point of [l,r]){
            point[0]+=.0011*(g.a*U-g.b*Z);
            point[1]+=.0011*g.s*Y;
            point[2]+=.0011*(g.b*U+g.a*Z);
          }
          if(left)g.face(left,right,r,l,'!e6ebff');
          left=l;right=r;
        }
        const tmp=prev,shade=prevColor;
        prev=row;prevColor=colors;row=tmp;colors=shade;A=P;P=B;
      }
    }
    // Side-swept fringe. The inner locks separate above the eyebrows and
    // curl back towards the lips at the outer corners of the eyes.
    const drift=.004*sin(t*2.6)+.005*stride;
    const bangs=[[-.114,-.12,1.705,.025],[-.09,-.111,1.744,.029],[-.07,-.088,1.753,.025],
      [-.04,-.076,1.746,.029],[-.023,.009,1.762,.029],[.01,.048,1.742,.032],
      [.04,.066,1.761,.027],[.078,.109,1.731,.029],[.11,.122,1.688,.027]];
    for(let i=0;i<bangs.length;i++){
      const [x,e,y,w]=bangs[i],z=-.159+5.1*x*x;
      const u=(i-4)/4;
      lock([[-.021+x*.16,1.928,-.024,.009,.006],
        [x*.54-.023,1.911-.016*u*u,z*.58,.021,.012],
        [x*.86-.016,1.863,z+.014,w,.014],
        [x-.006,1.822,z,w*.92,.014],
        [x+(e-x)*.23,(y+1.8)*.5,z-.003,w*.56,.009],
        [e+drift,y,z+.01,.0003,.0001]],-1,2,i%2?5:-9,i%2===0);
    }
    const curl=(rows,c=silver,steps=2,n=5)=>sweep(g,n,rows,c,steps);
    for(const s of both){
      const a=.01*sin(t*2.57+s)+.013*stride;
      lock([[-.013,1.926,-.018,.017,.009],[.075*s,1.905,-.026,.024,.021],
        [.128*s,1.851,-.032,.037,.021],[.144*s,1.782,-.033,.036,.019],
        [.148*s,1.711,-.034,.022,.013],[.146*s,1.651,-.042,.017,.009],
        [.122*s,1.612,-.062,.001,.001]],-1,2,4);
      lock([[.044*s,1.901,-.064,.013,.01],[.107*s,1.836,-.097,.034,.021],
        [.123*s,1.748,-.093,.027,.019],[.112*s,1.646,-.096,.022,.017],
        [.132*s,1.541,-.132,.028,.02],[.163*s+a,1.443,-.174,.024,.02],
        [.138*s+a,1.363,-.185,.019,.014],[.111*s+a,1.312,-.174,.012,.008],
        [.142*s+2*a,1.255+.021*s,-.184,0,0]],-1,3,3,true);
      lock([[.119*s,1.823,-.064,.028,.022],[.138*s,1.702,-.069,.021,.016],
        [.134*s,1.586,-.094,.017,.015],[.178*s+a,1.472,-.117,.018,.014],
        [.193*s+a,1.397,-.164,.012,.011],[.17*s+a,1.352,-.18,0,0]],-1,2,-18);
      lock([[.083*s,1.777,-.106,.009,.011],[.097*s,1.675,-.114,.011,.009],
        [.112*s,1.592,-.134,.007,.005],[.093*s,1.546,-.127,0,0]],-1,3,6);
      curl([[s*.02,1.904,-.09,.0035],[s*.033,1.845,-.164,.003],
        [s*.033,1.783,-.176,.002],[s*.063+drift,1.736,-.158,0]],pearl,3,4);
      curl([[s*.069,1.878,-.119,.004],[s*.087,1.823,-.147,.004],
        [s*.093,1.768,-.141,.0026],[s*.076+drift,1.732,-.13,0]],silver,3,4);
      curl([[s*.125,1.718,-.105,.004],[s*.118,1.614,-.123,.004],
        [s*.16+a,1.513,-.181,.004],[s*.155+a,1.421,-.206,.003],
        [s*.103+a,1.343,-.19,.002],[s*.084+a,1.338,-.159,0]],pearl,3,4);
      for(const u of both){
        const weave=[];
        for(let i=0;i<=21;i++){
          const v=i/21,w=v*PI*6,ang=2.19*v-.54;
          weave.push([s*(.17+.008*u*sin(w))*cos(ang),
            1.817-.133*v+.009*u*cos(w),.024+(.22+.007*u*sin(w))*sin(ang),.0085]);
        }
        sweep(g,5,weave,u===1?pearl:pale);
      }
    }
    // Wind acts with a delay along each lock. The overlaid strands have
    // different arc radii and tips, exposing the embroidery as she runs.
    for(let j=-4;j<=4;j++){
      const u=j/4,angle=1.53*u;
      const x=.137*sin(angle),z=.027+.154*cos(angle);
      const offset=u*.154,wing=.157*u-.191;
      const phase=t*1.96+u*1.57;
      const arc=.033*sin(phase)+.043*stride;
      const end=.981+.169*u+.071*sin(9.3*u)+.037*cos(j*3.56);
      const air=m*(.48+.081*cos(j*1.87));
      const sweepX=.064*sin(phase-1.5)+.045*stride;
      const rows=[
        [x*.075-.021,1.929,.001+.015*cos(angle),.012,.008],
        [x*.586-.013,1.911-.019*u*u,.017+.073*cos(angle),.036,.019],
        [x*.893,1.855-.009*u*u,z*.884,.044,.027],
        [x,1.77,z+.002,.045,.033],
        [x*.871,1.686,z+.007,.041,.034],
        [offset*1.06-.013,1.559,.203-.123*u*u+air*.11,.054,.041],
        [offset*1.194-.083+arc,1.421+.047*u+.034*m,.279-.094*u*u+air*.37,.059,.041],
        [wing-.016+arc,1.409+(end-1.409)*.47+.093*m,.316-.03*u*u+air*.67,.053,.035],
        [wing-.046+sweepX*.78,end+.101+.127*m,.341-.031*u*u+air*.87,.032,.024],
        [wing+.047*cos(j)+sweepX,end+.171*m,.379+air+.033*cos(j),0,0]
      ];
      lock(rows,1,2,[-37,-17,-6][(j+6)%3],j%2===0);
    }
    for(let j=-2;j<=2;j++){
      const u=j/2,a=t*2.12+.98*u,w=.03*stride+.029*sin(a),
        k=.048*stride+.053*sin(a-1.51),end=1.039+.093*u+.058*sin(j*4.98);
      lock([[.014*u,1.735,.167,.016,.022],[.031*u,1.66,.217,.023,.021],
        [.098*u-.025,1.513,.268+.087*m-.023*u*u,.033,.027],
        [.153*u-.07+w,1.352+.051*m+.031*u,.333+.23*m-.013*u*u,.049,.027],
        [.176*u-.144+k+.024*cos(j*2),end+.142+.071*m,.386+.406*m-.018*u*u,.037,.024],
        [.172*u-.137+k+.018*cos(j*2),end+.068+.106*m,.422+.543*m,.021,.014],
        [.156*u-.103+k+.021*sin(j*3.75),end+.133*m,.447+.572*m,0,0]],1,3,j%2?-13:12,j!==0);
    }
    // Fine wind-swept hairs emerging from the larger sections.
    for(const s of both){
      const wave=.036*sin(t*2.2+s)+.028*stride;
      curl([[s*.065,1.891,.084,.003,.004],[s*.166,1.801,.065,.005,.006],
        [s*.168,1.694,.029,.005,.005],[s*.155,1.606,.018,.003,.003],
        [s*.17+.32*wave,1.515,.119+.082*m,0,0]],pearl,3,4);
      curl([[s*.123,1.812,.016,.012,.01],[s*.143,1.703,.012,.012,.009],
        [s*.168,1.633,.031,.011,.009],
        [s*.198+wave-.032,1.495,.15+.093*m,.01,.008],
        [s*.212-.071+wave,1.342,.237+.208*m,.008,.006],
        [s*.223-.099+wave,1.214+.081*m,.269+.326*m,.005,.004],
        [s*.157-.119+wave,1.084+.11*m,.326+.446*m,0,0]],silver,3,4);
      curl([[s*.124,1.706,-.061,.005,.005],[s*.104,1.646,-.095,.004,.005],
        [s*.106,1.557,-.135,.004,.004],[s*.138+.3*wave,1.49,-.164,.002,.002],
        [s*.12+.6*wave,1.399,-.153,0,0]],pearl,2,4);
      curl([[s*.049,1.613,.227,.005,.005],[s*.083-.056,1.477,.31+.143*m,.008,.007],
        [s*.15-.11+wave,1.328,.362+.24*m,.01,.008],
        [s*.169-.17+wave,1.168+.08*m,.429+.399*m,.006,.005],
        [s*.109-.141+wave,1.025+.112*m,.447+.489*m,0,0]],silver,2,4);
      curl([[s*.08,1.644,.214,.004],[s*.17,1.506,.266+.101*m,.004],
        [s*.21-.104+wave,1.354,.278+.242*m,.005],
        [s*.225-.114+wave,1.23+.093*m,.347+.396*m,.003],
        [s*.273-.155+wave,1.18+.111*m,.431+.471*m,0]],pearl,4,4);
    }
    // A stray crest curls over her parting.
    curl([[-.022,1.916,-.054,.009,.008],[.014,1.953,-.035,.008,.006],
      [.061,1.956,-.028,.005,.004],[.088+.011*cos(t),1.938,-.073,0,0]],silver,5,5);
    // Crimson velvet bow and enamel snowbell on the half-up knot.
    const bow=h.local(0,1.688,.211);
    for(const s of both){
      const velvet=material(bow,'fabric');
      let row;
      for(let i=0;i<=12;i++){
        const a=i/12*PI,b=sin(a),x=s*(.013+.112*b),z=.039*cos(a);
        const y=.047*b+.016*cos(a);
        const next=[[x,y-.058*b,z],[x,y-.054*b,z],[x+.005*s*b,y-.032*b,z+.012],
          [x,y-.014*b,z+.004],[x,y+.036*b,z+.011],[x,y+.04*b,z+.011]];
        if(row){
          const fabric=i>6?[gilt,wine,wine,red,gilt]:[flax,red,wine,ruby,flax];
          for(let j=0;j<5;j++)velvet.quad(row[j],row[j+1],next[j+1],next[j],fabric[j]);
        }
        row=next;
      }
      diamond(bow,s*.091,.051,.044,.006,.011,glint);
      diamond(bow,s*.073,.042,.048,.003,.006,flax);
      let p;
      for(let i=0;i<=16;i++){
        const f=i/16,x=s*(.028+.146*f+.024*sin(f*6))-.072*f+.03*f*sin(t*2.44-4*f),
          y=-f*(.33+.067*s-.088*m),z=.034+f*(.128+.192*m)+.021*sin(f*5.8);
        const cut=i===16?.023:0;
        const next=[[x-.023,y,z],[x-.02,y,z],[x,y+cut,z+.012],[x+.02,y,z+.007],[x+.023,y,z+.006]];
        if(p){
          const cloth=[flax,i===15?flax:ruby,i===15?flax:red,gilt];
          for(let j=0;j<4;j++)velvet.quad(p[j],next[j],next[j+1],p[j+1],cloth[j]);
        }
        p=next;
      }
    }
    badge(bow,0,0,.055,.052,flax,glint,6);
    material(bow,'glass').ell(0,0,.07,.019,.024,.013,teal,8,4);
    diamond(bow,-.006,.008,.083,.005,.008,glint);
    diamond(bow,.004,-.013,.081,.006,.004,ice);
    bow.beam([0,-.027,.06],[0,-.068,.073],.0018,.0016,flax,4,false);
    diamond(bow,0,-.075,.073,.01,.016,flax);
    diamond(bow,0,-.075,.075,.006,.011,ice);
    // Asymmetric circlet, holly leaves and a cluster of translucent berries.
    for(const s of both){
      const pin=h.local(s*.116,1.817,-.078,-s*2.285);
      const k=s>0 ? .87:1.12;
      for(let j=0;j<6;j++){
        const a=j*PI/3+.2,x=.064*k*sin(a),y=.064*k*cos(a);
        pin.tri([0,0,.035],[x*.39-y*.24,y*.39+x*.24,.026],[x,y,.043],j%2?'#24706c':'#cc1740');
        pin.tri([0,0,.035],[x*.39+y*.24,y*.39-x*.24,.026],[x,y,.043],j%2?'#33957b':'#fa2148');
      }
      badge(pin,0,0,.041,.036*k,flax,glint,6);
      material(pin,'glass').ell(0,0,.058,.013,.016,.01,red,7,4);
      diamond(pin,-.004,.006,.068,.003,.005,glint);
      for(const side of both){
        pin.mat('glass').ell(side*.017,-.016,.048,.009,.009,.008,ruby,6,3);
        diamond(pin,side*.017-.002,-.013,.056,.002,.003,glint);
      }
      const wire=[];
      for(let i=0;i<=15;i++){
        const a=i*PI/30;
        wire.push([s*.144*sin(a),1.889+.011*sin(3*a)-.054*sin(a)**2,-.154+.071*sin(a)**2,.0027]);
      }
      sweep(orn,4,wire,flax,1,2);
      for(const j of [2,5,8]){
        const [x,y,z]=wire[j];
        const stud=orn.local(x,y,z,PI-s*.104*j);
        diamond(stud,0,0,0,.005,.009,glint);
      }
    }
    badge(h.local(0,1.891,-.157,PI),0,0,0,.022,flax,glint,4);
    gem.ell(0,1.891,-.17,.007,.011,.008,ice,6,3);
  }
  // Each tress needs two position and colour rings. Reuse their storage
  // because each triangle is copied to the draw buffer immediately.
  const hairRings=Array.from({length:4},()=>Array.from({length:6},()=>[0,0,0]));

  // A tailor's continuous outline runs from the shoulder through the
  // elbow and cuff to the palm. Hands have a thumb and four curled fingers.
  function sleeve(q,s,stride,m,t,soaring,aura){
    const azure='#378dd1',iris='#4456aa',blue='#5eadde',glove='#4e488f',frost='#acebff';
    const spread=soaring?0:aura*(.91+.09*cos(t*2.23+s));
    const pull=-stride*s*(1-.72*spread);
    const shoulder=[.183*s,1.437,.006];
    // Two joint angles maintain the reach of both sleeves as the arm
    // swings. Keep the wrist relaxed at rest and bent in toward the hip.
    const up=.155+.724*pull,down=.482+.44*m-.661*pull,drift=.008*sin(2.1*t+s);
    const elbow=soaring?[s*.43,1.318,.099]:[
      s*(.268+.026*max(0,pull)+drift+.088*spread),1.437-(.248-.047*spread)*cos(up),.006+.248*sin(up)];
    const wrist=soaring?[s*.67,1.27,.166]:[
      s*(.319-.038*m+.035*pull+drift+.264*spread),
      elbow[1]-(.249-.15*spread)*cos(down),elbow[2]-(.249-.134*spread)*sin(down)];
    const ring=(A,B,f,r,c,ratio=1)=>[...between(A,B,f),r,r*ratio,c];
    const top=(...a)=>ring(shoulder,elbow,...a),bot=(...a)=>ring(elbow,wrist,...a);
    sweep(q,10,[top(-.19,.013,azure),top(-.132,.053,azure),top(.061,.077,azure),top(.19,.079,azure),
      top(.31,.072,azure),top(.327,.071,frost),top(.413,.069,iris),top(.44,.069,frost),
      top(.49,.066,iris),top(.62,.064,blue),top(.896,.052,blue),top(1,.055,'#1e203a'),
      bot(.088,.058,blue),bot(.187,.063,'#262648'),
      bot(.317,.059,blue),bot(.512,.048,blue),bot(.55,.049,frost),bot(.594,.051,iris),
      bot(.623,.049,frost),bot(.731,.05,azure),bot(.788,.057,azure),bot(.83,.064,pale),
      bot(.928,.062,fur),bot(.995,.048,fur),bot(1,.034,glove)],azure,1,soaring?2:0);
    // A raised enamel star sits in each band of velvet.
    const crest=between(shoulder,elbow,.358);
    badge(q.local(crest[0]+s*.042,crest[1]+.008,crest[2]-.059,PI-.6*s),0,0,0,.026,flax,glint,4);
    // Silver petals on the fitted sleeve turn with the upper arm.
    if(!soaring){
      function dart(k,x,r,o){
        const [a,b,c]=between(shoulder,elbow,k);
        return [a+x*s,b-r*sin(up),c-r*cos(up),o];
      }
      for(const side of both){
        sweep(q,4,[dart(.429,side*.039,.058,.0036),dart(.534,side*.03,.063,.004),
          dart(.647,side*.011,.065,.0024),dart(.794,0,.063,.0007)],frost);
        q.tri(dart(.503,0,.072),dart(.598,.012*side,.067),dart(.716,0,.065),side===1?cream:flax);
        const w=dart(.64,side*.028,.06);
        diamond(q,w[0],w[1],w[2],.004,.009,glint);
      }
    }
    // Slim glove, embossed leather and a brass star on the wrist.
    const dir=soaring?[.954*s,-.286,.087]:[s*(.792*spread-.072),-(1-.42*spread)*cos(down*.777),-sin(down*.777)];
    const finger=(u,v,w=0)=>[wrist[0]+dir[0]*v+(soaring?0:s*w),
      wrist[1]+dir[1]*v+(soaring?w:u*dir[2]),
      wrist[2]+dir[2]*v+(soaring?u:-u*dir[1])];
    const hand=material(q,'fabric');
    sweep(hand,8,[[...finger(0,-.019),.024,.034],[...finger(0,.019),.023,.033],
      [...finger(0,.057),.021,.037],[...finger(0,.076),.018,.033]],glove,1,soaring?2:0);
    for(let i=0;i<4;i++){
      const u=(i-1.5)*.015,v=.122-.008*abs(i-1.2);
      sweep(hand,5,[[...finger(u,.062),.011],[...finger(u,.09,-.005),.009],
        [...finger(u*1.08,v,-.018-.009*m),.008],[...finger(u*1.04,v+.005,-.027-.016*m),.003]],glove,1,soaring?2:0);
    }
    sweep(hand,6,[[...finger(-.015,.021),.016],[...finger(-.036,.035,-.009),.014],
      [...finger(-.044,.069,-.015),.011],[...finger(-.042,.078,-.018),.004]],glove,1,soaring?2:0);
    // A fitted silver-edged dart turns with each lower sleeve.
    const angle=Math.atan2(elbow[2]-wrist[2],elbow[1]-wrist[1]);
    const cuff=(k,x,d,r)=>{
      const a=between(elbow,wrist,k);
      return [a[0]+s*x,a[1]+d*sin(angle),a[2]-d*cos(angle),r];
    };
    if(!soaring){
      for(const side of both){
        sweep(q,4,[cuff(.56,.033*side,.04,.004),cuff(.39,.024*side,.053,.004),
          cuff(.32,.016*side,.059,.003),cuff(.15,0,.065,.001)],flax);
      }
      sweep(q,5,[cuff(.54,0,.054,.003),cuff(.45,0,.057,.014),cuff(.31,0,.063,.001)],silver);
    }
    for(const side of both){
      const p=finger(-.007,.017,.024),b=finger(-.007+side*.018,.041,.019),a=finger(-.007,.073,.02);
      q.tri(p,b,a,side===1?frost:flax);
    }
    const joint=between(elbow,wrist,.552);
    badge(q.local(joint[0]+.049*s,joint[1],joint[2],-s*PI*.5),0,0,0,.028,flax,gold,4);
  }

  // A curved leather glove, flared cuff and articulated two-link leg.
  function leg(g,s,sway,bob,stride,swing,m,soaring){
    const X=s*(.086-.021*m),Z=.374*stride*s+(soaring ? .224:.028*s*(1-m));
    const lift=.227*max(0,-s*swing)**1.4+.057*abs(stride)+(soaring?(s===1 ? .119:.037):0);
    const hip=[s*.079+sway,1+bob,s*.013*stride],heel=[X,.124+lift,Z];
    const dy=hip[1]-heel[1],dz=hip[2]-Z,dist=Math.hypot(dy,dz);
    const bend=Math.sqrt(max(.0003,.438*.438-dist*dist*.25))/dist;
    const knee=[X,(hip[1]+heel[1])*.5+dz*bend,(hip[2]+Z)*.5-dy*bend];
    const thigh=(k,r,c)=>[...between(hip,knee,k),r,r*1.05,c];
    const calf=(k,r,c,d=1)=>[...between(knee,heel,k),r,r*d,c];
    const leather='#422e7f',stocking='#252d51',deep='#262055';
    sweep(g,11,[thigh(.02,.082,stocking),thigh(.366,.078,stocking),
      thigh(.624,.066,stocking),thigh(.748,.062,stocking),thigh(.926,.056,stocking),
      thigh(1,.056,stocking),calf(.067,.056,stocking),calf(.107,.06,stocking),
      calf(.11,.068,gilt),calf(.13,.072,flax),calf(.173,.071,leather),
      calf(.19,.068,gilt),calf(.22,.064,leather),calf(.299,.066,leather,1.073),
      calf(.378,.064,leather,1.12),calf(.541,.056,leather,1.1),calf(.743,.044,leather),
      calf(.84,.043,deep),calf(.87,.045,gilt),calf(.916,.052,deep),calf(.94,.05,red),
      calf(1.016,.048,leather),calf(1.05,.039,leather)],stocking);
    for(const side of both){
      const [x,y,z]=between(hip,knee,.85);
      diamond(g,x+.017*side,y,z-.058,.007,.025,'#68618c');
    }
    const foot=g.local(X,lift,Z,s*.071);
    const tilt=.55*max(0,-s*swing)+.332*max(0,s*stride)+(soaring ? .47 : 0);
    const c=cos(tilt),a=sin(tilt);
    const roll=p=>{
      const Y=p[1]-.124,u=Y*c+p[2]*a;
      p[2]=p[2]*c-Y*a;p[1]=u+.124;
    };
    shell(foot,12,[[.008,.001,.001,ink,-.092],[.009,.052,.101,deep,-.084],
      [.024,.059,.126,deep,-.056],[.035,.059,.126,gilt,-.056],[.053,.059,.127,leather,-.058],
      [.079,.058,.119,leather,-.053],[.092,.053,.093,leather,-.032],
      [.133,.047,.067,leather,-.004],[.159,.045,.049,leather,.002]],roll);
    shell(foot,9,[[.002,.031,.024,deep,.038],[.014,.031,.024,gilt,.038],
      [.051,.041,.034,deep,.038]],roll);
    // Polished brass toe pieces wrap the vamp, arching over the instep.
    const vamp=(x,y,z)=>{const p=[x,y,z];roll(p);return p;};
    for(const h of both){
      const cut=[[0,.092,-.143],[.023*h,.083,-.153],[.047*h,.073,-.134],[.059*h,.04,-.104]];
      sweep(foot,4,cut.map(p=>[...vamp(...p),.003]),gilt,2,1);
      foot.tri(vamp(0,.105,-.114),vamp(.014*h,.094,-.14),vamp(0,.076,-.168),h===1?flax:gilt);
      foot.tri(vamp(0,.105,.064),vamp(.027*h,.058,.068),vamp(0,.037,.074),h===1?gilt:flax);
    }
    // A climbing vine on the back seam.
    const pp=(k,z,off=0)=>{
      const [x,y,v]=between(knee,heel,k);
      return [x+off,y+(Z-knee[2])*z/.438,v+(heel[1]-knee[1])*-z/.438];
    };
    const vine=[pp(.121,.076),pp(.218,.07,.015*s),pp(.4,.074),pp(.64,.053),pp(.873,.05)];
    sweep(g,5,vine.map(p=>[...p,.0038]),gilt);
    for(const sign of both){
      sweep(g,4,[[...pp(.277,.072),.002],[...pp(.361,.067,.032*sign),.003],
        [...pp(.471,.061,.024*sign),.003],[...pp(.546,.063),.002]],'#e88c4c',2);
      for(const depth of [-1,1]){
        const petal=(k,x,r)=>pp(k,depth*r,x*sign);
        g.tri(petal(.731,0,.051),petal(.816,.019,.046),petal(.877,0,.052),sign===1?gilt:flax);
      }
    }
    const brooch=pp(.195,.071);
    diamond(g,...brooch,.022,.045,flax);
    diamond(g,brooch[0],brooch[1],brooch[2]+.003,.012,.03,wine);
    // Twin silver leaves point down the shin and join at the ankle.
    for(const side of both){
      sweep(g,4,[[...pp(.142,-.076),.004],[...pp(.255,-.062,side*.03),.005],
        [...pp(.374,-.069,side*.024),.003],[...pp(.513,-.065),.004],
        [...pp(.69,-.049,side*.012),.002],[...pp(.851,-.049),.003]],'!ffefdc',2);
    }
    sweep(g,6,[[...pp(.188,-.074),.001],[...pp(.272,-.075),.017],
      [...pp(.4,-.075),.001]],gilt);
    const tag=between(knee,heel,.134);
    badge(g.local(tag[0]+.071*s,tag[1],tag[2],-s*PI/2),0,0,0,.034,flax,gilt,6);
    return knee;
  }

  // The belt bow is tied to one hip. Its two silk ends drift at different
  // rates and each folds lengthwise around a contrasting satin lining.
  function sash(g,t,m){
    const blue='#176e82',aqua='#34b5c2';
    // Draped waist chains with a crystal hanging below the buckle.
    for(const s of both){
      for(let strand=0;strand<2;strand++){
        sweep(g,4,[[0,1.178,-.126,.002],[.063*s,1.123-.035*strand,-.122-.006*strand,.0035],
          [.119*s,1.129-.036*strand,-.093-.014*strand,.003],[.145*s,1.177,-.004,.002]],strand?gilt:flax,4,2);
      }
      diamond(g,.067*s,1.083,-.139,.008,.017,glint);
    }
    badge(g.local(0,1.101,-.134,PI),0,0,0,.032,flax,gilt,4);
    diamond(g,0,1.101,-.149,.008,.016,ice);
    for(const s of both){
      let row;
      for(let i=0;i<=10;i++){
        const f=i/10,a=PI*f;
        const x=.112+(.082+.018*s)*s*sin(a),y=1.166+.026*cos(a)+.013*sin(a)*s+.021*sin(a);
        const z=-.143+.023*s*sin(a)-.025*sin(2*a);
        const next=[-1,-.83,.18,.85,1].map(u=>[
          x+u*.017*sin(a),y+u*.029*cos(a),z-.009*(1-u*u)]);
        if(row)for(let j=0;j<4;j++)g.quad(row[j],row[j+1],next[j+1],next[j],
          j===1?blue:j===2?aqua:flax);
        row=next;
      }
      const len=s>0?.337:.392;
      row=null;
      for(let i=0;i<=10;i++){
        const f=i===10?1:i/9.3,k=sin(2.56*t+s-6.1*f);
        const x=.111+f*(s>0?.15:-.062)+f*(.047*k+.031*m);
        const y=1.166-len*f+f*f*(.029*k+.092*m);
        const z=-.139-f*(s>0?.015:.139)-m*.213*f-.021*sin(PI*f);
        const next=[-1,-.81,.22,.82,1].map(u=>[
          x+u*(.022+.016*f),y+u*(s>0?.023:-.006)-(i>=9?.028*(1-abs(u)):0),
          z+.023*u*sin(5*f+t)+.019*abs(u)]);
        if(row)for(let j=0;j<4;j++)g.quad(row[j],row[j+1],next[j+1],next[j],
          i===10||j===0||j===3?flax:j===1?blue:'#174667');
        if(i===8)badge(g.local(next[2][0],next[2][1],next[2][2]-.009,PI),0,0,0,.022,flax,glint,4);
        row=next;
      }
    }
    badge(g.local(.111,1.165,-.169,PI),0,0,0,.048,glint,gilt,5);
    material(g,'glass').ell(.111,1.165,-.184,.012,.015,.009,teal,7,4);
  }

  // The lower train has fourteen godets. Every panel, embroidery stitch
  // and crystal follows the same moving seam, including the lifted front.
  function train(g,knees,m,t,aura){
    const front=knees.map(k=>max(0,-k[2]-.048));
    const count=84,fan=14;
    const lift=max(...front);
    function hem(a,v,bias=0){
      const u=sin(a),b=cos(a),r=v*v,k=sin(2.57*t-4.53*v+1.99*u);
      // Carry part of the leading knee's displacement across the centre seam.
      const rise=front[u<0?0:1],knee=max(rise,lift*max(0,1-abs(u)*.68));
      const pleat=cos(fan*a-.49*k*v),swirl=.029*v*pleat+.009*sin(6*a+2*v-2*t)*r;
      const fore=max(0,-b),tail=max(0,b);
      const width=.166+.132*v+.124*r+swirl+.034*m*r+bias;
      const length=.133+.147*v+.119*r+swirl+.106*r*tail+.225*m*r*tail+bias;
      const fit=Math.min(1,2.55*v)*(1-.078*v);
      return [
        width*u+.044*r*sin(1.88*t-2*v)+.034*v*r*k,
        1.075-.874*v+r*(.019*k-.022*pleat+.073*tail+.168*fore+.216*m+.27*knee*fore+.055*aura),
        b*length+.132*r+.166*m*r+.022*v*k-1.02*knee*fore*fit-.148*m*fore*v
      ];
    }
    let prev,last;
    const stages=[0,.087,.16,.241,.329,.408,.49,.587,.666,.738,.784,.816,.852,.888,.924,.946,.972,.984,1];
    for(const v of stages){
      const row=[],color=[];
      for(let i=0;i<count;i++){
        const a=i*2*PI/count,p=hem(a,v);
        row.push(g.p(...p));
        const taffeta=.81+.19*cos(a*fan+.59*v)+.065*sin(7*a-v*4+t);
        const frost=.5-.5*cos(v*5.93-.42);
        const wave=sin(a*4+t*.89-3*v);
        const dusk=Math.min(1,v*1.62);
        const flicker=aura*Math.max(0,sin(a*7-6.8*v+2.77*t));
        color.push([(29+48*dusk+28*wave+24*flicker)*taffeta,
          (148-104*dusk+81*frost+41*flicker+19*wave)*taffeta,
          (197+20*frost+19*dusk)*taffeta]);
      }
      if(prev)for(let i=0;i<count;i++){
        const j=(i+1)%count;
        if(v===.946||v===.984||v===1){
          g.face(prev[i],row[i],row[j],prev[j],v===1?'#dbecff':v===.984?'#5695ef':'!b2f1ff');
        }else{
          g.sink.add(prev[i],row[i],row[j],last[i],color[i],color[j],g.kind);
          g.sink.add(prev[i],row[j],prev[j],last[i],color[j],last[j],g.kind);
        }
      }
      prev=row;last=color;
    }
    for(let i=0;i<fan;i++){
      const a=i*2*PI/fan,b=2*PI/fan;
      const P=(x,v,d=.015)=>hem(a+x*b,v,d);
      let arch;
      for(let j=0;j<=12;j++){
        const h=j/12,v=.893-.113*sin(h*PI);
        const row=[P(h,v),P(h,v+.008)];
        if(arch)g.quad(...arch,row[1],row[0],j%6?'#d0eaff':ice);
        arch=row;
      }
      for(const s of both){
        g.tri(P(.5,.68),P(.5+s*.144,.808),P(.5,.882),s<0?'#50b0ff':'#acfbff');
        g.tri(P(.5,.751,.013),P(.5+s*.074,.806,.013),P(.5,.851,.013),s<0?'#4936ad':'#478af9');
        g.tri(P(.5,.857,.022),P(.5+s*.063,.88,.022),P(.5,.915,.022),ice);
        g.tri(P(.056*s,.897,.015),P(0,.879,.016),P(0,.928,.016),flax);
      }
      for(let j=0;j<7;j++){
        const u=.5+.258*sin(j*13.29+i*1.82),v=.314+.472*(.5+.5*cos(j*1.78+i*6.889));
        const spark=.003+.011*max(0,cos(2*t+4*j+i))**4;
        const tip=P(u,v,.013);
        const gem=g.local(...tip,-a-u*b);
        diamond(gem,0,0,0,spark*.52,spark,j%3?ice:glint);
      }
    }
  }
  function dress(g,knees,lean,m,t,aura){
    const azure='#0c80b6',indigo='#344780',navy='#28438d',frost='#a5ecff';
    train(g,knees,m,t,aura);
    sash(g,t,m);
    const q=g.local(0,0,-lean);
    shell(q,18,[[.891,.222,.187,indigo,lean],[.914,.217,.182,frost,lean],
      [1.002,.195,.155,azure,lean],[1.082,.155,.117,azure,lean*.85],
      [1.142,.137,.107,azure,lean*.77],[1.155,.136,.108,frost,lean*.73],
      [1.203,.131,.102,navy,lean*.674],[1.213,.133,.101,frost,lean*.651],
      [1.262,.143,.109,fur,lean*.49],[1.316,.157,.125,fur,lean*.33-.005],
      [1.37,.175,.136,fur,lean*.21-.016],[1.401,.18,.129,fur,lean*.12-.01],
      [1.442,.194,.104,fur],[1.474,.171,.093,azure],[1.491,.135,.086,indigo],
      [1.527,.054,.052,rose]],(p,u,v,i)=>{
        if(i<4){
          const flare=1-i/4;
          p[1]+=.112*max(0,-v)*flare+.013*sin(5*u);
          p[0]+=.01*u*flare;
          p[2]-=m*.059*flare*max(0,-v);
        }
      });
    // Bodice, lapels, brass closures and a festive white fur collar.
    const skin=material(q,'skin');
    shell(skin,12,[[1.488,.069,.069,rose],[1.535,.052,.055,rose],
      [1.605,.047,.047,rose],[1.642,.06,.062,rose,.009]]);
    for(const s of both){
      const seam=[[.041,1.209,-.11+lean*.661],[.069,1.29,-.116+lean*.4],
        [.115,1.38,-.126+lean*.19],[.152,1.43,-.094]];
      const lapel=[[.019,1.211,-.109+lean*.662],[.021,1.291,-.134+lean*.4],
        [.061,1.38,-.148+lean*.19],[.091,1.458,-.119]];
      let prev;
      for(let j=0;j<=9;j++){
        const a=curve(seam,j/3),b=curve(lapel,j/3);
        a[0]*=s;b[0]*=s;
        const row=[a,between(a,b,.14),between(a,b,.87),b];
        if(prev)for(let k=0;k<3;k++)q.quad(prev[k],row[k],row[k+1],prev[k+1],k===1?azure:frost);
        prev=row;
      }
      sweep(q,5,[[s*.056,1.16,-.102+lean*.77,.004],[s*.091,1.078,-.132+lean*.88,.005],
        [s*.141,.967,-.157+lean,.006],[s*.186,.93,-.118+lean,.002]],flax,2);
      badge(q.local(s*.143,.974,-.16+lean,PI),0,0,0,.035,gold,flax,4);
      // Paired chains loop from the collar clasp to the epaulettes.
      sweep(q,4,[[.023*s,1.407,-.184,.003],[.089*s,1.396,-.163,.004],
        [.154*s,1.42,-.138,.004],[.214*s,1.488,-.107,.002]],flax,3,2);
      badge(q.local(s*.157,1.418,-.141,PI),0,0,0,.024,flax,glint,4);
      sweep(q,4,[[s*.016,1.195,-.119+lean*.7,.003],[s*.023,1.133,-.115+lean*.82,.003],
        [s*.059,1.059,-.164+lean*.94,.004],[s*.143,.974,-.158+lean,.002]],frost,2);
    }
    for(let i=0;i<3;i++){
      const z=-.163+.017*i+lean*(.27+i*.158);
      badge(q.local(0,1.329-.047*i,z,PI),0,0,0,.015,indigo,frost,4);
    }
    const fleece=material(q,'fur');
    shell(fleece,48,[[1.39,.209,.143,fur],[1.407,.247,.157,'#d5cde1'],[1.444,.263,.169,'#f1e9ef'],
      [1.478,.245,.156,fur],[1.512,.197,.126,fur],[1.535,.13,.102,fur],
      [1.547,.089,.087,fur],[1.551,.07,.075,fur]],(p,u,v,i)=>{
        const a=Math.atan2(u,v),k=.007*cos(18*a+i*.51)+.003*sin(7*a);
        p[0]+=k*u;p[1]+=k+.035*u*u-.044*(1-i/7)*max(0,-v)**4;p[2]+=k*v;
      });
    // Gathered scarf with a rolled, gold-edged bottom sitting on the fur.
    shell(q,28,[[1.481,.105,.113,indigo],[1.501,.14,.145,indigo],[1.525,.151,.147,'#293981'],
      [1.535,.151,.147,frost],[1.555,.146,.135,azure],[1.564,.128,.12,indigo],
      [1.581,.105,.105,ruby],[1.587,.074,.071,indigo]],(p,u,v,i)=>{
        p[1]+=.021*u*u-.016*v*v+.009*cos(i*.35+u*4);
      });
    badge(q.local(0,1.40,-.184,PI),0,0,0,.068,glint,frost,6);
    material(q,'glass').ell(0,1.4,-.195,.019,.028,.015,teal,10,5);
    diamond(q,0,1.181,-.118+lean*.711,.046,.046,flax);
    diamond(q,0,1.181,-.121+lean*.711,.034,.032,teal);
    diamond(q,0,1.181,-.124+lean*.711,.026,.024,'#306483');
    diamond(q,0,1.183,-.127+lean*.711,.011,.017,ice);
    return q;
  }
  function mantle(q,t,m,stride,aura){
    const azure='#3583db',indigo='#3841a0',frost='#90e6ff',silk='!8bf4ff';
    // Map the folds, piping and appliqué to the same moving surface.
    // The hem catches each gust a little after the collar.
    function weave(u,v){
      const phase=14.11*u+.81*sin(5.1*v+1.51*u+t*2.2)+.72*stride;
      return cos(phase)*.77+.23*sin(23*u-3.7*v+1.22*t);
    }
    function point(u,v,d=0,groove=weave(u,v)){
      const w=v*v,k=sin(t*3.12-5.9*v+2.5*u),edge=abs(u);
      const arc=.028*(1-cos(u*PI*2.72))-.101*u+.074*edge**3;
      const wind=.062*stride+.046*sin(t*2.16-3.7*v);
      const sail=.49-.49*cos(PI*v);
      const wave=.021*k+.015*sin(6.23*u-1.3*v)+.018*sin(2*t-5.3*v);
      const inset=max(0,1-v*8);
      return [
        u*(.216+.073*v+.012*w+.013*w*groove)+v*(.03+wind)+w*.012-.028*u*inset,
        1.493-.838*v+w*(arc+.033*k+.144*m+.016*groove+.054*aura),
        .163+v*(.226+.481*m)+.072*w-(.062+.091*v)*u*u+
          v*wave+(.007+.034*sail)*groove+d-.064*inset
      ];
    }
    const fleece=material(q,'fur'),trim=material(q,'gold');
    const n=40;
    let row,last;
    for(const [v,c] of [[0,indigo],[.07,indigo],[.119,azure],[.173,azure],[.186,frost],[.199,indigo],
      [.27,azure],[.34,azure],[.41,azure],[.48,azure],[.55,azure],[.62,azure],[.69,azure],[.76,azure],[.818,azure],
      [.851,azure],[.864,silk],[.907,indigo],[.921,frost],[.945,indigo],[.956,fur],[.97,fur],[.988,fur],[1,fur]]){
      const next=[],tone=[];
      for(let j=0;j<=n;j++){
        const u=2*j/n-1,k=weave(u,v),p=point(u,v,c===fur ? .022*sin((v-.946)*58):0,k);
        if(c===fur){p[1]+=.006*sin(49*u);p[2]+=.005*cos(59*u);}
        next.push(q.p(...p));
        // Silk highlights and darker seams follow the folds.
        const highlight=max(0,k)**3;
        const glow=.83+.19*k+.081*highlight-.21*abs(u)**5-.21*max(0,1-v*3.2);
        const aurora=.5+.5*sin(6.8*u+v*3.6+t*1.32),sheen=v*v*1.43;
        tone.push([(22+52*sheen+24*aurora)*glow,
          (63+82*aurora+55*sheen+26*aura)*glow,
          (179+31*highlight+47*v)*glow]);
      }
      if(row)for(let j=0;j<n;j++){
        const col=(j===0||j===n-1)&&c===azure?indigo:c;
        if(col===azure){
          q.sink.add(row[j],next[j+1],row[j+1],last[j],tone[j+1],last[j+1],q.kind);
          q.sink.add(row[j],next[j],next[j+1],last[j],tone[j],tone[j+1],q.kind);
        }else (c===fur?fleece:c===frost?trim:q).face(row[j],row[j+1],next[j+1],next[j],col,[-q.b,0,q.a]);
      }
      row=next;last=tone;
    }
    // A dark facing lines the edge of the turning cloak.
    for(const side of both){
      let old;
      for(let j=0;j<=16;j++){
        const v=.047+.911*j/16;
        const next=[point(side,v),point(1.015*side,v,-.019),point(.91*side,v,-.035)];
        if(old){
          q.quad(old[0],old[1],next[1],next[0],indigo);
          q.quad(old[1],old[2],next[2],next[1],'#29296f');
        }
        old=next;
      }
    }
    let prev;
    for(let i=0;i<=32;i++){
      const u=i/16-1,v=.202+.106*(1-u*u)+.01*weave(u,.28);
      const r=[point(u,.011,.01),point(u,v-.027,.029),point(u,v-.019,.032),point(u,v,.023)];
      if(prev)for(let j=0;j<3;j++)
        q.quad(prev[j],r[j],r[j+1],prev[j+1],j===0?'#2674bf':j===1?frost:'#323389');
      if(i%4===0&&i&&i<32)diamond(q,...point(u,v-.015,.036),.008,.017,silk);
      prev=r;
    }
    // Brocade embroidered in cloth coordinates, so the snow-star follows
    // each fold. Its six satellites brighten when the cape turns.
    const star=(x,y)=>point(.109+x/.261+.191*y,.604-y/.865,.014);
    function stitch(x,y,X,Y,w,c){
      const a=Math.atan2(X-x,Y-y),dx=w*cos(a),dy=-w*sin(a);
      const n=Math.ceil(Math.hypot(X-x,Y-y)/.031);
      let u=x,v=y;
      for(let i=1;i<=n;i++){
        const a=x+(X-x)*i/n,b=y+(Y-y)*i/n;
        q.quad(star(u-dx,v-dy),star(u+dx,v+dy),star(a+dx,b+dy),star(a-dx,b-dy),c);
        u=a;v=b;
      }
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3,x=sin(a),y=cos(a);
      stitch(.018*x,.018*y,.169*x,.169*y,.005,silk);
      for(const s of both){
        stitch(.098*x,.098*y,.134*x+.037*s*y,.134*y-.037*s*x,.0045,glint);
        stitch(.062*x,.062*y,.078*x+.026*s*y,.078*y-.026*s*x,.004,silk);
        q.tri(star(.132*x,.132*y),star(.16*x+.014*s*y,.16*y-.014*s*x),star(.187*x,.187*y),s>0?glint:silk);
        // Each arc passes through a teardrop and returns below the star point.
        let p;
        for(let j=0;j<=6;j++){
          const h=j/6,b=a+h*s*PI/6,R=.097+.039*h*h-.014*sin(PI*h);
          const inner=star(sin(b)*R,cos(b)*R),outer=star(sin(b)*(R+.004),cos(b)*(R+.004));
          if(p)q.quad(p[0],p[1],inner,outer,'#ffb554');
          p=[outer,inner];
        }
      }
      const b=a+PI/6;
      const p=star(.145*sin(b),.145*cos(b));
      diamond(q,...p,.008,.016,glint);
      stitch(.072*x,.072*y,.072*sin(a+PI/3),.072*cos(a+PI/3),.0028,silk);
    }
    for(const s of both){
      let prev;
      for(let i=0;i<=22;i++){
        const v=.169+.69*i/22,u=(.9-.176*sin(v*3.4)+.022*sin(13*v))*s;
        const next=[point(u-.011,v,.009),point(u+.011,v,.009),point(u+.082*s,v,.009),point(u+.093*s,v,.009)];
        if(i){
          q.quad(prev[0],next[0],next[1],prev[1],silk);
          q.quad(prev[2],next[2],next[3],prev[3],frost);
        }
        if(i%5===1)diamond(q,...point(u,v,.014),.012,.022,glint);
        prev=next;
      }
    }
    // Tiny flecks of frost around the scalloped lower braid.
    for(let j=0;j<21;j++){
      const u=(j-10)*.09;
      q.quad(point(u-.026,.886,.01),point(u,.873,.01),point(u+.026,.886,.01),point(u,.899,.01),j%2?frost:cream);
    }
    const [x,y,z]=star(0,0);
    badge(q,x,y,z,.053,silk,glint,6);
    material(q,'glass').ell(x,y,z+.015,.02,.033,.014,teal,10,5);
    diamond(q,x-.005,y+.013,z+.029,.003,.007,ice);
    q.glow(x,y,z+.023,'#9aeaff',.133+.05*aura);
    // Two outer veils. Open seams let the dress and landscape show through
    // the mesh, with narrow silver selvages and beaded drops on the points.
    for(const s of both){
      const tip=1+.061*s,wave=.8*sin(1.89*t+s);
      function veil(w,v){
        const f=sin(PI*v),k=sin(t*2.83-5.88*v+.72*s+w*.8);
        const drop=sin(PI*w);
        const x=.194+.081*f+v*(.166+.05*m+.083*aura)+w*(.057+.138*v+.062*f)+v*.066*k;
        const y=1.464-tip*v*(.903+.227*drop-.131*w)+v*(.072*k+.293*m+.058*wave+.091*aura);
        const z=.066+.095*f+v*(.492+.589*m+.159*aura)+.041*v*sin(6.1*w+v*4-t)+.057*k*v;
        return [x*s+.06*v*wave,y,z];
      }
      let prev,previousColor;
      const ribs=[0,.021,.096,.19,.291,.389,.471,.514,.543,.603,.713,.854,.974,1];
      for(let i=0;i<=23;i++){
        const v=i/23;
        const row=[],color=[];
        for(const w of ribs){
          const r=veil(w,v),fold=.5+.5*sin(10.4*w+6.11*v-t*2.19+.42*s);
          const flash=fold**4*.33+.71+.15*v;
          const silver=.83*(1-4*w*(1-w));
          row.push(q.p(...r));
          color.push([(36+95*v*v+69*silver+16*aura)*flash,
            (87+111*sin(v*2.73)+52*silver+23*aura)*flash,
            (197+61*v+24*silver)*flash]);
        }
        if(prev)for(let j=0;j<ribs.length-1;j++){
          if(j===6||j===8||j===1)continue;
          const k=j+1;
          if(j===0||j===7||j===12||i===23){
            q.face(prev[j],row[j],row[k],prev[k],i===23?pearl:ice);
          }else{
            q.sink.add(prev[j],row[j],row[k],previousColor[j],color[j],color[k],q.kind);
            q.sink.add(prev[j],row[k],prev[k],previousColor[j],color[k],previousColor[k],q.kind);
          }
        }
        if(i%3===1){
          const p=veil(.532,v);
          diamond(q,p[0],p[1],p[2]+.013,.007,.018,glint);
        }
        if(v>.33){
          const p=veil(.271+.115*cos(i*6.86),v);
          const k=.005+.011*max(0,cos(t*2.15-i*.79+s))**6;
          diamond(q,p[0],p[1],p[2]+.01,.47*k,k,i%3?ice:glint);
        }
        prev=row;previousColor=color;
      }
      const [x,y,z]=veil(.51,1);
      q.beam([x,y,z],[x,y-.048,z+.042*m],.002,.003,silk,4,false);
      diamond(q,x,y-.063,z+.042*m,.014,.029,ice);
      const plume=veil(.79,.762);
      badge(q,...plume,.029,ice,glint,4);
    }
  }

  // A fan of frosted laurel leaves rises from the circlet at the hairline.
  function crystalComb(h,t,aura){
    const metal=h.mat('glass');
    const point=(u,v,r)=>[sin(u)*r,1.881+v-.045*sin(u)**2,-cos(u)*r];
    for(let i=-3;i<=3;i++){
      const a=i*.376,y=.124+.024*cos(i*PI)+.037*(1-abs(i)/3);
      const foot=point(a,0,.159),peak=point(a*1.1,y,.17);
      const crest=point(a,.061,.178);
      for(const s of both){
        const wing=point(a+s*.143,.059,.152);
        metal.tri(foot,wing,crest,s===1?'#167ec4':'#4dcce6');
        metal.tri(wing,crest,peak,s===1?'#59cbff':'#ddffff');
        h.beam(wing,peak,.0027,.0014,s===1?ice:glint,4,false);
      }
      h.beam(foot,peak,.0023,.001,ice,4,false);
      if(i%2===0)metal.ell(...crest,.009,.019,.01,'#6d5edf',7,4);
      if(i<3)h.beam(crest,point(a+.376,.061,.178),.0016,.0016,ice,4,false);
      const shine=i===0?1:aura;
      if(shine>0){
        diamond(h,...peak,.006*shine,.013*shine,glint);
        h.glow(...peak,'#71f7ff',.079*shine*(.75+.25*cos(i+2*t)));
      }
    }
  }

  function voyager(mesh,phase,m,t,soaring,aura){
    const stride=soaring ? .18+.09*sin(t*2):sin(phase)*m,swing=soaring?0:cos(phase)*m;
    const breath=sin(2.27*t),sway=.021*stride+.007*sin(t*1.58);
    const bob=.004*breath+.046*abs(swing)-.054*m;
    const g=material(mesh,'fabric');
    const knees=both.map(s=>leg(g,s,sway,bob,stride,swing,m,soaring));
    const pelvis=g.local(sway,bob,0,-.108*stride);
    const q=dress(pelvis,knees,soaring ? .103:.097*m,m,t,aura);
    for(const s of both)sleeve(q,s,stride,m,t,soaring,aura);
    const wind=soaring ? .87:m;
    mantle(q,t,wind,stride,aura);
    const h=q.local(-sway*.27,.004*breath,-.029*m,.067*stride+.071*sin(t*1.35));
    portrait(h,t);
    hairdo(h,t,wind,stride);
    crystalComb(h,t,aura);
  }

  // Two overlapping fans. Each vane has an arched spine, folded edges
  // and an illuminated thread running from its root towards the tip.
  window.drawGlider=function drawGlider(g,t){
    const frost=g.mat('ice'),frame=g.mat('gold');
    const spars=[[.12,0],[.32,.187],[.61,.374],[.907,.48],[1.27,.524],[1.65,.59],[2.10,.784]];
    const tips=[[.368,-.466],[.56,-.519],[.783,-.512],[1.024,-.417],
      [1.28,-.324],[1.558,-.209],[1.81,-.047],[2.028,.162],[2.18,.374],[2.27,.621],[2.293,.914]];
    for(const s of both){
      const mount=(x,y,z)=>[s*x,1.352+y+x*.129*sin(3.65*t-.32*x),.119+z+.169*x];
      const rail=(u,h,z)=>{const [x,y]=curve(spars,u*6);return mount(x,y+h,z);};
      let top,bead,base;
      for(let i=0;i<=24;i++){
        const f=i/24,a=rail(f,0,.079),b=rail(f,-.094*(1-f)-.034,.102),c=rail(f,-.197*(1-f)-.036,.077);
        if(i){
          frost.quad(top,a,b,bead,'#7beff4');frost.quad(bead,b,c,base,'#287db6');
          frame.beam(top,a,.029-.012*f,i===24?.004:.028-.012*f,gilt,6,false);
          frame.beam(base,c,.011,.011,flax,4,false);
        }
        if(i%4===2){
          const P=rail(f,-.055,.126);
          badge(frame,...P,.066,glint,gilt,4);
          diamond(g,P[0],P[1],P[2]+.018,.017,.035,teal);
        }
        top=a;bead=b;base=c;
      }
      for(let layer=0;layer<2;layer++){
        for(let i=0;i<tips.length-layer;i++){
          const k=i/10,root=curve(spars,k*5.02+.24*layer);
          const x=root[0],h=root[1]-.052;
          const [X,H]=tips[i],dx=X-x,dy=H-h;
          const scale=layer?.577:1;
          const len=Math.hypot(dx,dy)||1;
          const n=layer?5:8;
          let old;
          for(let j=0;j<=n;j++){
            const v=j/n,u=v*scale,bend=sin(PI*v),feather=sin(3.65*t-.42*i+v*.5);
            const cx=x+u*dx-.038*bend,cy=h+u*dy-.076*bend+u*u*.033*feather;
            const width=(layer?.104:.159)*(.71+.48*bend)*(1-v*v)+.001;
            const at=(r,d)=>mount(cx-dy/len*width*r,cy+dx/len*width*r,
              .04+.129*layer+.103*u+.045*bend+width*d-.04*r);
            const row=[at(-1,-.174),at(-.21,.256),at(.21,.287),at(1,-.133)];
            if(j){
              const colors=layer?['#2767a5','#88dff6','#3c98c5']:['#4b9ddc','#b3faff','#8ce0ff'];
              for(let k=0;k<3;k++)frost.quad(old[k],old[k+1],row[k+1],row[k],colors[k]);
              g.quad(old[1],atRibbon(old),atRibbon(row),row[1],j===n?'!fbffff':layer?'!93e8f9':'!ecffff');
            }
            if(j===n){
              const point=row[2];
              if(!layer&&i%2===0)g.glow(...point,'#9affff',.192);
              if(layer&&i%2===1)badge(frame,point[0],point[1],point[2]+.009,.039,flax,glint,4);
            }
            old=row;
          }
        }
      }
    }
    function atRibbon(r){const p=between(r[1],r[2],.18);p[2]+=.003;return p;}
  };

  // ascend blends in the stair pose, lit comb and trailing fabric.
  window.drawTraveler=function drawTraveler(g,phase,move,time,variant=0,soaring=false,ascend=0){
    if(!variant)return voyager(g,phase,move,time,soaring,ascend);
    const [coat,trim,hair,scarf,leggings,skin]=people[variant]||people[1];
    const elder=variant===1, floral=variant===2, pilot=variant===3;
    const stride=sin(phase)*move, swing=cos(phase)*move, idle=sin(time*2.42);
    const bob=.008*idle+.045*(abs(swing)-.38*move), sway=.022*stride;
    const q=g.local(sway,bob,0,-.102*stride), N=8;
    const head=q.local(-sway*.42,.001+idle*.004,-move*.028,.083*stride+.037*sin(time*1.25));
    const wool=pilot?'#7b4562':cream;

    // Opposing heel lifts and a flexing knee connect the soles to the hips.
    for(const s of both){
      const reach=.26*stride*s, lift=.152*max(0,-s*swing)**1.45;
      const x=.133*s, knee=[x,.36+lift*.42,reach*.56-.028-lift*.32];
      const ankle=[x,lift+.175,reach];
      g.beam([x+sway,.555+bob,0],knee,.111,.091,leggings,5,false);
      g.beam(knee,ankle,.092,.077,leggings,5,false);
      g.ell(...knee,.098,.093,.097,leggings,6,3);
      const bend=(knee[2]-reach)*.094/(knee[1]-lift-.175);
      const foot=g.local(x,lift,reach,s*.084);
      loft(foot,6,[[0,.112,.151,ink,-.03],[.12,.108,.154,boot,-.03],
        [.222,.101,.09,boot,bend*.45],[.267,.118,.112,wool,bend]],true);
    }
    // Double-layered flared coat with warm lining.
    loft(q,N,[[.441,.316,.245,trim],[.487,.321,.247,wool],
      [.66,.251,.197,coat],[.84,.289,.211,coat],[.96,.18,.16,coat]],true);
    q.box(0,.709,-.201,.082,.065,.023,gold);
    q.box(0,.787,-.198,.033,.216,.016,scarf);
    if(pilot)q.beam([-.14,.893,-.192],[.207,.568,-.207],.036,.036,boot,4,false);

    for(const s of both){
      const arm=-s*stride, spread=.013*sin(2.4*time)+move*.018;
      const shoulder=[s*.243,.847,.006];
      const elbow=[s*(.348+spread),.733+.031*abs(arm),.135*arm+.01];
      const wrist=[s*(.375+spread),.614+.103*abs(arm),.292*arm-.065];
      const hand=[s*(.382+spread),wrist[1]-.059,wrist[2]+.023*arm-.034];
      const n=5;
      q.beam(shoulder,elbow,.121,.112,coat,n,false);
      q.ell(...shoulder,.119,.115,.127,coat,6,3);
      q.ell(...elbow,.112,.115,.109,coat,n,3);
      q.beam(elbow,wrist,.112,.094,coat,n,false);
      const band=elbow.map((p,i)=>p*.29+wrist[i]*.71);
      q.beam(band,wrist,.107,.109,wool,n,true);
      q.ell(...hand,.094,.105,.102,leggings,n,3);
    }
    loft(q,N,[[.888,.255,.222,trim],[.942,.328,.273,scarf],
      [.995,.326,.274,scarf],[1.042,.263,.229,scarf]],true);

    // The bangs frame the eyes. Their centres are on the front of the face,
    // not the edge of the dark hair cap behind it.
    head.ell(0,1.31,.051,.389,.345,.362,hair,9,5);
    head.ell(0,1.238,-.087,.337,.278,.298,skin,12,6);
    const blink=(time+variant*.81)%4.7;
    const open=blink<.075 ? .12 : 1;
    for(const s of both){
      const face=head.local(s*.131,1.218,-.351,.38*s);
      if(elder)face.ell(0,0,-.012,.076,.071,.012,gold,7,3);
      face.ell(0,0,-.011,.041,.061*open,.027,ink,6,3);
      if(open===1)face.ell(-.008,.022,-.037,.014,.014,.009,'!ffffff',5,3);
      face.ell(s*.072,-.06,.023,.051,.024,.028,'#ff8d78',6,3);
      head.beam([s*.256,1.374,-.177],[s*.31,1.116,-.217],.105,.023,hair,5,false);
      if(floral){
        head.beam([s*.313,1.241,.099],[s*.396,.877,.126],.104,.051,hair,6);
        head.ell(s*.389,.923,.126,.075,.059,.074,gold,6,3);
      }
    }
    if(elder){
      head.beam([-.127,1.22,-.363],[.127,1.22,-.363],.012,.012,gold,5,false);
      head.beam([0,1.15,-.233],[0,.951,-.296],.187,.055,'#fff5e0',8);
      head.ell(0,1.171,-.378,.054,.042,.042,'#f59370',6,3);
    }else{
      for(const s of both)head.beam([0,1.113,-.354],[s*.043,1.13,-.355],.009,.008,leather,5,false);
    }
    const fringe=[[-.305,1.205,-.23],[-.207,1.334,-.322],[-.217,1.312,-.327],
      [-.102,1.355,-.36],[-.065,1.327,-.378],[.03,1.354,-.382],[.001,1.296,-.384],
      [.148,1.355,-.36],[.111,1.337,-.366],[.224,1.332,-.318],[.299,1.232,-.235]];
    let last;
    for(let j=0;j<fringe.length;j++){
      const [x,y,z]=fringe[j],u=.059*j-.265;
      const high=[u,1.412,-.377+.132*(u/.29)**2];
      if(last){
        head.quad(last,high,fringe[j],fringe[j-1],hair);
        head.quad(fringe[j-1],fringe[j],[x,y+.009,z+.093],
          [fringe[j-1][0],fringe[j-1][1]+.009,fringe[j-1][2]+.093],hair);
      }
      last=high;
    }
    // Padded ear-warmers.
    for(const s of both){
      const ear=head.local(s*.366,1.273,-.012,-s*PI*.5);
      ear.beam([0,0,-.04],[0,0,.066],.146,.135,trim,7);
    }
    const c=elder?'#633653':floral?'#fc7795':'#e2702f';
    loft(head,10,[[1.361,.428,.413,trim],[1.452,.437,.427,wool],
      [1.565,.388,.363,c,.025],[1.678,.249,.202,c,.071],
      [1.718,.126,.13,c,.091,.047]],true);
    if(floral){
      const flower=head.local(-.313,1.455,-.284,-2.4);
      badge(flower,0,0,.018,.13,cream,gold,6);
    }else if(pilot){
      for(const s of both){
        const lens=head.local(.143*s,1.462,-.385,PI-.37*s);
        lens.beam([0,0,-.022],[0,0,.027],.114,.103,leather,7);
        lens.beam([0,0,.027],[0,0,.037],.08,.08,'#6dd1de',7);
      }
    }else head.ell(.055,1.736,.111,.104,.096,.10,gold,7,4);
  };
})();
