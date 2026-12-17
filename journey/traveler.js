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

  // Solenne, the bell bearer. Layered locks and cloth follow the gait with a lag.
  const plum='#861234',red='#d82042',scarlet='#fc3044',navy='#232741',fur='#fff9eb',
    flax='!ffd67a',ice='!8fffff',silver='#eeeaff',shade='#afbbdf',glint='!fffbeb';
  const between=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  function diamond(g,x,y,z,w,h,c){
    g.quad([x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z],c);
  }
  // A strand of hair tapers through a curved, flattened diamond cross section.
  function lock(g,rows,bright=silver,dark=shade){
    let prev;
    for(const [x,y,z,w,d] of rows){
      const p=[[x-w,y,z],[x,y,z-d],[x+w,y,z],[x,y,z+d]];
      if(prev)for(let j=0;j<4;j++){
        const k=(j+1)%4;
        g.quad(prev[j],prev[k],p[k],p[j],j===0||j===3?bright:dark);
      }
      prev=p;
    }
  }
  function crown(h,t,stride){
    // Front of the sculpted jaw, brow, and silver hair cap.
    const skin='!ffdec6';
    loft(h,16,[[1.572,.022,.033,skin,-.061],[1.593,.064,.071,skin,-.044],
      [1.647,.105,.102,skin,-.028],[1.709,.119,.112,skin,-.023],
      [1.775,.115,.109,'!f9c6ac',-.021],[1.811,.069,.091,skin]],true);
    h.ell(0,1.735,.043,.143,.155,.142,shade,12,6);
    const blink=(t+.95)%4.96<.122;
    for(const s of both){
      const e=h.local(s*.049,1.682,-.124,.4*s);
      e.beam([-.022*s,.033,0],[.024*s,.038,.001],.002,.004,'#996d72',4,false);
      if(!blink){
        e.ell(0,0,-.002,.03,.019,.006,'!fffdf7',8,4);
        e.ell(0,0,-.006,.017,.022,.005,'!313250',8,3);
        e.ell(0,-.005,-.009,.013,.014,.004,'!338c9b',7,3);
        e.ell(0,.002,-.011,.009,.011,.003,ink,6,3);
        e.ell(.005,.007,-.014,.005,.005,.002,'!ffffff',5,3);
      }
      const y=blink?0:.017;
      e.beam([-.026*s,y-.007,-.006],[.01*s,y+.002,-.01],.001,.004,ink,4,false);
      e.beam([.01*s,y+.002,-.01],[.039*s,y+.004,-.005],.005,.0005,ink,4,false);
      e.ell(.016*s,-.028,.001,.015,.004,.002,'!ffaf9a',5,3);
      h.beam([0,1.614,-.123],[s*.016,1.618,-.124],.0019,.001,'#9c4243',4,false);
      h.ell(s*.119,1.671,-.004,.025,.034,.018,skin,5,3);
      h.beam([s*.139,1.664,-.018],[s*.16,1.576,-.043],.004,.003,flax,4,false);
      diamond(h,.16*s,1.578,-.044,.013,.032,ice);
      // Locks tumbling over the collar.
      const d=.016*sin(t*2.08+s)+.024*stride;
      lock(h,[[.105*s,1.818,-.067,.032,.041],[.124*s,1.706,-.059,.028,.042],
        [.114*s,1.625,-.084,.026,.033],[.132*s,1.542,-.095,.029,.03],
        [.16*s+d,1.439,-.142,.021,.025],[.126*s+d,1.336,-.17,.001,.001]],silver,'#cdd3ee');
      lock(h,[[s*.09,1.81,.044,.056,.057],[s*.118,1.655,.065,.029,.053],
        [s*.134,1.55,.097,.033,.04],[s*.198+d,1.413,.129,.016,.023],
        [s*.202+d,1.36,.137,0,0]]);
    }
    // Swept fringe over the forehead.
    for(let j=-3;j<=3;j++){
      const x=j*.031,z=-.145+.0049*j*j;
      lock(h,[[x*.82-.012,1.827,z+.037,.031,.024],[x,1.766,z,.03,.019],
        [x+.014,1.733,z-.003,.018,.013],[x+.024,1.72-.006*(j%2===0?2:0)-.005*abs(j),z,0,0]],'#f3f5ff',silver);
    }
    // The back of the hair gathers into an over-shoulder plait.
    for(let j=-3;j<=3;j++){
      const x=j*.036,k=.016*sin(t*2+.5*j)+.025*stride;
      lock(h,[[x,1.83,.113-.006*j*j,.05,.036],[x,1.712,.171-.0075*j*j,.049,.035],
        [x*.92-.031,1.591,.164-.006*j*j,.04,.035],
        [x*.74-.074,1.517,.194-.009*j*j,.031,.035],
        [x*.68-.13+k,1.409+.026*j,.225-.004*j*j,.004,.004]],j%2?'#fff7ea':silver,'#ccd6f4');
    }
    // Soft tilted beret edged in fleece, trimmed with holly.
    loft(h,16,[[1.764,.135,.16,red,.019],[1.781,.164,.187,fur,.02],
      [1.817,.166,.187,fur,.022],[1.828,.164,.186,gold,.023],
      [1.857,.189,.199,plum,.025,.019],[1.898,.167,.174,red,.047,.037],
      [1.932,.109,.118,scarlet,.048,.052],[1.947,.013,.02,scarlet,.045,.056]],true);
    h.ell(.056,1.948,.046,.024,.012,.024,gold,7,3);
    for(let i=0;i<14;i++){
      const a=PI*i/7;
      const g=h.local(.179*cos(a)+.028,1.879,.037+.188*sin(a),a-PI*.5);
      diamond(g,0,0,.003,.009,.011,flax);
    }
    // Fir sprigs and a garnet knot, on the left side and at the nape.
    const rear=h.local(.103,1.829,.172,.49);
    for(const s of both){
      for(let j=0;j<4;j++){
        const x=s*(.033+.008*j),y=.066-.023*j;
        rear.tri([0,.006,0],[x,y,.026],[x*.49,y-.025,.008],j%2?'#0c725b':'#208a61');
      }
      rear.tri([0,0,.016],[s*.041,-.045,.041],[s*.031,-.119,.027],red);
    }
    badge(rear,0,0,.03,.037,flax,glint,6);
    rear.ell(0,0,.044,.015,.015,.01,scarlet,6,3);
    const pin=h.local(-.152,1.812,-.087,2.02);
    for(let j=0;j<4;j++){
      const a=j*1.53;
      pin.quad([0,0,0],[.04*cos(a-.52),.04*sin(a-.52),.019],
        [.07*cos(a),.073*sin(a),.008],[.042*cos(a+.52),.041*sin(a+.52),.02],j%2?'#178373':'#19695d');
    }
    badge(pin,0,0,.027,.036,flax,glint,6);
    pin.ell(0,0,.04,.017,.017,.017,scarlet,6,3);
  }

  function mantle(q,t,m,stride){
    // Coordinates on a flowing elliptic cape, from shoulder to scalloped hem.
    function cloth(u,v,raise=0){
      const wave=sin(3.15*t-5*v+u*3),sway=.038*stride+.035*sin(t*2.1-4*v);
      return [u*(.213+.135*v)+v*sway,
        1.48-.846*v+v*v*(.17*u*u+.027*wave+.16*m),
        .144+.153*v+.38*v*m-u*u*(.087+.043*v)+v*(.028*wave+.02*cos(12*u))+raise];
    }
    let row;
    for(const [v,color] of [[0,red],[.105,fur],[.124,gold],[.32,red],[.54,red],[.71,red],
                              [.854,red],[.869,flax],[.921,plum],[.946,gold],[1,fur]]){
      const next=[];
      for(let j=-8;j<=8;j++)next.push(cloth(j/8,v));
      if(row)for(let j=0;j<16;j++){
        const c=color===red?(j===0||j===15?plum:j%5===1?scarlet:red):color;
        q.quad(row[j],row[j+1],next[j+1],next[j],c);
      }
      row=next;
    }
    // The star follows the cloak instead of floating behind the moving fabric.
    const patch=(x,y)=>cloth(x/.296,.575-y/.84,.012);
    function stitch(x,y,X,Y,w,c){
      const a=Math.atan2(X-x,Y-y),dx=w*cos(a),dy=-w*sin(a);
      q.quad(patch(x-dx,y-dy),patch(x+dx,y+dy),patch(X+dx,Y+dy),patch(X-dx,Y-dy),c);
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3,x=sin(a),y=cos(a);
      stitch(.018*x,.018*y,.181*x,.181*y,.008,flax);
      for(const s of both){
        stitch(.103*x,.103*y,.147*x+.042*s*y,.147*y-.042*s*x,.007,glint);
        stitch(.064*x,.064*y,.087*x+.034*s*y,.087*y-.034*s*x,.005,flax);
        q.tri(patch(.15*x,.15*y),patch(.181*x+.014*s*y,.181*y-.014*s*x),patch(.204*x,.204*y),glint);
      }
    }
    for(const sign of both){
      let p=cloth(.71*sign,.21,.015);
      for(let j=1;j<=7;j++){
        const u=sign*(.71+.074*sin(j*.316)),v=.21+j*.089,next=cloth(u,v,.015);
        q.beam(p,next,.0043,.0043,flax,4,false);
        if(j%2===1)diamond(q,...next,.011,.025,glint);
        p=next;
      }
    }
    const [x,y,z]=patch(0,0);
    badge(q,x,y,z+.003,.058,flax,glint,6);
    q.ell(x,y,z+.018,.026,.032,.02,ice,6,3);
    q.glow(x,y,z+.02,'#ffdb8f',.14);
    // A braided silver fall and a pair of velvet ribbons at its clasp.
    const hairpoint=u=>[-.106-.209*u-.057*sin(u*PI)+(.034*sin(2*t-4*u)+.023*stride)*u,
      1.535-.534*u+.114*m*u,.188+.113*u+.026*sin(u*PI)+.31*u*m];
    for(let j=0;j<9;j++){
      const u=j/9,r=.064-.022*u,[x,y,z]=hairpoint(u),s=j%2?-1:1;
      q.beam([x,y,z],hairpoint(u+1/9),r*.75,r*.74,shade,5,false);
      q.ell(x+s*.014,y,z,r,r*1.18,r*.86,j%2?silver:'#fff8f3',6,4);
      q.beam([x-s*r*.5,y+.04,z+.041],[x+s*r*.72,y-.034,z+.031],.014,.021,shade,5,false);
    }
    const p=hairpoint(.94);
    q.ell(...p,.052,.029,.048,gold,7,3);
    const l=q.local(...p);
    lock(l,[[0,.01,0,.033,.03],[-.012,-.091,.04,.059,.04],[-.043,-.186,.051,.026,.024],
      [-.018,-.259,.052,0,0]],silver,shade);
    for(const s of both){
      l.tri([0,0,.04],[s*.091,.067,.054],[s*.104,-.023,.062],scarlet);
      l.tri([0,0,.041],[s*.09,.04,.055],[s*.071,-.009,.064],plum);
      let prev;
      for(let j=0;j<=9;j++){
        const a=j/9,b=.06*sin(3.06*t-5*a+s)*a;
        const X=-.145*a+s*.082*a+b,Y=-a*(.39+s*.08-.133*m)+.05*a*cos(2*t-a*7+s),Z=.056+.155*a+.341*m*a;
        const pair=[[X-.019,Y,Z+b*.5],[X+.019,Y,Z-b*.5]];
        if(prev)l.quad(prev[0],prev[1],pair[1],pair[0],j===8?flax:s===1?scarlet:red);
        prev=pair;
      }
    }
    badge(l,0,0,.069,.047,glint,flax,6);
  }
  function voyager(g,phase,move,t,soaring){
    const stride=soaring ? .18+.09*sin(t*2) : sin(phase)*move;
    const swing=soaring?0:cos(phase)*move;
    const breath=sin(2.31*t),sway=.016*stride+.006*sin(t*1.6);
    const bob=.006*breath+(.045*abs(swing)-.056*move);
    const pelvis=g.local(sway,bob,0,-.082*stride);
    const knees=[];
    for(const s of both){
      // The knee follows a two-link chain between the hip and the moving boot.
      const X=s*(.094-.021*move),Z=.372*stride*s+(soaring ? .224 : 0);
      const L=.256*max(0,-s*swing)**1.48+.051*abs(stride)+(soaring?(s===1 ? .119 : .037):0);
      const hip=[s*.081+sway,.976+bob,s*.011*stride],heel=[X,.132+L,Z];
      const dy=hip[1]-heel[1],dz=hip[2]-Z,dist=Math.hypot(dy,dz);
      const bend=Math.sqrt(max(.0005,.423*.423-dist*dist*.25))/dist;
      const knee=[X,(hip[1]+heel[1])*.5+dz*bend,(hip[2]+Z)*.5-dy*bend];
      knees.push(knee);
      const mid=between(knee,heel,.48),cuff=between(knee,heel,.16),ankle=between(knee,heel,.91);
      g.beam(hip,knee,.086,.063,navy,9,false);
      g.ell(...knee,.064,.064,.064,navy,8,4);
      g.beam(knee,cuff,.063,.065,navy,8,false);
      g.beam(cuff,mid,.079,.071,'#623449',9,false);
      g.beam(mid,heel,.071,.049,'#492943',9,false);
      g.beam(cuff,between(knee,heel,.217),.082,.082,'#f2c692',9);
      g.beam(ankle,heel,.062,.061,'#b36d49',9,false);
      const foot=g.local(X,L,Z,s*.058);
      loft(foot,8,[[.002,.064,.126,ink,-.049],[.029,.065,.13,ink,-.05],
        [.039,.064,.129,'#ca834a',-.05],[.084,.062,.125,boot,-.049],
        [.12,.058,.074,'#723641',-.003],[.157,.054,.053,boot]],true);
      foot.box(0,.084,.066,.034,.03,.015,gold);
      for(const dir of both){
        const a=between(knee,heel,.26),b=between(knee,heel,.36);
        const left=[a[0]-.027,a[1],a[2]+.08*dir],right=[a[0]+.027,a[1],a[2]+.08*dir];
        g.quad([cuff[0],cuff[1],cuff[2]+.085*dir],left,[b[0],b[1],b[2]+.08*dir],right,flax);
      }
    }
    // A midnight pleated frock beneath a short, split bodice.
    // Sweep the leading side of the skirt forward with the active thigh.
    let edge;
    for(const [y,w,d,c] of [[.709,.244,.194,ink],[.746,.248,.197,fur],
      [.766,.246,.194,navy],[.778,.241,.189,gold],[.925,.199,.159,navy],[1.068,.158,.128,navy]]){
      const row=[];
      for(let j=0;j<24;j++){
        const a=PI*j/12,u=cos(a),v=sin(a),f=max(0,(1-y)/.291);
        const k=knees[u<0?0:1],l=knees[u<0?1:0];
        const pull=r=>max(0,-r[2]-.063)*.65;
        const b=Math.min(1,abs(u)*2.1),n=Math.max(pull(k),pull(l)*(1-b));
        row.push([w*u,y+.45*n*f*max(0,-v),v*(d+(j%2 ? .012 : 0)+f*(v<0?n:.055*move))]);
      }
      if(edge)for(let i=0;i<24;i++){
        const k=(i+1)%24;
        pelvis.quad(edge[i],edge[k],row[k],row[i],c===navy&&i%2?'#383953':c);
      }
      else for(let i=1;i<23;i++)pelvis.tri(row[0],row[i],row[i+1],ink);
      edge=row;
    }
    const lean=soaring ? .105 : .084*move,q=pelvis.local(0,0,-lean);
    loft(q,14,[[.964,.17,.128,plum,lean],[1.105,.143,.11,red,lean*.83],[1.132,.144,.112,gold,lean*.79],
      [1.191,.138,.112,navy,lean*.71],[1.205,.14,.112,gold,lean*.65],[1.353,.177,.133,fur,lean*.23-.013],
      [1.445,.192,.105,fur],[1.503,.087,.082,'#f8dcca']],true);
    q.tube(0,1.454,0,.058,.05,.179,'#ffc5a2',9);
    loft(q,12,[[1.388,.227,.158,red],[1.412,.248,.153,fur],
      [1.486,.218,.132,red],[1.505,.163,.132,gold],[1.557,.138,.125,fur]],true);
    for(const s of both){
      q.tri([s*.143,1.412,-.128],[s*.056,1.397,-.163],[0,1.19,-.123+lean*.71],red);
      q.beam([s*.13,1.412,-.137],[0,1.218,-.138+lean*.62],.008,.006,flax,4,false);
      q.beam([s*.061,1.148,-.107+lean*.75],[s*.132,.954,-.12+lean],.007,.012,flax,4,false);
      const pull=-stride*s;
      const shoulder=[.188*s,1.414,0];
      const elbow=soaring?[s*.45,1.313,.103]:[s*(.244+.018*move),1.137+.109*abs(pull),.18*pull+.043],
        wrist=soaring?[s*.676,1.279,.152]:[s*(.252+.032*move+.012*breath),elbow[1]-.237-.113*pull+.133*move,.245*pull-.043-move*.106];
      const palm=soaring?[s*.738,1.25,.176]:[wrist[0],wrist[1]-.067+.036*move,wrist[2]-.022-.047*move];
      q.ell(...shoulder,.095,.074,.093,red,8,4);
      q.beam(shoulder,elbow,.078,.057,red,8,false);
      q.ell(...elbow,.059,.06,.062,plum,7,3);
      q.beam(elbow,wrist,.057,.066,navy,8,false);
      q.beam(between(elbow,wrist,.63),between(elbow,wrist,.723),.069,.069,gold,8,false);
      q.beam(between(elbow,wrist,.768),wrist,.08,.079,fur,8);
      q.beam(wrist,palm,.042,.038,boot,7,false);
      q.ell(...palm,.039,.061,.044,boot,7,4);
      q.ell(palm[0]-s*.03,palm[1]+.009,palm[2]-.027,.018,.034,.019,boot,5,3);
    }
    badge(q.local(0,1.43,-.165,PI),0,0,0,.063,gold,flax,6);
    q.ell(0,1.431,-.184,.022,.033,.015,'!34dac8',6,4);
    diamond(q,0,1.159,-.119+lean*.746,.053,.048,gold);
    diamond(q,0,1.159,-.12+lean*.746,.035,.032,ice);
    mantle(q,t,soaring ? .83 : move,stride);
    crown(q.local(0,0,-move*.024,.07*stride+.066*sin(t*1.24)),t,stride);
  }

  // Faceted, independently flexing crystal vanes below two gilded spars.
  window.drawGlider=function drawGlider(g,t){
    for(const s of both){
      const beat=.145*sin(3.8*t);
      const mount=(x,y,z)=>[s*x,1.352+y+x*beat,.128+z+.169*x];
      const spars=[[.119,0],[.32,.187],[.61,.394],[.911,.493],[1.261,.516],[1.648,.588],[2.026,.734]];
      for(let i=0;i<6;i++){
        const a=spars[i],b=spars[i+1];
        g.beam(mount(...a,0),mount(...b,0),.049,i===5 ? .012 : .044,'#215579',5,false);
        g.quad(mount(...a,0),mount(...b,0),mount(b[0],b[1]-(i===5 ? .053 : .22),.021),
          mount(a[0],a[1]-.22,.021),i%2?'!7be9ff':'!d4fbff');
        g.beam(mount(...a,.041),mount(...b,.041),.02,i===5?0:.02,flax,4,false);
      }
      // The outer vanes curl upwards and meet at the spar tips.
      const tips=[[.39,-.448],[.584,-.456],[.812,-.407],[1.075,-.323],[1.33,-.238],
        [1.593,-.117],[1.858,.072],[2.049,.284],[2.165,.543],[2.246,.875]];
      for(let i=0;i<tips.length;i++){
        const k=i/9,j=Math.min(4,Math.floor(k*5));
        const [x,h]=between(spars[j],spars[j+1],k*5-j);
        const [X,H]=tips[i];
        const tip=mount(X,H+.026*sin(3.8*t-i*.26),.25-.184*k);
        const left=mount(x-.066,h-.159,.048),right=mount(x+.333,h-.018,.023);
        const ridge=mount(x+.098,h-.092,.103);
        const a=mount((x+X)*.5-.032,(h+H)*.5-.142,.176-.102*k);
        const b=mount((x+X)*.5+.17,(h+H)*.5-.029,.17-.116*k);
        const spine=mount((x+X)*.5+.038,(h+H)*.5-.102,.215-.122*k);
        const seed=mount(x,h,.01);
        g.tri(seed,left,ridge,'!70bdec');
        g.tri(seed,right,ridge,'!d3fcff');
        g.quad(left,a,spine,ridge,'!81ceff');
        g.quad(ridge,spine,b,right,'!b4f7ff');
        g.tri(tip,a,spine,i%2?'!82e2ff':'!60c4f9');
        g.tri(tip,b,spine,i%2?'!e0ffff':'!f7faff');
        if(i%3===0)g.glow(...tip,'#5fffff',.19);
      }
      for(let i=1;i<7;i++){
        const p=mount(...spars[i],i===6 ? .02 : .076);
        badge(g,...p,i===2 ? .103 : .056,glint,gold,4);
        diamond(g,p[0],p[1],p[2]+.016,.018,.034,ice);
      }
    }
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
