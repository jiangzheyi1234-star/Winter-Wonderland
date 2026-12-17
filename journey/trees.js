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
  const bark='#513549',needles=['#16415a','#124357','#1f5967','#28596c'];
  const drifts=['#c5d6fa','#e0ebff','#bfd6fb','#adc7ee','#e6f1ff'];

  // The snow bends the middle of each branch. Needles extend just beyond it.
  function spruce(g,r,hero){
    trunk(g,.29,4.36,bark);
    const phase=TAU*r(), height=.90+r()*.23,width=.88+r()*.20;
    const count=hero?[11,10,10,9,8,7,6,5]:[8,7,6,6,5,3];
    count.forEach((n,k)=>{
      const f=k/(count.length-1),rad=width*(.52+1.95*(1-f**1.44))*(.94+.11*r());
      const y=1.22+height*(hero?5.76:4.87)*f,h=height*(1.96-.39*f);
      const a0=phase+2.4*k;
      const cap=[.12*f,y+h,-.11*f],base=[0,y+.51,0],notches=[];
      for(let i=0;i<n;i++){
        const a=a0+(i-.5)*TAU/n;
        notches.push(rotate(rad*(.51+.21*r()),y+.2+.23*r(),a));
      }
      for(let i=0;i<n;i++){
        const a=a0+(i-.12+.24*r())*TAU/n;
        const T=rotate(rad*(.9+.19*r()),y-.04-.37*r(),a);
        const L=notches[i],R=notches[(i+1)%n];
        const pine=needles[(i+k)%4],ice=drifts[(i*3+k)%5];
        const plume=(pt,t)=>mix(pt,cap,t);
        const LL=plume(L,.226),TT=plume(T,.086+.13*r()),RR=plume(R,.226);
        if(!hero){
          g.tri(cap,LL,TT,ice);g.tri(cap,TT,RR,drifts[(i+2*k)%5]);
          g.quad(L,LL,TT,T,pine);g.quad(T,TT,RR,R,pine);
          if(!k){g.tri(L,R,T,'#0c354e');g.tri(base,L,R,'#0d374f');}
          else if(k<3&&i%2===0)g.tri(LL,mix(T,L,.62),plume(mix(T,L,.57),-.14),pine);
          continue;
        }
        const spine=raise(plume(T,.45),-.16);
        for(const side of [L,R]){
          const inner=plume(side,.18);
          g.tri(base,T,side,'#14374d');
          g.tri(cap,inner,spine,drifts[(i+k+2)%5]);
          // A forked outline replaces the regular cone on the nearest firs.
          let prev=side,snow=inner;
          for(let j=1;j<=4;j++){
            const pt=mix(side,T,j/4);
            const split=j===4?T:raise(plume(pt,j%2===1?-.11:.06),j%2===1?-.04:.08);
            const top=j===4?TT:plume(split,.08+.05*r());
            g.tri(spine,snow,top,j===2?'#aec8ee':ice);
            g.quad(prev,snow,top,split,j%2===1?pine:'#276269');
            g.tri(mix(prev,split,.28),top,raise(plume(split,-.065),-.03),pine);
            prev=split;snow=top;
          }
        }
        if(i%3===1)g.tube(TT[0],TT[1]-.3,TT[2],0,.044,.3,'#c5f2ff',4,a,false);
      }
    });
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
      g.quad(l,b,c,m,frost);g.quad(l,m,h,e,color);g.quad(b,c,h,e,color);
    }else{
      g.tri(l,b,q,frost);g.tri(l,q,e,color);g.tri(b,q,e,color);
    }
  }
  function tuft(g,pos,d,h,p,r,n=4,slope=0){
    const a=r()*TAU,hi=[],lo=[],bottom=raise(pos,-h*.70),top=raise(pos,h);
    for(let i=0;i<n;i++){
      const dir=a+i*TAU/n;
      const drape=cos(dir-slope)*d*(slope?.41:.07);
      lo.push(add(pos,rotate(d*(.93+.18*r()),-h*.24+drape,dir)));
      hi.push(add(pos,rotate(d*(.61+.37*r()),h*(.51+.21*r())+.72*drape,dir+.37)));
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      g.tri(bottom,lo[i],lo[j],p[0]);
      g.quad(lo[i],lo[j],hi[j],hi[i],p[1]);
      g.tri(top,hi[j],hi[i],p[2]);
    }
  }
  const palette={
    rose:['#bc537d','#ffaac2','#ffe2e5'],
    green:['#2f6679','#76a9ba','#a9ced6'],
    autumn:['#8f3a5b','#fa764f','#ffbf65'],
    snow:['#668ab3','#afc6f6','#e2f3ff']
  };
  function crown(g,type,r){
    const rose=type==='rose',p=palette[type]||palette.snow;
    const phase=TAU*r(),h=rose?3.4:3.67+r()*.6;
    const color=type==='snow'?'#455075':'#5a394c';
    trunk(g,rose?.36:.277,h*.71,color);
    g.beam([0,h*.65,0],[.15,h+.79,-.18],.21,.036,color,5,false);
    for(let i=0;i<5;i++){
      const a=phase+i*2.4, d=(rose?2.4:2.28)*(.84+.34*r())*(1-i*.082);
      const y=h+(i*.26-.68)+r()*.45;
      const start=[0,1.4+i*.25,0],mid=rotate(.53*d,y-.6,a);
      const end=rotate(d,y,a-.23),fork=rotate(.87*d,y+.53,a+.33);
      limb(g,start,mid,.165-i*.012,.107-i*.01,color);
      limb(g,mid,end,.094,0,color);
      limb(g,mid,fork,.08,0,color);
      if(rose){
        if(i<4)tuft(g,end,1.32,.86,i%2?p:['#ce6290','#ff869d','#ffbed5'],r);
        tuft(g,fork,1.43,.94,p,r);
      }else{
        limb(g,mix(mid,end,.55),rotate(1.22*d,y+.19,a-.42),.061,0,color);
        limb(g,mix(mid,fork,.57),rotate(1.1*d,y+.53,a+.52),.039,0,color);
        limb(g,mix(start,mid,.73),rotate(.56*d,y+.45,a+.85),.055,0,color);
        limb(g,mix(mid,fork,.39),rotate(.66*d,y+.86,a+.04),.041,0,color);
        const tuftPos=i%2?mix(mid,fork,.66):mix(mid,end,.56);
        tuft(g,raise(tuftPos,.012),.56,.207,p,r,i%2?3:4,a+.2);
        if(i%2){
          const tip=rotate(1.15*d,y+.21,a-.42);
          tuft(g,tip,.32,.18,p,r,3,a-.5);
        }
      }
    }
    if(rose)tuft(g,[0,h+1.48,0],1.96,.94,p,r,6);
    else {
      limb(g,[.11,h+.36,-.15],[.09,h+1.87,-.35],.08,0,color);
      for(let i=0;i<3;i++)
        limb(g,[.11,h+.75,-.2],rotate(1.04,h+1.24+r()*.62,phase+i*2.4),.048,0,color);
    }
  }
  window.tree=function(g,type,seed){
    const r=random(seed);
    if(type==='fir'||type==='hero')spruce(g,r,type==='hero');
    else crown(g,type,r);
  };

  // Melting snow exposes dry seed heads, holly and snowdrops along the path.
  function snowTuft(g,r){
    const pts=[],x=r()-.5,z=r()-.5,w=.17+.23*r();
    for(let i=0;i<7;i++)pts.push(add([x,-.04,z],rotate(w*(.85+.4*r()),0,i*TAU/7)));
    for(let i=0;i<7;i++)
      g.tri(pts[i],pts[(i+1)%7],[x,w*.51,z],i%2?'#d3dff8':'#e1ebff');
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
        g.ell(...P,b,b,b,i%2?'#d21639':'#b30c30',4,2);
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
      g.tri(lip[i],top,lip[j],'#d5eaff');
    }
  }
  window.patch=function(g,type,seed){
    const r=random(seed);
    if(type==='tall')grass(g,r,true);
    else if(type==='flower'||type==='pink')flowers(g,r,type==='pink');
    else if(type==='crystal')crystals(g,r);
    else if(type==='rock'){
      const a=r()*TAU;
      boulder(g,r,0,0,1.49,1.09+.24*r(),7);
      boulder(g,r,1.2*cos(a),1.18*sin(a),.59,.38+.24*r(),5);
    }
  };
})();
