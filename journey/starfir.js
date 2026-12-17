// The lantern fir. Geometry is generated once in world space, including the
// reverse sides of the branches seen from the presents and from the air.
window.buildStarFir=function(g,env){
  'use strict';
  const {PI,sin,cos,floor,max,min,hypot}=Math,T=2*PI;
  const X=-7.55,Z=18.6,f=g.local(X,0,Z);
  let seed=7842;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[floor(random()*a.length)];
  const at=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  function shine(m,x,y,z,color,size){
    m.glow(x,y,z,color,size);
    const l=g.sink.lights.at(-1);
    l.twinkle=true;
    const radius=hypot(l.x-X,l.z-Z);
    if(radius>.1&&l.y>1.58){
      l.nx=(l.x-X)/radius;l.nz=(l.z-Z)/radius;
    }
  }
  function spark(m,x,y,z,r,col){
    const mid=[x,y,z];
    for(let j=0;j<4;j++){
      const a=j*PI/2,s=sin(a),c=cos(a);
      m.tri([x+r*.19*(s-c),y+r*.19*(c+s),z], [x+r*.78*s,y+r*c,z],
            [x+r*.19*(s+c),y+r*.19*(c-s),z],col);
      m.tri([x+r*.19*(s-c),y+r*.19*(c+s),z],mid,
            [x+r*.19*(s+c),y+r*.19*(c-s),z],col);
    }
  }
  const as=(m,surface)=>m.mat(surface);
  const pine=as(f,'pine'),snow=as(f,'snow'),gold=as(f,'gold'),silk=as(f,'fabric');
  // Fold a strip of satin around the two lobes of the bow. Each loop
  // returns to the knot, open inside, with a narrow strand of piping.
  function bow(m,wrap,fabric,edge){
    const strips=wrap?8:12;
    for(const side of [-1,1]){
      const P=(x,y,z)=>[side*x,y,z];
      let last;
      for(let i=0;i<=strips;i++){
        const t=i*T/strips,b=.5-.5*cos(t),u=sin(t);
        const x=.042+b*.447;
        const y=wrap?.082+.111*b+.136*u:.083*b+.053*u;
        const z=wrap?.019+.12*b+.037*u:.068*b+.197*u;
        const w=wrap?.048+.063*b:.053+.158*b;
        const dy=wrap?w*(.15+.34*u):w,dz=wrap?w:-.19*w;
        const lo=P(x,y-dy,z-dz),mid=P(x,y+.027*b,z+.025*u);
        const hi=P(x,y+dy,z+dz),hem=P(x,y+.88*dy,z+.88*dz);
        if(last){
          const [a,d,c,e]=last;
          m.quad(lo,a,d,mid,fabric);
          m.quad(mid,d,e,hem,fabric);
          m.quad(hem,e,c,hi,edge);
        }
        last=[lo,mid,hi,hem];
      }
      last=null;
      for(let i=0;i<=5;i++){
        const t=i/5,w=.056+.064*t;
        const x=.04+.21*t+.051*sin(5*t);
        const y=wrap?.049-.02*t+.055*sin(PI*t):-.61*t;
        const z=wrap?.39*t:.084+.104*sin(5*t)+.175*t;
        const a=P(x-w,y,z),b=P(x+w,y+.067*t,z+.038*t);
        if(last){
          const [c,d]=last;
          if(i===5){
            const e=P(x,wrap?y:y+.13,wrap?z-.075:z);
            m.tri(c,d,e,fabric);m.tri(a,c,e,fabric);m.tri(e,d,b,fabric);
          }else m.quad(c,a,b,d,fabric);
        }
        last=[a,b];
      }
    }
    m.ell(0,wrap?.116:0,wrap?.028:.078,.113,.102,.125,wrap?fabric:edge,7,4);
  }
  // Round the corners of both the box and the lip of its lid. Extra material
  // along the folded seam catches a thin highlight even below the canopy.
  function parcel(m,w,d,y,h,col){
    const ring=(H,k)=>{
      const a=w*.5-k,b=d*.5-k,r=.034;
      return [[a-r,H,b],[-a+r,H,b],[-a,H,b-r],[-a,H,-b+r],
        [-a+r,H,-b],[a-r,H,-b],[a,H,-b+r],[a,H,b-r]];
    };
    const lo=ring(y,0),mid=ring(y+h-.016,0),hi=ring(y+h,.014);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      m.quad(lo[i],lo[j],mid[j],mid[i],col);
      m.quad(mid[i],mid[j],hi[j],hi[i],col);
      if(i>0&&i<7)m.tri(hi[0],hi[i],hi[j],col);
    }
  }
  env.block(X,Z,1.65);
  f.disc(.28,.033,.09,4.65,4.35,'#8195c4',48);
  gold.tube(0,.035,0,3.57,3.46,.085,'#cc9041',48);
  silk.disc(0,.123,0,3.36,3.36,'#91304a',48);
  gold.disc(0,.126,0,3.16,3.16,'#ffc478',48);
  silk.disc(0,.129,0,3.11,3.11,'#6c2439',48);
  f.tube(0,.13,0,.54,.061,11.45,'#4b251f',16);
  gold.tube(0,.13,0,.98,.75,.78,'#ad6431',16);
  function gift(x,z,s,yaw,n,h){
    const m=silk.local(x,hypot(x,z)>3.6?.041:.13,z,yaw,s);
    const [box,lid,satin,trim]=[
      ['#bd1234','#ee2c3b','#ffbd39','!fff5a3'],
      ['#09696f','#27a18f','#ffbd4c','!fff5bd'],
      ['#f1d7aa','#fff0c4','#e11933','!ff8a65'],
      ['#444298','#6962bd','#ffc94a','!ffedde']
    ][n];
    parcel(m,1,.9,0,h-.104,box);
    parcel(m,1.067,.96,h-.122,.151,lid);
    m.box(0,h-.115,0,1.06,.016,.968,trim);
    const tie=n===2?m:as(m,'gold');
    for(const d of [-1,1]){
      tie.box(0,(h-.122)*.5,d*.452,.154,h-.122,.013,satin);
      tie.box(d*.502,(h-.122)*.5,0,.013,h-.122,.126,satin);
    }
    tie.box(0,h-.038,0,.167,.154,.97,satin);
    tie.box(0,h-.034,0,1.079,.156,.133,satin);
    tie.box(-.06,h+.042,0,.012,.005,.95,trim);
    bow(tie.local(0,h+.037,0,.075,.96),true,satin,trim);
    if(s>1.1){
      // Two embossed snow crystals identify the special gift from the road.
      for(const side of [-1,1]){
        const cx=.29*side,cy=.374;
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          const point=(x,y)=>[cx+x*cos(a)+y*sin(a),cy+y*cos(a)-x*sin(a),.455];
          m.quad(point(-.009,0),point(.009,0),point(.009,.138),point(-.009,.138),trim);
          for(const d of [-1,1])m.quad(point(0,.085),point(.046*d,.115),point(.046*d,.097),point(0,.066),trim);
          m.tri(point(-.018,.138),point(.018,.138),point(0,.164),satin);
        }
      }
    }
  }
  for(let j=1;j<13;j++){
    const a=.49+j*T/13,r=2.52+random()*.24;
    gift(sin(a)*r,cos(a)*r,.64+random()*.41,-a+random()*.55,j%4,.52+random()*.71);
  }
  gift(-.17,3.46,.71,.12,2,.83);
  gift(.53,3.71,.51,.33,1,.68);
  gift(1.65,3.02,1.24,-.36,0,.86);
  gift(2.67,2.7,.67,.2,3,.96);
  shine(f,1.68,1.55,3.05,'#ffbf49',1.09);
  const shade=['#134939','#195449','#0d5143','#11544b'];
  const evergreen=['#1c7355','#21825d','#187a55','#177761','#14705b'];
  const shoot=['#209065','#299074','#389572','#198565','#34916b','#3b9668'];
  const buds=['#78be88','#5aaf78','#56b289','#8bc88c'];
  const sat=x=>max(0,min(x,1));
  const mix=(a,b,t)=>a+(b-a)*t;
  // A shoot has a rounded spine and two ranks of needles, brought to
  // individual points. The outer ranks curl up in the gaps between branches.
  function spray(m,start,end,w,bright){
    const [x,y,z]=start,[X,Y,Z]=end;
    const dx=X-x,dz=Z-z,len=hypot(dx,dz);
    const px=dz/len*w,pz=-dx/len*w;
    const lift=w*(.26+random()*.61);
    const col=pick(evergreen),top=pick(shoot),low=pick(shade);
    const point=(t,u,v)=>[x+t*dx+u*px,mix(y,Y,t)-lift*sin(PI*t)+v*w,z+t*dz+u*pz];
    const axial=point(.56,0,.54);
    for(const s of [-1,1]){
      const a=point(.35,s*.69,0),b=point(.76,s*.5,.015);
      const bottom=point(.55,0,-.48);
      m.tri(start,a,axial,col);
      m.tri(a,b,axial,bright?top:col);
      m.tri(axial,b,end,top);
      m.tri(start,bottom,a,low);
      m.tri(a,bottom,b,low);
      m.tri(b,bottom,end,col);
      const turns=bright?7:6;
      for(let j=0;j<turns;j++){
        const t=.084+.739*(j+random()*.4)/turns,k=1-.64*t;
        const far=point(t+.23+random()*.13,s*(.9+random()*.66)*k,(random()*.82-.4)*k);
        const base=point(t,s*.16,.22);
        const edge=point(t+.125,s*.54,.12+random()*.11);
        m.tri(base,edge,far,j%3?col:top);
        if(bright&&j%2===1){
          m.tri(point(t,0,.29),point(t+.13,s*.19,.34),
            point(t+.19+random()*.19,s*(.32+random()*.56)*k,.55+random()*.5),
            random()<.19?pick(buds):top);
        }
      }
    }
  }
  // The top of each snowdrift follows the branch, with independently
  // displaced scallops around its lower hem. No horizontal sheets of snow.
  function drift(m,center,r,width,thick){
    const [x,y,z]=center,n=8,base=[x,y-thick*.4,z],peak=[x,y+thick,z];
    const A=[],B=[],C=[];
    for(let j=0;j<n;j++){
      const a=j*T/n,k=.88+random()*.23;
      const u=width*cos(a)*k,v=r*sin(a)*k,h=thick*random()*.28-v*.18;
      A.push([x+u*.82,y+h-thick*.25,z+v*.86]);
      B.push([x+u,y+h+thick*.18,z+v]);
      C.push([x+u*.68,y+h+thick*.72,z+v*.73]);
    }
    for(let j=0;j<n;j++){
      const i=(j+1)%n;
      m.tri(base,A[j],A[i],'#9bbad7');
      m.quad(A[j],B[j],B[i],A[i],'#bed7f2');
      m.quad(B[j],C[j],C[i],B[i],'#dfedff');
      m.tri(C[j],peak,C[i],'#e5f9ff');
    }
  }
  // Golden-angle placement avoids repeated rings, with a larger number
  // of long, heavy limbs near the base. The outer tips turn back skyward.
  const surfaceRadius=y=>max(.11,4.08-.351*(y-1.6)-.71*max(0,y-10.61));
  const branches=140;
  for(let i=0;i<branches;i++){
    const u=i/(branches-1),t=(1-(1-u*.87)**.61)/(1-.13**.61);
    const y=1.49+t*10.1+random()*.16;
    const a=i*2.39996323+(random()-.5)*.095;
    const radius=surfaceRadius(y)*(.91+random()*.143);
    const m=pine.local(0,y,0,-a);
    const cap=sat((11.93-y)*.74),size=(.88+random()*.26)*(.78+radius*.066)*cap;
    const sway=(random()-.5)*.48,weight=.27+random()*.18;
    const load=.23+random()*.28,turn=-.19+.27*t+random()*.21;
    const dark=pick(shade),green=pick(evergreen);
    const core=v=>[sway*size*sin(v*2.2),
      mix(-.27,weight*radius,cap)*(1-v)-load*size*sin(PI*v)+turn*size*v**6,radius*v];
    let last=null;
    // Elliptical spine embedded in the sprays. Dark inner leaf pads
    // carry the ambient occlusion into the hollows between the shoots.
    for(const [v,w,d] of [[0,.24,.21],[.34,.64,.31],[.65,.61,.28],[.87,.32,.14],[1,0,0]]){
      const [x,h,z]=core(v);
      const edge=[[x,h+d*size,z],[x+w*size,h,z],[x,h-d*size,z],[x-w*size,h,z]];
      if(last)for(let j=0;j<4;j++){
        const k=(j+1)%4, paint=v>.65&&(j===0||j===3)?green:dark;
        if(v===1)m.tri(last[j],last[k],edge[j],paint);
        else m.quad(last[j],last[k],edge[k],edge[j],paint);
      }
      last=edge;
    }
    // Overlap the dark underside of the central branch with hanging
    // featherlets. These are seen most often from the path below.
    for(let j=0;j<10;j++){
      const v=.385+j*.045;
      const [x,h,z]=core(v),w=(1.18-v)*size;
      for(const s of [-1,1]){
        const start=[x,h-(.32-.16*v)*size,z];
        const elbow=[x+s*.41*w,h-.17*size,z+.075*size];
        const tip=[x+s*(.5+.22*sin(i+j))*w,h-(.24+.095*cos(i*4+j))*size,z+.4*size];
        m.tri(start,elbow,tip,j%3?dark:green);
      }
    }
    for(let j=0;j<8;j++){
      const v=.317+j*.068+random()*.05,s=j%2===0?1:-1;
      const root=core(v),end=core(min(1,v+.18+random()*.12));
      end[0]+=s*(.42+random()*.43)*(1.37-v)*size;
      end[1]+=(random()-.52)*.68*size;
      end[2]+=(random()-.37)*.26*size;
      spray(m,root,end,(.31-.118*v)*size,j>2);
    }
    const end=core(1);end[2]+=.176*size;end[1]+=(.16*t-.16)*size;
    spray(m,core(.69),end,.235*size,true);
    if(random()<.55&&y<11.3){
      const sm=snow.local(0,y,0,-a);
      const [x,h,z]=core(.792),k=(.79+random()*.41)*size;
      const sx=x+(random()-.5)*.29*size;
      drift(sm,[sx,h+.21*size,z],.51*k,.49*k,.222*k);
      const side=random()>.5?1:-1;
      drift(sm,[sx+side*.36*k,h+.19*size,z+.13*k],.29*k,.251*k,.162*k);
    }
  }
  // Smooth glass blown in five colours and capped with folded brass.
  const lacquer=['#ff2435','#ffc049','#18b9be','#e72349','#ffe8b0'];
  function ornament(a,y,r,n){
    const m=f.local(...at(a,surfaceRadius(y)+r*.79,y),-a,r);
    const paint=as(m,'glass'),metal=as(m,'gold');
    paint.ell(0,0,0,1,1.018,1,lacquer[n],12,8);
    metal.tube(0,.953,0,.229,.196,.204,'#ffc057',7,0,false);
    metal.beam([0,1.12,0],[0,2.54,-2.42],.043,.041,'!ffd67b',4,false);
    spark(m,-.327,.43,.875,.339,'!fffce6');
    m.ell(-.154,.586,.82,.056,.058,.04,'!fffacc',4,2);
  }
  // Festoon strands are tied into the limbs at uneven intervals.
  // A heavier cord and a longer, more deeply draped chain of lanterns
  // descend independently, meeting only at the satin bows.
  const ties=[-1.21,-.48,.55,1.62,2.94,4.15,5.31,6.43,7.75,9.22,
              10.83,12.02,13.35,15.11,17.13,18.98,20.78,23.08,25.99,28.6];
  const tieHeight=a=>2.372+a*.316+.148*sin(3.48*a)+.095*cos(a*1.717)+max(0,-a)*.19;
  let counter=0;
  for(let j=1;j<ties.length;j++){
    const a=ties[j-1],b=ties[j],ya=tieHeight(a),yb=tieHeight(b);
    const span=(b-a)*surfaceRadius((ya+yb)*.5);
    const samples=2*max(4,Math.round(1.75*span));
    const outer=(.25+.24*random())*(j===1?.59:1),inner=(.17+.44*random())*(j<3?.69:1);
    const locus=(t,drop)=>{
      const a1=mix(a,b,t),y=mix(ya,yb,t)-4*t*(1-t)*drop;
      const r=surfaceRadius(y)+.131+.065*sin(4.35*a1)-(j===1?.65*(1-t)**3:0);
      return [a1,y,r];
    };
    const [A,Y,R]=locus(0,0);
    if(j!==1&&(j%3||cos(A)>.37)){
      const sb=silk.local(...at(A,R+.123,Y),-A,.986-.04*Y);
      bow(sb,false,'#ef1e37','#ffc14f');
      spark(sb,-.025,.025,.194,.077,'!ffe66d');
    }
    let previous;
    for(let i=0;i<=samples;i++){
      const t=i/samples;
      const [a1,y,r]=locus(t,outer),[a2,Y,R]=locus(t,outer+inner);
      const band=Array.from({length:5},(_,j)=>{
        const b=j*T/5;
        return at(a1,r+.028*cos(b),y+.034*sin(b));
      });
      const p=at(a2,R,Y),q=at(a2,R,Y+.017);
      if(previous){
        const [old,A,B]=previous;
        for(let j=0;j<5;j++){
          const k=(j+1)%5;
          gold.quad(old[j],old[k],band[k],band[j],j===1?'!ffdf7a':j===0?'#ffcb50':'#df8d21');
        }
        gold.quad(A,B,q,p,'!ffcd59');
      }
      previous=[band,p,q];
      if(i%2===0)continue;
      const m=gold.local(...at(a2,R+.028,Y-.049),-a2);
      const size=(.061+random()*.027)*(1.12-.032*y);
      m.ell(0,0,0,size,size*1.25,size,'!fff9bf',6,3);
      m.tube(0,.58*size,0,.63*size,.27*size,.61*size,'#ffcb56',4,0,false);
      if(i%6===1)spark(m,0,0,.065,size*2.35,'!fffde1');
      if((i===3||i===samples-3)&&j%2===0&&j>2){
        // Tiny hanging star crystals catch the eye as the camera turns.
        const depth=i===3?.33:.248;
        m.beam([0,-.03,0],[0,-depth+.14,0],.009,.008,'!ffca70',4,false);
        const tip=k=>[sin(k*PI*.25)*(k%2?.038:.092),-depth+cos(k*PI*.25)*(k%2?.032:.149),0];
        for(let k=0;k<8;k++)for(const d of [-1,1]){
          m.tri(tip(k),tip(k+1),[0,-depth,.037*d],k%2?'!fffec5':'!ffae34');
        }
      }
      shine(m,0,0,0,i%6===1?'#ffdf76':'#ffb135',.41+random()*.29);
    }
    const count=max(1,Math.round(span/1.34));
    for(let k=0;k<count;k++){
      const t=(k+.29+random()*.43)/count;
      const [a1,y]=locus(t,outer);
      const r=(.172+random()*.107)*(1.1-.026*y);
      const pos=y+.625+random()*.456+sin(5.6*a1+.37*y)*.143;
      if(pos<10.67)ornament(a1,pos,r,[0,1,3,2,1,0,4,2][counter++%8]);
    }
  }
  // Scatter smaller fairy lights across the branches in addition to
  // the large lanterns. They have emissive surfaces but no separate flares.
  for(let i=0;i<124;i++){
    const a=2.39996*i,y=1.79+i*.075+.3*random();
    const r=surfaceRadius(y)+.028+.204*random();
    const lamp=gold.local(...at(a,r,y),-a),size=.026+.027*random();
    lamp.ell(0,0,0,size,size*1.27,size,i%4?'!fff592':'!fffde1',4,2);
  }
  // Small lights deep in the tips break the outline away from the ropes.
  for(let i=0;i<32;i++){
    const a=i*2.4,y=1.85+i*.291,r=surfaceRadius(y)+.113;
    const m=gold.local(...at(a,r,y),-a);
    m.ell(0,0,0,.036,.04,.036,'!fff6b7',4,2);
    spark(m,0,0,.037,.095,'!fff69d');
    shine(m,0,0,0,'#ffc950',.37);
  }
  // Pierced brass frame, raised luminous crystal and small satellite glints.
  gold.tube(0,11.37,0,.134,.081,.67,'#ffb632',10);
  gold.ell(0,11.68,0,.21,.16,.21,'#ffbc59',12,6);
  const crown=gold.local(0,12.37,0,-.29);
  function vertex(i,k,z){
    const r=(i%2?.532:1.17)*k,a=i*PI/5;
    return [sin(a)*r,cos(a)*r,z];
  }
  for(let i=0;i<10;i++){
    for(const s of [-1,1]){
      let old;
      for(const [k,d,col] of [[1,0,null],[.959,.059,'!fff198'],[.887,.092,'#ffb838'],
          [.821,.051,'!fffbd1'],[.817,0,'#f38521']]){
        const a=vertex(i,k,d*s),b=vertex(i+1,k,d*s);
        if(old)crown.quad(old[0],old[1],b,a,col);
        old=[a,b];
      }
      const A=vertex(i,.736,0),B=vertex(i+1,.736,0);
      crown.tri(A,B,[0,0,.285*s],i%2?'!ffda39':'!ffffac');
      if(i%2===0)crown.beam(A,vertex(i,.84,0),.023,.019,'#fff276',5,false);
    }
  }
  crown.ell(0,0,0,.256,.256,.326,'!ffffcf',12,8);
  shine(crown,0,0,0,'#ffab24',2.97);
  shine(crown,0,0,0,'#ffde4a',1.53);
  for(let i=0;i<8;i++){
    const a=i*T/8+.16,m=crown.local(...at(a,1.24+.29*random(),random()*1.3-.68),-a);
    const radius=.065+.096*random();
    spark(m,0,0,0,radius,'!fff58b');
    spark(m.local(0,0,0,PI*.5),0,0,0,radius,'!fff58b');
    if(i%2)shine(m,0,0,0,'#ffdd4f',.43);
  }
};
