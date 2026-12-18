// One cut-glass stair, laid along the local negative Z direction. The pale
// bevel, coloured core and the reflected underside are distinct surfaces.
(() => {
  'use strict';
  const {PI,sin,cos,min,max}=Math;
  const frost=[196,253,255],mint=[81,249,247],blue=[33,138,238],deep=[46,52,162];
  const lilac=[178,135,252],gold=[255,199,94],pearl=[255,249,203],white=[251,255,255];
  const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x);};
  const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  // Hexagonal lanterns with a tinted heart and long, separately cut points.
  function flower(g,x,u,t,i,side){
    const m=g.local(x,0,0,0,u),h=.84+.13*cos(i);
    const col=[blue,mint,deep,lilac,mint,blue];
    const root=m.p(0,-.09,0),peak=m.p(.065*side,h,0);
    const put=(a,b,c,d,e,f)=>m.sink.add(a,b,c,d,e,f,13);
    let lo=m.p(.145,.31,0),hi=m.p(.105,.377,0);
    for(let j=1;j<=6;j++){
      const a=j*PI/3,X=cos(a),Z=sin(a);
      const next=m.p(.145*X,.31,.145*Z),rim=m.p(.105*X,.377,.105*Z);
      const k=j%6;
      put(root,lo,next,deep,col[k],frost);
      put(lo,hi,rim,gold,pearl,white);put(lo,next,rim,gold,pearl,white);
      put(hi,rim,peak,col[k],mint,white);
      lo=next;hi=rim;
      if(j%2){
        const end=m.p(.315*X,.53+.123*cos(i+a),.26*Z);
        put(root,next,end,blue,mint,pearl);
        put(root,end,m.p(.16*X-.076*Z,.25,.16*Z+.076*X),deep,white,lilac);
      }
    }
    const n=h+.159+.032*sin(2*t+i);
    for(const a of [0,PI/2]){
      const f=m.local(.065*side,n,0,a);
      f.quad([0,.166,0],[.032,0,0],[0,-.155,0],[-.032,0,0],'!fff4b5');
      f.quad([.132,0,0],[0,.024,0],[-.132,0,0],[0,-.024,0],'!fff8d5');
    }
    m.glow(.065*side,n,0,'#ffcc63',.86);
    m.glow(0,.36,0,'#51edff',.61);
  }
  window.drawTread=function(g,i,t,rise,lit=0){
    if(!(rise>0))return;
    const v=min(1,rise),heat=min(1,max(0,lit));
    const shimmer=.5+.5*cos(.67*i-.76*t);
    const wake=max(heat,sin(v*PI)*.77);
    const span=smooth(v*1.23),settle=smooth(v*1.29);
    const level=-1.16*(1-settle),thickness=.12+.88*smooth(v*1.53);
    const heart=mix([44,93,184],mint,.27*shimmer+.65*wake);
    const rim=mix([67,158,227],white,.14+.69*wake);
    const edge=mix(lilac,mint,.38+.38*sin(i*.28+t*.64));
    const lip=mix(blue,pearl,wake*.84),line=mix(frost,pearl,heat);
    const indigo=mix([47,40,145],[51,144,177],shimmer);
    const foil=mix([70,109,214],mint,.44+.37*cos(i*.49-t*.8));
    const band=mix([65,104,193],lilac,.4*shimmer);
    const put=(a,b,c,d,e,f,material=13)=>g.sink.add(a,b,c,d,e,f,material);
    for(const side of [-1,1]){
      const open=1-settle;
      const flare=side*span;
      const p=(x,y,z)=>g.p(x*flare,level+y*thickness-open*x*x*.103,z*thickness);
      // A stepped refraction gradient crosses the tread. The tips are
      // mitred like swept wings, with a pale narrow band along the nose.
      let last;
      for(let j=0;j<4;j++){
        const x=j===0?0:j===1?1.58:j===2?2.55:2.82;
        const tip=j===3,fold=tip?.176:0,dy=tip?.068:0;
        const row=[
          p(x,dy,-.349+fold*.48),p(x,dy,.294-fold),p(x,-.027+dy,.347-fold),
          p(x,-.187,.347-fold),p(x,-.277,.246-fold),p(x,-.266,-.349+fold*.48)
        ];
        const tones=j===0?[heart,rim,line,indigo,blue,deep]:
          j===1?[band,heart,edge,deep,edge,blue]:
          j===2?[edge,rim,line,indigo,deep,lilac]:[mint,white,pearl,edge,blue,mint];
        if(last){
          for(let k=0;k<6;k++){
            const e=(k+1)%6,a=last.row,b=last.tones,mat=k===0||k===3?7:13;
            put(a[k],row[k],row[e],b[k],tones[k],tones[e],mat);
            put(a[k],row[e],a[e],b[k],tones[e],b[e],mat);
          }
          if(tip){
            for(let k=1;k<5;k++)put(row[0],row[k],row[k+1],frost,tones[k],tones[k+1]);
          }
        }
        last={row,tones};
      }
      // Tinted slivers just behind the gilt diamond catch a second light
      // on the riser. Their oblique edges suggest fractures in solid ice.
      const face=(x,y)=>p(x,y,.35);
      const bead=face(2.17,-.113);
      put(face(0,-.178),face(.45,-.046),face(1.46,-.048),indigo,foil,edge);
      put(face(.41,-.175),face(1.46,-.048),face(1.62,-.186),heart,foil,blue);
      put(face(.68,-.179),face(1.13,-.068),face(1.7,-.057),rim,foil,blue);
      put(face(1.68,-.162),face(2.54,-.03),face(2.12,-.186),deep,rim,indigo);
      put(face(0,-.028),face(1.4,-.028),face(0,-.051),line,edge,frost);
      put(face(0,-.123),face(0,-.041),face(.22,-.103),pearl,white,foil);
      put(face(0,-.123),face(0,-.181),face(.22,-.103),mint,blue,lilac);
      for(const s of [-1,1]){
        const cap=p(2.17,-.113+s*.103,.358);
        const shoulder=p(2.17+s*.204,-.113,.357);
        const seam=p(2.17+s*.057,-.113+s*.029,.36);
        const glint=p(2.17,-.113,.388);
        put(cap,seam,glint,pearl,gold,frost);
        put(shoulder,seam,glint,pearl,line,white);
        put(bead,p(2.17-s*.196,-.113,.358),cap,edge,gold,pearl);
      }
      // The star's longest rays reach out to meet two narrow foils.
      const flat=(x,z)=>p(x,.008,z);
      const hub=flat(0,0),ray=flat(.79,0);
      for(const s of [-1,1]){
        const knee=flat(.132,.045*s),tip=flat(0,.233*s);
        put(hub,knee,tip,pearl,rim,line);put(hub,ray,knee,pearl,edge,line);
        put(flat(.57,0),flat(1.72,.235*s),flat(1.65,.182*s),mint,edge,line);
        put(flat(1.72,.235*s),flat(1.65,.182*s),flat(2.23,0),edge,line,pearl);
        put(flat(2.12,.204*s),flat(2.49,.019*s),flat(2.27,.21*s),line,gold,edge);
      }
      put(flat(2.34,-.34),flat(2.39,-.34),flat(2.39,.29),gold,pearl,gold);
      put(flat(2.34,-.34),flat(2.39,.29),flat(2.34,.29),gold,gold,pearl);
      // Alternating lower facets end in pendant drops, out of step with
      // the rhythm of the topside lanterns.
      const hang=smooth((v-.46)*1.96);
      if(hang>.01){
        const len=hang*(.28+.32*shimmer+(i%4===1?.57:0));
        const root=p(2.61,-.178,-.19),next=p(2.78,-.134,-.054),foot=p(2.57,-.188,.196);
        const point=p(2.69,-.22-len,0),ridge=p(2.401,-.22,0);
        put(root,next,point,deep,lilac,mint);put(foot,next,point,edge,rim,pearl);
        put(root,ridge,point,blue,deep,edge);put(foot,ridge,point,blue,lilac,frost);
      }
      if(i%8===3&&v>.57)flower(g,2.74*side,smooth((v-.57)/.43),t,i,side);
      if(v<1){
        // Small splinters drift up from a different fan on each side
        // and are absorbed into the crest as the surface finishes forming.
        const spark=sin(v*PI);
        for(let j=0;j<8;j++){
          const seed=i*3.725+side*j*2.39996;
          const phase=seed+v*2.12;
          const x=side*(.12+span*2.63+open*(1.5+.86*cos(phase))+.43*spark*sin(seed));
          const y=level+open*(.32+.96*sin(seed))+spark*(.57+.82*cos(phase));
          const z=spark*(.79*sin(phase)+.37*cos(seed*7));
          const k=spark*(.042+.027*cos(4*seed));
          const a=g.p(x-k,y,z+k),b=g.p(x+k,y,z-k);
          const c=g.p(x+side*k,y+3.6*k,z),d=g.p(x-side*k,y-3.6*k,z);
          const e=g.p(x+k,y,z+k);
          put(a,b,c,edge,blue,white);put(a,b,d,edge,mint,pearl);
          put(a,e,c,mint,blue,white);put(a,e,d,edge,frost,blue);
        }
        g.glow(side*2.57*span,level+.04,0,'#67eeff',spark*1.38);
        const star=g.local(side*(2.51*span+spark*.16),level+spark*(.76+.39*sin(i*2.4+side)),.16,.39*sin(i),spark);
        star.quad([0,.21,0],[.025,0,0],[0,-.21,0],[-.025,0,0],'!fffcce');
        star.quad([.159,0,0],[0,.023,0],[-.159,0,0],[0,-.023,0],'!fff7ca');
        star.glow(0,0,0,'#bffaff',.72);
      }
    }
    if(heat>.008)g.glow(0,.06,0,'#bafaff',heat*.76);
  };
})();
