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
  // Layered iris and upper eyelid. The inner edge of the sclera curves
  // into the bridge of the nose, instead of protruding from a sphere.
  function gaze(h,s,t){
    const blink=Math.min(1,abs(((t+.31)%4.81)-.145)*15);
    const e=h.local(s*.0484,1.722,-.1246,s*.375);
    const last='!40213a',white='!fffaf8';
    const point=(u,v,z=0)=>[s*u,v,z+u*u*4.7];
    const arch=(u,upper)=>.0014*u+.0019*u*u+
      (upper ? .0148 : -.012)*(1-u*u)*blink;
    let prev;
    for(let i=0;i<=12;i++){
      const u=i/6-1,x=.033*u,lo=arch(u,false),hi=arch(u,true);
      const row=[point(x,lo,-.003),point(x,hi,-.003),
                 point(x,hi+.0017+(1+u)*.00248,-.005),point(x,lo-.001,-.004)];
      if(prev){
        e.quad(prev[0],row[0],row[1],prev[1],white);
        e.quad(prev[1],row[1],row[2],prev[2],last);
        e.quad(prev[0],row[0],row[3],prev[3],'!b67475');
      }
      prev=row;
    }
    if(blink>.12){
      // Concentric iris rings with a crescent of reflected snow.
      const iris=(x,y,rx,ry,z,c)=>{
        const a=point(x,y*blink,z);
        let prev;
        for(let j=0;j<=12;j++){
          const u=j*PI/6,p=point(x+rx*cos(u),(y+ry*sin(u))*blink,z);
          if(prev)e.tri(a,prev,p,c);
          prev=p;
        }
      };
      iris(-.002,.001,.0177,.0139,-.0044,'!21213f');
      iris(-.002,.0007,.0157,.0126,-.0052,'!1c4f73');
      iris(-.002,-.004,.0138,.0093,-.0058,'!18afbc');
      iris(-.002,-.009,.009,.0038,-.0063,'!70f2dd');
      iris(-.002,.003,.0105,.0104,-.007,'!10253d');
      iris(-.002+s*.007,.009,.0047,.0047,-.0085,'!ffffff');
      iris(-.002-s*.008,-.006,.002,.002,-.0083,'!feffef');
    }
    e.tri(point(.011,.015*blink,-.007),point(.029,.005,-.005),point(.04,.009,-.006),last);
    e.tri(point(.017,.013*blink,-.007),point(.037,.008,-.005),point(.028,.014,-.006),last);
    e.tri(point(.028,.008*blink,-.006),point(.033,.006,-.005),point(.037,.016,-.006),last);
    sweep(e,4,[[s*-.025,.03,-.002,.0009],[s*-.012,.033,-.002,.0023],
      [s*.014,.034,.001,.0025],[s*.031,.027,.006,0]],'!775673',2,1);
    e.ell(s*.014,-.026,.001,.017,.005,.002,'!f9b499',7,3);
    for(let i=0;i<3;i++){
      const x=s*(.01+.005*i);
      e.beam([x,-.024,-.002],[x-.002,-.028,-.002],.00065,.00042,'!ed907f',3,false);
    }
  }
  function portrait(h,t){
    const skin=material(h,'skin');
    shell(skin,22,[
      [1.593,.006,.009,rose,-.087],[1.597,.029,.029,rose,-.075],
      [1.609,.046,.055,rose,-.057],[1.628,.068,.079,rose,-.041],
      [1.652,.091,.097,rose,-.029],[1.678,.106,.107,rose,-.022],
      [1.707,.116,.111,rose,-.021],[1.736,.12,.116,rose,-.017],
      [1.772,.122,.12,rose,-.013],[1.803,.116,.123,rose,-.01],
      [1.831,.114,.109,rose],[1.863,.091,.082,rose],[1.889,.015,.025,rose]
    ]);
    for(const s of both){
      gaze(h,s,t);
      skin.ell(.113*s,1.695,-.002,.019,.034,.013,'#f9c6af',8,5);
      skin.ell(.119*s,1.695,-.011,.011,.023,.01,'#ec9782',7,4);
      const point=[s*(.144+.007*sin(t*2.41)),1.596,-.037+.006*cos(t*3)];
      h.beam([s*.124,1.675,-.016],point,.0028,.002,flax,4,false);
      badge(h.local(...point,PI),0,0,0,.019,flax,glint,4);
      diamond(h,point[0],point[1]-.021,point[2]-.004,.01,.023,ice);
    }
    const multi=[[-.019,1.641,-.122,0],[-.011,1.637,-.1255,.00165],
      [0,1.636,-.127,.0015],[.011,1.637,-.1255,.00165],[.019,1.641,-.122,0]];
    sweep(h,5,multi,'!b44a56',2,1);
    h.ell(0,1.632,-.124,.008,.0017,.0018,'!ffa49d',8,3);
    skin.ell(0,1.67,-.129,.0041,.007,.004,'#ffd8bf',8,4);
    h.tri([-.003,1.669,-.133],[.001,1.665,-.134],[.004,1.668,-.133],'!e8a28a');
  }
  // The silver fall has three distinct layers: a sculpted cap, curls
  // falling ahead of the shoulders, and a fan of long wind-swept tresses.
  function hairdo(h,t,m,stride){
    const g=material(h,'hair'),orn=material(h,'gold'),gem=material(h,'glass');
    g.ell(0,1.767,.044,.145,.163,.146,shade,12,6);
    shell(g,16,[[1.769,.134,.147,shade,.014],[1.807,.146,.153,pale,.011],
      [1.842,.135,.148,silver,.018],[1.877,.11,.127,silver,.019],
      [1.905,.081,.097,pale,.015],[1.927,.05,.065,'#9eabcf',.021],
      [1.937,.004,.005,silver,.026]]);
    const curl=(rows,c=silver,steps=2,n=6)=>sweep(g,n,rows,c,steps);
    for(let i=-4;i<=4;i++){
      const side=i<=0?-1:1,x=.026*i;
      // A parting just off-centre, brushed away from the eyes.
      const y=1.76+.019*sin(i*1.65)-.038*(abs(i)/4)**3;
      const z=-.148+.00367*i*i;
      const end=x+side*(.015+.013*sin(4*i))-.007;
      curl([[-.02+x*.19,1.925,-.021,.02,.011],
        [x*.50-.017,1.898,z*.69,.032,.019],
        [x*.83-.014,1.837,z+.004,.033,.02],
        [x*.92-.004,1.778,z-.005,.022,.014],[end,y,z-.004,0,0]],
        [pearl,pale,silver][(i+6)%3],2,5);
    }
    for(const s of both){
      const a=.013*sin(t*2.57+s)+.013*stride;
      curl([[.052*s,1.88,-.051,.018,.013],[.101*s,1.836,-.082,.033,.019],
        [.12*s,1.75,-.088,.027,.019],[.111*s,1.644,-.084,.021,.015],
        [.139*s,1.542,-.122,.025,.025],[.158*s+a,1.424,-.154,.018,.021],
        [.104*s+a,1.342,-.172,.014,.014],[.124*s+2*a,1.275,-.182,0,0]],silver,2);
      curl([[.117*s,1.823,-.06,.03,.024],[.134*s,1.7,-.059,.016,.013],
        [.135*s,1.59,-.078,.019,.016],[.181*s+a,1.468,-.103,.019,.017],
        [.181*s+a,1.4,-.147,.011,.012],[.164*s+a,1.36,-.166,0,0]],pale,2);
      curl([[.084*s,1.768,-.101,.009,.015],[.095*s,1.669,-.105,.01,.011],
        [.118*s,1.58,-.134,.006,.006],[.096*s,1.539,-.128,0,0]],pearl,2,5);
      // Fine, braided bands sweep from the temples to the back clasp.
      for(const u of both){
        let weave=[];
        for(let i=0;i<=12;i++){
          const v=i/12,w=v*PI*4,ang=2.22*v-.53;
          weave.push([s*(.16+.007*u*sin(w))*cos(ang),
            1.817-.133*v+.011*u*cos(w),.024+(.219+.006*u*sin(w))*sin(ang),.009]);
        }
        sweep(g,4,weave,u===1?pearl:pale);
      }
    }
    // Wind acts with a delay along each lock. The overlaid strands have
    // different arc radii and tips, exposing the embroidery as she runs.
    for(let j=-4;j<=4;j++){
      const u=j/4,angle=1.37*u;
      const x=.139*sin(angle),z=.029+.156*cos(angle);
      const offset=u*.154,wing=.144*u-.211;
      const phase=t*1.96+u*1.57;
      const arc=.033*sin(phase)+.043*stride;
      const end=.982+.168*u+.056*sin(9.3*u)+.043*cos(j*3.56);
      const air=m*(.48+.081*cos(j*1.87));
      const sweepX=.064*sin(phase-1.5)+.045*stride;
      const rows=[
        [x*.194,1.918,.033+.035*cos(angle),.018,.008],
        [x*.715,1.866,z*.729,.044,.043],
        [x,1.722,z+.004,.042,.042],
        [offset*1.04-.032,1.522,.213-.101*u*u+air*.12,.057,.039],
        [offset*1.145-.113+arc,1.409+.047*u+.034*m,.272-.09*u*u+air*.37,.058,.041],
        [wing-.012+arc,1.409+(end-1.409)*.51+.093*m,.313-.023*u*u+air*.67,.055,.035],
        [wing-.041+sweepX*.78,end+.076+.127*m,.342-.02*u*u+air*.87,.034,.029],
        [wing+.047*cos(j)+sweepX,end+.171*m,.379+air+.033*cos(j),0,0]
      ];
      curl(rows,[shade,'#adbce7',pale][(j+6)%3],2,6);
    }
    for(let j=-2;j<=2;j++){
      const u=j/2,a=t*2.12+.98*u,w=.03*stride+.029*sin(a),
        k=.048*stride+.053*sin(a-1.51),end=1.024+.097*u+.037*sin(j*3.94);
      curl([[.014*u,1.735,.167,.016,.022],[.031*u,1.66,.217,.023,.021],
        [.098*u-.025,1.513,.268+.087*m-.023*u*u,.033,.027],
        [.145*u-.078+w,1.352+.051*m+.031*u,.333+.23*m-.013*u*u,.042,.027],
        [.183*u-.122+k,end+.138+.071*m,.386+.406*m-.018*u*u,.029,.024],
        [.144*u-.13+k,end+.068+.106*m,.422+.543*m,.021,.014],
        [.179*u-.131+k,end+.133*m,.447+.572*m,0,0]],j%2?pale:pearl,2,5);
    }
    // Fine wind-swept hairs emerging from the larger sections.
    for(const s of both){
      const wave=.036*sin(t*2.2+s)+.028*stride;
      curl([[s*.083,1.826,.083,.005,.006],[s*.15,1.775,.05,.005,.006],
        [s*.164,1.694,.031,.005,.005],[s*.156,1.598,.086,.003,.003],
        [s*.17+.32*wave,1.515,.119+.082*m,0,0]],pearl,3,4);
      curl([[s*.135,1.72,.016,.01,.009],[s*.153,1.608,.041,.01,.008],
        [s*.198+wave-.032,1.495,.15+.093*m,.01,.008],
        [s*.212-.071+wave,1.342,.237+.208*m,.008,.006],
        [s*.223-.099+wave,1.214+.081*m,.269+.326*m,.005,.004],
        [s*.157-.119+wave,1.084+.11*m,.326+.446*m,0,0]],silver,3,4);
      curl([[s*.124,1.706,-.061,.005,.005],[s*.104,1.646,-.095,.004,.005],
        [s*.106,1.557,-.135,.004,.004],[s*.138+.3*wave,1.49,-.164,.002,.002],
        [s*.12+.6*wave,1.399,-.153,0,0]],pearl,2,4);
      curl([[s*.049,1.613,.227,.008,.008],[s*.083-.056,1.477,.31+.143*m,.011,.008],
        [s*.15-.11+wave,1.328,.362+.24*m,.01,.008],
        [s*.169-.14+wave,1.168+.08*m,.429+.399*m,.006,.005],
        [s*.109-.163+wave,1.025+.112*m,.447+.489*m,0,0]],silver,2,4);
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
        const next=[[x,y-.053*b,z],[x,y,z+.006],[x,y+.038*b,z]];
        if(row)for(let j=0;j<2;j++)velvet.quad(row[j],row[j+1],next[j+1],next[j],i>6?wine:j?ruby:red);
        row=next;
      }
      bow.beam([s*.012,.015,.051],[s*.114,.077,.025],.0028,.003,flax,4,false);
      let p;
      for(let i=0;i<=16;i++){
        const f=i/16,x=s*(.028+.146*f+.024*sin(f*6))-.072*f+.03*f*sin(t*2.44-4*f),
          y=-f*(.33+.067*s-.088*m),z=.034+f*(.128+.192*m)+.021*sin(f*5.8);
        const next=[[x-.023,y,z],[x-.019,y,z],[x+.021,y,z+.011]];
        if(p){
          velvet.quad(p[0],next[0],next[1],p[1],gilt);
          velvet.quad(p[1],next[1],next[2],p[2],i===15?flax:red);
        }
        p=next;
      }
    }
    badge(bow,0,0,.055,.052,flax,glint,6);
    material(bow,'glass').ell(0,0,.07,.019,.024,.013,teal,8,4);
    // Asymmetric circlet, holly leaves and a cluster of translucent berries.
    for(const s of both){
      const pin=h.local(s*.119,1.819,-.074,-s*2.285);
      const k=s>0 ? .87:1.12;
      for(let j=0;j<6;j++){
        const a=j*PI/3+.2,x=.064*k*sin(a),y=.064*k*cos(a);
        pin.tri([0,0,.035],[x*.39-y*.24,y*.39+x*.24,.026],[x,y,.043],j%2?'#24706c':'#cc1740');
        pin.tri([0,0,.035],[x*.39+y*.24,y*.39-x*.24,.026],[x,y,.043],j%2?'#33957b':'#fa2148');
      }
      badge(pin,0,0,.041,.036*k,flax,glint,6);
      material(pin,'glass').ell(0,0,.058,.013,.016,.01,red,7,4);
      const wire=[];
      for(let i=0;i<=15;i++){
        const a=i*PI/30;
        wire.push([s*.141*sin(a),1.891-.054*sin(a)**2,-.136+.041*sin(a),.0027]);
      }
      sweep(orn,4,wire,flax,1,2);
    }
    badge(h.local(0,1.891,-.136,PI),0,0,0,.022,flax,glint,4);
    gem.ell(0,1.891,-.15,.007,.011,.008,ice,6,3);
  }
  // A tailor's continuous outline runs from the shoulder through the
  // elbow and cuff to the palm. Hands have a thumb and four curled fingers.
  function sleeve(q,s,stride,m,t,soaring){
    const pull=-stride*s;
    const shoulder=[.183*s,1.437,.006];
    const elbow=soaring?[s*.43,1.318,.099]:[s*(.271+.006*m+.007*sin(2.1*t+s)),1.178+.104*abs(pull),.189*pull+.056];
    const wrist=soaring?[s*.67,1.27,.166]:[s*(.312-.004*m+.011*sin(t*2.1+s)),
      elbow[1]-.219-.105*pull+.102*m,.259*pull-.079-m*.063];
    const ring=(A,B,f,r,c,ratio=1)=>[...between(A,B,f),r,r*ratio,c];
    const top=(...a)=>ring(shoulder,elbow,...a),bot=(...a)=>ring(elbow,wrist,...a);
    sweep(q,10,[top(-.19,.013,red),top(-.132,.053,red),top(.061,.077,red),top(.19,.079,red),
      top(.31,.072,red),top(.327,.071,gilt),top(.413,.069,wine),top(.44,.069,gilt),
      top(.63,.063,navy),top(.91,.055,navy),top(1,.056,navy),bot(.13,.061,navy),
      bot(.317,.059,navy),bot(.512,.048,navy),bot(.55,.049,gilt),bot(.594,.051,wine),
      bot(.623,.049,gilt),bot(.731,.05,red),bot(.788,.057,red),bot(.83,.063,fur),
      bot(.928,.062,fur),bot(.995,.048,fur),bot(1,.034,boot)],red,1,soaring?2:0);
    // A raised enamel star sits in each band of velvet.
    const crest=between(shoulder,elbow,.358);
    badge(q.local(crest[0]+s*.042,crest[1]+.008,crest[2]-.059,PI-.6*s),0,0,0,.026,flax,glint,4);
    // Slim glove, embossed leather and a brass star on the wrist.
    const dir=soaring?[.954*s,-.286,.087]:[0,-1+.49*m,-.16-.67*m];
    const finger=(u,v,w=0)=>[wrist[0]+dir[0]*v+(soaring?0:s*w),
      wrist[1]+dir[1]*v+(soaring?w:u*dir[2]),
      wrist[2]+dir[2]*v+(soaring?u:-u*dir[1])];
    const hand=material(q,'fabric');
    sweep(hand,8,[[...finger(0,-.019),.024,.034],[...finger(0,.019),.023,.033],
      [...finger(0,.057),.021,.037],[...finger(0,.076),.018,.033]],boot,1,soaring?2:0);
    for(let i=0;i<4;i++){
      const u=(i-1.5)*.015,v=.13-.006*abs(i-1.2);
      sweep(hand,5,[[...finger(u,.062),.011],[...finger(u,.093),.009],
        [...finger(u*1.12,v,-.008),.008],[...finger(u*1.04,v+.008,-.013),.003]],boot,1,soaring?2:0);
    }
    sweep(hand,6,[[...finger(-.015,.021),.016],[...finger(-.036,.035,-.009),.014],
      [...finger(-.044,.069,-.015),.011],[...finger(-.042,.078,-.018),.004]],boot,1,soaring?2:0);
    // A fitted gold-edged dart turns with each lower sleeve.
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
      q.tri(p,b,a,side===1?gilt:flax);
    }
    const joint=between(elbow,wrist,.552);
    badge(q.local(joint[0]+.049*s,joint[1],joint[2],-s*PI*.5),0,0,0,.028,flax,gold,4);
  }

  // A curved leather boot, flared cuff and articulated two-link leg.
  function leg(g,s,sway,bob,stride,swing,m,soaring){
    const X=s*(.086-.021*m),Z=.374*stride*s+(soaring ? .224:.028*s*(1-m));
    const lift=.227*max(0,-s*swing)**1.4+.057*abs(stride)+(soaring?(s===1 ? .119:.037):0);
    const hip=[s*.079+sway,1+bob,s*.013*stride],heel=[X,.124+lift,Z];
    const dy=hip[1]-heel[1],dz=hip[2]-Z,dist=Math.hypot(dy,dz);
    const bend=Math.sqrt(max(.0003,.438*.438-dist*dist*.25))/dist;
    const knee=[X,(hip[1]+heel[1])*.5+dz*bend,(hip[2]+Z)*.5-dy*bend];
    const thigh=(k,r,c)=>[...between(hip,knee,k),r,r*1.05,c];
    const calf=(k,r,c,d=1)=>[...between(knee,heel,k),r,r*d,c];
    const leather='#532d48',stocking='#282741',deep='#30213a';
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
    // A climbing vine on the back seam.
    const pp=(k,z,off=0)=>{
      const [x,y,v]=between(knee,heel,k);
      return [x+off,y+(Z-knee[2])*z/.438,v+(heel[1]-knee[1])*-z/.438];
    };
    const vine=[pp(.121,.076),pp(.218,.07,.015*s),pp(.4,.074),pp(.64,.053),pp(.873,.05)];
    sweep(g,5,vine.map(p=>[...p,.0038]),gilt);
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
    const blue='#207897',aqua='#40c6cc';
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
      const len=s>0?.301:.383;
      row=null;
      for(let i=0;i<=10;i++){
        const f=i===10?1:i/9.3,k=sin(2.56*t+s-6.1*f);
        const x=.111+f*(s>0?.15:-.062)+f*(.032*k+.031*m);
        const y=1.166-len*f+f*f*(.021*k+.092*m);
        const z=-.139-f*(s>0?.015:.104)-m*.177*f-.021*sin(PI*f);
        const next=[-1,-.81,.22,.82,1].map(u=>[
          x+u*(.022+.016*f),y+u*(s>0?.023:-.006)-(i>=9?.028*(1-abs(u)):0),
          z+.013*u*sin(5*f+t)+.014*abs(u)]);
        if(row)for(let j=0;j<4;j++)g.quad(row[j],row[j+1],next[j+1],next[j],
          i===10||j===0||j===3?flax:j===1?blue:'#174667');
        row=next;
      }
    }
    badge(g.local(.111,1.165,-.169,PI),0,0,0,.048,glint,gilt,5);
    material(g,'glass').ell(.111,1.165,-.184,.012,.015,.009,teal,7,4);
  }

  function dress(g,knees,lean,m,t){
    // Alternating folds anchored at the waist, lifted on the leading thigh.
    const recoil=k=>max(0,-k[2]-.049)*.69;
    const front=knees.map(recoil);
    function pleat(u,v,i){
      const d=front[u<0?0:1],b=front[u<0?1:0],n=max(d,b*(1-Math.min(1,abs(u)*2.2)));
      const fall=i===0?0:1-i/10,fold=cos(Math.atan2(v,u)*12);
      return [u*.015*fall*fold,.012*fold*fall+.51*n*fall*max(0,-v)-.058*v*fall+.011*fall*sin(3*t+u*2),
        v*fall*(.014*fold+(v<0?n:.04*m))];
    }
    shell(g,36,[[.698,.001,.001,ink],[.698,.263,.205,navy],[.714,.264,.206,fur],
      [.731,.262,.204,'#296891'],[.74,.26,.201,gilt],[.779,.249,.198,wine],[.793,.242,.19,gilt],
      [.867,.219,.173,navy],[.972,.189,.143,navy],[1.035,.166,.126,navy],[1.127,.123,.101,navy]],
      (p,u,v,i)=>{const [x,y,z]=pleat(u,v,i);p[0]+=x;p[1]+=y;p[2]+=z;});
    for(let j=0;j<17;j++){
      const a=(j+1)*PI/18,u=cos(a),v=-sin(a);
      const [x,y,z]=pleat(u,v,4.5);
      badge(g.local(.263*u+x,.76+y,.207*v+z,a+PI/2),0,0,0,j%3?.008:.016,flax,glint,4);
    }
    sash(g,t,m);
    const q=g.local(0,0,-lean);
    shell(q,18,[[.891,.222,.187,wine,lean],[.914,.217,.182,gilt,lean],
      [1.002,.195,.155,red,lean],[1.082,.155,.117,red,lean*.85],
      [1.142,.137,.107,red,lean*.77],[1.155,.136,.108,gilt,lean*.73],
      [1.203,.131,.102,navy,lean*.674],[1.213,.133,.101,gilt,lean*.651],
      [1.262,.143,.109,fur,lean*.49],[1.316,.157,.125,fur,lean*.33-.005],
      [1.37,.175,.136,fur,lean*.21-.016],[1.401,.18,.129,fur,lean*.12-.01],
      [1.442,.194,.104,fur],[1.474,.171,.093,red],[1.491,.135,.086,wine],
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
        if(prev)for(let k=0;k<3;k++)q.quad(prev[k],row[k],row[k+1],prev[k+1],k===1?red:gilt);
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
        [s*.059,1.059,-.164+lean*.94,.004],[s*.143,.974,-.158+lean,.002]],gilt,2);
    }
    for(let i=0;i<3;i++){
      const z=-.163+.017*i+lean*(.27+i*.158);
      badge(q.local(0,1.329-.047*i,z,PI),0,0,0,.015,wine,gilt,4);
    }
    const fleece=material(q,'fur');
    shell(fleece,28,[[1.39,.209,.143,fur],[1.407,.247,.157,fur],[1.444,.263,.169,fur],
      [1.478,.245,.156,fur],[1.512,.197,.126,fur],[1.535,.13,.102,fur],
      [1.547,.089,.087,fur],[1.551,.07,.075,fur]],(p,u,v,i)=>{
        const a=Math.atan2(u,v),k=.005*cos(18*a+i*.41);
        p[0]+=k*u;p[1]+=k+.035*u*u-.044*(1-i/7)*max(0,-v)**4;p[2]+=k*v;
      });
    shell(q,16,[[1.527,.116,.105,wine],[1.557,.127,.12,red],[1.568,.113,.113,gilt],
      [1.589,.096,.095,red],[1.59,.077,.069,wine]]);
    badge(q.local(0,1.40,-.184,PI),0,0,0,.068,glint,gilt,6);
    material(q,'glass').ell(0,1.4,-.195,.019,.028,.015,teal,10,5);
    diamond(q,0,1.181,-.118+lean*.711,.046,.046,flax);
    diamond(q,0,1.181,-.121+lean*.711,.034,.032,teal);
    return q;
  }
  function mantle(q,t,m,stride){
    // Draped panels are seeded at the collar. Movement travels outwards
    // along the cloth, with the longer panel lagging behind the short one.
    function point(u,v,d=0){
      const w=v*v,k=sin(t*3.12-5.9*v+2.5*u),edge=abs(u);
      const arc=.032*(1-cos(u*PI*2.72))-.112*u+.086*edge**3;
      const wind=.049*stride+.034*sin(t*2.16-3.7*v);
      const wave=.024*k+.014*cos(11*u+v)+.016*sin(7*u-1.3*v);
      return [
        u*(.213+.122*v+.047*w)+v*(.067+wind)+w*.042,
        1.493-.942*v+w*(arc+.028*k+.167*m),
        .162+v*(.144+.383*m)+.055*w-(.066+.099*v)*u*u+v*wave+d
      ];
    }
    const fleece=material(q,'fur');
    let row;
    for(const [v,c] of [[0,wine],[.07,wine],[.119,red],[.173,red],[.186,gilt],[.199,wine],
      [.27,red],[.34,red],[.41,red],[.48,red],[.55,red],[.62,red],[.69,red],[.76,red],[.818,red],
      [.851,red],[.864,flax],[.907,wine],[.928,gilt],[.945,wine],[.956,fur],[.988,fur],[1,fur]]){
      const next=[];
      for(let j=0;j<=26;j++){
        const u=j/13-1,p=point(u,v,c===fur ? .018*sin((v-.946)*58):0);
        if(c===fur){p[1]+=.006*sin(49*u);p[2]+=.005*cos(59*u);}
        next.push(q.p(...p));
      }
      if(row)for(let j=0;j<26;j++){
        const col=(j===0||j===25)&&c===red?wine:c;
        (c===fur?fleece:q).face(row[j],row[j+1],next[j+1],next[j],col,[-q.b,0,q.a]);
      }
      row=next;
    }
    // Brocade embroidered in cloth coordinates, so the snow-star follows
    // each fold. Its six satellites brighten when the cape turns.
    const star=(x,y)=>point(.124+x/.307+.191*y,.571-y/.941,.017);
    function stitch(x,y,X,Y,w,c){
      const a=Math.atan2(X-x,Y-y),dx=w*cos(a),dy=-w*sin(a);
      const n=Math.ceil(Math.hypot(X-x,Y-y)/.068);
      let u=x,v=y;
      for(let i=1;i<=n;i++){
        const a=x+(X-x)*i/n,b=y+(Y-y)*i/n;
        q.quad(star(u-dx,v-dy),star(u+dx,v+dy),star(a+dx,b+dy),star(a-dx,b-dy),c);
        u=a;v=b;
      }
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3,x=sin(a),y=cos(a);
      stitch(.018*x,.018*y,.169*x,.169*y,.006,flax);
      for(const s of both){
        stitch(.098*x,.098*y,.134*x+.037*s*y,.134*y-.037*s*x,.005,glint);
        stitch(.062*x,.062*y,.078*x+.026*s*y,.078*y-.026*s*x,.005,flax);
        q.tri(star(.132*x,.132*y),star(.16*x+.014*s*y,.16*y-.014*s*x),star(.191*x,.191*y),glint);
      }
      const b=a+PI*.1667;
      const p=star(.145*sin(b),.145*cos(b));
      diamond(q,...p,.008,.016,flax);
      stitch(.072*x,.072*y,.072*sin(a+PI/3),.072*cos(a+PI/3),.0028,flax);
    }
    for(const s of both){
      let prev;
      for(let i=0;i<=18;i++){
        const v=.14+.737*i/18,u=(.87-.193*sin(v*3.4)+.022*sin(13*v))*s;
        const next=[point(u-.012,v,.009),point(u+.012,v,.009)];
        if(i)q.quad(prev[0],next[0],next[1],prev[1],flax);
        if(i%4===1)diamond(q,...point(u,v,.014),.014,.026,glint);
        prev=next;
      }
    }
    const [x,y,z]=star(0,0);
    badge(q,x,y,z,.053,flax,glint,6);
    material(q,'glass').ell(x,y,z+.015,.019,.031,.013,teal,8,4);
    q.glow(x,y,z+.023,'#ffe9a4',.108);
    // Two independent silk scarves ride the wind to the wearer's left.
    for(let i=0;i<2;i++){
      let prev;
      for(let j=0;j<=19;j++){
        const v=j/19,u=sin(t*3.48+1.31*i-v*6.74);
        const x=-.126-v*(.451-.104*i)+.046*v*u;
        const y=1.49-v*(.605+.222*i)+(.054*u+.291*m)*v-.066*sin(4.33*v);
        const z=.066+v*(.445+.118*i+.45*m)+.067*cos(t*2.83-v*7.1)*v;
        const edge=.041+.009*sin(9*v);
        const row=[-1,-.78,.82,1].map(k=>[x+k*edge*.61,y-k*edge*(.71+.093*i),z+k*edge*u]);
        if(prev)for(let a=0;a<3;a++)q.quad(prev[a],row[a],row[a+1],prev[a+1],
          j===18?flax:a!==1?gilt:i?wine:ruby);
        prev=row;
      }
      diamond(q,...between(prev[0],prev[3],.5),.019,.038,glint);
    }
  }

  function voyager(mesh,phase,m,t,soaring){
    const stride=soaring ? .18+.09*sin(t*2):sin(phase)*m,swing=soaring?0:cos(phase)*m;
    const breath=sin(2.27*t),sway=.021*stride+.007*sin(t*1.58);
    const bob=.004*breath+.046*abs(swing)-.054*m;
    const g=material(mesh,'fabric');
    const knees=both.map(s=>leg(g,s,sway,bob,stride,swing,m,soaring));
    const pelvis=g.local(sway,bob,0,-.108*stride);
    const q=dress(pelvis,knees,soaring ? .103:.097*m,m,t);
    for(const s of both)sleeve(q,s,stride,m,t,soaring);
    const wind=soaring ? .87:m;
    mantle(q,t,wind,stride);
    const h=q.local(-sway*.27,.004*breath,-.029*m,.067*stride+.071*sin(t*1.35));
    portrait(h,t);
    hairdo(h,t,wind,stride);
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

  window.drawTraveler=function drawTraveler(g,phase,move,time,variant=0,soaring=false){
    if(!variant)return voyager(g,phase,move,time,soaring);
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
