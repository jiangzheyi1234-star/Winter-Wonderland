// Alpine forest. Each seed has its own sequence, independent of placement order.
(() => {
  'use strict';
  const {sin,cos,PI} = Math, TAU=2*PI;
  function random(seed) {
    let k=(seed|0)^0x76e45b29;
    return () => {
      k=(k+0x9e3779b9)|0;
      let x=Math.imul(k^(k>>>16),0x21f0aaad);
      x=Math.imul(x^(x>>>15),0x735a2d97);
      return ((x^(x>>>15))>>>0)/4294967296;
    };
  }
  function trunk(g,r,h,c) {
    g.tube(0,-.66,0,r,.65*r,h+.66,c,6,0,false);
    // Splayed roots fade into the surrounding meadow, including on slopes.
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      const p=[2*r*cos(a),-.10,2*r*sin(a)], t=[.55*r*cos(a),r*2,.55*r*sin(a)];
      const l=[r*cos(a-.8),-.22,r*sin(a-.8)], b=[r*cos(a+.8),-.22,r*sin(a+.8)];
      g.tri(l,t,p,c);g.tri(p,t,b,c);
    }
  }

  const rotate=(d,y,a)=>[d*cos(a),y,d*sin(a)];
  const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
  const add=(p,q)=>p.map((v,i)=>v+q[i]);
  const raise=(p,y)=>[p[0],p[1]+y,p[2]];
  const material=(g,name)=>g.mat?.(name)||g;
  const bark='#574057';
  // Grow a laden branch along a bent spine. Each lateral shoot keeps a strip
  // of dark needles beneath its cushion of snow and falls at a different angle.
  function bough(g,r,f,y,a,span,close){
    const pine=material(g,'pine'),snow=material(g,'snow');
    const dx=cos(a),dz=sin(a),bias=(r()-.5)*.38;
    const w=span*(.235+.136*r())+.085;
    const arc=(.41+.19*r())*span+.146*f;
    const up=(.067+.118*r())*span + f*f*.13;
    const thickness=(.118+.086*span)*(.85+.45*r());
    const roll=(r()-.5)*.25,reach=.80+.165*r(),light=.88+.12*r();
    function point(u,v,h){
      const d=v*w+span*bias*u*u;
      const bend=arc*u*(1.64-.64*u)-up*u**4;
      const weight=w*(.112*v*v+roll*v);
      return [dx*span*u-dz*d,y-bend-weight+h*thickness,dz*span*u+dx*d];
    }
    const emit=(m,A,B,C)=>m.sink.add(A[0],B[0],C[0],A[1],B[1],C[1],m.kind);
    const leaf=(u,v,h,k)=>[pine.p(...point(u,v,h)),[12+75*k,39+118*k,51+91*k]];
    const cap=(u,v,h,k)=>[snow.p(...point(u,v,h)),[139+116*k,169+86*k,206+49*k]];
    // A second highlight just above the blue reflected edge rounds the drift
    // even when viewed from underneath. Occlusion fades towards the crown.
    const sections=close?[.04,.34,.59,.77,.918]:[.025,.47,.818];
    let row;
    for(const t of sections){
      const u=reach*t,profile=.14+.87*sin(PI*t)**.56,H=profile*(.78+.42*r());
      const W=profile*(.98+.22*r()),L=light*(.08+.89*Math.sqrt(t));
      const next=[cap(u,0,H,L)];
      for(const sign of [-1,1]){
        const v=sign*W*(.81+.34*r());
        const b=u*(.99+.069*r());
        next.push(cap(b,.73*v,.78*H,L*.96));
        next.push(cap(b,v,.17*H,L*.68));
        if(close)next.push(cap(b-.012,.84*v,-.08,L*.13));
      }
      if(!row){row=next;continue;}
      for(const sign of [-1,1]){
        const n=close?3:2,base=sign===1?n:0;
        for(let j=0;j<n;j++){
          const l=j?base+j:0,k=base+j+1;
          emit(snow,row[l],row[k],next[k]);
          emit(snow,row[l],next[k],next[l]);
        }
      }
      row=next;
    }
    const toe=cap(reach,0,.081,.71*light);
    const low=leaf(.49,0,-.65,.02),stem=leaf(.03,0,-.24,0),tip=leaf(1,0,-.07,.81);
    for(const sign of [-1,1]){
      const n=close?3:2,base=sign===1?n:0;
      for(let j=0;j<n;j++)emit(snow,row[j?base+j:0],row[base+j+1],toe);
      const flank=leaf(.49,.88*sign,-.09,.27);
      emit(pine,stem,low,flank);emit(pine,flank,low,tip);
      emit(pine,flank,toe,tip);
      const count=close?7:4;
      for(let j=0;j<count;j++){
        const t=(j+.39+.35*r())/count;
        const u=.05+t*.77,W=(.65+.48*sin(PI*t)-.49*t)*sign;
        const root=leaf(u,.45*W,-.15-.21*r(),.05);
        const joint=leaf(u+.064,.71*W,-.033,.31);
        const end=leaf(u+.128,.52*W,-.09,.16);
        const d=.94+.57*r(),drop=.16+.79*r();
        const k=.57+.37*r();
        const distal=leaf(u+.121+.155*r(),W*d,-drop,k);
        emit(pine,root,joint,distal);emit(pine,joint,end,distal);
        const curl=leaf(u+.209+.11*r(),W*.84,-drop-.41,.62);
        const split=leaf(u+.11,W*.81,-drop*.48,.28);
        emit(pine,end,curl,split);
        if(close&&j>1){
          const barb=leaf(u+.154,W*d*.88,-drop*.71,.51);
          emit(pine,joint,barb,leaf(u+.197,W*(d+.168),-.49*drop,.89));
          emit(pine,split,barb,leaf(u+.215,W*(d+.045),-drop-.39,.94));
          emit(pine,split,barb,leaf(u+.281,W*1.11,-drop-.58,.72));
          emit(pine,split,end,leaf(u+.286,W*.574,-drop*.72,.58));
        }
        // Little pockets of snow where two sprays meet, separate from the
        // upper drift. The short lower edge catches light from the snowfield.
        if(j>0&&j%2===0&&t<.87){
          const P=cap(u,.48*W,.28,.43),Q=cap(u+.113,W*1.05,.69,.96);
          const A=cap(u+.043,W*1.24,-.01,.43),B=cap(u+.209,W*1.01,-.12,.61);
          const C=cap(u+.171,W*.51,-.09,.23);
          emit(snow,P,A,Q);emit(snow,Q,A,B);emit(snow,P,Q,C);emit(snow,C,Q,B);
        }
      }
    }
  }
  function heroFir(g,r,close){
    const wood=material(g,'wood'),snow=material(g,'snow');
    const height=.95+r()*.065,width=.91+.13*r(),phase=r()*TAU;
    const root=2.48*height;
    wood.tube(0,-.63,0,.26,.144,root+1.35,bark,10,0,false);
    wood.tube(0,root+.72,0,.15,.027,4.72*height,bark,8,0,false);
    for(let i=0;i<5;i++){
      const a=i*TAU/5+phase,t=rotate(.5+r()*.3,-.08,a);
      wood.beam([0,.51,0],t,.15,.062,bark,5,false);
      snow.ell(t[0]*.55,.024,t[2]*.55,.46,.13,.22,'#d3e3ff',6,3,a);
    }
    // The coarse and finely modelled trees share a low bark skirt at eye
    // height. Narrow flakes break the vertical line above the root flare.
    for(let i=0;i<14;i++){
      const a=phase+i*TAU/14;
      const p=rotate(.258,.014,a),q=rotate(.254,.169,a+.191);
      const t=rotate(.216,1.17+.69*sin(2*a),a+.079);
      const mid=rotate(.244,.68+.16*cos(3*a),a+.148);
      wood.tri(p,q,mid,i%2?'#74516a':'#372d47');
      wood.tri(p,t,mid,i%2?'#8f655c':'#463250');
    }
    const count=close?74:58;
    for(let i=0;i<count;i++){
      const t=i/(count-1),f=t*(.758+.242*t);
      const y=root+height*5.33*f+(r()-.5)*.422;
      const a=phase+2.39996*i+r()*.28;
      const widthAtY=width*(.33+2.16*(1-f**1.24));
      bough(g,r,f,y,a,widthAtY*(.8+.35*r()),close);
    }
    // Stagger the small top shoots on the trunk, then taper to one bud.
    const top=height*7.94,pine=material(g,'pine');
    for(let j=0;j<13;j++){
      const a=j*2.4+phase,v=j/12,d=.65-.46*v;
      const y=top-.87+.899*v;
      const root=[0,y+.11,0],crest=rotate(.46*d,y+.18,a);
      const end=rotate(d,y-.23+.24*v,a);
      for(const s of [-1,1]){
        const b=rotate(.62*d,y-.125+.16*v,a+.61*s);
        snow.tri(root,crest,b,'#afc7ef');
        snow.tri(crest,end,b,'#def0ff');
        pine.tri(root,end,b,'#295465');
        pine.tri(end,b,rotate(.93*d,y-.31+.3*v,a+.43*s),'#357374');
      }
    }
    snow.ell(0,top+.059,0,.089,.218,.103,'#e4f0ff',6,3);
  }

  // Beyond the town each branch uses a small fan with the same vertex
  // lighting and staggered tips, rather than a stack of concentric cones.
  function spruce(g,r){
    const snow=material(g,'snow'),pine=material(g,'pine');
    const h=.88+r()*.22,w=.84+r()*.24,phase=TAU*r();
    const wood=material(g,'wood');
    wood.tube(0,-.54,0,.26,.057,7.59*h+.6,bark,6,0,false);
    const n=26;
    for(let i=0;i<n;i++){
      const a=phase+2.4*i+.31*r(),t=i/n,f=t*(.742+.258*t);
      const rad=w*(2.57-2.15*f**1.38)*(.78+r()*.42);
      const y=h*(2.19+5.1*f)+r()*.54-.23;
      const d=.22+rad*(.32+.14*r()),width=.44+.24*r();
      const vert=(u,v,h)=>snow.p(...rotate(rad*u,y-d*(u+h),a+width*v));
      const P=vert(.034,0,-.28),M=vert(.64,0,-.37);
      const A=vert(.67,-1,.16),B=vert(.67,1,.14);
      const T=vert(.96,-.21,-.05),V=vert(.94,.25,-.03);
      const inner=[87,136,178],edge=[136,174,212],top=[227,239,255];
      snow.sink.add(P,M,A,inner,top,edge,snow.kind);snow.sink.add(M,A,T,top,edge,edge,snow.kind);
      snow.sink.add(P,M,B,inner,top,edge,snow.kind);snow.sink.add(M,B,V,top,edge,edge,snow.kind);
      snow.sink.add(M,T,V,top,edge,edge,snow.kind);
      const leaf=(X,Y,Z)=>pine.sink.add(X,Y,Z,[8,40,61],[26,86,94],[30,105,111],pine.kind);
      const low=vert(.56,0,.34);
      for(const s of [-1,1]){
        const side=s<0?A:B,end=s<0?T:V;
        const spur=vert(.87+.12*r(),.87*s,.17+.19*r());
        leaf(P,side,low);leaf(side,end,spur);
        leaf(low,end,vert(.99,.52*s,.33+.29*r()));
      }
      leaf(T,V,vert(1.06,0,.16));
    }
    snow.ell(0,7.08*h,0,.208,.58*h,.208,'#dae9ff',6,3);
  }
  // Winter trees are open through the centre. The horizontal limbs have their
  // own thin strip of frost, and tapered bifurcations keep the silhouette airy.
  function limb(g,p,q,w,v,color){
    const a=Math.atan2(q[2]-p[2],q[0]-p[0])+PI/2;
    const edge=(point,d)=>add(point,rotate(d,0,a));
    const l=edge(p,w),b=edge(p,-w),e=raise(p,-w);
    const m=edge(q,v),c=edge(q,-v),h=raise(q,-v);
    const frost=q[1]-p[1]>Math.hypot(q[0]-p[0],q[2]-p[2])?'#9089ae':'#d4defb';
    if(v){
      material(g,'snow').quad(l,b,c,m,frost);g.quad(l,m,h,e,color);g.quad(b,c,h,e,color);
    }else{
      g.tri(l,b,q,frost);g.tri(l,q,e,color);g.tri(b,q,e,color);
    }
  }
  // Birch and juniper tips carry a narrow mantle, not a solid clump.
  // The last two boughs fork repeatedly and stay visible through the snow.
  function tuft(g,p,q,palette,r,close){
    const snow=material(g,'snow'),mid=mix(p,q,.5);
    const a=Math.atan2(q[2]-p[2],q[0]-p[0]);
    const width=.13+.068*r(),length=close?.8:.68;
    const profile=(t,u,h)=>add(mix(mid,q,2*length*(t-.5)),rotate(width*u,width*h,a+PI/2));
    const [low,rim,white]=palette;
    const root=profile(.01,0,.09),tip=profile(.95,0,0);
    const top=profile(.43,0,1.35),bottom=profile(.49,0,-.47);
    for(const s of [-1,1]){
      const l=profile(.23,.72*s,.19),b=profile(.59,s,.24),m=profile(.86,.55*s,.13);
      snow.tri(root,l,top,rim);snow.tri(l,b,top,white);
      snow.tri(top,b,m,white);snow.tri(m,top,tip,rim);
      snow.tri(root,bottom,l,low);snow.quad(bottom,l,b,m,rim);snow.tri(bottom,m,tip,low);
    }
    if(!close)return;
    const wood=material(g,'wood');
    for(const s of [-1,1]){
      for(let k=0;k<2;k++){
        const start=mix(p,q,.47+.39*k);
        const yaw=a+s*(.18+r()*.88),size=.31+.44*r();
        const elbow=add(start,rotate(size*.73,size*(.19+.77*r()),yaw));
        const end=add(elbow,rotate(size*.61,.22+.43*r(),yaw+.21*s));
        limb(wood,start,elbow,.044,.027,bark);
        limb(wood,elbow,end,.027,0,bark);
        for(let i=0;i<2;i++){
          const d=add(elbow,rotate(size*(.37+.38*r()),.15+.28*r(),yaw+(i-.5)*1.86));
          limb(wood,mix(elbow,end,r()*.58),d,.018,0,bark);
        }
        const v=mix(start,elbow,.73);
        if(k===0)snow.ell(v[0],v[1]+.054,v[2],.16,.085,.106,white,5,3,yaw);
      }
    }
  }
  const palette={
    green:['#2f6679','#76a9ba','#a9ced6'],
    autumn:['#8f3a5b','#fa764f','#ffbf65'],
    snow:['#668ab3','#afc6f6','#e2f3ff']
  };
  // Small winter cherry sprays. Dark twigs are visible through the gaps,
  // with individual five-petal flowers facing out around each split.
  function cherry(g,r){
    const close=Math.abs(g.x)<23&&g.z>39;
    const wood=material(g,'wood'),frost=material(g,'snow');
    const bark='#683951',branch='#85485d',snow='#ebedff';
    const tones=[[[110,55,108],[168,81,148],[221,147,192]],
      [[127,62,125],[214,126,172],[255,195,209]],
      [[134,66,113],[194,104,150],[254,165,181]],
      [[163,92,140],[246,150,175],[255,228,229]]];
    const wash=(a,b,c,p,q,t)=>g.sink.add(g.p(...a),g.p(...b),g.p(...c),p,q,t,14);
    const h=3.35,phase=TAU*r();
    trunk(wood,.31,1.64,bark);
    const junction=[-.09,1.59,.08],bend=[.23,2.76,0],peak=[-.19,4.38,.18];
    wood.beam([0,1.34,0],bend,.223,.148,bark,8,false);
    wood.beam(bend,peak,.16,.056,branch,7,false);
    function flower(P,a,t,size,p,full){
      const u=cos(a),v=sin(a),s=sin(t),c=cos(t);
      const at=(w,b,d)=>[P[0]+size*(w*u+(d*c-b*s)*v),P[1]+size*(c*b+s*d),P[2]+size*((d*c-b*s)*u-w*v)];
      const offset=TAU*r();
      for(let j=0;j<5;j++){
        const th=j*TAU/5+offset,x=cos(th),y=sin(th),H=.94+.17*r();
        const q=at(x*H,y*H,.37),m=at(.65*x-.35*y,.65*y+.35*x,.16),l=at(.65*x+.35*y,.65*y-.35*x,.16);
        if(full){
          const tip=at(.8*x-.18*y,.8*y+.18*x,.38);
          wash(P,l,q,p[0],p[1],p[2]);wash(P,q,tip,p[0],p[2],p[2]);wash(P,tip,m,p[0],p[2],p[1]);
          wash(P,m,at(.53*x-.53*y,.53*y+.53*x,.28),p[0],p[1],p[1]);
        }else wash(P,l,m,p[0],p[1],p[2]);
      }
      if(full)g.tri(at(-.19,-.15,.17),at(.18,-.1,.17),at(.02,.22,.17),'!ffe288');
    }
    function spray(tip,a,size){
      // Narrow, overlapping umbels instead of a closed mass of foliage.
      const n=close?6:3;
      for(let i=0;i<n;i++){
        const dir=a+i*2.39+.33*r(),radius=size*(.33+.36*r());
        const side=add(tip,rotate(radius,size*(.43*r()-.14),dir));
        limb(wood,tip,side,.029*size,0,branch);
        const p=tones[(r()*3)|0],w=size*(.28+.21*r());
        const q=raise(side,.034),crest=raise(q,.38*w);
        const run=close?10:6,ring=[];
        for(let k=0;k<run;k++){
          const v=dir+TAU*k/run;
          ring.push(add(q,rotate(w*(k%2?.68:1.08),(.4*r()-.35)*w,v)));
        }
        for(let k=0;k<run;k++){
          const l=ring[k],b=ring[(k+1)%run];
          wash(side,b,l,p[0],p[1],p[0]);
          wash(crest,l,b,p[2],p[1],p[1]);
          if(close&&k%3===0){
            const mid=mix(crest,l,.63);
            frost.tri(raise(crest,.016),raise(mid,.018),raise(mix(crest,b,.77),.014),snow);
          }
        }
        if(!close)continue;
        const count=5;
        for(let k=0;k<count;k++){
          const angle=dir+k*TAU/count;
          const center=add(side,rotate(w*(.7+.36*r()),w*(-.1+.36*r()),angle));
          const phi=(r()-.5)*1.82;
          flower(center,PI*.5-angle,phi,w*(.35+.36*r()),tones[(r()*4)|0],true);
          const outer=add(center,rotate(w*.23,-w*.085,angle));
          limb(wood,q,center,.012,0,branch);
          flower(outer,PI*.5-angle,-.5+r(),w*(.23+.31*r()),tones[3],false);
        }
        if(i===2||i===4){
          const drop=raise(side,-.23-.16*cos(a*3+i)),jewel='!fff2b3';
          wood.beam(side,drop,.008,.007,'#edbe90',4,false);
          g.ell(...drop,.032,.057,.032,jewel,5,3);
          g.glow(...drop,'#ffa463',.31);
          g.sink.lights.at(-1).twinkle=true;
        }
        if(i%2===0)frost.ell(...raise(crest,.008),.55*w,.16*w,.47*w,snow,7,3);
      }
    }
    for(let i=0;i<7;i++){
      const a=phase+i*2.4,d=(2.22+.55*r())*(1-.061*i),y=h-.47+i*.28+r()*.34;
      const start=i<2?junction:i<5?bend:mix(bend,peak,.65);
      const mid=rotate(.52*d,y-.59,a),end=rotate(d,y,a-.2),fork=rotate(.87*d,y+.52,a+.35);
      limb(wood,start,mid,.147-i*.011,.097-i*.009,bark);
      limb(wood,mid,end,.086,.024,bark);
      limb(wood,mid,fork,.06,.018,branch);
      const sprig=add(mix(mid,end,.54),rotate(.72,.62,a-.78));
      limb(wood,mix(mid,end,.54),sprig,.042,0,branch);
      spray(end,a-.16,1.01);spray(fork,a+.27,.94);
      if(close)spray(sprig,a,.68);
    }
    spray(peak,0,.95);
  }
  function crown(g,type,r){
    const p=palette[type]||palette.snow;
    const wood=material(g,'wood');
    const phase=TAU*r(),h=3.67+r()*.6;
    const color=type==='snow'?'#455075':'#5a394c';
    trunk(wood,.277,h*.71,color);
    wood.beam([0,h*.65,0],[.15,h+.79,-.18],.21,.036,color,5,false);
    for(let i=0;i<5;i++){
      const a=phase+i*2.4, d=2.28*(.84+.34*r())*(1-i*.082);
      const y=h+(i*.26-.68)+r()*.45;
      const start=[0,1.4+i*.25,0],mid=rotate(.53*d,y-.6,a);
      const end=rotate(d,y,a-.23),fork=rotate(.87*d,y+.53,a+.33);
      limb(wood,start,mid,.165-i*.012,.107-i*.01,color);
      limb(wood,mid,end,.094,0,color);
      limb(wood,mid,fork,.08,0,color);
      limb(wood,mix(mid,end,.55),rotate(1.22*d,y+.19,a-.42),.061,0,color);
      limb(wood,mix(mid,fork,.57),rotate(1.1*d,y+.53,a+.52),.039,0,color);
      limb(wood,mix(start,mid,.73),rotate(.56*d,y+.45,a+.85),.055,0,color);
      limb(wood,mix(mid,fork,.39),rotate(.66*d,y+.86,a+.04),.041,0,color);
      const close=Math.abs(g.x)<24&&Math.abs(g.z)<49;
      tuft(g,mid,i%2?fork:end,p,r,close);
      if(i%2||close)tuft(g,mid,i%2?end:fork,p,r,close);
    }
    limb(wood,[.11,h+.36,-.15],[.09,h+1.87,-.35],.08,0,color);
    for(let i=0;i<3;i++)
      limb(wood,[.11,h+.75,-.2],rotate(1.04,h+1.24+r()*.62,phase+i*2.4),.048,0,color);
  }
  window.tree=function(g,type,seed){
    const r=random(seed);
    if(type==='hero')heroFir(g,r,true);
    else if(type==='fir'&&g.s>.5&&Math.abs(g.x)<24&&g.z>-9&&g.z<42)heroFir(g,r,false);
    else if(type==='fir')spruce(g,r);
    else if(type==='rose')cherry(g,r);
    else crown(g,type,r);
  };

  // Melting snow exposes dry seed heads, holly and snowdrops along the path.
  function snowTuft(g,r){
    const pts=[],x=r()-.5,z=r()-.5,w=.17+.23*r();
    const snow=material(g,'snow');
    for(let i=0;i<7;i++)pts.push(add([x,-.04,z],rotate(w*(.85+.4*r()),0,i*TAU/7)));
    for(let i=0;i<7;i++)
      snow.tri(pts[i],pts[(i+1)%7],[x,w*.51,z],i%2?'#d3dff8':'#e1ebff');
  }
  function grass(g,r,tall){
    const phase=r()*TAU;
    const colors=tall?['#94718d','#dea567','#cca264','#e2b981']:['#2e5d68','#3b8991','#508989','#3c747d'];
    for(let i=0;i<(tall?10:7);i++){
      const a=phase+2.4*i,d=.36*r(),h=tall?.27+.34*r():.12+.19*r(),w=tall?.033:.066;
      const root=rotate(d,-.065,a),tip=rotate(d+h*.63,h,a);
      const l=add(root,rotate(w,0,a+1.57)),b=add(root,rotate(w,0,a-1.57));
      const mid=mix(root,tip,.61),left=add(mid,rotate(.75*w,.04,a+1.9)),right=add(mid,rotate(.75*w,.04,a-1.9));
      g.quad(l,b,right,left,colors[i%4]);
      g.tri(left,right,tip,tall?'#f0ca92':'#87b7be');
      if(tall&&i%3===0)g.tri(left,tip,add(tip,rotate(.04,.065,a-1.2)),'#f6e2c6');
    }
    if(r()<.4)snowTuft(g,r);
  }
  function flowers(g,r,holly){
    grass(g,r,false);
    const phase=r()*TAU;
    for(let i=0;i<3;i++){
      const a=phase+i*TAU/3,d=.14+.12*r(),h=.29+.16*r();
      const P=rotate(d,h,a),knee=rotate(.52*d,h*.78,a+.14);
      g.tri(rotate(.089,-.084,a-.29),rotate(.089,-.084,a+.29),knee,'#2e5a65');
      g.tri(raise(knee,-.058),raise(knee,.012),P,'#418183');
      if(holly){
        const b=.078+r()*.023;
        g.ell(...P,b,b,b,i%2?'#d21639':'#b30c30',5,3);
        const l=add(P,[-b*.4,b*.61,b*.19]);
        g.tri(l,add(l,[b*.37,b*.45,0]),add(l,[b*.09,0,b*.43]),'!fff1e8');
        const end=add(knee,rotate(.24,.12,a+.39));
        const stem=add(knee,rotate(.13,.09,a+.39));
        for(const s of [-1,1])
          g.tri(knee,add(stem,rotate(.094,0,a+s*1.4)),end,s>0?'#006050':'#198479');
      }else{
        for(let j=0;j<4;j++){
          const b=a+j*TAU/4;
          g.quad(P,add(P,rotate(.084,-.048,b-.71)),add(P,rotate(.088,-.125,b)),add(P,rotate(.084,-.048,b+.71)),j%2?'#efffff':'#bfd8ff');
        }
        g.tri(P,add(P,[-.036,-.118,0]),add(P,[.032,-.132,0]),'!ffd580');
      }
    }
  }
  // The roadside meadow is close enough to inspect at eye level. Creased
  // leaves curl away from the stems, with sparse frost on the exposed edges.
  function winterLeaf(g,p,a,spread,rise,w,round=false){
    const make=(t,v,h)=>add(add(p,rotate(t*spread,rise*t+.082*sin(t*PI)+h,a)),rotate(w*v,0,a+PI*.5));
    const points=round?[[.34,.76],[.51,.55],[.75,.91]]:[[.42,1],[.75,.71]];
    const end=make(1,0,0);
    for(const side of [-1,1]){
      const c=side===1?'#236866':'#337e72';
      let spine=p,edge=p;
      for(const [t,v] of points){
        const next=make(t,0,.01),wing=make(t,v*side,-.012);
        if(spine===p)g.tri(spine,next,wing,c);
        else g.quad(spine,next,wing,edge,c);
        spine=next;edge=wing;
      }
      g.tri(spine,end,edge,side===1?'#509596':'#70b4aa');
    }
  }
  function meadow(g,r,type){
    const phase=r()*TAU,green=material(g,'pine'),snow=material(g,'snow');
    const height=.88+.24*r();
    if(r()<.63){
      const a=TAU*r(),size=.13+r()*.22;
      snow.ell(.2*cos(a),-.056,.2*sin(a),size,.075+size*.23,.66*size,'#d2e4ff',8,3,a);
    }
    if(type==='tall'){
      // Fine, arching straw and the pale seed heads left over from autumn.
      for(let i=0;i<13;i++){
        const a=i*2.4+phase, h=(.25+.34*r())*height,reach=.11+.22*r();
        const root=rotate(.035+.087*r(),-.025,a);
        const point=(u,side)=>add(add(root,rotate(reach*u*u,h*u,a)),rotate(.016*side*(1.2-u),0,a+PI/2));
        let left=point(0,-1),right=point(0,1);
        for(const t of [.39,.73,1]){
          const L=point(t,-1),R=point(t,1);
          g.quad(left,L,R,right,t>.7?'#e7c992':'#b7886b');
          left=L;right=R;
        }
        if(i%3===1){
          const tip=point(1,0),middle=point(.84,0);
          g.beam(middle,tip,.023,.008,'#fad693',4,false);
          for(let j=0;j<4;j++){
            const t=add(tip,rotate(.023,.04,a+j*1.57));
            g.tri(middle,t,add(tip,rotate(.028,0,a+j*1.57+.88)),'#fff2d2');
          }
        }
      }
      return;
    }
    const holly=type==='pink';
    for(let i=0;i<7;i++){
      const a=i*2.4+phase,p=rotate(.04+.072*r(),-.035,a);
      winterLeaf(green,p,a,.14+.19*r(),.07+.12*r(),.025+.018*r());
    }
    for(let i=0;i<(holly?2:3);i++){
      const a=phase+TAU*i/(holly?2:3);
      const h=(.32+.17*r())*height,p=rotate(.065,-.024,a);
      const neck=rotate(.16,h*.83,a),head=rotate(.23,h,a);
      green.beam(p,neck,.015,.012,'#245c58',4,false);
      green.beam(neck,head,.013,.008,'#398078',4,false);
      if(holly){
        for(const side of [-1,1])
          winterLeaf(green,mix(p,neck,.71),a+side*.92,.224,.07,.071,true);
        for(let j=0;j<2;j++){
          const center=add(head,rotate(.046,j*.062-.024,a+(j===0?-1.4:1.5)));
          const rad=.066+r()*.012;
          g.ell(...center,rad,rad*.98,rad,j?'#ea2942':'#af1932',7,4);
          // A small reflected crescent remains legible in the CPU renderer.
          const fleck=(x,z)=>add(center,[rad*x,rad*Math.sqrt(1.05-x*x-z*z),rad*z]);
          g.quad(fleck(-.61,.3),fleck(-.36,.29),fleck(-.37,.41),fleck(-.55,.45),'!ffe7c5');
        }
      }else{
        const tip=add(head,rotate(.062,-.028,a));
        green.beam(head,tip,.014,.016,'#78b8a2',4,false);
        const petal=(angle,d,y)=>add(tip,rotate(d,y,angle));
        for(let j=0;j<5;j++){
          const b=a+j*TAU/5;
          const P=petal(b,.056,-.065),L=petal(b-.8,.05,-.061),R=petal(b+.8,.05,-.061);
          const edge=petal(b,.081,-.126);
          g.tri(tip,P,L,'#d8ecff');g.tri(tip,R,P,'#f3fbff');
          g.tri(P,edge,L,'#eaf9ff');g.tri(P,R,edge,'#fffdec');
        }
        g.tube(tip[0],tip[1]-.124,tip[2],.018,.011,.13,'!fff2b3',5);
      }
    }
  }

  function crystals(g,r){
    const phase=r()*TAU;
    const colors=['#55d1f7','#4587ed','#33badf','#a7f2ff','#80aaff','#4c81da'];
    for(let i=0;i<3;i++){
      const a=phase+i*2.85,dx=cos(a),dz=sin(a),lean=i?.42:.12;
      const h=i?.63+r()*.32:1.25+r()*.12, w=i?.16:.24;
      const cap=[lean*dx,h,lean*dz], lo=[],hi=[];
      for(let j=0;j<6;j++){
        const b=j*TAU/6+a;
        lo.push([(i?.15:0)*dx+.72*w*cos(b),-.24,(i?.15:0)*dz+.72*w*sin(b)]);
        hi.push([.86*lean*dx+w*cos(b),.74*h,.86*lean*dz+w*sin(b)]);
      }
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        g.quad(lo[j],hi[j],hi[k],lo[k],colors[j]);
        g.tri(hi[j],cap,hi[k],j%2?'!b3ffff':'#88d6ff');
      }
      if(!i)g.glow(cap[0],h-.17,cap[2],'#68faff',1.02);
    }
  }
  function boulder(g,r,x,z,w,h,n){
    const snow=material(g,'snow');
    const foot=[],waist=[],lip=[],a=r()*TAU,top=[x-w*.16,h,z];
    for(let i=0;i<n;i++){
      const t=a+i*TAU/n, s=.89+.18*r(), dx=w*cos(t)*s,dz=w*.82*sin(t)*s;
      foot.push([x+dx*.89,-.54,z+dz*.89]);
      waist.push([x+dx,h*(.19+.31*r()),z+dz]);
      lip.push([x+.76*dx-.1*w,h*(.65+.22*r()),z+.7*dz]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      g.quad(foot[i],waist[i],waist[j],foot[j],'#676f93');
      g.quad(waist[i],lip[i],lip[j],waist[j],'#a9c0e1');
      snow.tri(lip[i],top,lip[j],'#d5eaff');
    }
  }
  window.patch=function(g,type,seed){
    const r=random(seed);
    if(Math.abs(g.x)<9&&g.z>14&&g.z<44&&['pink','flower','tall'].includes(type))meadow(g,r,type);
    else if(type==='tall')grass(g,r,true);
    else if(type==='flower'||type==='pink')flowers(g,r,type==='pink');
    else if(type==='crystal')crystals(material(g,'ice'),r);
    else if(type==='rock'){
      const a=r()*TAU;
      boulder(g,r,0,0,1.49,1.09+.24*r(),7);
      boulder(g,r,1.2*cos(a),1.18*sin(a),.59,.38+.24*r(),5);
    }
  };
})();
