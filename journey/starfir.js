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
  // A separate sequence for needle and ornament detail leaves the tree's
  // silhouette, gifts and garland positions independent of mesh density.
  let detailSeed=642;
  const detail=()=>((detailSeed=Math.imul(detailSeed,1664525)+1013904223>>>0)/4294967296);
  const colors=new Map();
  function rgb(hex){
    if(!colors.has(hex)){
      const c=parseInt(hex.slice(1),16);
      colors.set(hex,[c>>16,(c>>8)&255,c&255]);
    }
    return colors.get(hex);
  }
  function gradient(m,a,b,c,first,second,third){
    m.sink.add(m.p(...a),m.p(...b),m.p(...c),rgb(first),rgb(second),rgb(third),m.kind);
  }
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
    const strips=wrap?13:16;
    for(const side of [-1,1]){
      const P=(x,y,z)=>[side*x,y,z];
      let last;
      for(let i=0;i<=strips;i++){
        const t=i*T/strips,b=.5-.5*cos(t),u=sin(t);
        const x=.042+b*.447;
        const y=wrap?.082+.111*b+.136*u:.102*b+.053*u+.045*side*b;
        const z=wrap?.019+.12*b+.037*u:.068*b+.197*u;
        const w=wrap?.048+.063*b:.053+.158*b;
        const dy=wrap?w*(.15+.34*u):w*(.91+.14*u),dz=wrap?w:w*(-.24+.37*u);
        const lo=P(x,y-dy,z-dz),mid=P(x,y+.027*b,z+.025*u);
        const hi=P(x,y+dy,z+dz),hem=P(x,y+.88*dy,z+.88*dz);
        if(last){
          const [a,d,c,e]=last;
          m.quad(lo,a,d,mid,fabric);
          m.quad(mid,d,e,hem,fabric);
          m.quad(hem,e,c,hi,wrap?edge:'!ffd579');
        }
        last=[lo,mid,hi,hem];
      }
      last=null;
      const steps=wrap?6:10;
      for(let i=0;i<=steps;i++){
        const t=i/steps,w=.056+.081*t;
        const x=.04+.23*t+.043*sin(5*t)+.091*t*t*side;
        const y=wrap?.049-.02*t+.055*sin(PI*t):-(.61+.059*side)*t;
        const z=wrap?.39*t:.084+.086*sin(6*t)+.205*t;
        const curl=.092*sin(5*t+side*.6);
        const a=P(x-w,y,z-curl),b=P(x+w,y+.067*t,z+curl);
        const edgePoint=P(x+w*.81,y+.061*t,z+.81*curl);
        if(last){
          const [c,d,l]=last;
          m.quad(l,edgePoint,b,d,wrap?edge:'!ffd579');
          if(i===steps){
            const e=P(x,wrap?y:y+.13,wrap?z-.075:z);
            m.tri(c,l,e,fabric);m.tri(a,c,e,fabric);m.tri(e,l,edgePoint,fabric);
          }else m.quad(c,a,edgePoint,l,fabric);
        }
        last=[a,b,edgePoint];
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
  env.block(X,Z,1.65,true);
  f.disc(.28,.033,.09,4.65,4.35,'#8195c4',48);
  gold.tube(0,.035,0,3.57,3.46,.085,'#cc9041',48);
  silk.disc(0,.123,0,3.36,3.36,'#91304a',48);
  gold.disc(0,.126,0,3.16,3.16,'#ffc478',48);
  silk.disc(0,.129,0,3.11,3.11,'#6c2439',48);
  const bark=as(f,'wood');
  bark.tube(0,.13,0,.54,.061,11.45,'#573024',16);
  // Scored bark and a hammered copper foot, visible from beneath the canopy.
  for(let i=0;i<32;i++){
    const a=i*T/32;
    const root=at(a,.53,.88),side=at(a+.12,.513,1.06);
    const seam=at(a+.06*sin(7*a),.485,1.57);
    bark.tri(root,side,seam,i%2?'#82402c':'#392326');
    bark.tri(side,seam,at(a+.093,.442,2.57),i%3?'#683728':'#45212b');
  }
  for(const y of [.19,.78,.86]){
    const r=.98-.295*(y-.13);
    gold.tube(0,y,0,r,r+.034,.031,'#ffcc55',20,0,false);
    gold.tube(0,y+.031,0,r+.034,r-.024,.034,'#f1a041',20,0,false);
  }
  for(let i=0;i<16;i++){
    const a=T*i/16;
    const base=gold.local(...at(a,.899,.452),-a);
    base.tri([0,.216,-.064],[.087,0,0],[0,-.21,.069],'#ffba55');
    base.tri([0,.216,-.064],[-.087,0,0],[0,-.21,.069],'#ffd574');
    spark(base,0,0,.047,.083,'!ffe796');
  }
  gold.tube(0,.13,0,.98,.75,.78,'#ad6431',16);
  function gift(x,z,s,yaw,n,h){
    const y=hypot(x,z)>3.6?.041:.13;
    const m=env.present?env.present(X+x,y,Z+z,yaw,s).mat('fabric'):silk.local(x,y,z,yaw,s);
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
      for(const side of [-1,1]){
        const x=side*.06,z=d*.46;
        tie.quad([x,0,z],[x+.01,0,z],[x+.01,h-.122,z],[x,h-.122,z],trim);
        tie.quad([x,h-.122,d*.487],[x+.01,h-.122,d*.487],
          [x+.01,h+.034,d*.487],[x,h+.034,d*.487],trim);
      }
    }
    tie.box(0,h-.038,0,.167,.154,.97,satin);
    tie.box(0,h-.034,0,1.079,.156,.133,satin);
    tie.box(-.06,h+.042,0,.012,.005,.95,trim);
    bow(tie.local(0,h+.037,0,.075,.96),true,satin,trim);
    // Gilt double rules on all four faces, and a tiny wax-sealed tag.
    for(let j=0;j<4;j++){
      const face=m.local(0,0,0,j*PI*.5),z=j%2?.504:.454,w=j%2?.414:.46;
      for(const y of [.044,h-.17])
        face.quad([-w,y,z],[w,y,z],[w,y+.012,z],[-w,y+.012,z],trim);
      for(const d of [-1,1]){
        const x=d*(w-.05);
        spark(face,x,.48*(h-.122),z,.056,trim);
      }
    }
    if(n!==2){
      const tag=m.local(0,h-.064,.5);
      tag.beam([0,0,0],[.118,-.101,.036],.009,.009,'#ffe48d',4,false);
      tag.quad([.083,-.093,.036],[.181,-.052,.036],[.264,-.224,.042],[.153,-.261,.042],'#ffe7b7');
      tag.ell(.175,-.154,.043,.044,.044,.015,'#de1339',6,3);
      spark(tag,.175,-.154,.06,.03,'!fff192');
    }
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
  // A matching pair of parcels facing the lane behind the tree.
  gift(-.92,-3.51,.88,3.39,1,.84);
  gift(-1.82,-3.18,.73,2.9,0,.56);
  shine(f,1.68,1.55,3.05,'#ffbf49',1.09);
  const shade=['#104334','#175647','#0d5143','#10564b'];
  const evergreen=['#1c7355','#21825d','#187a55','#177761','#14705b'];
  const shoot=['#42bf8a','#34ab83','#61c48f','#33ad80','#4ab77c','#65b980'];
  const buds=['#8ed398','#70ce92','#6ac99d','#add48f'];
  const sat=x=>max(0,min(x,1));
  const mix=(a,b,t)=>a+(b-a)*t;
  // A shoot has a rounded spine and two ranks of needles, brought to
  // individual points. The outer ranks curl up in the gaps between branches.
  const anchors=[];
  function spray(m,start,end,w,bright,outer){
    if(bright)anchors.push(m.p(...end));
    const [x,y,z]=start,[X,Y,Z]=end;
    const dx=X-x,dz=Z-z,len=hypot(dx,dz);
    const px=dz/len*w,pz=-dx/len*w;
    const lift=w*(.16+random()*.32);
    const col=pick(evergreen),top=pick(shoot),low=pick(shade);
    const point=(t,u,v)=>[x+t*dx+u*px,mix(y,Y,t)-lift*sin(PI*t)+v*w,z+t*dz+u*pz];
    const axial=point(.56,0,.39);
    for(const s of [-1,1]){
      const a=point(.35,s*.57,0),b=point(.76,s*.34,.015);
      const bottom=point(.55,0,-.33);
      gradient(m,start,a,axial,low,col,col);
      gradient(m,a,b,axial,col,top,col);
      gradient(m,axial,b,end,col,top,top);
      gradient(m,start,bottom,a,low,low,col);
      gradient(m,a,bottom,b,col,low,col);
      gradient(m,b,bottom,end,col,low,top);
      const turns=bright?7:6;
      for(let j=0;j<turns;j++){
        const t=.084+.739*(j+random()*.4)/turns,k=1-.64*t;
        const far=point(t+.23+random()*.13,s*(.9+random()*.66)*k,(random()*.82-.4)*k);
        const base=point(t,s*.11,.14);
        const edge=point(t+.125,s*.41,.09+random()*.09);
        const tint=bright&&detail()<.15?buds[floor(detail()*buds.length)]:top;
        if(bright||j%2)gradient(m,base,edge,far,low,col,tint);
        // The outer sprays are serrated along both sides of the rachis.
        // Keep the lighter tips thin, so only the exposed shoots catch a glint.
        if(outer){
          const tooth=point(t+.085,s*.61*k,.073);
          const tint=buds[(j+(s>0?2:0))%buds.length];
          const tip=point(t+.174+j*.013,s*(1.32+.37*cos(j*3+s))*k,(.42+.39*sin(j*1.8+s))*k);
          gradient(m,edge,tooth,tip,col,top,tint);
        }
        // A narrow second rank curls down from the spine. Each needle
        // emerges from the previous blade so that no bright shards detach.
        const underside=point(t+.088,s*.39,-.25);
        const barb=point(t+.17+detail()*.18,s*(1.23+.64*detail())*k,-(.48+detail()*.33)*k);
        if(bright&&(outer||j%2))gradient(m,edge,underside,barb,col,low,tint);
        if(outer&&j%2===0){
          const fork=point(t+.17,s*.78*k,-.36*k);
          const needle=point(t+.262,s*1.175*k,-.87*k);
          gradient(m,underside,fork,needle,low,col,buds[(j+1)%4]);
        }
        if(bright&&(j===1||j===5)){
          const spike=point(t+.27+detail()*.11,s*(1.11+.71*detail())*k,(.32+detail()*.7)*k);
          gradient(m,base,edge,spike,col,top,tint);
        }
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
      const u=width*cos(a)*k,v=r*sin(a)*k,h=thick*random()*.43-v*.18;
      A.push([x+u*.68,y+h-thick*.18,z+v*.74]);
      B.push([x+u,y+h+thick*.14,z+v]);
      C.push([x+u*.74,y+h+thick*.57,z+v*.76]);
    }
    for(let j=0;j<n;j++){
      const i=(j+1)%n;
      gradient(m,base,A[j],A[i],'#819ccc','#cbdaf8','#cbdaf8');
      gradient(m,A[j],B[j],B[i],'#adc6ec','#ddecff','#c7dfff');
      gradient(m,A[j],B[i],A[i],'#adc6ec','#c7dfff','#afc3e8');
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
    for(const [v,w,d] of [[0,.22,.18],[.34,.51,.24],[.65,.39,.183],[.87,.18,.1],[1,0,0]]){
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
      const v=.425+j*.05;
      const [x,h,z]=core(v),w=(1.21-v)*size;
      for(const s of [-1,1]){
        const start=[x,h-(.247-.18*v)*size,z];
        const elbow=[x+s*.17*w,h-.171*size,z+.121*size];
        const tip=[x+s*(.77+.22*sin(i+j))*w,h-(.25+.114*cos(i*4+j))*size,z+.575*size];
        gradient(m,start,elbow,tip,dark,dark,green);
        const spur=[tip[0]-s*.34*w,tip[1]-.082*size,tip[2]+.104*size];
        gradient(m,start,elbow,spur,dark,green,shoot[(i+j)%shoot.length]);
        if(y<4.65){
          // Fine trailing growth under the widest bottom branches.
          const joint=[x+s*.21*w,h-.185*size,z+.275*size];
          if(y<3.82&&j>3){
            // A single terminal bud forks into two downward tufts.
            const tipY=h-(.39+.113*sin(i+2*j))*size;
            const tipZ=z+(.47+.071*sin(i*.7+j))*size;
            const base=[x+s*.57*w,tipY,tipZ];
            const curl=[x+s*.64*w,tipY-.032*size,tipZ+.154*size];
            const colour=shoot[(i+j+1)%shoot.length];
            gradient(m,joint,base,curl,dark,green,colour);
            for(let l=0;l<3;l++){
              const tooth=[x+s*(.38+l*.28)*w,tipY-(.135+.059*sin(j+l))*size,tipZ+(.175-l*.06)*size];
              gradient(m,base,curl,tooth,green,colour,buds[(j+l)%4]);
            }
          }
          for(let k=0;k<2;k++){
            const tooth=[x+s*(.45+.38*k)*w,h-(.42+.079*sin(j+i))*size,z+(.46-.11*k)*size];
            gradient(m,elbow,joint,tooth,dark,green,shoot[(i+j+k)%shoot.length]);
          }
        }
      }
    }
    if(y<2.47){
      // Short, down-turned sprays obscure the join with the trunk at eye level.
      for(let j=0;j<6;j++){
        const v=.23+j*.047;
        const [x,h,z]=core(v);
        for(const side of [-1,1]){
          const leaf=(u,t,b)=>[x+u*side*size,h-b*size,z+t*size];
          const base=leaf(.145,0,.124),fold=leaf(.297,.19,.29);
          const edge=leaf(.68+.17*sin(i+j),.47,.399+.123*cos(j+2*i));
          gradient(m,base,fold,edge,dark,green,shoot[j]);
          gradient(m,base,fold,leaf(.48,.63,.51+.063*sin(j)),dark,green,green);
          gradient(m,leaf(.02,.113,.2),fold,leaf(.293,.595,.445),dark,dark,green);
        }
      }
    }
    for(let j=0;j<8;j++){
      const v=.317+j*.068+random()*.05,s=j%2===0?1:-1;
      const root=core(v),end=core(min(1,v+.18+random()*.12));
      end[0]+=s*(.42+random()*.43)*(1.37-v)*size;
      end[1]+=(random()-.52)*.68*size;
      end[2]+=(random()-.37)*.26*size;
      spray(m,root,end,(.31-.118*v)*size,j>2,y<5.4&&j>4);
    }
    const end=core(1);end[2]+=.176*size;end[1]+=(.16*t-.16)*size;
    spray(m,core(.69),end,.235*size,true,y<7.82);
    if(random()<.55&&y<11.3){
      const sm=snow.local(0,y,0,-a);
      const [x,h,z]=core(.826),k=(.86+random()*.38)*size;
      const sx=x+(random()-.5)*.29*size;
      drift(sm,[sx,h+.146*size,z],.53*k,.45*k,.221*k);
      const side=random()>.5?1:-1;
      drift(sm,[sx+side*.29*k,h+.122*size,z+.168*k],.335*k,.268*k,.167*k);
    }
  }
  // Five colours of blown glass with shaded lacquer beneath the gold leaf.
  // A vertical bail is supported by a slender offshoot of a real branch.
  const lacquer=[
    ['#b40839','#fc143b','#ff7376'],['#c9571e','#ffb035','#ffdf7a'],
    ['#10498f','#0dc7ce','#79faf1'],['#a30b4a','#eb2158','#ff6881'],
    ['#bd8393','#ffdfac','#fff2dd']
  ];
  function suspend(m,r){
    let best=Infinity,anchor;
    for(const [x,y,z] of anchors){
      const h=(y-m.y)/r;
      if(h<1.86||h>4.65)continue;
      const u=(x-m.x)/r,v=(z-m.z)/r;
      const score=u*u+v*v+.37*(h-2.69)**2;
      if(score<best){
        best=score;
        anchor=[(u*m.a+v*m.b)/r,h,(v*m.a-u*m.b)/r];
      }
    }
    // Fallback to a central limb if a future silhouette omits an entire tier.
    const [x,y,z]=anchor||[0,2.7,-hypot(m.x-X,m.z-Z)/r];
    const leaf=as(m,'pine');
    const len=hypot(x,z)||1,tx=z/len,tz=-x/len;
    const stem=(t,d,l)=>[x*(1-t)+d*tx,y-.11*t-.21*sin(PI*t)+l,z*(1-t)+d*tz];
    const tip=stem(1,0,0);
    leaf.beam(stem(0,0,0),stem(.54,0,0),.101,.069,'#195a37',5,false);
    leaf.beam(stem(.54,0,0),tip,.069,.039,'#288364',5,false);
    for(const side of [-1,1])for(let j=0;j<6;j++){
      const t=j*.142,w=side*(.82-.44*t)*(.66+detail()*.51);
      const a=stem(t,0,0),b=stem(t+.18,.28*w,.023),c=stem(t+.34,w,detail()*.72-.32);
      gradient(leaf,a,b,c,'#144437','#247453','#5aad73');
      gradient(leaf,a,b,stem(t+.26,w*.48,.34),'#184538','#287856','#379868');
    }
    m.beam(tip,[0,1.39,0],.031,.03,'!ffcf67',4,false);
    // Scalloped crimp, rolled top edge and a real open wire loop.
    m.tube(0,.933,0,.296,.203,.183,'#ffc244',10,0,false);
    m.tube(0,1.099,0,.242,.218,.066,'#ffdb72',10,0,false);
    m.disc(0,1.165,0,.218,.218,'#ffcd65',10);
    for(let j=0;j<10;j++){
      const a=j*T/10;
      m.tri(at(a,.297,.965),at(a+.56,.297,.965),at(a+.28,.442,.911),'#ffa832');
    }
    let old;
    for(let i=0;i<=8;i++){
      const a=i*T/8,x=cos(a),y=sin(a);
      const p=[x*.164,1.283+y*.164,0],q=[x*.113,1.283+y*.113,0];
      if(old)m.quad(...old,q,p,'!ffdb82');
      old=[p,q];
    }
  }
  function ornament(a,y,r,n){
    const m=f.local(...at(a,surfaceRadius(y)+r*.73,y),-a,r);
    const paint=as(m,'glass'),metal=as(m,'gold');
    const tones=lacquer[n],segments=16;
    let prev;
    for(let j=0;j<=10;j++){
      const lat=PI*(j/10-.5),h=sin(lat);
      const row=Array.from({length:segments},(_,i)=>at(T*i/segments,cos(lat),1.018*h));
      const tone=j<=2?tones[0]:j>=7?tones[2]:tones[1];
      if(prev)for(let i=0;i<segments;i++){
        const k=(i+1)%segments,[lower,t]=prev;
        if(j>1)gradient(paint,lower[i],lower[k],row[k],t,t,tone);
        if(j<10)gradient(paint,lower[i],row[k],row[i],t,tone,tone);
      }
      prev=[row,tone];
    }
    suspend(metal,r);
    // Foil follows spherical coordinates, including on the hidden side.
    // Alternate enamel scallops, snow crystals and a chain of diamonds.
    const foil=(u,v)=>at(u,1.027*cos(v),1.042*sin(v));
    const trim=n===4?'#ffaf3e':'!ffe193';
    const scallop=n===1||n===3;
    for(const side of [-1,1]){
      let old;
      for(let i=0;i<=24;i++){
        const u=i*T/24;
        const y=scallop?.29+.15*cos(6*u)+.09*side:.525+.046*cos(8*u);
        const p=foil(u,side*y),q=foil(u,side*(y+.065));
        if(old)metal.quad(...old,q,p,side<0?trim:'#ffb33d');
        old=[p,q];
      }
    }
    for(let j=0;j<8;j++){
      const u=T*j/8;
      if(!scallop&&j%4===0){
        for(let i=0;i<6;i++){
          const a=i*PI/3;
          const P=(x,y)=>foil(u+x*cos(a)+y*sin(a),y*cos(a)-x*sin(a));
          metal.quad(P(-.027,0),P(.027,0),P(.023,.35),P(-.023,.35),trim);
          for(const d of [-1,1])metal.quad(P(0,.197),P(.113*d,.28),P(.113*d,.227),P(0,.147),trim);
          metal.tri(P(-.064,.313),P(.064,.313),P(0,.41),'!fff5ca');
        }
      }else{
        const h=scallop?.085:0;
        const v=scallop&&j%2?.068:.142;
        for(const d of [-1,1]){
          metal.tri(foil(u,h),foil(u+d*.1,h),foil(u,h+v*1.51),'!ffefa1');
          metal.tri(foil(u,h),foil(u+d*.1,h),foil(u,h-v*1.51),'#ffbf50');
        }
      }
    }
    spark(m.local(-.384,.48,.831,.412),0,0,0,.229,'!fffce6');
    m.ell(-.184,.598,.803,.057,.065,.05,'!fffacc',5,2);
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
      const stone=as(sb,'glass');
      stone.ell(0,0,.19,.066,.085,.051,'#1ebfb0',7,4);
      spark(sb,-.025,.025,.241,.062,'!fffadb');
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
      const m=gold.local(...at(a2,R+.019,Y-.049),-a2);
      const size=(.061+random()*.027)*(1.12-.032*y);
      m.ell(0,0,0,size*.86,size*1.13,size*.86,'!fff9bf',7,3);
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
      const t=(k+.36+random()*.29)/count;
      const [a1,y]=locus(t,outer);
      const r=(.172+random()*.107)*(1.1-.026*y);
      // Leave breathing room above the rosettes at either end.
      const clearance=max(0,.753-min(t,1-t)*span);
      const pos=y+.69+random()*.416+sin(5.6*a1+.37*y)*.166+clearance*.68;
      if(pos<10.74)ornament(a1,pos,r,[0,1,3,2,1,0,4,2][counter++%8]);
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
  // The smallest glints float just clear of the boughs, distinct from
  // the wired lights and the much heavier crystal pendants.
  for(let i=0;i<29;i++){
    const a=i*2.4+.82,y=1.74+i*.351+.26*detail();
    const m=gold.local(...at(a,surfaceRadius(y)+.33+.52*detail(),y),-a);
    const radius=.042+.049*detail();
    spark(m,0,0,0,radius,'!fff9bb');
    spark(m.local(0,0,0,PI*.5),0,0,0,radius,'!ffe986');
    shine(m,0,0,0,'#ffb737',.27+.22*detail());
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
  // The same five-leaf rosette is inlaid on both sides of the topper.
  for(const side of [-1,1]){
    const face=crown.local(0,0,0,side<0?PI:0);
    for(let i=0;i<5;i++){
      const a=T*i/5;
      const ray=(x,y,z)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z];
      const tip=ray(0,.674,.109),base=ray(0,.131,.316);
      for(const d of [-1,1]){
        const flank=ray(d*.088,.322,.268);
        face.tri(base,flank,tip,d===1?'#f69319':'!fff8ad');
        face.tri(base,ray(d*.046,.335,.281),ray(0,.51,.195),'!fffde9');
      }
      face.ell(...ray(0,.94,.02),.04,.04,.04,'!ffffcc',5,3);
    }
    face.ell(0,0,.269,.219,.219,.093,'#f49122',12,5);
    face.ell(0,0,.319,.168,.168,.105,'!ffffcd',12,5);
    spark(face,0,0,.426,.246,'!ffffff');
  }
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
