// Snowbell travellers. Local +Z is the back of a coat, -Z the direction of travel.
(() => {
  'use strict';
  const {sin,cos,PI,abs,max}=Math, both=[-1,1];
  const ink='#20213e';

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

  // Local dimensions in metres. A single animated pose drives both the
  // heavier twill and the lighter, independently drifting scarf and hair.
  const cocoa='#483137', walnut='#603f39', seam='#866055', brass='#b98f62',
    milk='#eee0d6', oats='#e0d2cc', twill='#475775', collar='#82293e';
  const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const material=(q,name)=>q.mat?.(name)||q;
  const rings=new Map();
  function polar(n){
    if(!rings.has(n))rings.set(n,Array.from({length:n},(_,i)=>[cos(i*2*PI/n),sin(i*2*PI/n)]));
    return rings.get(n);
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
      const inv=1/(Math.sqrt(X*X+Y*Y+Z*Z)||1);X*=inv;Y*=inv;Z*=inv;
      let U=axis===2?-Y:axis===1?Z:0,V=axis===2?X:axis===1?0:-Z,W=axis===2?0:axis===1?-X:Y;
      let f=Math.sqrt(U*U+V*V+W*W);
      if(f<.0001){U=Y;V=-X;W=0;f=Math.hypot(U,V)||1;}
      U/=f;V/=f;W/=f;
      const R=V*Z-W*Y,S=W*X-U*Z,T=U*Y-V*X;
      const ring=[];
      for(let i=0;i<N;i++){
        const a=circle[i][0]*max(.00006,d),b=circle[i][1]*max(.00006,r);
        ring.push(g.p(x+U*a+R*b,y+V*a+S*b,z+W*a+T*b));
      }
      if(prev){
        const tone=steps===1&&P[5]||base;
        band(g,prev,ring,g.p(x,y,z),tone);
      }
      prev=ring;A=P;P=B;
    }
  }
  // Each section is a broad ribbon with a folded underside. The outline
  // and chestnut planes are built into the mesh, so the brush marks bend
  // with the fringe and continue around it in profile.
  function hairdo(h,t,m,stride,detail,camera){
    const g=material(h,'paint');
    const ink='#2c2231',inner='#362a39',shadow='#413345',brown='#4f3c49',
      chestnut='#59414d',light='#725256',edge='#986b64';
    // The dark hairline recedes behind the ears. Only the space between
    // the exposed locks is filled here.
    shell(g,detail?42:24,[
      [1.545,.083,.037,inner,.096],[1.609,.121,.067,inner,.077],
      [1.691,.113,.102,inner,.038],[1.753,.118,.128,inner,.023],
      [1.81,.122,.134,inner,.019],[1.848,.11,.112,shadow,.014],
      [1.89,.083,.100,shadow,.012],[1.913,.069,.087,shadow,.008],
      [1.922,.050,.067,shadow,.008],[1.927,.033,.046,shadow,.004],
      [1.929,.011,.016,shadow,.003],[1.9294,.001,.002,shadow,.003]]);
    const clip=x=>Math.min(1,max(0,x));
    // Side is -1 for the fringe, +1 for the back. The axis gradually
    // shifts from the scalp normal to the breeze as hair clears the neck.
    function brush(rows,side,base,shade,lit,seed,steps=3){
      if(!detail)steps=2;
      const count=(rows.length-1)*steps;
      const facets=detail&&(lit||seed===82||seed>=64&&seed<=71||seed>=90)?fullContour:plainContour;
      const src=hairSections[0],dest=hairSections[1];
      let prev=src,row=dest,A=rows[0],P=A;
      let lastWarm=0,lastCut=0,lastVeil=0,lastFold=0;
      for(let j=0;j<=count;j++){
        const B=j===count?P:curve(rows,(j+1)/steps);
        const [x,y,z,w,d]=P;
        let dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];
        const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;dx/=len;dy/=len;dz/=len;
        const f=clip((y-1.546)*4.23),k=f*f*(3-2*f);
        const split=seed>=90&&seed<=101;
        const flying=seed>=64&&seed<72||split;
        const bank=flying?m*(split&&seed<93?.61*(j/count)**1.7:seed>=99?.23:.89)+.092*sin(seed+.17*j):0;
        const nx=flying?sin(bank):(x-.009)*k;
        const ny=flying?.114*cos(.137*j+seed):(y-1.765)*k+.084*m*(1-k);
        const nz=flying?-cos(bank):(z-.006)*k+.16*side*(1-k);
        let X=ny*dz-nz*dy,S=nz*dx-nx*dz,T=nx*dy-ny*dx;
        const b=Math.sqrt(X*X+S*S+T*T)||1;X/=b;S/=b;T/=b;
        const U=dy*T-dz*S,Y=dz*X-dx*T,Z=dx*S-dy*X;
        const u=j/count,p=sin(PI*u),width=max(.000065,w);
        const pen=Math.min(.24,(detail?.00062:.00112)*(.66+.48*p)/width);
        const fold=.59+.157*sin(5.11*u+seed)+.122*cos(10.513*u+seed*.59);
        const ridge=.109*sin(6*u+seed);
        // The warm mark tapers to a point at both ends. Vary its placement
        // across the fringe so adjacent tufts do not form a glossy band.
        const mark=lit?clip(1-abs((y-1.856+.009*sin(4.6*seed)+.108*x)/.022)):0;
        const zig=.043*sin(7.332*seed+1.46*j);
        const cut=detail?.127*mark**1.35:0;
        const point=(i,l,h)=>{
          const q=max(.00009,d)*h,v=l*width;
          const px=x+v*X+q*U,py=y+v*S+q*Y,pz=z+v*T+q*Z;
          if(g.brushPoint)g.brushPoint(px,py,pz,row[i]);
          else{
            const p=row[i];
            p[0]=g.x+px*g.a-pz*g.b;p[1]=g.y+py*g.s;p[2]=g.z+px*g.b+pz*g.a;
          }
        };
        point(0,-1,0);
        point(1,-1+pen,.16);
        const sail=detail&&flying;
        // A strip of copper light turns over the upwind edge. Break its
        // width and colour separately, like dry-brush marks against ink.
        const crest=seed===64?.68:seed===65?.53:seed===68?.51:seed===96?.58:seed===95?.29:.52+.18*sin(3.82*seed);
        const warm=sail?clip(1-abs(u-crest)/(.23+.09*abs(cos(seed)))):0;
        const veil=seed===92?clip((u-.23)*5):0;
        const texture=clip(.41+.32*sin(seed*.91+u*7.71)+.12*cos(u*4.6-seed*.49));
        const copper=seed===64||seed===65||seed===96||seed===68||seed===95;
        const lip=sail?(copper?.32:.148)*warm*warm:0;
        // Compress the copper edge to the shadow side of the temple.
        // The crown lifts opposite the wind, away from this underfold.
        const crownLight=detail&&seed===82;
        const edgeRun=clip(1-abs(u-.41)/.37);
        const parting=.035*cos(11*u+seed)+.058*sin(28*u);
        const border=crownLight?-.94+edgeRun*(.66+parting):sail?-1+pen+.013+lip:-Math.min(.745,max(.432,fold));
        point(2,border,.51);
        point(3,-.21+ridge,.865);
        point(4,.096+ridge+cut*(zig-.87),1);
        point(5,.096+ridge+cut*(.95+zig)+.009,1);
        point(6,.207+ridge+cut*.91,.961);
        point(7,.67+.103*cos(seed+5*u),.627);
        point(8,1-pen*.73,.171);
        point(9,1,0);
        point(10,.479,-.642);
        point(11,-.548,-.67);
        if(j){
          for(let v=0;v<facets.length;v++){
            const i=facets[v],f=facets[(v+1)%facets.length];
            let col=base;
            if(detail&&g.wash){
              // Bleed a little of the undercolour into either end of a
              // stroke. Highlights have no rectangular caps in profile.
              if(seed===92){
                const tone=i===0||i===8?inner:i===9||i===11?'#614650':'#d29a79';
                g.wash(prev[i],row[i],row[f],prev[f],brown,tone,lastVeil,veil);
                continue;
              }
              if(crownLight&&(i===1||i===2||i===3||i===6||i===7)){
                const gain=i===1?.53:i===2?.77:i===3?.71:i===6?.71:.78;
                const end=i===1?.56:i===2?.76:i===3?.72:i===6?.75:.83;
                const factor=v=>clip(1-abs(v-.415)/.362)*(.94+.08*sin(16*v));
                const a=factor((j-1)/count),b=factor(u);
                g.wash(prev[i],row[i],row[f],prev[f],i===1?shade:base,'#ac7269',gain*a,gain*b,end*b,end*a);
                continue;
              }
              if(i===1&&sail){
                const tone=copper?'#ebb08e':seed%3===2?'#af7361':'#ad7765';
                g.wash(prev[i],row[i],row[f],prev[f],shade,tone,lastWarm*1.72,warm*1.72,warm*1.31,lastWarm*1.31);
                continue;
              }
              if((i===4||i===5)&&lit){
                const strength=i===4?7.3:2.3;
                g.wash(prev[i],row[i],row[f],prev[f],base,lit,lastCut*strength,cut*strength);
                continue;
              }
              if((i===2||i===3)&&sail&&copper){
                const gain=seed===95?.67:seed===65?.41:.22;
                const a=i===2?gain:.21*gain,b=i===2?.21*gain:.04;
                g.wash(prev[i],row[i],row[f],prev[f],base,'#ecad87',a*lastWarm*lastWarm,a*warm*warm,b*warm*warm,b*lastWarm*lastWarm);
                continue;
              }
              if((i===2||i===6)&&sail){
                const deep=i===2?base:shade,bright=i===2?shade:base;
                g.wash(prev[i],row[i],row[f],prev[f],deep,bright,lastFold*.66,texture*.66,.29,.29);
                continue;
              }
            }
            if(i===0||i===8)col=ink;
            else if(i===1&&warm>.1)col=seed%3===2?'#ba7e68':seed%3?'#de9f7d':'#97645b';
            else if(i===9||i===11)col=inner;
            else if(i===1||i===10||i===7&&seed%2)col=shade;
            else if(i===2&&seed===2)col=shade;
            else if(i===4&&detail&&cut>.003)col=lit;
            else if(i===5&&cut>.043&&seed%3)col=light;
            g.face(prev[i],row[i],row[f],prev[f],col);
          }
        }
        lastWarm=warm;lastCut=cut;lastVeil=veil;lastFold=texture;
        const save=prev;prev=row;row=save;A=P;P=B;
      }
    }
    // The thinner flyaways and fine framing lines use tapered geometry.
    // Keep the narrow nib continuous on small buffers. Only its diameter
    // changes with sampling density, never the trajectory of the strand.
    const nib=detail&&camera?.macro?Math.min(1.83,max(1,1680/max(camera.focal,1))):1;
    const line=(rows,c=ink,steps=4)=>{
      if(detail&&camera?.macro){
        // Leave a footprint for the rasterizer even when the diagonal
        // strands are thinner than a pixel. The endpoints still taper.
        const bead=.925/max(camera.focal,1);
        const width=w=>max(w*nib,Math.min(bead,w*7.2));
        for(const r of rows){r[3]=width(r[3]);if(r[4]!=null)r[4]=width(r[4]);}
      }
      sweep(g,4,rows,c,detail?steps:2);
    };
    const fringe=(rows,main,deep,sheen,i)=>brush(rows,-1,main,deep,sheen,i,detail?5:2);
    snowLocks({t,m,stride,detail,brush,fringe,line,ink,inner,shadow,brown,chestnut,light,edge});
    clasp(g,detail);
  }
  // A forged brass winter star on a curved slide, above the tucked ear.
  // Orient the facets towards the temple, not towards the camera.
  function clasp(g,detail){
    const at=(u,v,w)=>{
      const x=u+.11*v,y=v-.11*u;
      return [-.1212-.00095*x-.000684*w,1.7622+.001*y,-.0851+.000597*x-.000728*w];
    };
    const spoke=[.021,.0169,.0207,.0175];
    const center=at(0,0,3.8),foot=at(0,0,-2.6);
    for(let i=0;i<4;i++){
      const a=.5*PI*i,b=sin(a),c=cos(a);
      const point=(x,y,h)=>at(x*c+y*b,y*c-x*b,h);
      const r=spoke[i]*1000;
      const tip=point(0,r,.45),left=point(-2.86,2.86,1),right=point(2.86,2.86,1);
      g.tri(center,tip,left,i===1||i===2?'#7e4c39':'#c89868');
      g.tri(center,right,tip,i===2||i===3?'#bf8957':'#efcea0');
      g.tri(foot,left,tip,'#674044');g.tri(foot,tip,right,'#724136');
      if(detail){
        const v=point(0,r+.94,.55);
        g.quad(left,tip,v,point(-3.86,3.46,.94),'#503038');
        g.quad(tip,right,point(3.86,3.46,.94),v,'#482d3b');
        const hollow=point(0,4.1,3.65);
        g.tri(hollow,point(-1.37,5.44,2.71),point(0,r*.76,1.73),'#765046');
        g.tri(hollow,point(0,r*.78,1.73),point(1.08,5.35,2.89),i%2?'#b58b56':'#a2744c');
        g.tri(point(-.18,2.1,3.83),point(.33,3,3.99),point(0,r*.93,1.1),'#ffe3aa');
      }
    }
    if(detail){
      const jewel=at(0,0,4.4);
      g.ell(...jewel,.00136,.0016,.0014,'#dbad67',8,5);
    }
  }
  // Skip the narrow light strokes on the underside and at distance.
  const fullContour=[0,1,2,3,4,5,6,7,8,9,10,11],plainContour=[0,1,2,4,7,8,9,11];
  const hairSections=Array.from({length:2},()=>Array.from({length:12},()=>[0,0,0]));

  // A tailor's continuous outline runs from the shoulder through the
  // elbow and cuff to the palm. Hands have a thumb and four curled fingers.
  function sleeve(q,s,stride,m,t,soaring,aura,run=0){
    const glove='#513337', navy='#394262', cuff='#716160';
    const spread=soaring?0:aura*(.91+.09*cos(t*2.23+s));
    const pull=-stride*s*(1-.72*spread);
    const shoulder=[.183*s,1.437,.006];
    // Two joint angles maintain the reach of both sleeves as the arm
    // swings. Keep the wrist relaxed at rest and bent in toward the hip.
    const up=.134+pull*(.421+.363*run)+.153*run,
      down=.263+.069*m+.854*run-(.394+.575*run)*pull-.21*run*max(0,-pull),
      drift=.006*sin(2.1*t+s)+.013*run;
    const elbow=soaring?[s*.43,1.318,.099]:[
      s*(.242+.017*max(0,pull)+drift+.103*spread),1.437-(.243-.042*spread)*cos(up),.006+.248*sin(up)];
    const wrist=soaring?[s*.67,1.27,.166]:[
      s*(.26+.004*m+.019*pull+drift-.035*run+.296*spread),
      elbow[1]-(.249-.15*spread)*cos(down),elbow[2]-(.249-.134*spread)*sin(down)];
    const ring=(A,B,f,r,c,ratio=1)=>[...between(A,B,f),r,r*ratio,c];
    const top=(...a)=>ring(shoulder,elbow,...a),bot=(...a)=>ring(elbow,wrist,...a);
    sweep(q,12,[top(-.171,.022,twill),top(-.12,.031,twill),top(.038,.044,twill),
      top(.171,.051,twill),top(.364,.055,twill),top(.571,.056,twill),
      top(.804,.056,twill),top(.911,.06,'#44536d'),top(.958,.054,'#374360'),
      top(1,.056,twill),bot(.068,.056,'#3b4764'),bot(.13,.061,twill),
      bot(.232,.057,twill),bot(.491,.051,twill),bot(.661,.048,twill),
      bot(.788,.05,twill),bot(.84,.052,navy),bot(.858,.052,'#846f65'),
      bot(.938,.053,navy),bot(.951,.053,cuff),bot(.97,.053,navy),
      bot(1,.044,navy),bot(1.025,.037,glove)],twill,1,soaring?2:0);
    // Tailored cuffs and warm leather gloves.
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
    if(!soaring){
      const b=between(elbow,wrist,.908);
      q.ell(b[0]+s*.052,b[1],b[2],.005,.009,.009,walnut,8,5);
      q.ell(b[0]+s*.056,b[1],b[2],.002,.006,.006,seam,8,4);
    }
    // The lower edge is carried up by the forearm as the elbow flexes.
    // The falloff is zero during the entire walking cycle.
    const contact=soaring?0:Math.min(1,max(0,(down-.89)/.64));
    const back=soaring?0:Math.min(1,max(0,(up-.566)/.47));
    return {shoulder,elbow,wrist,contact:contact*contact*(3-2*contact),
      back:back*back*(3-2*back)};
  }

  // Articulated legs with high leather boots. The ankle rolls with each step.
  function leg(g,s,sway,bob,stride,swing,m,soaring,step,run=0,air=0,velocity=0,hipTurn=0){
    // Rotate the boot about the active contact patch instead of the ankle.
    // The heel-to-toe roll may lift the ankle but never pierces the ground.
    const gait=step&&Number.isFinite(step.x)&&!soaring&&air<.67;
    const angle=gait?step.yaw:s*.071;
    const handed=s===1?1:-1;
    const falling=Math.min(1,max(0,-velocity*.144));
    let tilt=gait?step.tilt:.376*max(0,-s*swing)+.248*max(0,s*stride);
    let X=gait?step.x:s*(.088-.016*m);
    let Z=gait?step.z:.316*stride*s+.028*s*(1-m);
    let lift=gait?step.y:.117*max(0,-s*swing)**1.4;
    if(soaring||air>.01){
      const a=soaring?1:air;
      Z=Z*(1-a)+a*(soaring?.202+.096*s:.029+s*(.232-.101*falling));
      lift=lift*(1-a)+a*(soaring?(s===1?.119:.037):(.13+.058*s)*(1.-.61*falling));
      tilt=tilt*(1-a)+a*(soaring?.51:.38+.29*s-.32*falling);
    }
    const c=cos(tilt),a=sin(tilt);
    const toe=tilt>.091;
    const contactZ=toe?-.182:tilt<-.015?.062:-.153;
    const sole=Math.min(.002*c+.062*a,.009*c-.185*a,.024*c-.182*a);
    const advance=contactZ*(1-c)-.116*a;
    lift+=.124*(c-1)-sole+.0025;
    X-=advance*sin(angle);Z+=advance*cos(angle);
    // Anatomical two-link solution. The thigh and lower leg preserve their
    // lengths as the pelvis passes over the planted boot.
    const hip=[s*.083+sway,.998+bob,s*.083*sin(hipTurn)],heel=[X,.124+lift,Z];
    const dx=heel[0]-hip[0],dy=heel[1]-hip[1],dz=heel[2]-hip[2];
    const d=Math.max(.09,Math.hypot(dx,dy,dz));
    const thighLength=.452,shinLength=.448;
    const along=.5*(thighLength*thighLength-shinLength*shinLength+d*d)/d;
    const flex=Math.sqrt(max(.000144,thighLength*thighLength-along*along));
    const bx=.084*handed-.36*sin(angle),bz=-cos(angle*.38);
    const projection=(dx*bx+dz*bz)/(d*d);
    const ux=bx-dx*projection,uy=-dy*projection,uz=bz-dz*projection;
    const l=flex/(Math.hypot(ux,uy,uz)||1);
    const knee=[hip[0]+dx*along/d+ux*l,hip[1]+dy*along/d+uy*l,hip[2]+dz*along/d+uz*l];
    const thigh=(k,r,c)=>[...between(hip,knee,k),r,r*1.05,c];
    const calf=(k,r,c,d=1)=>[...between(knee,heel,k),r,r*d,c];
    const leather='#68483e',stocking='#363348',deep='#36232a';
    sweep(g,14,[thigh(.02,.079,stocking),thigh(.366,.074,stocking),
      thigh(.624,.067,stocking),thigh(.748,.061,stocking),thigh(.926,.055,stocking),
      thigh(1,.053,stocking),calf(.068,.054,stocking),calf(.134,.059,stocking),
      calf(.158,.072,deep),calf(.17,.072,'#806054'),calf(.203,.071,leather),
      calf(.234,.069,cocoa),calf(.241,.068,deep),calf(.264,.066,leather,1.045),
      calf(.344,.066,leather,1.115),calf(.547,.059,leather,1.08),calf(.739,.048,leather),
      calf(.784,.047,leather),calf(.81,.05,cocoa),calf(.839,.049,leather),
      calf(.861,.046,cocoa),calf(.899,.047,leather),calf(.918,.052,walnut),
      calf(.944,.053,deep),calf(.972,.052,cocoa),calf(.98,.053,deep),
      calf(1.016,.048,leather),calf(1.05,.039,leather)],stocking);
    const foot=g.local(X,lift,Z,angle);
    const roll=p=>{
      const Y=p[1]-.124,u=Y*c+p[2]*a;
      p[2]=p[2]*c-Y*a;p[1]=u+.124;
    };
    shell(foot,12,[[.008,.001,.001,ink,-.092],[.009,.052,.101,deep,-.084],
      [.024,.059,.126,deep,-.056],[.035,.059,.126,walnut,-.056],[.053,.059,.127,leather,-.058],
      [.079,.058,.119,leather,-.053],[.092,.053,.093,leather,-.032],
      [.133,.047,.067,leather,-.004],[.159,.045,.049,leather,.002]],roll);
    shell(foot,9,[[.002,.031,.024,deep,.038],[.014,.031,.024,walnut,.038],
      [.051,.041,.034,deep,.038]],roll);
    const seamAt=(k,r)=>{
      const [x,y,v]=between(knee,heel,k);
      return [x,y+(Z-knee[2])*r/.438,v+(knee[1]-heel[1])*r/.438];
    };
    const stitch=[seamAt(.235,.07),seamAt(.34,.075),seamAt(.54,.065),seamAt(.739,.049),seamAt(.91,.051)];
    sweep(g,5,stitch.map(p=>[...p,.0025]),cocoa);
    const ankle=between(knee,heel,.953);
    const buckle=g.local(ankle[0]+.052*s,ankle[1],ankle[2],-s*PI/2);
    buckle.box(0,0,0,.03,.021,.005,brass);
    buckle.box(0,0,.003,.02,.014,.004,cocoa);
    // The skirt is built in the rotating hip frame. Constrain it against
    // these leg segments in that same frame, including at a sharp turn.
    const local=([x,y,z])=>[(x-sway)*cos(hipTurn)+z*sin(hipTurn),y-bob,z*cos(hipTurn)-(x-sway)*sin(hipTurn)];
    return {hip:local(hip),knee:local(knee),ankle:local(heel)};
  }

  // A high-waisted, pleated wool skirt. Broad folds inherit the lift of
  // each knee with a short delay toward the back and a bias in the wind.
  function skirt(g,knees,m,t,land,detail,phase=0,run=0,turn=0){
    const count=detail?108:72,front=knees.map(k=>max(0,-k.knee[2]-.076));
    const lift=max(...front),flare=land*.88+.013;
    const envelope=[],segments=[];
    function segment(a,b,radius){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      segments.push({x:a[0],y:a[1],z:a[2],dx,dy,dz,radius,inv:1/(dx*dx+dy*dy+dz*dz)});
    }
    for(const {hip,knee,ankle} of knees){
      segment(hip,knee,.083);
      segment(knee,ankle,.088);
      for(let j=0;j<8;j++)envelope.push([...between(hip,knee,j/8),.084-.014*j/8]);
      for(let j=0;j<=6;j++)envelope.push([...between(knee,ankle,j/8),.076+.008*sin(j*PI/5)]);
    }
    const smoothMax=(a,b,r)=>{
      const h=max(0,r-abs(a-b));
      return max(a,b)+h*h*.25/r;
    };
    const hems=[0,.063,.142,.223,.304,.388,.482,.583,.677,.767,.836,.909,.94,.946,.976,.987,1];
    let prev,last;
    for(const v of hems){
      const row=[],color=[];
      const r=v*v,wave=sin(phase-.27-1.14*v);
      const low=1.163-.737*v+r*(.032+.062*run)*m;
      const follow=(.033*wave*m+.038*turn)*r;
      const sway=.023*r*sin(1.73*t-2*v)+follow;
      let reach=.145+.142*v+.049*r+.029*m*r;
      const flex=Math.min(1,max(0,(lift-.226)*7.2)+abs(turn)*.81);
      const margin=.017*flex*Math.min(1,v*2.5);
      let forward=0,aft=0;
      // Wrap broad sections over both thighs, then taper them smoothly
      // back into the free lower folds. The hem keeps its own momentum.
      for(const [x,y,z,rad] of envelope){
        const gap=max(0,abs(low-y)-.045);
        if(gap>.144)continue;
        const damp=gap*gap*17.2;
        reach=smoothMax(reach,abs(x-sway)+rad+.028+margin-damp,.018);
      }
      for(const [x,y,z,rad] of envelope){
        const gap=max(0,abs(low-y)-.024-.53*margin);
        const damp=low>y?gap*gap*10.5:gap*.237;
        const rim=Math.sqrt(max(.31,1-((abs(x-sway)+.013+.54*margin)/max(.14,reach-.013))**2));
        forward=smoothMax(forward,(-z+rad+.014+.59*margin-damp)/rim,.021);
        aft=smoothMax(aft,(z+rad+.014+.56*margin-damp)/rim,.021);
      }
      for(let i=0;i<count;i++){
        const a=i*2*PI/count,u=sin(a),b=cos(a);
        const k=.62*sin(2.22*t-4.27*v+1.78*u)+.369*wave*m;
        const rise=front[u<0?0:1],knee=max(rise,lift*max(0,1-abs(u)*.55));
        const foldLift=Math.min(.438,knee);
        const fore=max(0,-b),back=max(0,b);
        const fold=12*a-.35*k*v;
        const pleat=cos(fold)+.19*sin(2*fold);
        const swirl=.019*v*pleat+.008*sin(5*a+1.9*v-1.8*t)*r;
        const width=reach+swirl+flare*fore*v*(.38+1.93*m*(1-v));
        const drag=.067*r+.084*m*r+.012*v*k;
        const radius=.117+.123*v+.081*r;
        const frontArc=radius+.43*foldLift*v+(.037+.038*run)*m*v+flare*v;
        const backArc=radius+.066*r+(.071+.071*run)*m*r;
        const depth=(fore?smoothMax(frontArc,forward+drag,.076):smoothMax(backArc,aft-drag,.074))+swirl;
        let X=width*u+sway+.014*v*r*k,Z=b*depth+drag;
        const Y=low+r*(.015*k-.008*pleat-.014*back+.014*fore+.112*foldLift*fore+.021*u*m*wave);
        // The heel of the boot can turn sideways on a stair. Give only
        // pleats close to the bent leg a final, outward contact correction.
        for(const bone of segments){
          const dx=X-bone.x,dy=Y-bone.y,dz=Z-bone.z;
          const along=Math.min(1,max(0,(dx*bone.dx+dy*bone.dy+dz*bone.dz)*bone.inv));
          const x=dx-bone.dx*along,y=dy-bone.dy*along,z=dz-bone.dz*along;
          const gap=bone.radius**2-x*x-y*y-z*z;
          if(gap<=0)continue;
          const dot=x*u+z*b,correction=Math.min(.11,(Math.sqrt(dot*dot+gap)-dot)*1.09);
          X+=u*correction;Z+=b*correction;
        }
        row.push(g.p(X,Y,Z));
        const shade=.942+.143*pleat+.045*sin(5*a-v*3.71+t)-.108*max(0,1-v*1.84);
        color.push([(62+15*v)*shade,(74+18*v)*shade,(98+17*v)*shade]);
      }
      if(prev)for(let i=0;i<count;i++){
        const j=(i+1)%count;
        if(v===.946||v===.987||v===1){
          g.face(prev[i],row[i],row[j],prev[j],v===1?'#48536a':v===.987?'#384360':'#88919a');
        }else{
          g.sink.add(prev[i],row[i],row[j],last[i],color[i],color[j],g.kind);
          g.sink.add(prev[i],row[j],prev[j],last[i],color[j],last[j],g.kind);
        }
      }
      prev=row;last=color;
    }
  }

  function dress(g,knees,lean,m,t,bank,detail,land,phase,run,turn,twist,facing){
    skirt(g,knees,m,t,land+abs(bank)*.25,detail,phase,run,turn);
    const q=g.local(.435*bank,0,-lean,twist);
    shell(q,24,[[1.006,.16,.121,twill,lean],[1.116,.145,.114,twill,lean*.81],
      [1.126,.15,.118,cocoa,lean*.79],[1.151,.144,.114,walnut,lean*.76],
      [1.155,.142,.112,seam,lean*.73],[1.158,.143,.111,cocoa,lean*.72],
      [1.206,.142,.106,twill,lean*.65],[1.283,.155,.114,twill,lean*.47],
      [1.362,.177,.134,twill,lean*.21-.016],[1.408,.18,.13,twill,lean*.12-.01],
      [1.443,.192,.102,twill],[1.476,.168,.096,twill],[1.49,.125,.083,twill],
      [1.528,.053,.053,twill]],p=>{
        // The belt stays over the hips while the upper chest turns.
        // Taper that rotation through the fabric between waist and ribs.
        p[0]-=max(0,1.45-p[1])*bank*.82;
        const k=Math.min(1,max(0,(1.414-p[1])/.241)),a=-facing*k*k*(3-2*k);
        const x=p[0],z=p[2];
        p[0]=x*cos(a)-z*sin(a);p[2]=z*cos(a)+x*sin(a);
      });
    shell(q.mat('paint'),42,[[1.486,.064,.069,'#d6a398'],[1.545,.048,.051,'#c8968b'],
      [1.582,.045,.047,'#d3a598'],[1.616,.046,.052,'#a87b77'],
      [1.65,.055,.06,'#a87b77',.009]],(p,u,v,i)=>{
        // The chin casts a single diagonal shadow over the throat.
        if(i===2)p[1]=Math.min(1.612,1.607-.038*u+.011*v);
        if(i===2||i===3)p[0]+=.002*(1+max(0,-u));
      });
    const waist=q.local(0,0,0,-facing);
    waist.box(0,1.14,-.119+lean*.77,.053,.034,.006,brass);
    waist.box(0,1.14,-.122+lean*.77,.041,.024,.005,cocoa);
    waist.box(.014,1.14,-.126+lean*.77,.024,.004,.004,brass);
    return q;
  }

  // The half-circle cape hangs below the elbow on the back. Lift the
  // side panels when the shoulders rise into the stair or flight pose.
  function cape(q,t,m,stride,aura,soaring,detail,arms){
    const spread=soaring?1:aura*.7;

    const sizes=[[.101,.086],[.205,.127],[.258,.158],[.285,.181],
      [.304,.196],[.314,.207],[.329,.224],[.341,.237],[.354,.261]];
    const point=(a,u,d=0,section=curve(sizes,8*u))=>{
      const x=sin(a),z=-cos(a),back=max(0,z),arm=abs(x)**3;
      const [w,r]=section;
      const ripple=.013*sin(9*a+.6*sin(3.37*u+1.7*t))+.007*sin(14*a+2.3*t-3.1*u);
      const gust=.016*sin(2.12*t-3.51*u+2.18*x);
      const fold=(ripple+gust)*u+d;
      const {shoulder,elbow,wrist,contact,back:pull}=arms[x<0?0:1];
      const lift=arm*(.061+.037*abs(stride)+.098*spread);
      // Drape the two front quarters independently. Keep the centre seam
      // down and lift only the folds over the leading sleeve.
      const forward=Math.min(1,max(0,-z*1.88)),side=Math.min(1,abs(x)*1.92);
      const open=side*side*(3-2*side);
      const pressure=contact*forward*(2-forward)*open;
      const hem=elbow[1]+.081+.79*max(0,wrist[1]-elbow[1]);
      const roll=pressure*max(0,hem-(1.193+lift-.034*max(0,-z)**3))
        +.054*(arms[0].contact+arms[1].contact)*max(0,-z)*(1-open);
      const fall=Math.min(1,max(0,(u-.134)/.247));
      const rest=(1-Math.min(1,m/.37))*(1-spread);
      const shoulderRise=(x>0?.038+.01*rest:.012+.011*rest)*Math.min(1,abs(x)*1.58);
      const rounding=max(0,x)**4*rest*sin(PI*Math.min(1,u/.575));
      // Taper the shoulder only above the elbow and ease it away as
      // the sleeves leave the resting position.
      // Let the folded shoulder settle as the arm swings forward.
      // Otherwise the rising sleeve can swallow the scarf's low edge.
      const slope=(.003+.029*rest)*max(0,x)**1.07*(1-fall*fall*(3-2*fall))-.03*rounding;
      const relief=Math.min(1,max(0,(u-.39)/.302));
      const taper=rest*max(0,-x)**.88*(1-relief*relief*(3-2*relief));
      const arch=sin(PI*Math.min(1,u*1.41))**2;
      const lining=sin(PI*Math.min(1,u/.596));
      const y=1.54-.347*u+shoulderRise*arch+slope+.018*taper*lining-u*u*(.143*back-.012*sin(4*a+1.7*t)-.067*m*back-lift)
        -.034*u*max(0,-z)**3+.012*u*u*stride*x+roll*u*(.81+.19*u);
      const v=Math.min(1.18,max(0,(shoulder[1]-y)/(shoulder[1]-elbow[1])));
      const joint=v>1?between(elbow,wrist,v-1):between(shoulder,elbow,v);
      const shoulderCap=Math.min(1,max(0,(u-.045)/.25));
      const ease=1-(1-shoulderCap)**2.6;
      const reach=(abs(joint[0])+.079+.023*u)*ease;
      // The trailing elbow swings back into the wool. Carry the fold up
      // to the shoulder before it drapes down the back of the sleeve.
      const trail=pull*ease*Math.min(1,back*1.98)*open;
      const body=w+fold+.126*spread*u,radius=reach+.012*sin(PI*u)*arm;
      const half=.5*(body+radius+Math.hypot(body-radius,.019))+.024*trail;
      return [x*(half-(.064*taper+.016*rounding)*ease)+.011*u*u*sin(t*1.8-2*u),
        y,z*(r+fold+u*u*.086*m*back-.042*taper*ease)+.008*u+.038*u*back+joint[2]*x*x+.082*trail
          +.019*taper*ease*ease*max(0,-2*z)];
    };
    const count=detail?84:60,cloth=q.mat('paint');
    let prev;
    const stages=detail?[0,.054,.09,.117,.152,.186,.217,.252,.285,.318,.359,.403,.447,.487,.574,.662,.74,.82,.884,.913,.929,.941,.97,.982,1]:
      [0,.054,.117,.186,.252,.318,.403,.487,.574,.662,.74,.82,.884,.913,.929,.941,.97,.982,1];
    const weave=[];
    for(const v of stages){
      const ribbon=[],section=curve(sizes,8*v);
      for(let i=0;i<=count;i++)ribbon.push(point(i*2*PI/count,v,0,section));
      if(detail)weave.push(ribbon);
      const row=ribbon.map(p=>q.p(...p));
      if(prev)for(let i=0;i<count;i++){
        const edge=v===.929?'#bd9e83':v===.941?'#ffedc7':v===.982?'#f7e6c5':v===1?'#be997a':oats;
        const a=2*PI*i/count;
        const shoulder=v<.885&&sin(a)<-.146&&a>4.27+.32*v;
        const shade=v<.74&&sin(a)>.08;
        const c=v<.117?'#ae9594':shoulder?'#e9d7cd':shade?'#b6a4a1':edge;
        (shoulder||shade?cloth:q).face(prev[i],row[i],row[i+1],prev[i+1],c);
      }
      prev=row;
    }
    // Hand running-stitches at the hem. Short spaced bars ensure the seam
    // stays on the cloth even as the cape turns up over a moving sleeve.
    for(let i=0;i<(detail?120:72);i++){
      const a=i*2*PI/(detail?120:72),b=a+(detail?.027:.044);
      q.quad(point(a,.885,.003),point(a,.893,.003),point(b,.893,.003),point(b,.885,.003),'#ac907a');
    }
    for(const side of both){
      if(detail){
        // The curved shoulder seam and a pair of long darts follow the
        // moving sleeve. Vary the width from ink to a wedge of cool shade.
        // Interpolate on the sewn triangles, including the arm support
        // near the shoulder cap. A radial offset alone clips this seam.
        function stitch(a,v,lift){
          const r=(a/(2*PI)+1)%1*count,j=Math.floor(r),u=r-j;
          let k=0;
          while(stages[k+1]<v)k++;
          const f=(v-stages[k])/(stages[k+1]-stages[k]);
          const b=weave[k][j],p=weave[k+1][j+1],h=f>u?weave[k+1][j]:weave[k][j+1];
          const w=abs(f-u),s=Math.min(u,f);
          const r0=1-Math.max(u,f);
          return [r0*b[0]+s*p[0]+w*h[0]+lift*sin(a),r0*b[1]+s*p[1]+w*h[1]+lift*.58,
            r0*b[2]+s*p[2]+w*h[2]-lift*cos(a)];
        }
        function pleat(a,b,start,end,bow,extent,color,lift=.0022){
          // Wide shadow wedges span several triangles on the shoulder.
          // Sample their interior as well as both edges so that the
          // convex wool never emerges through the middle of a fold.
          const steps=extent>.05?4:1,n=steps>1?28:21;
          let prev;
          for(let i=0;i<=n;i++){
            const u=i/n,v=start+(end-start)*u,p=sin(PI*u);
            const t=a+(b-a)*u+bow*p,w=extent*p**.91*(1.45-.83*u),row=[];
            for(let j=0;j<=steps;j++){
              row.push(stitch(side*(t+w*j/steps),v,lift));
              if(prev&&j)cloth.quad(prev[j-1],prev[j],row[j],row[j-1],color);
            }
            prev=row;
          }
        }
        let seam;
        for(let i=0;i<=36;i++){
          const u=i/36,p=sin(PI*u);
          const a=side>0?.398+1.484*u:-.058-1.55*u;
          const v=side>0?.257+.139*u-.175*p:.221+.118*u-.098*p;
          const lo=stitch(a,v,.0021),hi=stitch(a,v+.0025*p,.0021);
          const shadow=stitch(a,v-(side>0?.016:.038)*p**1.12,.00155);
          if(seam){
            cloth.quad(seam[2],seam[0],lo,shadow,side>0?'#b9a59e':'#ae9b99');
            cloth.quad(seam[0],seam[1],hi,lo,'#5b494e');
          }
          seam=[lo,hi,shadow];
        }
        pleat(.956,1.631,.172,.646,.062,.161,'#94858b');
        pleat(.956,1.631,.172,.646,.062,.0046,'#644a51',.0036);
        pleat(.852,.76,.307,.57,-.003,.0033,'#674e55');
        if(side>0)pleat(.694,.627,.17,.42,-.032,.003,'#58464c');
        else pleat(.37,.308,.245,.554,.045,.112,'#ab9996');
        pleat(.586,.504,.309,.57,-.037,.072,'#958388');
        pleat(.586,.504,.309,.57,-.037,.004,'#6a5055',.0034);
      }
      const edge=[];
      for(let j=3;j<=14;j++){
        const v=j/14;
        edge.push([...point(side*(.029+.012*v),v,j===3?-.001:.003),.0018]);
      }
      sweep(q,4,edge,side>0?'#967965':milk);
    }
    // The short folded end sits on the cape above its top button. Use
    // the moving cloth as the support so it follows both shoulders.
    const ribs=[-.98,-.93,-.837,-.52,-.38,-.049,.19,.537,.928,1];
    const dyes=['#45222f','#8b3c46','#602c39','#472432','#582936','#40212f','#592d3a','#522738','#42232f'];
    prev=null;
    for(let j=0;j<=14;j++){
      const u=j/14;
      const row=ribs.map(w=>{
        const v=.11+(.5+.034*w)*u;
        const tuck=(1-abs(w))*.111*sin(1.27*PI*u);
        const a=w*(.221-.072*u)+.222+.123*u+.043*sin(PI*u)+tuck;
        const h=.009+.009*max(0,sin(5.6*w+.84*u+.35))+.006*u*u;
        return point(a,v,h);
      });
      if(prev)for(let i=0;i<dyes.length;i++)cloth.quad(prev[i],prev[i+1],row[i+1],row[i],
          j===14?'#4f2536':dyes[i]);
      prev=row;
    }
    for(const v of [.702]){
      const p=point(0,v,.013);
      // Small loop toggle and dark horn button through the cloth.
      for(const side of both){
        const a=point(side*.214,v,.008);
        q.ell(...a,.014,.013,.005,walnut,10,4);
        q.beam(a,p,.0035,.0035,seam,5,false);
      }
      const toggle=q.local(...p);
      toggle.ell(0,0,-.005,.012,.012,.006,cocoa,10,5);
      toggle.ell(0,.002,-.01,.01,.009,.003,walnut,10,5);
      for(const s of both)toggle.ell(.003*s,.002,-.014,.0014,.0015,.001,'#39252d',6,3);
    }
  }

  // A wool scarf wraps twice at the neck. The outside band crosses the
  // front obliquely and continues into one free, lightly fringed tail.
  function winterScarf(q,t,m,stride,detail,turn=0,soaring=false,facing=0){
    // Four seams trace the broad wool shapes: the low point, a turned
    // edge, the crossover and the inside roll touching the neck. Rows are
    // at 22.5 degree intervals from the centre of the chest to the back.
    // The two sides sag at different rates under their own weight.
    const drape=[
      [1.448,1.494,1.563,1.577],[1.475,1.505,1.554,1.59],
      [1.504,1.522,1.548,1.605],[1.507,1.529,1.542,1.612],
      [1.487,1.513,1.535,1.607],[1.484,1.511,1.536,1.598],
      [1.471,1.495,1.53,1.593],[1.459,1.498,1.535,1.594],
      [1.462,1.504,1.54,1.598],[1.47,1.509,1.543,1.606],
      [1.475,1.514,1.55,1.612],[1.482,1.528,1.565,1.617],
      [1.488,1.552,1.58,1.611],[1.49,1.54,1.581,1.605],
      [1.488,1.539,1.57,1.602],[1.474,1.52,1.563,1.586]
    ];
    // Roll each edge back on itself. The dark side of the overhang and
    // its narrow highlight remain visible from the opposite shoulder.
    const folds=[
      [.136,.143,'#482630'],[.167,.179,'#44212f'],[.186,.19,'#5c2b39'],
      [.194,.194,'#5b2b39'],[.196,.196,'#5b2a39'],[.195,.193,'#5c2938'],
      [.187,.187,'#5c2938'],[.185,.183,'#512332'],[.188,.188,'#4a2331'],
      [.19,.191,'#582938'],[.188,.189,'#592a3a'],[.182,.184,'#592a3a'],
      [.177,.176,'#5e2a3a'],[.17,.168,'#572837'],[.16,.158,'#432432'],
      [.148,.144,'#522533'],[.148,.148,'#5a2b39'],[.143,.142,'#5a2b39'],
      [.131,.133,'#5b2b3a'],[.109,.111,'#592a39'],[.085,.088,'#47232f'],
      [.043,.048,'#422330']];
    const wool=q.mat('paint'),count=detail?104:52,cloth=[];
    const profile=[drape[15],...drape,drape[0],drape[1]];
    for(let j=0;j<count;j++){
      const a=j*2*PI/count,x=sin(a),z=-cos(a);
      const [hem,lip,rim,crown]=curve(profile,1+j*16/count);
      // When the trailing sleeve lifts the back of the cape, only
      // that quarter of the bottom roll comes up with the shoulder.
      const raised=.027*max(0,-stride)*max(0,.64*x+.768*z)**8
        +.02*max(0,stride)*max(0,-.708*x+.706*z)**8
        +.013*m*m*(x*x+.52*max(0,z))+.004*max(0,-x)**4;
      const tip=.006*max(0,.845*x-.533*z)**24-.005*sin(6*a)*max(0,-z)**16;
      const h=hem+.021+.003*cos(4*a+.7)+raised+tip,l=max(h+.023,lip+.017);
      const c=crown+.011*max(0,x)+.008*max(0,-x);
      const r=Math.min(c-.01,max(l+.014,rim+.016+.005*sin(3*a-.94)));
      const heights=[h+.009,h+.001,h,h+.008,h*.44+l*.56,l-.004,l,l+.001,
        l+.003,l*.73+r*.27,l*.41+r*.59,l*.15+r*.85,r,r+.001,r-.006,
        r-.002,r*.67+c*.33,r*.29+c*.71,c-.003,c,c-.013,1.552];
      const shift=.041+.004*sin(2*a+.65)+.003*sin(5*a);
      const row=[],outer=shift+.012*max(0,-x);
      for(let i=0;i<folds.length;i++){
        const [width,depth]=folds[i];
        const wave=.0028*sin(a*5+.22*i)+.002*cos(3*a-.27*i)+.0011*cos(7*a+i*.24);
        const inward=i<8?0:Math.min(1,max(0,(.189-width)/.084));
        const bias=outer+(.01+.006*x-outer)*inward;
        row.push([x*(width+wave)+bias,heights[i]+.0019*sin(3*a+.3*i),
          z*(depth+wave)+.002*cos(2*a-.36*i)]);
      }
      cloth.push(row);
    }
    let prev;
    for(let i=0;i<folds.length;i++){
      const row=cloth.map(col=>q.p(...col[i]));
      if(prev)for(let j=0;j<count;j++){
        const k=(j+1)%count;
        wool.face(prev[j],row[j],row[k],prev[k],folds[i][2]);
      }
      prev=row;
    }
    // The illustrated shadows lie on the actual triangles of the wrap.
    // A fold can taper to an ink stroke, broaden, then end in a blunt tip.
    function stitch(a,v,lift){
      const f=(a/(2*PI)+1)%1*count,j=Math.floor(f),x=f-j;
      const k=Math.floor(v),y=v-k,c=cloth[j],d=cloth[(j+1)%count];
      const p=c[k],h=y>x?c[k+1]:d[k],b=d[k+1],s=Math.min(x,y),w=abs(y-x),u=1-s-w;
      const up=Math.min(1,max(0,(v-11)*.68))-.63*Math.min(1,max(0,3-v));
      return [p[0]*u+h[0]*w+b[0]*s+lift*sin(a),
        p[1]*u+h[1]*w+b[1]*s+lift*up,
        p[2]*u+h[2]*w+b[2]*s-lift*cos(a)];
    }
    function pleat(color,path,lift=.0015,width=4){
      let prev;
      const n=(path.length-1)*(detail?8:4);
      if(!detail)width=Math.ceil(width*.62);
      for(let i=0;i<=n;i++){
        const [a,low,high]=curve(path,i*(path.length-1)/n),row=[];
        for(let j=0;j<=width;j++){
          row.push(stitch(a,low+(high-low)*j/width,lift));
          if(prev&&j)wool.quad(prev[j-1],prev[j],row[j],row[j-1],color);
        }
        prev=row;
      }
    }
    // Sunlit fold on the right. Part of its edge disappears under the
    // darker centre, then emerges again just above the hanging end.
    pleat('#9d4b52',[[-1.94,10,10],[-1.7,7,13],[-1.16,7,13.04],[-.61,6.9,13],
      [-.29,7,12.79],[-.23,7.15,11.82],[-.197,7.15,10.93],[-.063,7.29,9.5],
      [.123,6.57,7.96],[.25,5.8,5.8]],.0019,8);
    pleat('#97454e',[[-.63,12.46,12.46],[-.41,11.7,13.04],[-.21,11.59,13.01],
      [-.04,12.01,12.84],[.164,12.59,12.59]],.0025,3);
    pleat('#9f4c53',[[-1.56,4,4],[-1.28,2,7.55],[-.85,1.35,7.2],[-.63,1.4,7.42],
      [-.46,2.31,7.39],[-.398,3.44,7.5],[-.348,4.75,7.41],[-.236,5.19,7.14],
      [.033,4.77,6.86],[.264,3.73,3.73]],.0024,9);
    pleat('#412430',[[-1.16,6.9,6.9],[-.8,5.57,8.1],[-.53,5.5,9.07],
      [-.26,5.81,8.23],[-.08,6.3,7.7],[.18,6.73,6.73]],.0038,7);
    pleat('#3d2331',[[.094,9.45,9.45],[.225,6.62,8.91],[.354,8.11,8.72],[.46,8.68,8.68]],.0026);
    pleat('#422633',[[.16,5.3,5.3],[.42,7.71,8.01],[.63,9.7,9.88],[1.08,11.9,11.9]],.0026,1);
    pleat('#4b2230',[[.78,11.43,11.43],[.95,11.6,12.1],[1.24,10.41,11.78],[1.66,9.1,9.1]]);
    pleat('#432432',[[.18,15.5,15.5],[.37,15.96,16.84],[.57,16.8,17.12],
      [.76,17.32,17.32]]);
    pleat('#442031',[[.48,15.5,15.5],[.8,15.8,16.2],[1.11,16.42,16.78],[1.62,16.53,16.53]]);
    pleat('#8d4249',[[-1.33,17.2,17.2],[-1.14,17,18.16],[-.9,17.22,18.43],
      [-.63,17.66,18.5],[-.46,17.95,17.95]],.0019,4);
    pleat('#93464b',[[.01,17.1,17.1],[.17,16.8,18.31],[.32,17.56,18.62],[.59,18.24,18.24]],.0022,4);
    if(detail){
      pleat('#392432',[[-1.2,1.76,1.76],[-.54,1.89,2.08],[-.03,1.84,2.05],[.54,1.91,1.91]],.0014,1);
      pleat('#392330',[[.16,12.7,12.7],[.51,12.21,12.45],[.96,12.41,12.61],[1.39,12.3,12.3]],.0017,1);
    }
    // Each cross-section rolls along the drifting spine, then turns
    // toward the viewer as it unfurls. The far end lags on gusts and turns.
    const air=.59+.41*sin(t*1.66),reach=.368+.108*air-.169*m;
    function at(v,w){
      const wave=2.056*t-6.86*v,fold=sin(wave+.4),twist=.69*sin(wave+1.61);
      if(soaring){
        // The tail clears the wing root and trails behind the upper spar.
        const x=.109+v*(.219+.044*fold);
        const y=1.535+.087*sin(PI*v)+v*(.057*fold-.055*v);
        const z=.107+.863*v+.022*v*fold;
        const width=.057+.009*v+.005*sin(v*6.28);
        const k=Math.min(1,v*2.9),a=-facing*k*k*(3-2*k);
        const dx=x-.108+w*(.018+.022*sin(wave+.6)+.011*v);
        const dz=z-.092+.012*w*w+.008*sin(w*5.44+wave)+twist*w*width;
        return [.108+cos(a)*dx-sin(a)*dz,y+w*width*(1-.42*twist*twist)+.006*w*w-.118*v*a,
          .092+sin(a)*dx+cos(a)*dz];
      }
      // The knot sits forward of the loose hair on the outer shoulder.
      // Keep the first fold low on the cape, then roll it up in the wind.
      const rootX=.179,rootZ=-.047;
      const lift=.063*fold+.047*sin(t*1.22-3.9*v)-.031*stride;
      const k=Math.min(1,v*2.13),drag=k*k*(3-2*k),out=1-(1-k)**3;
      const x=(.119+.018*m)*out+v*reach+.032*v*fold+.052*v*v*turn+.039*sin(.91*PI*v);
      const y=1.533-.227*v-(.162-.114*m)*drag-.065*v*v+v*(lift+.121*m)+.038*m*v*sin(PI*1.22*v);
      const z=v**1.85*(.265+.419*m)+v*(.022*sin(5.6*v)+.027*sin(wave+1.18));
      const width=(.057+.009*v+.005*sin(v*6.28))*(.58+.42*drag)*(1-.145*v*v);
      const a=-facing*drag,curl=Math.max(0,Math.min(1,(v-.058)/.423));
      const roll=1.56*(1-curl)+(-.04+.48*twist)*curl;
      const tx=reach+(.78+.13*m)*(1-k)**2, tz=.04+v*(.48+.88*m);
      const side=w*width*sin(roll)/Math.hypot(tx,tz);
      const dx=x-tz*side+.008*w*w*curl;
      const dz=z+.006*w*w+.005*sin(w*5.44+wave)+tx*side;
      return [rootX+cos(a)*dx-sin(a)*dz,y+w*width*cos(roll)+.006*w*w-.118*v*a,
        rootZ+sin(a)*dx+cos(a)*dz];
    }
    q.sink.section?.('tail');
    const vs=[0,.037,.072,.111,.148,.184,.224,.265,.306,.348,.391,.434,.478,.52,.56,.604,.648,.693,.738,.781,.822,.851,.865,.885,.892,.94,.973,1];
    const ribs=[-1,-.93,-.72,-.45,-.21,.063,.31,.59,.84,.932,1];
    prev=null;
    for(const v of vs){
      const row=ribs.map(w=>at(v,w));
      const shade=soaring?'#8f2736':v<.2?'#692839':v<.46?'#75293a':'#862c3c';
      if(prev)for(let j=0;j<ribs.length-1;j++){
        const tint=v===.865||v===.892?'#db927b':j===0||j===ribs.length-2?'#742135':j===1?'#842431':shade;
        q.quad(prev[j],row[j],row[j+1],prev[j+1],tint);
      }
      prev=row;
    }
    for(let i=0;i<15;i++){
      const w=i/7-1,u=1.05+.009*sin(i*2.23+t);
      const root=at(1,w),knot=at(1.017,w),tip=at(u,w+.042*sin(i*3.34+t*3.6));
      tip[1]-=.021;
      q.beam(root,knot,.0031,.0039,collar,5,false);
      q.beam(knot,tip,.0037,.0012,i%3?'#8f2d37':'#782739',5,false);
    }
  }
  // A small rotation at the base of the skull. Face, ears, the drawn
  // strokes of the bangs and their contours share one transform. Below
  // the collar the tresses gradually yield to gravity and the cloth.
  function incline(h,pitch,roll){
    const cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
    const mat=h.mat,local=h.local;
    const point=(x,y,z,to)=>{
      const v=y-1.618,w=z-.007;
      const k=Math.min(1,max(.084,1+2.76*(v+.054)));
      const uy=cp*v-sp*w,uz=sp*v+cp*w;
      const X=x+k*(cr*x-sr*uy-x);
      const Y=y+k*(sr*x+cr*uy-v);
      const Z=z+k*(uz-w);
      to[0]=h.x+X*h.a-Z*h.b;to[1]=h.y+Y*h.s;to[2]=h.z+X*h.b+Z*h.a;
      return to;
    };
    const p=(x,y,z)=>point(x,y,z,[0,0,0]);
    h.p=p;
    h.mat=name=>{
      const part=mat.call(h,name);
      part.p=p;part.brushPoint=point;
      part.local=function(x,y,z,yaw=0,scale=1){
        const child=local.call(this,x,y,z,yaw,scale);
        [child.x,child.y,child.z]=p(x,y,z);
        return child;
      };
      return part;
    };
    return h;
  }
  const quietMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  function voyager(mesh,phase,m,t,soaring,aura,pose){
    // The feet stay anchored while the hip settles after a landing.
    const detail=pose?.detail!==false;
    const bank=pose?.bank||0,land=pose?.land||0,steps=pose?.steps;
    const run=steps?.run||0,turn=(steps?.turn||0)*.154;
    const air=steps?.air||0;
    const walk=soaring?.18:steps?steps.walk*(1.-air):m;
    const lean=soaring?.093:(.02+.056*run)*walk+.25*(pose?.lean||0)+.28*land;
    const beat=steps?.phase??(phase-PI*.5);
    const stride=soaring?.18+.09*sin(t*2):cos(beat)*walk;
    const swing=soaring?0:-sin(beat)*walk;
    const breath=sin(2.27*t);
    const sway=(steps?steps.sway:.025*stride)+.004*sin(t*1.58)+.285*bank;
    let bob=.0032*breath+(steps?steps.heave:.042*abs(swing)-.049*walk)-land;
    const hipTurn=.102*stride;
    // The lower foot constrains the pelvis on a slope or a long step.
    if(steps&&pose?.grounded){
      for(const f of steps.feet){
        if(!f.support||!Number.isFinite(f.x))continue;
        const lat=f.x-(f.s*.083+sway),back=f.z-f.s*.083*sin(hipTurn);
        const span=Math.sqrt(max(.391,.897*.897-lat*lat-back*back));
        const heel=abs(sin(f.tilt))*(f.tilt>0?.15:.05);
        bob=Math.min(bob,max(-.135,f.y+.124+heel+span-.998));
      }
    }
    mesh.sink.section?.('coat');
    const g=material(mesh,'fabric');
    const knees=both.map((s,i)=>leg(g,s,sway,bob,stride,swing,walk,soaring,steps?.feet[i],run,air,steps?.velocity||0,hipTurn));
    const pelvis=g.local(sway,bob,0,hipTurn);
    // The shoulders are still turning away when she looks over to us.
    // Keep her feet, line of sight and the orbit around her unchanged.
    const facing=-.607*(pose?.acting?.portrait||0);
    const twist=-hipTurn-.098*cos(beat-.13)*walk+.114*turn+facing;
    const q=dress(pelvis,knees,lean,walk,t,bank,detail,land,beat,run,turn,twist,facing);
    const armSwing=soaring?stride:cos(beat-.126)*walk;
    const arms=both.map(s=>sleeve(q,s,armSwing,walk,t,soaring,aura,run));
    const wind=soaring?.821:steps?steps.wind:m*.47;
    const lag=walk*cos(beat-.87);
    mesh.sink.section?.('cape');
    cape(q,t,wind,lag,aura,soaring,detail,arms);
    mesh.sink.section?.('scarf');
    winterScarf(q,t,wind,lag,detail,turn,soaring,facing);
    const scale=.89;
    const acting=pose?.acting;
    const glance=quietMotion||acting?0:(1-walk)*(1-air)*max(0,cos(t*1.118-3.89))**3;
    const h=q.local(-sway*.35+.157*bank,.003*breath-.046*lean+1.59*(1-scale)-bob*.204,-.25*lean,
      .066*stride+(acting?.headYaw??.028*sin(t*1.35))-.34*bank+.129*turn-.206*glance-facing,scale);
    if(!quietMotion||acting)incline(h,(acting?.headPitch||0)-.098*glance+.005*breath-.048*run+.014*walk*cos(beat*2-.6),
      .036*glance-(acting?.headRoll||0)+.006*sin(1.37*t+.46)+.024*turn-.019*stride+.067*facing);
    if(pose?.camera)pose.camera.crown=h.p(0,1.765,.006);
    mesh.sink.section?.('face');
    drawSnowFace(h,detail,acting);
    mesh.sink.section?.('hair');
    hairdo(h,t,wind,.72*lag+.224*turn,detail,pose?.camera);
  }

  // The two ashwood spars support two rows of overlapping white feathers.
  // Longer primaries are darker at the tips and bank with a slight delay.
  window.drawGlider=function drawGlider(g,t){
    const wing=g.mat('fabric'),frame=g.mat('wood');
    const spars=[[.12,0],[.32,.187],[.61,.374],[.907,.48],[1.27,.524],[1.65,.59],[2.1,.784]];
    const tips=[[.368,-.466],[.56,-.519],[.783,-.512],[1.024,-.417],
      [1.28,-.324],[1.558,-.209],[1.81,-.047],[2.028,.162],[2.18,.374],[2.27,.621],[2.293,.914]];
    for(const s of both){
      const mount=(x,y,z)=>[s*x,1.352+y+x*.113*sin(3.65*t-.32*x),.119+z+.169*x];
      const rail=(u,h,z)=>{const [x,y]=curve(spars,u*6);return mount(x,y+h,z);};
      let top,bead,base;
      for(let i=0;i<=24;i++){
        const f=i/24,a=rail(f,0,.079),b=rail(f,-.094*(1-f)-.034,.102),c=rail(f,-.197*(1-f)-.036,.077);
        if(i){
          wing.quad(top,a,b,bead,milk);wing.quad(bead,b,c,base,'#a8aebe');
          frame.beam(top,a,.023-.012*f,i===24?.004:.022-.012*f,walnut,6,false);
        }
        top=a;bead=b;base=c;
      }
      for(let layer=0;layer<2;layer++){
        for(let i=0;i<tips.length-layer;i++){
          const k=i/10,root=curve(spars,k*5.02+.24*layer);
          const x=root[0],h=root[1]-.076;
          const [X,H]=tips[i],dx=X-x,dy=H-h;
          const scale=layer?.572:1;
          const len=Math.hypot(dx,dy)||1;
          const n=layer?5:8;
          let old;
          for(let j=0;j<=n;j++){
            const v=j/n,u=v*scale,bend=sin(PI*v),feather=sin(3.65*t-.42*i+v*.5);
            const cx=x+u*dx-.038*bend,cy=h+u*dy-.076*bend+u*u*.033*feather;
            const width=(layer?.108:.169)*(.612+.601*bend)*(1-v*v)+.001;
            const at=(r,d)=>mount(cx-dy/len*width*r,cy+dx/len*width*r,
              .04+.129*layer+.103*u+.045*bend+width*d-.04*r);
            const row=[at(-1,-.174),at(-.08,.256),at(.014,.287),at(1,-.133)];
            if(j){
              const colors=layer?['#d5d4d0','#f0eeeb','#f6f0e5']:
                i>=6&&v>.63?['#8693a4','#b5bdc8','#a4b3bc']:['#b2bdc2','#e8e7df','#d3d9da'];
              for(let k=0;k<3;k++)wing.quad(old[k],old[k+1],row[k+1],row[k],colors[k]);
            }
            old=row;
          }
        }
      }
    }
  };

  // Ascend blends in the stair pose, raising the sleeves and cape.
  window.drawTraveler=function drawTraveler(g,phase,move,time,variant=0,soaring=false,ascend=0,pose){
    if(!variant)return voyager(g,phase,move,time,soaring,ascend,pose);
    resident(g,phase,move,time,variant,pose?.detail!==false);
  };

  // A distinct cut of coat and resting pose for each trade. Heights are
  // measured to the eyes so the conversation camera can frame each face.
  const wardrobes=[null,
    {eye:1.673,coat:'#315f5a',trim:'#1b4146',wool:'#dbc79e',wrap:'#c98536',
      hair:'#e3dfcf',shade:'#aaa7a2',trousers:'#44434a',hat:'#63384a',glove:'#5c3a34',skin:'#edbb9b'},
    {eye:1.599,coat:'#88526c',trim:'#543c56',wool:'#f4debe',wrap:'#d0766a',
      hair:'#53323a',shade:'#36242e',trousers:'#433549',hat:'#a74457',glove:'#62394a',skin:'#f4c7ac'},
    {eye:1.731,coat:'#af6038',trim:'#63382b',wool:'#dfc699',wrap:'#347876',
      hair:'#352727',shade:'#261f25',trousers:'#374353',hat:'#83422c',glove:'#51312b',skin:'#dba17d'}];
  function resident(g,phase,move,time,id,detail){
    const p=wardrobes[id]||wardrobes[1],elder=id===1,mail=id===2,pilot=id===3;
    const t=quietMotion?0:time,step=sin(phase)*move,swing=cos(phase)*move;
    const sway=.016*step+.005*sin(1.13*t),bob=.0036*sin(1.95*t)+.026*(abs(swing)-move*.38);
    const look=.064*sin(1.19*t)+.11*max(0,cos(t*.85+id))**4;
    const q=material(g,'fabric').local(sway,bob,0,-.085*step-.036*sin(1.08*t));
    const h=q.local(-sway*.52,p.eye+bob*.32,elder?-.057:-.023,look+.091*step);
    const n=detail?16:8,k=detail?10:6,shoulder=p.eye-.26,width=mail?.175:elder?.217:.228;
    const wide=mail?.088:elder?.115:.121;
    for(const s of both){
      const x=wide*s,dz=.253*step*s,lift=.146*max(0,-s*swing);
      const ankle=[x*1.09,.135+lift,dz+.034*s],knee=[x,.51+lift*.58,dz*.55-.023-lift*.41];
      const hip=[x*.87+sway,.926+bob,-.013*step*s];
      const pant=material(g,'fabric');
      const legW=mail?.068:elder?.082:.09;
      const top=mail?.397:elder?.246:.353;
      const calf=[ankle[0],lift+top,ankle[2]];
      const ring=(a,r,dy=0)=>[a[1]+dy,r,r*1.045,p.trousers,a[2],a[0]];
      loft(pant,k,[ring(calf,.057,-.034),ring(calf,.068),ring(calf,legW*.96,.029),
        ring(knee,legW),ring(between(knee,hip,.19),legW*1.11),ring(hip,legW*1.24)]);
      const foot=pant.local(ankle[0],lift,ankle[2],s*.126);
      const brown='#4b322c',rim='#6a4636',sole='#2d2426';
      loft(foot,k,[[0,.072,.131,sole,-.056],[.032,.074,.136,sole,-.056],
        [.08,.071,.131,brown,-.057],[.145,.064,.078,brown,-.009],
        [top-.053,.076,.078,brown],[top-.037,.084,.083,rim],[top,.084,.082,rim]],true);
      if(detail){
        loft(foot,k,[[.147,.066,.078,rim,-.008],[.171,.068,.079,rim,-.006]]);
        foot.box(.062*s,.158,-.039,.012,.021,.027,brass);
        if(!mail)loft(foot,k,[[top,.073,.076,p.trousers],[top+.029,legW+.005,legW+.006,p.trousers],[top+.061,legW*.94,.081,p.trousers]]);
      }
    }
    if(mail){
      shell(q,n,[[.433,.265,.229,p.trim,.021],[.459,.271,.235,'#a87976',.021],
        [.668,.219,.182,'#514059'],[.932,.161,.118,'#514059']],(v,u,w)=>{
        const a=Math.atan2(w,u),pleat=.014*cos(7*a);
        v[0]+=u*pleat;v[2]+=w*pleat;v[1]+=(1-v[1])*.025*sin(4*a+t*1.03);
      });
    }
    const hem=elder?.57:mail?.756:.91;
    const a=elder?.272:mail?.227:.22,b=elder?.203:mail?.18:.167;
    const waist=elder?.222:mail?.153:.184,belly=elder?.182:mail?.124:.147;
    const chest=mail?.17:elder?.224:.228,front=mail?.144:elder?.182:.157;
    const profile=[[hem,a,b,p.trim],[hem+.018,a+.002,b+.003,p.trim],
      [hem+.059,a,b,pilot?p.trim:p.coat],[1.056,waist,belly,p.coat],
      [shoulder-.113,chest,front,p.coat,-.017],[shoulder,width,.122,p.coat,-.019],
      [shoulder+.054,width*.68,.104,p.coat,-.021],[shoulder+.091,.078,.079,p.coat,-.026]];
    loft(q,n,profile,true);
    // Fit both edges of each strap to the same cross-sections as the coat.
    const fit=(x,y,pad=.007,back=false)=>{
      let j=1;
      while(j<profile.length-1&&y>profile[j][0])j++;
      const p=profile[j-1],q=profile[j],u=(y-p[0])/(q[0]-p[0]);
      const w=p[1]*(1-u)+q[1]*u,d=p[2]*(1-u)+q[2]*u;
      const z=(p[4]||0)*(1-u)+(q[4]||0)*u;
      return [x,y,z+(back?1:-1)*(pad+d*Math.sqrt(max(0,1-(x/w)**2)))];
    };
    loft(q,n,[[1.007,waist+.018,belly+.014,p.trim],[1.057,waist+.009,belly+.011,p.trim]]);
    q.box(0,1.029,-belly-.016,.076,.047,.014,brass);
    if(detail){
      q.box(0,1.029,-belly-.024,.056,.031,.008,p.glove);
      const seam=[[-.004,hem+.019,-b-.005],[-.004,hem+.056,-b-.006],[-.004,1.02,-belly-.012],
        [-.004,1.057,-belly-.004],[-.004,shoulder-.113,-front-.023],[-.004,shoulder,-.146]];
      for(let j=1;j<seam.length;j++){
        const A=seam[j-1],B=seam[j];
        q.beam(A,B,.004,.004,p.trim,3,false);
        if(j===2||j===4){
          for(const f of pilot&&j===2?[.45]:[.18,.61]){
            const [x,y,z]=between(A,B,f);
            q.beam([x,y,z+.012],[x,y,z-.012],.012,.011,brass,7);
          }
        }
      }
      for(const s of both){
        const color=pilot?p.wool:p.trim;
        const lapel=(x,y)=>fit(x*width*s,shoulder-y,.012);
        let inside=lapel(.31,-.027),outside=lapel(.571,-.019);
        for(const [xx,yy,edge] of [[.274,.022,.68],[.23,.075,.536],[.19,.088,.682],
          [.146,.114,.592],[.118,.158,.386],[.083,.219,.092]]){
          const a=lapel(xx,yy),b=lapel(edge,yy);
          q.quad(inside,outside,b,a,color);
          inside=a;outside=b;
        }
      }
    }
    // Warm wool tucked under the chin. The older traveller leans forward.
    const collar=shoulder+.059,fw=elder?.152:mail?.126:.141;
    loft(material(q,'skin'),k,[[collar+.023,.063,.061,p.skin,-.024],
      [p.eye-.065,.071,.073,p.skin,-.025]]);
    loft(q,n,[[collar-.064,fw*.8,.136,p.trim,-.035],
      [collar-.018,fw+.019,.157,p.wrap,-.036],[collar+.009,fw+.016,.154,p.wrap,-.033],
      [collar+.02,fw+.021,.154,p.trim,-.034],[collar+.054,fw+.013,.149,p.wrap,-.033],
      [collar+.076,fw*.84,.119,p.wrap,-.037]],true);
    if(detail||elder){
      const s=mail?1:-1,end=elder?1.075:mail?1.158:1.198;
      const length=collar-end;
      let left=[.033*s,collar+.027,-.158],right=[.117*s,collar+.027,-.13];
      for(const f of [.02,.118,.241,.415,.606,.82,.924,.956,1]){
        const x=(.077+.018*sin(PI*f)+.012*f*sin(t*1.37))*s,y=collar-f*length;
        const pt=i=>f<.239?[x+i*s*.043,y,i<0?-.202:-.163]:
          fit(x+i*s*.043,y+i*f*.006,.024+.003*f);
        const a=pt(-1),b=pt(1),tone=f===.924?p.wool:p.wrap;
        q.quad(left,right,b,a,tone);
        if(detail)q.quad(right,[right[0],right[1],right[2]+.011],[b[0],b[1],b[2]+.011],b,p.wrap);
        left=a;right=b;
      }
    }
    for(const s of both){
      const breathe=.006*sin(t*1.93+s);
      const start=[s*width*.89,shoulder-.014,-.01];
      let elbow=[s*(width+.061),shoulder-.315,.028-.097*step*s];
      let wrist=[s*(width+.054),shoulder-.584,-.066-.251*step*s];
      let palm=[wrist[0],wrist[1]-.075,wrist[2]-.039];
      if(elder&&s<0){
        elbow=[-.304,1.127,.013];wrist=[-.321,1.128+breathe,-.254];palm=[-.321,1.132+breathe,-.322];
      }else if(mail&&s>0){
        elbow=[.23,1.065,-.036];wrist=[.174,1.146+breathe,-.287];palm=[.136,1.177+breathe,-.344];
      }else if(mail){
        elbow=[-.265,1.08,.067];wrist=[-.229,.93,-.134];palm=[-.193,.892,-.196];
      }else if(pilot&&s>0){
        elbow=[.366,1.179,.074];wrist=[.259,1.026,-.115];palm=[.195,1,-.136];
      }
      const r=mail?.071:elder?.085:.086;
      const cuff=between(elbow,wrist,.762);
      q.ell(...start,r*1.05,r*1.01,r*1.12,p.coat,k,detail?5:3);
      q.beam(start,elbow,r*1.05,r*.873,p.coat,k,false);
      q.ell(...elbow,r*.881,r*.93,r*.91,p.coat,k,detail?4:3);
      q.beam(elbow,cuff,r*.872,r*.789,p.coat,k,false);
      q.beam(cuff,wrist,r*.882,r*.863,pilot?p.trim:p.wool,k,true);
      if(detail)q.beam(between(cuff,wrist,.33),between(cuff,wrist,.44),r*.9,r*.897,p.trim,k,false);
      q.beam(wrist,palm,.042,.049,p.glove,k,false);
      const hand=q.local(...palm);
      hand.ell(0,0,0,.043,.062,.047,p.glove,k,detail?5:3);
      if(detail)hand.ell(-s*.034,.018,-.022,.019,.032,.026,p.glove,7,4);
      if(mail&&s>0)letter(hand,.143,.098,detail);
      if(elder&&s<0)staff(q,palm,detail,g.z<0);
    }
    if(!elder)satchel(q,pilot,shoulder,width,fit,detail);
    else if(detail){
      q.box(0,1.14,.182,.323,.397,.147,'#694734');
      q.box(0,1.209,.257,.317,.102,.021,'#855537');
      for(const s of both){
        q.box(.12*s,1.124,.265,.032,.34,.016,'#56392f');
        q.box(.12*s,1.164,.279,.039,.036,.009,brass);
      }
      q.beam([-.211,1.342,.203],[.211,1.342,.203],.088,.088,'#8d6d4f',9);
      for(const x of [-.12,.12])q.beam([x-.019,1.342,.203],[x+.019,1.342,.203],.091,.091,'#553830',9,false);
    }
    neighborHead(h,p,id,t,detail);
  }

  // Small painted shapes follow the curve of the cheek in both views.
  // The eyelids close around the iris. No separate eyeball is exposed.
  function neighborHead(h,p,id,t,detail){
    const elder=id===1,mail=id===2,pilot=id===3;
    const n=detail?22:8,paint=material(h,'paint'),skin=material(h,'skin');
    const copper='#96633c',cream='#f9e9cb',ink='#3a2626';
    const near=pilot?.116:mail?.108:.114,d=detail?12:6;
    const rose=elder?'#d39478':mail?'#e6a28a':'#b9765d';
    loft(skin,n,[[-.128,mail?.015:.026,.021,rose,-.068],
      [-.111,pilot?.066:.052,.059,p.skin,-.046],[-.086,pilot?.087:.078,.078,p.skin,-.039],[-.073,pilot?.094:.088,.085,p.skin,-.035],
      [-.035,near*.964,.103,p.skin,-.024],[0,near,.109,p.skin,-.015],
      [.035,near,.108,p.skin,-.011],[.08,.093,.102,p.skin],[.119,.067,.068,p.skin]],true);
    const blink=abs((t+id*1.072+48)%4.8-3.49);
    const open=quietMotion?1:Math.min(1,max(0,(blink-.026)*12));
    const front=(x,y,bias=0)=>[x,y,-.1269+4.37*x*x+.116*y+bias];
    const dot=(point,x,y,w,r,c,bias=0,n=10)=>{
      const center=point(x,y,bias);
      let a=point(x+w,y,bias);
      for(const [u,v] of polar(n)){
        const b=point(x+u*w,y+v*r,bias);
        if(u!==1)paint.tri(center,a,b,c);a=b;
      }
      paint.tri(center,a,point(x+w,y,bias),c);
    };
    const eyeW=mail?.023:elder?.021:.024;
    for(const s of both){
      const x=s*(mail?.042:.044);
      if(detail){
        skin.ell(.108*s,-.018,-.005,.018,.034,.019,p.skin,8,4);
        skin.ell(.116*s,-.018,-.018,.01,.018,.007,rose,7,3);
        const H=mail?.0114:elder?.0078:.009;
        const lid=(u,up,offset=0)=>{
          const edge=(pilot?.001:mail?-.0012:-.0014)*u;
          const arc=1-u*u,mid=elder?.0035*arc:-.0038*arc;
          const y=mid+(H*(up?1.05:-.72)*arc-mid)*open;
          return front(x+.0235*s*u,edge+y+offset,-.0018);
        };
        for(let j=0;j<8;j++){
          const a=j*.25-1,b=a+.25;
          const width=u=>(.001+(.0031+.00084*u)*(1-u*u));
          if(open>.05)paint.quad(lid(a,false),lid(b,false),lid(b,true),lid(a,true),'#fff1dc');
          paint.quad(lid(a,true),lid(b,true),lid(b,true,width(b)),lid(a,true,width(a)),ink);
          if(j>=5&&open>.4)paint.quad(lid(a,false),lid(a,false,-.0009),lid(b,false,-.0009),lid(b,false),'#8b5042');
        }
        if(open>.05){
          const u=x-s*.0013+.0016*sin(t*.86),y=.0017*open;
          const r=(mail?.0104:elder?.0068:.0081)*open;
          dot(front,u,y,.0097,r,ink,-.0045,14);
          dot(front,u,y,.0081,r*.9,mail?'#905234':pilot?'#446264':'#5e4938',-.0051);
          dot(front,u,y*1.2,.0047,r*.75,'#382328',-.0057);
          if(open>.7)dot(front,u-.003,y+.003,.0019,.0018,'#fff2d8',-.0061,7);
        }
        if(mail){
          paint.tri(lid(.84,true),front(x+s*.029,.0043,-.003),lid(1,true),ink);
          for(const [a,b] of [[.049,-.024],[.061,-.022],[.068,-.027]])dot(front,s*a,b,.0011,.0012,'#b9785c',-.002,5);
        }
        const A=elder?.032:mail?.027:.024,B=elder?.04:mail?.032:.036;
        const brow=elder?'#e8d7b6':p.hair;
        const width=mail?.0038:.0071;
        const line=[[.019,A],[.035,B-.001],[.055,B],[.071,B-.004],[.078,B-.009]];
        for(let j=1;j<line.length;j++){
          const [x0,a]=line[j-1],[x1,b]=line[j];
          paint.quad(front(x0*s,a,-.003),front(x1*s,b,-.003),
            front(x1*s,b+(j<4?width:.001),-.003),front(x0*s,a+(j>1?width:width*.6),-.003),brow);
        }
        if(elder||pilot){
          const a=front(s*.047,-.011,-.0014),b=front(s*.066,-.009,-.0014);
          paint.tri(a,b,front(s*.057,-.012,-.0015),'#ad7458');
        }
      }else{
        dot(front,x,0,eyeW*.82,.0059*open,'#fff3dc',-.004,6);
        dot(front,x,.0008,.009,.008*open,ink,-.005,6);
        paint.tri(front(x-s*.02,0,-.005),front(x,.009,-.005),front(x+s*.026,.004,-.005),ink);
      }
    }
    const nose=elder?.017:mail?.008:.012;
    const tip=[0,-.042,-.125-nose],bridge=[0,.006,-.122];
    for(const s of both){
      const base=[.011*s,-.047,-.122];
      paint.tri(bridge,base,tip,s<0?p.skin:elder?'#ddaa88':mail?'#f3bfa0':'#d29a77');
      paint.tri(tip,base,[0,-.052,-.122],rose);
      if(detail)paint.tri([s*.004,-.048,-.129],[s*.01,-.048,-.125],[s*.009,-.05,-.126],'#965f4c');
    }
    const lips=[[.023,-.069,-.119],[.012,-.073,-.1212],[-.004,-.074,-.1218],
      [-.018,-.071,-.1204],[-.026,pilot?-.066:-.068,-.1192]];
    for(let i=1;i<lips.length;i++){
      const a=lips[i-1],b=lips[i];
      paint.quad(a,b,[b[0],b[1]-.0015,b[2]],[a[0],a[1]-.0011,a[2]],'#803f38');
    }
    // The hair silhouette from behind lies under the brim at the temples.
    loft(paint,n,[[mail?-.153:-.127,.068,.053,p.shade,.041],
      [-.091,.103,.079,p.shade,.049],[-.046,.123,.099,p.shade,.049],[.022,.132,.111,p.hair,.036],
      [.079,.127,.135,p.hair,.008],[.141,.063,.069,p.hair,.012]],true);
    const tuft=(rows,color=p.hair)=>sweep(paint,detail?6:4,rows.map(([x,y,z,r,d=r])=>[x,y,z,r,d]),color,detail?3:1);
    for(const s of both){
      tuft([[s*.084,.076,-.072,.033,.018],[s*.107,.024,-.075,.024,.015],
        [s*.108,-.026,-.059,.013,.007],[s*.098,-.061,-.064,0,0]]);
      if(detail)tuft([[s*.092,.052,-.08,.009],[s*.102,.021,-.09,.008],
        [s*.096,-.022,-.081,.001]],p.shade);
    }
    if(elder){
      const beard='#dedbc9',pale='#f0e9d8';
      loft(paint,d,[[-.198,.011,.014,beard,-.128],[-.157,.052,.041,beard,-.119],
        [-.119,.082,.056,beard,-.087],[-.084,.089,.046,beard,-.083],
        [-.07,.083,.028,beard,-.075]],true);
      for(const s of both){
        tuft([[s*.096,-.023,-.059,.012],[s*.089,-.067,-.076,.019],
          [s*.068,-.106,-.093,.022],[s*.041,-.153,-.123,.003]],beard);
        tuft([[0,-.058,-.135,.011,.008],[s*.025,-.061,-.136,.016,.01],
          [s*.051,-.075,-.127,.011,.008],[s*.074,-.079,-.103,.001]],pale);
        if(detail){
          tuft([[s*.05,-.091,-.117,.011],[s*.038,-.124,-.142,.016,.011],
            [s*.019,-.175,-.16,.001]],'#b3aca4');
          tuft([[s*.046,-.09,-.134,.014],[s*.037,-.121,-.149,.015,.012],
            [s*.01,-.183,-.16,.001]],beard);
          tuft([[s*.077,.075,-.102,.022],[s*.057,.059,-.117,.017],[s*.026,.045,-.118,0]],beard);
        }
        const lens=h.local(s*.047,-.004,-.137,s*.345);
        // Brass spectacle rims with an open centre.
        const rim=(i,r)=>[r*cos(i),r*sin(i),0];
        const seg=detail?22:9;
        for(let j=0;j<seg;j++){
          const a=j*2*PI/seg,b=a+2*PI/seg;
          lens.quad(rim(a,.034),rim(b,.034),rim(b,.031),rim(a,.031),copper);
        }
        if(detail)h.beam([s*.078,-.003,-.125],[s*.126,.003,-.015],.002,.002,copper,4,false);
      }
      h.beam([-.016,-.002,-.147],[.016,-.002,-.147],.0023,.0023,copper,4,false);
      h.ell(.035,.211,.056,.031,.033,.031,'#c08b49',d,detail?5:3);
    }else if(mail){
      tuft([[-.049,.087,-.07,.019],[.003,.071,-.116,.031,.013],
        [.068,.053,-.106,.023,.01],[.103,.006,-.079,.001]]);
      tuft([[-.05,.079,-.089,.021],[-.07,.049,-.113,.026,.012],
        [-.092,.003,-.085,.002]],p.hair);
      if(detail)tuft([[-.04,.069,-.099,.018],[-.023,.056,-.133,.014,.008],[.033,.038,-.119,.001]],'#704044');
      for(const s of both){
        const air=.012*sin(1.7*t+.6*s);
        const braid=i=>[s*(.113+.023*sin(i*.41))+.092*i*air,
          -.059-.039*i,-.008-.038*i+.0014*i*i+.001*i*sin(t)];
        for(let i=0;i<8;i++){
          const a=braid(i),b=braid(i+1),r=.037-.0024*i;
          if(detail){
            const sign=i%2?1:-1,u=between(a,b,.5);
            tuft([[a[0]-sign*.008,a[1]+.016,a[2]-.003,r*.69],
              [u[0]+sign*.008,u[1],u[2],r*.95],
              [b[0]-sign*.005,b[1]-.016,b[2],r*.47]],i%2?p.hair:'#67383b');
          }else paint.beam(a,b,r,r*.9,p.hair,5,false);
        }
        const tip=braid(8);
        paint.ell(...tip,.024,.016,.024,'#ca8949',d,3);
        tuft([tip.concat(.012),[tip[0]+air,tip[1]-.033,tip[2],.024],
          [tip[0]+air*.7,tip[1]-.075,tip[2]-.012,.001]]);
      }
    }else{
      for(let i=-2;i<=2;i++){
        const x=i*.037;
        tuft([[x+.022,.091,-.086,.026],[x,.055,-.125+x*x*5,.022,.012],
          [x-.027,.019+.025*abs(sin(i*1.41)),-.121+x*x*4,.001]],i===-1?p.shade:p.hair);
      }
    }
    const rim=pilot?'#543125':mail?'#813444':p.wool;
    if(detail){
      for(const s of both){
        const c=elder?p.hair:p.shade;
        tuft([[.102*s,.062,-.067,.0024],[.119*s,.027,-.072,.002],
          [.117*s,-.016,-.072,.0015],[.109*s,-.048,-.066,.00015]],c);
        if(!pilot)tuft([[.091*s,.073,-.086,.0024],[.098*s,.023,-.094,.0021],
          [.102*s,-.029,-.08,.00017]],c);
      }
    }
    if(mail){
      loft(h,n,[[.068,.134,.142,rim],[.087,.141,.15,rim],[.112,.168,.167,p.hat,.008,-.008],
        [.137,.166,.169,p.hat,.016,-.022],[.174,.128,.119,p.hat,.025,-.041],
        [.194,.041,.037,p.hat,.031,-.037]],true);
      const flower=h.local(-.092,.094,-.127,PI-.55);
      badge(flower,0,0,.008,.044,cream,p.wool,6);
      flower.ell(0,0,.018,.013,.013,.01,brass,8,4);
      h.ell(-.038,.195,.033,.017,.013,.017,rim,7,3);
    }else{
      loft(h,n,[[.057,.14,.143,rim],[.071,.148,.153,rim],[.103,.147,.15,rim],
        [.122,.14,.14,p.hat],[.174,.103,.109,p.hat,.016],
        [.199,.049,.057,p.hat,.033,.016]],true);
      for(const s of both){
        const ear=h.local(s*.127,-.003,-.003,s*1.49);
        ear.ell(0,0,0,.049,.073,.027,rim,d,detail?5:3);
        ear.ell(0,.004,-.013,.043,.056,.023,pilot?p.hat:p.trim,d,detail?5:3);
        if(detail)ear.ell(0,0,-.037,.016,.02,.004,pilot?brass:p.wrap,8,3);
        if(pilot){
          const lens=h.local(.057*s,.091,-.141,s*.363);
          lens.beam([0,0,.014],[0,0,-.016],.058,.057,p.trim,d);
          lens.beam([0,0,-.016],[0,0,-.023],.052,.051,brass,d);
          lens.beam([0,0,-.023],[0,0,-.029],.043,.042,'#285765',d);
          lens.quad([-.038,.008,-.03],[-.021,.034,-.03],[.034,.015,-.03],[.036,0,-.03],'#84b9bb');
        }
      }
      if(pilot)h.beam([-.011,.094,-.171],[.011,.094,-.171],.005,.006,brass,6);
      if(detail&&elder){
        for(let i=0;i<38;i++){
          const a=2*PI*i/38;
          const at=(u,v)=>[.149*cos(u),v,.154*sin(u)];
          paint.quad(at(a,.078),at(a+.019,.078),at(a+.061,.101),at(a+.043,.101),'#c7b593');
        }
      }
      if(detail){
        const hoop=y=>[y,.1487,.1533,elder?'#b9a078':'#714533'];
        loft(h,n,[hoop(.071),hoop(.074)]);
      }
    }
  }

  function letter(g,w,h,detail){
    const y=.074,z=-.027;
    const A=[-w*.54,y+h*.42,z],B=[w*.5,y+h*.57,z],C=[w*.57,y-h*.4,z],D=[-w*.46,y-h*.6,z];
    if(detail)g.box(0,y,.003+z,w*.91,h*.8,.005,'#d2ab87');
    g.quad(A,B,C,D,'#e7c9a4');
    g.tri(A,B,[0,y-.019,z-.006],'#fff1c9');
    if(detail)g.ell(0,y-.013,z-.006,.012,.012,.006,'#922d32',8,4);
  }
  function staff(q,hand,detail,lamp){
    const [x,y,z]=hand;
    const stick=q.local(x,0,z);
    stick.beam([-.039,0,.021],[0,y+.089,0],.019,.016,'#644028',detail?8:5);
    stick.ell(0,y+.095,0,.03,.03,.029,brass,7,4);
    if(lamp){
      const lantern=stick.local(-.093,y-.139,0,.42);
      stick.beam([-.093,y-.045,0],[0,y+.057,0],.008,.008,walnut,5,false);
      lantern.box(0,0,0,.108,.157,.108,'#f4b65c');
      for(const s of both)lantern.box(.054*s,0,-.054,.01,.168,.011,walnut);
      lantern.box(0,-.083,0,.13,.017,.13,walnut);
      lantern.tube(0,.076,0,.093,.029,.04,walnut,6);
    }
  }
  function satchel(q,pilot,y,width,fit,detail){
    const color=pilot?'#4c3229':'#774029';
    // Lift the leather over the lapels, wrap over the shoulder, and
    // stitch it down along both sides all the way to the bag.
    const buckle=fit(width*.712*.56-.17*.44,(y+.029)*.56+.944*.44,.023);
    for(const back of [false,true]){
      const k=detail?15:8;
      let prev;
      for(let j=0;j<=k+1;j++){
        const f=j/k,x=width*.712*(1-f)-.17*f,y0=(y+.029)*(1-f)+.944*f;
        const at=s=>{
          if(!j)return [x+.019*s,y+.053-.005*s,.014];
          if(j>k)return [back?-.257:-.173,(pilot?.868:.892)-s*.006,back?.004:-.129+s*.024];
          const offset=back?.008:f<.185?.041:f<.49?.02:.015;
          return fit(x+.02*s,y0-.012*s,offset,back);
        };
        const a=at(-1),b=at(1);
        if(prev){
          q.quad(prev[0],prev[1],b,a,color);
          if(detail){
            const fold=v=>[v[0],v[1],v[2]+(back?-.012:.015)];
            q.quad(prev[0],a,fold(a),fold(prev[0]),walnut);
            q.quad(prev[1],b,fold(b),fold(prev[1]),walnut);
          }
        }
        prev=[a,b];
      }
    }
    if(detail)q.box(...buckle,.044,.031,.013,brass);
    const bag=q.local(-.216,.806,-.058,-1.01,pilot?.71:1);
    bag.box(0,0,0,.246,.212,.098,color);
    bag.box(0,.051,-.052,.247,.092,.022,'#965b37');
    bag.box(0,.017,-.067,.04,.091,.012,color);
    bag.box(0,-.007,-.076,.025,.022,.009,brass);
    if(!pilot)letter(bag.local(.025,.021,0),.167,.096,detail);
  }
  // Geometry tests sample the same shoulder and fabric functions as play.
  if(typeof module==='object'&&module.exports)module.exports={sleeve,cape};
})();
