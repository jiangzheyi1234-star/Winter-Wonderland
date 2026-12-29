// Snowbell travellers. Local +Z is the back of a coat, -Z the direction of travel.
(() => {
  'use strict';
  const {sin,cos,PI,abs,max}=Math, both=[-1,1];
  const ink='#20213e';
  // The offline page and the modelling/test scripts share the very same rig.
  if(!window.createSnowHumanoid&&typeof require==='function')require('./humanoid.js');
  const avatar=window.createSnowHumanoid?.();
  window.snowWardrobeRig=avatar;
  // Each item describes a cut or accessory, independent of a camera or
  // saved adventure. All jackets fit the same shoulder and wrist anchors.
  const coats=[
    {id:'ash',title:'灰呢偏襟',swatch:'#586170',short:0,room:0,cream:false},
    {id:'oat',title:'杏白双排',swatch:'#e1ccb3',short:.055,room:.006,cream:true},
    {id:'flight',title:'焦糖夹克',swatch:'#a76641',short:0,room:.010,flight:true,cropped:true}
  ];
  const trousers=[
    {id:'tights',title:'灰绒打底',swatch:'#525768'},
    {id:'denim',title:'靛蓝牛仔',swatch:'#465c7c',hem:'turnup'},
    {id:'taupe',title:'卡其锥裤',swatch:'#b19b85',hem:'turnup'},
    {id:'wide',title:'奶油阔腿',swatch:'#eaddca',hem:'full'}
  ];
  const footwear=[
    {id:'bow',title:'蝴蝶结鞋',swatch:'#252936'},
    {id:'loafer',title:'栗棕乐福',swatch:'#814b39'},
    {id:'lace',title:'奶白系带',swatch:'#efdeca'},
    {id:'chelsea',title:'切尔西靴',swatch:'#372621',shaft:true}
  ];
  const wraps=[
    {id:'berry',title:'酒红',swatch:'#8b3747'},
    {id:'fjord',title:'湖蓝',swatch:'#40617a'},
    {id:'none',title:'不戴',swatch:'transparent',bare:true}
  ];
  const items={coat:coats,pants:trousers,shoes:footwear,scarf:wraps};
  const parts=Object.keys(items);
  const worn=Object.fromEntries(parts.map(part=>[part,items[part][0]]));
  // Resolve coverage once, before either leg or sleeve is built. Overlaps
  // are local: a scarf replaces only the inner collar, a boot replaces
  // the stocking at the instep, trousers can cover the upper boot shaft.
  function resolveLayers({coat,pants,shoes,scarf}){
    const trousers=!!pants.hem,boot=!!shoes.shaft;
    return Object.freeze({
      trousers,boot,
      fittedWaist:!!coat.cropped,
      innerCollar:!!scarf.bare,
      coveredShaft:boot&&trousers,
      wide:pants.hem==='full'
    });
  }
  let layers=resolveLayers(worn);
  window.snowWardrobe={
    items,
    get fit(){return layers},
    get coat(){return worn.coat.id},
    current(){return Object.fromEntries(parts.map(part=>[part,worn[part].id]))},
    wear(selection){
      // A partial choice must not disturb any other piece. Old two-part
      // saves inherit the original tights and bow flats.
      for(const part of parts){
        const item=this.items[part].find(x=>x.id===selection?.[part]);
        if(item)worn[part]=item;
      }
      layers=resolveLayers(worn);
      return this.current();
    }
  };

  // The textile uses two small channel differences for its warp and
  // weft. The second dye changes their base, preserving both UVs and
  // the single-channel value used for crease shading. Canvas sees RGB.
  function woolColor(cut,v,u,t,pile=false){
    if(cut?.flight){
      v=max(56,v);
      return pile?[v+109,v+82+.375*u,v+53+.375*t]:[v+54,v-4+.375*u,v-33+.375*t];
    }
    if(cut?.cream)return [v+88,v+73+.375*u,v+56+.375*t];
    return [v,v+3+.375*u,v+10+.375*t];
  }
  const blues=new Map();
  function scarfDye(hex){
    if(worn.scarf.id!=='fjord')return hex;
    if(!blues.has(hex)){
      const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16);
      const rgb=g>100?[208,193,151]:[.36*r+7,.60*r+14,.64*r+26];
      blues.set(hex,'#'+rgb.map(x=>Math.round(x).toString(16).padStart(2,'0')).join(''));
    }
    return blues.get(hex);
  }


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
    milk='#eee0d6', oats='#e0d2cc', twill='#e5d7c7', collar='#82293e';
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
  function hairdo(h,t,m,stride,detail,camera,motion){
    const g=material(h,'paint');
    const ink='#2c2231',inner='#362a39',shadow='#413345',brown='#4f3c49',
      chestnut='#59414d',light='#725256',edge='#986b64';
    // The dark hairline recedes behind the ears. Only the space between
    // the exposed locks is filled here.
    shell(g,detail?42:24,[
      [1.568,.083,.037,inner,.096],[1.609,.121,.067,inner,.077],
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
    snowLocks({t,m,stride,detail,motion,h,brush,fringe,line,ink,inner,shadow,brown,chestnut,light,edge});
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

  // Double-faced raglan sleeve. Round the two links through the bend so
  // that a full-width cuff can turn over the elbow without a rigid hinge.
  function sleevePanel(q,s,shoulder,elbow,wrist,deploy,held=false,fabric=null){
    deploy=+deploy||0;
    const tucked=s<0&&q.pocket;
    const hill=x=>Math.exp(-x*x);
    const U=elbow.map((p,i)=>p-shoulder[i]),V=wrist.map((p,i)=>p-elbow[i]);
    const weight=1-(U[0]*V[0]+U[1]*V[1]+U[2]*V[2])/Math.max(.0001,Math.hypot(...U)*Math.hypot(...V));
    const length=.345+.15*weight;
    // Wool slips over the heel of a resting palm. Bending the elbow to
    // put a hand in the pocket or lift the bag takes up most of the ease.
    const quiet=q.settle||0;
    const down=Math.min(1,max(0,(-V[1]/Math.hypot(...V)-.35)/.55));
    const swing=.72*down*down*(3-2*down)*max(0,1-.88*weight);
    const hang=held||tucked?0:q.fitting?1:(quiet+(1-quiet)*swing)*(1-deploy);
    const easeLength=q.cut?.flight?.069:q.cut?.cream?.080:.085;
    const sections=[
      // distance from elbow, breadth, depth, dye
      [-1.164,.029,.036,90],[-1.123,.047,.053,94],
      [-1.066,.059,.069,98],[-.985,.068,.078,103],
      [-.86,.07,.080,104],[-.794,.071,.081,103],[-.744,.072,.081,101],
      [-.705,.072,.081,102],[-.665,.073,.081,103],[-.618,.073,.081,104],
      [-.529,.074,.081,106],[-.435,.074,.081,106],[-.36,.074,.081,105],
      [-.304,.074,.08,104],[-.244,.074,.08,105],
      [-.194,.074,.080,106],[-.11,.074,.081,107],[-.074,.074,.081,106],
      [-.029,.074,.081,105],[.054,.073,.080,103],[.108,.073,.08,106],
      [.168,.073,.08,106],[.213,.073,.079,106],[.252,.073,.079,105],[.287,.074,.079,104],
      [.346,.074,.078,104],[.4,.074,.078,103],[.488,.075,.078,104],
      [.562,.075,.078,103],[.597,.075,.078,102],[.612,.074,.077,91],
      [.635,.077,.079,108],[.743,.077,.079,103],[.766,.077,.079,95],
      [.778,.073,.076,71],[.751,.07,.073,45],[.648,.068,.069,38],[.58,held?.058:.067,.065,34]
    ];
    const rows=[];
    const N=28,angles=polar(N);
    // The simulated sleeve is a 6 × 8 tube. Use material coordinates,
    // including the two sides of the rolled edge, for both render passes.
    const net=s>0?fabric?.left:fabric?.right;
    const clamp=(a,r)=>max(-r,Math.min(r,a));
    // On the negative side the straight interpolation from X to Y would
    // aim through the arm. Bow the reference towards the back first.
    const roll=deploy*PI*.5;
    let axis=s<0?[cos(roll)**2,sin(roll)**2,Math.SQRT1_2*sin(2*roll)]:
      [cos(roll),sin(roll),0];
    for(let j=0;j<sections.length;j++){
      const [a,w,d,light]=sections[j];
      const k=Math.min(1,max(0,(a+length)/(2*length))),b=a>length?a:k*k*length;
      const [x,y,z]=elbow.map((p,i)=>p+a*U[i]+b*(V[i]-U[i]));
      let [X,Y,Z]=between(U,V,k);
      const h=Math.hypot(X,Y,Z)||1;X/=h;Y/=h;Z/=h;
      // Transport the cross-section as the hands swing past one another.
      const dot=X*axis[0]+Y*axis[1]+Z*axis[2];
      let rx=axis[0]-dot*X,ry=axis[1]-dot*Y,rz=axis[2]-dot*Z;
      const inv=1/(Math.hypot(rx,ry,rz)||1);rx*=inv;ry*=inv;rz*=inv;
      axis=[rx,ry,rz];
      const bx=Y*rz-Z*ry,by=Z*rx-X*rz,bz=X*ry-Y*rx;
      // Bending compresses the felt on the inner elbow while the
      // back is drawn long. Work in the current section's tangent plane.
      const cu=(V[0]-U[0])*rx+(V[1]-U[1])*ry+(V[2]-U[2])*rz;
      const cv=(V[0]-U[0])*bx+(V[1]-U[1])*by+(V[2]-U[2])*bz;
      const radius=Math.hypot(cu,cv,.055),flex=Math.min(1,.35+weight*1.19);
      const ring=[],tone=[];
      const row=max(0,Math.min(5,(a+.55)*5/1.316)),lo=Math.min(4,Math.floor(row));
      const fraction=row-lo,drop=max(0,Math.min(1,(a+.55)/.47));
      for(let i=0;i<=N;i++){
        const [u,v]=angles[i%N],outside=s*u;
        const front=max(0,-v),outer=max(0,outside),back=max(0,v);
        let dx=0,dy=0,dz=0;
        if(net&&row>0){
          const col=(i%N)*8/N,ix=Math.floor(col),f=col-ix;
          const l=24*lo+ix*3,m=24*lo+((ix+1)%8)*3;
          const mix=k=>(1-f)*((1-fraction)*net[l+k]+fraction*net[l+24+k])+
            f*((1-fraction)*net[m+k]+fraction*net[m+24+k]);
          dx=mix(0);dy=mix(1);dz=mix(2);
        }
        const radial=clamp(u*dx+v*dz,.019);
        const travel=drop*(held?.34:1)*(1-.89*max(0,-outside))*
          (1-(s===1?.72:.28)*back**2);
        const displacement=travel*radial;
        const cuff=Math.min(1,max(0,(a-.275)/.31));
        const innerBend=max(0,(u*cu+v*cv)/radius);
        const compressed=(.21+.67*innerBend+.29*front)*flex;
        // Two tapered folds fan from the inner bend. Neither reaches
        // the back seam. Their opposite banks round over in the light.
        const crease=a+.154+.196*outside+.095*v+.046*s-3.4*displacement;
        const pinch=a-.196-.192*outside+.06*v-.037*s+2.3*displacement;
        const foldA=(.71*hill((crease+.118)/.137)-hill(crease/.081));
        const foldB=(.56*hill((pinch-.154)/.149)-hill(pinch/.089));
        const pressure=compressed*(foldA+.74*foldB);
        const fallLine=outside-.49+.31*a+.073*s;
        const flute=(.68*hill((fallLine-.21)/.256)-hill(fallLine/.16))*
          hill((a+.13)/.65)*(front+.47*back);
        const pleat=hill((a+.034+.18*outside-.115*v)/.19)*(.48*front+.4*outer);
        // A long slanted dart runs down from the back of the elbow;
        // cutting it on the bias lets the outside fall over its edge.
        const line=a+.076+.343*v-.185*outside+.105*s+3.7*travel*dz;
        const gather=(.65*hill((line-.143)/.169)-hill(line/.079))*
          (.76*outer+.57*front+.29*back)*(.59+.41*flex);
        const heel=a-.35+.244*v+.205*outside+.05*s;
        const ridge=(.51*hill((heel+.101)/.103)-hill(heel/.078))*
          (.37*outer+.35*front)*(.39+.61*flex);
        // Soft diagonal valley pulled down from the inside of the raised wrist.
        const furrow=a+.196+.183*outside-.23*v+.081*s;
        const valley=(.62*hill((furrow-.117)/.098)-hill(furrow/.074))*
          (.8*front+.29*outer)*flex*(held?.88:.36);
        const reach=held?.005+.003*max(0,-s):.001;
        const lowerWidth=held?0:.005*cuff+.003*hill((a+.118)/.55);
        // Both cuts share the same narrow shoulder seam. Extra ease starts
        // below it so the opening wing never doubles the seam back.
        const release=Math.min(1,max(0,(a+.618)/.36));
        const easeOuter=outer*((q.cut?.room||0)*release*release*(3-2*release)*(.75+.25*front)*(held?0:1)*hill((a+.09)/.76)+.012*hill((a+.066)/.513)+.006*cuff);
        // The broad upper panel falls from a dropped shoulder, with
        // the irregular excess hanging towards the elbow and cuff.
        const dart=.0026*sin(6*PI*i/N+.066*j)*Math.min(1,j/8)*(1-.61*cuff);
        // A shallow diagonal compression fan forms on the outer elbow.
        // Bias it by the forearm pitch and ease it away before the cuff.
        const slack=held?0:(1-.8*deploy)*max(0,.74*outer+.62*front-.24*back);
        const bendLine=a+.18*v-.15*outside+.044*s+.31*V[2]-.6*dy;
        const buckle=slack*(.88*hill((bendLine-.097)/.152)-.93*hill(bendLine/.072)
          -.55*hill((bendLine+.26+.093*v)/.082)+.41*hill((bendLine+.353+.095*v)/.149));
        const wr=.0068*buckle+dart-.005*pleat+.013*pressure+.008*flute+.010*gather+.009*ridge+.007*valley-.008*innerBend*flex*hill(a/.34)+
          reach*hill((a-.22)/.48)+easeOuter+.003*front*hill((a+.551)/.221);
        // The loose edge turns inward at the underside. Its biased
        // fold runs up the forearm and deepens under compression.
        const gate=drop*(held?.46:1)*(.18+.82*max(0,.7*outer+.84*front));
        const seamLine=outside-.62+.22*cuff+.098*s+2.5*displacement;
        const crumple=cuff*gate*(.59*hill((seamLine-.3)/.255)-hill(seamLine/.225));
        const ripple=gate*cuff*(.0046*v*(v*v-3*u*u)+.003*(u*u-v*v));
        const shift=.010*crumple+ripple+.14*displacement;
        const A=u*(w+wr+lowerWidth+shift)*(tucked?1-.12*cuff:1-hang*cuff*(.096+.087*outer));
        const B=v*(d+wr+.56*lowerWidth+shift)*(held?1-.37*cuff:tucked?1-.21*cuff:1-(.088+.079*hang)*cuff);
        const fall=(held?.031:.017)*hill((a-.127)/.351)*(.57+.43*outside);
        // The upper lip rests on the wrist. The underside folds back
        // under the forearm as it comes across the chest.
        const bias=held?.014*v-.011+.003*s:.009*v-.024+.001*s;
        const yoke=hill((a+.64)/.242)*(.006*v+.008*outside);
        const along=Math.min(1,max(0,(a-.036)/.73));
        const lengthen=along*along*(3-2*along);
        const extra=held?.003:hang*(easeLength-.003*outside-.002*s-.008*v+.004*u*v);
        const slope=(held?.017:-.011)*outside*Math.min(1,max(0,(a-.327)/.27))+cuff*bias+yoke-lengthen*extra;
        // The cloth compresses on the inward half of a hanging cuff.
        // Flatten the seam into the underarm without pinching the outside.
        const ease=Math.min(1,max(0,(a+.52)/.73));
        const pressIn=max(0,-outside);
        const seamPad=.025*Math.exp(-((a-.055)**2)/.157)+.019*cuff+lowerWidth;
        const gap=.281-(s<0?.025:0)*(q.settle||0)+seamPad-s*x;
        const support=max(0,gap)+max(0,.021-abs(gap))**2/.084;
        const clearing=held||tucked?0:(1-deploy)*Math.min(.081,support)*ease;
        // Distribute pressure across the full opening so the lining
        // retains its thickness even with an arm resting on the hip.
        const fitCuff=cuff*(.415-.583*outside*w/.077-.086*pressIn);
        const clearance=clearing*((1-cuff)*pressIn*(.53+.47*pressIn)+fitCuff*(1-.68*hang*lengthen));

        // As a hand settles the outer lip of the cuff hangs below the
        // inner half supported by the ribbing. Keep its rolled return.
        const hangLip=(q.settle||0)*cuff*(s<0?1:.4)*outer*(1-.7*hang);
        let xx=x+rx*A+bx*B-X*slope+s*(clearance-.019*hangLip);
        let yy=y+ry*A+by*B-fall-Y*slope-.016*hangLip;
        if(held)yy-=.008*hill((a-.473)/.115)*outer*back;
        // Lay the high side into the yoke. The crown slopes away from the
        // neck instead of sitting as a second, spherical shoulder.
        if(a<-.5){
          // The turned collar runs 122 mm off the centreline. Ease the
          // inside of the shoulder cap against it as the arm swings.
          const cap=Math.min(1,(-a-.5)/.231),edge=.125-s*xx;
          xx+=s*.5*(edge+Math.hypot(edge,.004))*cap*cap*(3-2*cap);
          const limit=shoulder[1]+.063-.012*max(0,a+.85)-.422*max(0,abs(xx)-.104)-.59*max(0,abs(xx)-.199);
          const window=Math.min(1,(-a-.50)/.25),excess=yy-limit;
          yy-=.5*(excess+Math.hypot(excess,.019))*window*window*(3-2*window)*(1-deploy);
        }
        const capFall=hill((a+.71)/.33)*outer*(1-deploy);
        xx-=s*.005*capFall;yy-=.006*capFall;
        let zz=z+rz*A+bz*B-Z*slope-.008*hangLip;
        if(travel){
          // Resolve the proxy in the current arm frame. Limit inward
          // travel at the torso, while the outer wool remains loose.
          const extra=fabric?.reference?.(a,2*PI*(i%N)/N,s);
          const x0=travel*(.72*(rx*dx+bx*dz)+.67*X*dy+(extra?.[0]||0));
          const y0=travel*(.72*(ry*dx+by*dz)+.67*Y*dy+(extra?.[1]||0));
          const z0=travel*(.72*(rz*dx+bz*dz)+.67*Z*dy+(extra?.[2]||0));
          const free=held?.28:deploy+(1-deploy)*max(0,Math.min(1,(s*xx-.236)/.069));
          xx+=s*max(-.018*free,s*clamp(x0,.018));
          yy+=clamp(y0,.016);
          zz+=clamp(z0,.017);
        }
        if(held){
          // The fold wraps around the side of the coat, then rounds out
          // over the forearm as the hands meet in front of the body.
          const d=Math.min(1,max(0,(a+.87)/.78)),fold=d*d*(3-2*d);
          const near=.5+.5*Math.tanh((.218-abs(xx+.025))/.041);
          const front=-.147-.089*max(0,-xx)+.155*(1-near);
          zz-=fold*(.029+.013*near+.019*hill((a-.187)/.315)*max(0,-s));
          // The inside of the wide cuff flattens as it rests on the elbow fold.
          zz-=.012*cuff*max(0,v)*max(0,-s);
          zz-=fold*.5*(zz-front+Math.hypot(zz-front,.022));
        }
        if(q.cut?.flight){
          // The bloused lower sleeve pools above the shearling turn-back.
          const drape=hill((a-.393)/.27)*outer*(held?.24:tucked?.42:1);
          xx+=s*.008*drape;
          yy-=(.009+.003*v)*drape*(1-deploy);
        }
        ring.push([xx,yy,zz]);
        const join=a+.568+.14*v+.035*outside;
        const seam=hill(join/.035)-.56*hill((join-.073)/.044);
        const shadeIn=12*max(0,-outside)**2+7*back**2;
        const gray=light+15*buckle+2*outside+21*crumple+560*displacement-7*pleat+dart*410-4*compressed*hill(a/.25)+
          40*pressure+24*flute+33*gather+32*ridge+39*valley-shadeIn-18*seam;
        const pile=q.cut?.flight&&j>=30&&j<=35;
        const nap=pile?gray+6+3*sin(5*i+j)+1.8*sin(i*3+j*2.79):gray;
        tone.push(woolColor(q.cut,nap,i/N,j/(sections.length-1),pile));
      }
      rows.push({ring,tone});
    }
    return rows;
  }

  function woolSleeve(q,s,shoulder,elbow,wrist,deploy,held=false,fabric=null,repose=0){
    deploy=+deploy||0;
    const cloth=material(q,'melton'),hem=q.cut?.flight?'#583d33':q.cut?.cream?'#85746c':'#4a4b4d',inner=q.cut?.flight?'#422d2b':q.cut?.cream?'#756461':'#44474a';
    const V=wrist.map((p,i)=>p-elbow[i]);
    const rows=q.panels?.[s<0?0:1]||sleevePanel(q,s,shoulder,elbow,wrist,deploy,held,fabric);
    const N=28,rim=[0,0,0],folded=held||(s<0&&q.pocket);
    let prev,shades;
    for(let j=0;j<rows.length;j++){
      const {ring,tone}=rows[j];
      for(let i=0;i<=N;i++){
        const p=ring[i];
        if(j===rows.length-5&&i<N&&i%(folded?7:14)===0){
          const scale=folded?.25:.5;
          rim[0]+=p[0]*scale;rim[1]+=p[1]*scale;rim[2]+=p[2]*scale;
        }
        ring[i]=q.p(...p);
      }
      if(q.cut?.flight&&(j===30||j===36)){
        const pile=j===30;
        shades=shades.map((c,i)=>woolColor(q.cut,pile?82:61,i/N,(j-1)/(rows.length-1),pile));
      }
      if(prev)for(let i=0;i<N;i++){
        q.sink.add(prev[i],prev[i+1],ring[i+1],shades[i],shades[i+1],tone[i+1],cloth.kind);
        q.sink.add(prev[i],ring[i+1],ring[i],shades[i],tone[i+1],tone[i],cloth.kind);
      }
      prev=ring;shades=tone;
    }
    const {u,v,w,r,h,l,phase}=window.snowWristBasis(s,elbow,wrist,deploy);
    const C=cos(phase),S=sin(phase);
    // Seat the inner knit inside the pressed opening. Only its exposed
    // folds slide. The last two rings stay sewn to the anatomical wrist.
    const middle=V.reduce((d,x,i)=>d+x*(rim[i]-elbow[i]),0)/V.reduce((d,x)=>d+x*x,0);
    const offset=rim.map((x,i)=>x-elbow[i]-middle*V[i]);
    // The hidden start of the lining travels with the outer turn-back.
    // Leave the last two rings on the same seam when the elbow lifts.
    const lap=folded?0:Math.min(1,max(0,(middle-.89)/.22));
    let last;
    for(const [t,breadth,depth,color] of [
      [held?.81:.658+.148*lap,.036,.039,inner],[held?.844:.77+.074*lap,.037,.043,inner],
      [held?.878:.842+.036*lap,.041,.045,hem],
      [.919,.035,.039,'#45454a'],[.974,.031,.035,'#404146'],[1.033,.028,.031,'#414248'],
      [1.061,.026,.029,'#3b3b42'],[1.078,.023,.026,'#34343c']]){
      const join=held?middle-.033:Math.min(.90,middle)-.081;
      const end=Math.min(1,max(0,(t-join)/(1.055-join)));
      const follow=(held?1.015:.855)*(1-end*end*(3-2*end));
      const fit=1-(held?.307:.358)*follow;
      // At rest the soft knit sits on the forearm, inside the loose wool
      // opening. Let it turn towards the hand before emerging at the rim.
      const centre=follow*(1-.27*repose);
      const [x,y,z]=between(elbow,wrist,t).map((p,i)=>p+centre*offset[i]);
      const ring=polar(18).map(([c,d])=>{
        const rib=(t>1.04?0:.0011)*(2*c*d+.37*s*(2*c*c-1));
        // The raised palm rotates the opening away from the arm.
        // Seat the knit in the cavity and fade to the wrist seam.
        const seat=held&&s>0?.016*Math.min(1,max(0,(.968-t)/.157)):0;
        const flat=1-.204*repose*(1-end);
        const A=(C*c-S*d)*(depth+rib)*fit,B=(S*c+C*d)*(breadth+.75*rib)*fit*flat+seat;
        return q.p(x+A*u+B*r,y+A*v+B*h,z+A*w+B*l);
      });
      if(last)band(q,last,ring,q.p(x,y,z),color);
      last=ring;
    }
    if(s<0&&q.pocket)pocketWrist(q,last);
  }

  // Align the wrist to the forearm and transport that basis into flight.
  // The two endpoint meshes use different seam indices on the SAME oval.
  // Turn its pattern coordinates continuously while keeping the palm level.
  window.snowWristBasis=function(side,elbow,wrist,deploy){
    const [dx,dy,dz]=wrist.map((x,i)=>x-elbow[i]);
    const f=1/Math.hypot(dx,dy,dz),X=dx*f,Y=dy*f,Z=dz*f;
    const a=(1-deploy)/Math.max(.00001,Math.hypot(Y,Z));
    const b=deploy/Math.max(.00001,Math.hypot(X,Y));
    let x=a*(Y*Y+Z*Z)-b*Y,y=-a*X*Y+b*X,z=-a*X*Z;
    const k=1/Math.hypot(x,y,z);x*=k;y*=k;z*=k;
    const bx=Y*z-Z*y,by=Z*x-X*z,bz=X*y-Y*x;
    const c=cos(deploy*PI/2),s=sin(deploy*PI/2);
    return {u:s*x-c*bx,v:s*y-c*by,w:s*z-c*bz,r:c*x+s*bx,h:c*y+s*by,l:c*z+s*bz,
      ax:side*x,ay:side*y,az:side*z,bx,by,bz,phase:-(side>0?4:5)*PI/9*deploy};
  };

  // Place the bare hand alongside the actual cut. One hand hangs by
  // the side seam, the other falls further forward over the free leg.
  // Choose slack in the elbow before deriving height from the arm span.
  function freeWrist(q,s,shoulder,rock,breath){
    const lead=s<0,pocket=!!q.pocket;
    const cut=q.cut,room=cut?.flight?-.024:cut?.cream?.002:0;
    const side=(lead?.232:.248)+room+(pocket?.009:0)+.002*sin(rock-.49);
    const fore=(lead?.111:pocket?.076:.043)+.006*sin(rock-.56)+.003*sin(breath-.83);
    const flex=(lead?.41:.336)+.018*sin(breath-.64)+.014*sin(rock-.53);
    const u=avatar.armLength,v=avatar.forearmLength;
    const radius2=u*u+v*v+2*u*v*cos(flex);
    const dx=s*side-shoulder[0],dz=-fore-shoulder[2];
    const height=shoulder[1]-Math.sqrt(max(0,radius2-dx*dx-dz*dz));
    const pole=[s*(lead?.31:.33),0,1];
    return avatar.reachArm(shoulder,[s*side,height,-fore],pole);
  }

  // A tailor's continuous outline runs from the shoulder through the
  // elbow and cuff to the palm. Hands have a thumb and four curled fingers.
  function sleeve(q,s,stride,m,t,soaring,aura,run=0,jump=null,bank=0,stand=0,drop=0,foreStride=stride,deploy=soaring?1:0,fabric=null,fit=false){
    const spread=soaring?0:aura*(.91+.09*cos(t*2.23+s));
    // The shoulder follows the breathing ribcage, while the hand hangs
    // a little behind it. Fade the full chain as she takes a first step.
    const repose=stand*(1-spread)**2;
    const at=quietMotion?0:t;
    const breath=2.27*at-.29*s,rock=1.12*at+.78*s+.27*sin(.72*at);
    const settle=sin(rock)+.34*sin(breath-.43);
    const pull=-stride*s*(1-.72*spread);
    const rest=repose*(1-deploy)*(1-(jump?.keys?.blend??jump?.swing??0));
    const root=1.449+s*drop+rest*(-.002+.0015*sin(breath-.06));
    const shoulder=[.18*s,root,.006-.002*rest*sin(breath-.21)];
    // Two joint angles maintain the reach of both sleeves as the arm
    // swings. Keep the wrist relaxed at rest and bent in toward the hip.
    // The forearm trails the upper arm through each reversal. Preserve
    // full extension on the backswing without locking the elbow.
    const trailing=-foreStride*s*(1-.72*spread);
    let up=.134+pull*(.421+.363*run)+.153*run,
      down=.263+.069*m+.854*run-(.394+.575*run)*trailing-.21*run*max(0,-pull);
    // Relax the trailing arm and bend the other wrist as the weight settles.
    // Let one arm fall beside the supporting hip. The other hand hangs
    // slightly ahead of the wool, following the knee at rest.
    // The upper arm settles first, followed by the forearm. Both swing
    // about the same resting shoulder, with different breathing phases.
    const freeArm=repose*.5*(1+s),rearArm=repose*.5*(1-s);
    up+=stand*(-.054+.063*s)+repose*(.017*sin(breath-.21)+.025*sin(rock-.11));
    down+=stand*(.205-.022*s)+repose*(.009*sin(breath-.73)+.021*sin(rock-.56));
    const drift=.004*sin(2.1*at+s)+.013*run-.008*stand;
    let open=0,reach=0,wristPitch=down*(.777-.32*stand);
    wristPitch+=repose*(.128-.018*s+.016*sin(rock-.68)+.014*sin(breath-.81));
    if(jump?.keys){
      // The forward hand and the opposite knee share the drive, but the
      // elbow folds first and the hand finishes its arc several frames later.
      const k=jump.keys,front=s!==jump.lead,w=k.blend;
      const shoulder=front?k.frontArm:k.rearArm,elbow=front?k.frontElbow:k.rearElbow;
      up+=(shoulder-up)*w;
      down+=(elbow-shoulder-down)*w;
      open=(front?k.frontOpen:k.rearOpen)*w;
      reach=open*(front?.467:.558);
      wristPitch=down*.777+(.223*down+(front?k.frontHand:k.rearHand))*w;
    }else if(jump){
      // Sweep back under load, drive the arm opposite the leading knee,
      // then open both elbows to balance the descent. The forearm follows
      // its own arc. The projected lengths shrink as the arms spread.
      const side=s*jump.lead,drive=jump.drive,brace=jump.brace;
      const counter=side*(.42+.26*run+.134*drive-.19*brace);
      const upper=.08+counter-.386*drive+.125*brace-.281*jump.load;
      const fore=.78-.86*counter+.376*drive-.226*brace+.17*jump.load;
      up+=(upper-up)*jump.swing;
      down+=(fore-down)*jump.swing;
      up+=jump.prepare*(.362-.19*run);
      down-=jump.prepare*(.169-.056*run);
      open=(.306-.18*drive+.121*brace-.152*jump.load)*jump.swing;
      reach=(.16+.107*brace-.084*drive)*jump.swing;
      wristPitch=down*.777;
    }
    // At an easy walking pace the wrists brush past the coat. Open the
    // arc progressively when running, reaching, or banking into a turn.
    const stroll=jump?0:m*(1-run)*(1-spread)*(1-deploy)*max(0,1-5*abs(bank));
    const width=.059+.017*max(0,pull)+drift;
    const out=.245*sin(open)-width*(1-cos(open)),project=cos(open)-width/.245*sin(open);
    let elbow=[
      s*(.278+.017*max(0,pull)+drift+.103*spread+out-(.045-.007*s)*stand-.012*stroll+
        repose*(.004*s+.002*settle)-.016*freeArm),
      root-(.243-.042*spread)*cos(up)*project,.006+.248*sin(up)*project];
    // The forearm inside a turn follows the bank of the chest. Give
    // the hand room to pass outside the hip when the pelvis counterturns.
    const pass=elbow[2]-(.249-.134*spread)*sin(down)*cos(reach);
    // The rear hand clears the extra ease of a flared hem. A jacket
    // cut above the hips leaves this part of the swing unobstructed.
    const easeHem=q.cut?.cropped?0:(q.cut?.room||0);
    const room=.75*easeHem*m*max(0,pull)+max(0,-s*bank)*(1.23-.39*run)+.185*abs(bank)+.008*m+
      .017*run*Math.exp(-pass*pass/.022);
    const tuck=stroll*max(0,Math.min(1,(.023-pass)*7));
    let wrist=[
      s*(.28+.023*m+.007*pull+drift-.006*run+room-(.039-.013*s)*stand-.027*tuck+.296*spread+out+.249*sin(reach)+
        repose*(.009-.001*s+.003*sin(rock-.49))-.004*freeArm),
      elbow[1]-(.249-.15*spread)*cos(down)*cos(reach),elbow[2]-(.249-.134*spread)*sin(down)*cos(reach)];
    // Keep each link at its anatomical length at rest. As she walks
    // out of the pose, the original running and jumping arcs take over.
    if(q.fitting){
      ({elbow,wrist}=freeWrist(q,s,shoulder,rock,breath));
    }else if(rest>0){
      // Keep the unloaded side close to the trouser seam, with a soft
      // elbow behind the upper arm. Relax the wrist as the hand settles.
      const easy=rest*(.96+.08*sin(rock-.39));
      if(s<0){
        elbow[0]+=.007*easy;
        elbow[2]+=.014*easy;
        wrist[0]-=.003*easy;
        wrist[2]+=.014*easy;
        wristPitch-=.187*easy;
      }else{
        elbow[0]-=.006*easy;
        wrist[0]-=.002*easy;
        wrist[2]+=.024*easy;
        wristPitch-=.107*easy;
      }
      for(const [point,parent,length] of [[elbow,shoulder,.251],[wrist,elbow,.248]]){
        const dx=point[0]-parent[0],dz=point[2]-parent[2];
        point[1]+=rest*(parent[1]-Math.sqrt(max(0,length*length-dx*dx-dz*dz))-point[1]);
      }
    }
    // Blend directions about each joint separately, retaining bone length.
    // Lead with the elbow, and let the wrist and fingers follow the arc.
    const u=deploy+.25*deploy*(1-deploy),v=deploy-.36*deploy*(1-deploy);
    if(deploy>0){
      const arc=(from,to,a)=>{
        const d=from.map((x,i)=>x+(to[i]-x)*a);
        const gain=((1-a)*Math.hypot(...from)+a*Math.hypot(...to))/Math.hypot(...d);
        return d.map(x=>x*gain);
      };
      const fore=arc(wrist.map((x,i)=>x-elbow[i]),[s*.24,-.048,.067],v);
      elbow=arc(elbow.map((x,i)=>x-shoulder[i]),[s*.25,1.318-root,.093],u).map((x,i)=>x+shoulder[i]);
      wrist=fore.map((x,i)=>x+elbow[i]);
    }
    avatar.arm(q,s,shoulder,elbow,wrist,false);
    if(fit)return sleevePanel(q,s,shoulder,elbow,wrist,deploy,false,fabric);
    woolSleeve(q,s,shoulder,elbow,wrist,deploy,false,fabric,repose);
    // A charcoal underlayer ends at the wrist. Leave the fingers bare.
    const dir=[s*(.792*spread-.072+.055*stand+sin(reach)+.018*sin(t*1.57+s)
      +repose*(-.035+.031*s+.017*sin(rock-.89))+.011*freeArm-.015*rearArm),
      -(1-.42*spread)*cos(wristPitch)*cos(reach),-sin(wristPitch)*cos(reach)];
    // A free palm follows the forearm with a small release toward
    // gravity. Blend away on the first stride, before the take-off keys.
    const relaxed=rest*rest;
    if(relaxed>0){
      const axis=wrist.map((x,i)=>(x-elbow[i])/avatar.forearmLength);
      const follow=q.fitting?.64:.73;
      const hang=[axis[0]*.38-.023*s,axis[1]*follow+follow-1,axis[2]*follow];
      for(let i=0;i<3;i++)dir[i]+=relaxed*(hang[i]-dir[i]);
    }
    // In the airborne beat the fingers open after take-off and curl again
    // as the elbows take up the landing. The running hand stays loose.
    const lift=jump?.keys?.blend??jump?.swing??0;
    const hand=v-.22*v*(1-v);
    const fan=hand*.90+(1-hand)*Math.min(1,.63*spread+lift*(.35+.55*open)+repose*(.093-.034*s+.019*sin(rock-1.06)));
    if(hand>0)dir.forEach((value,i)=>{dir[i]+=([.954*s,-.286,.087][i]-value)*hand;});
    const release=repose*(.105+.008*s+.017*sin(rock-1.29)+.008*sin(breath-1.34));
    const grip=(1-hand)*max(0,(.063+.145*m+.553*run+.066*pull-.021*s*stand+.137*stand+.051*stroll-release+.102*freeArm+.044*rearArm)*(1-.65*lift-.61*spread));
    // The thumb edges face forward on both hands. The fingers open
    // independently of wrist angle, without losing the little-finger curl.
    const palmTurn=repose*(.42-.245*s+.032*sin(rock-.82)+.018*sin(breath-1.14));
    const hold=grip+relaxed*(.052+.012*s+.009*sin(breath-1.1)-grip);
    const spreadFingers=fan+relaxed*(.139-.012*s+.013*sin(rock-.9)-fan);
    avatar.hand(q,s,wrist,dir);
    window.drawSnowHand(material(q,'paint'),s,elbow,wrist,dir,deploy,hold,spreadFingers,false,palmTurn,repose);
    // The lower edge is carried up by the forearm as the elbow flexes.
    // The falloff is zero during the entire walking cycle.
    const contact=(1-deploy)*Math.min(1,max(0,(down-.89)/.64));
    const back=(1-deploy)*Math.min(1,max(0,(up-.566)/.47));
    return {shoulder,elbow,wrist,open:jump?.swing||0,contact:contact*contact*(3-2*contact),
      back:back*back*(3-2*back)};
  }

  // Both hands close over one grip. Keep the knuckles on its centreline
  // as each palm rolls around the leather by a different amount.
  function carry(q,s,drop,t,fabric=null,fit=false){
    // Match the breathing and weight-transfer cadence in balancePose.
    // The short swing lags its moving suspension point, with no mutable
    // history. A still portrait or a seek lands on the same geometry.
    const a=quietMotion?0:PI*(t-.85)/12;
    const breath=6*a+.51*sin(a)+.18*sin(2*a)-.09*sin(3*a);
    const shift=sin(3*a)+.33*sin(4*a),rise=sin(breath-.4);
    const bag=q.bagPose??={x:-.017+.004*shift,y:.939-.0016*rise,z:-.228-.002*sin(breath),
      yaw:.11+.016*shift,roll:.016+1.6*(drop+.014)-.006*rise,
      swing:.0014*sin(3*a-.24)+.0009*sin(4*a-.36)};
    const c=cos(bag.roll),r=sin(bag.roll),u=cos(bag.yaw),v=sin(bag.yaw);
    const pitch=.145*s+.39+.011*rise,h=cos(pitch),k=sin(pitch);
    function rotate(x,y,z){
      const Y=y*h-z*k,Z=z*h+y*k,X=x*c-Y*r;
      return [X*u-Z*v,x*r+Y*c,X*v+Z*u];
    }
    const palm=rotate(-.00066+.0587*s,.07889,-.01375);
    const knuckle=[bag.x+palm[0],bag.y+palm[1],bag.z+palm[2]];
    // Include the short length of wrist beyond the forearm in IK.
    const shoulder=[.173*s,1.431+s*drop,.006];
    const pole=[s>0?.48:-.93,-.51,.76];
    const {elbow,wrist}=avatar.reachArm(shoulder,knuckle,pole,.258,.251,.078);
    const rest=[-.247*s,-.937,-.205];
    avatar.arm(q,s,shoulder,elbow,wrist,true);
    if(fit)return sleevePanel(q,s,shoulder,elbow,wrist,false,true,fabric);
    avatar.hand(q,s,wrist,rotate(...rest));
    woolSleeve(q,s,shoulder,elbow,wrist,false,true,fabric);
    window.drawSnowHand(material(q,'paint'),s,elbow,wrist,rotate(...rest),false,0,0,{rotate,rest});
    return {shoulder,elbow,wrist,open:0,contact:0,back:0};
  }

  // Fit against the current cut before accounting for pressure at the cuff.
  // Pockets move with the pelvis, sleeves with the upper chest.
  function pocketArm(g,q,surface,opening){
    const state=q.pocket;
    const local=([x,y,z])=>{
      const p=g.p(x,y,z),u=p[0]-q.x,v=p[2]-q.z;
      return [(u*q.a+v*q.b)/(q.s*q.s),(p[1]-q.y)/q.s,(v*q.a-u*q.b)/(q.s*q.s)];
    };
    const [a,v]=opening(.48,0),p=local(surface(a,v));
    const lo=local(surface(a-.07,v)),hi=local(surface(a+.07,v));
    const dx=hi[0]-lo[0],dz=hi[2]-lo[2],l=Math.hypot(dx,dz);
    const T=[dx/l,0,dz/l],N=[dz/l,0,-dx/l];
    const hand=p.map((x,i)=>x+.0345*N[i]-.036*T[i]+(i===1?.021:0));
    const shoulder=[-.179,1.447-state.drop,.006];
    // Sweep the elbow back before moving it away from the rib cage.
    // Anchor the wrist to the welt while the shoulder follows the breath.
    const pole=[-.56,-.31,.59+(quietMotion?0:.022*sin(1.49*state.t))];
    const {elbow,wrist}=avatar.reachArm(shoulder,hand,pole,.251,.248,.078);
    avatar.arm(q,-1,shoulder,elbow,wrist,true);
    avatar.hand(q,-1,wrist,hand.map((v,i)=>v-wrist[i]));
    state.arm={shoulder,elbow,wrist,open:0,contact:0,back:0};
    Object.assign(state,{hand,N,local});
    q.panels[0]=sleevePanel(q,-1,shoulder,elbow,wrist,0,false,state.fabric);
  }

  function pocketWrist(q,ring){
    const {hand,N,local,lip}=q.pocket;
    const slot=(t,h,da=-.019)=>q.p(...local(lip(t,da,h)));
    const dir=(x,y)=>{
      const d=x.map((v,i)=>v-y[i]),l=Math.hypot(...d);
      return d.map(v=>v/l);
    };
    const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
    const along=dir(slot(.68,.012),slot(.28,.012)),normal=dir(q.p(...N),q.p(0,0,0));
    const U=dir(ring[0],q.p(...hand)),V=dir(ring[4],ring[14]);
    const a=dot(U,along),b=dot(V,along),scale=1/Math.hypot(a,b);
    const sign=Math.sign(dot(V,normal)*a-dot(U,normal)*b)||1;
    // Stitch the visible wrist to the returned edge of the welt. Its
    // compressed cross-section ends inside the pocket behind the fold.
    const ends=polar(18).map(([c,d])=>{
      const y=(a*c+b*d)*scale,z=sign*(a*d-b*c)*scale;
      return [slot(.48+.165*y,.0085+.004*z),slot(.455+.164*y,.012+.009*z,.115),z];
    });
    let last,shades;
    for(const u of [0,.13,.32,.55,.74,.9,1]){
      const next=[],tone=[];
      for(let i=0;i<ring.length;i++){
        const [end,middle,z]=ends[i],shadow=36*(1-u)**3+29*u**4+9*(1-z);
        next.push(between(between(ring[i],middle,u),between(middle,end,u),u));
        tone.push([228-shadow,181-shadow,163-.93*shadow]);
      }
      if(last)for(let i=0;i<ring.length;i++){
        const k=(i+1)%ring.length;
        q.sink.add(last[i],last[k],next[k],shades[i],shades[k],tone[k],14);
        q.sink.add(last[i],next[k],next[i],shades[i],tone[k],tone[i],14);
      }
      last=next;shades=tone;
    }
  }

  // Four equal leather stays suspend the panel below the grip. Solve
  // the lower bar angle from the projected upper and lower pin spacing.
  function winterBag(q){
    const {x,y,z,yaw,roll,swing}=q.bagPose;
    const g=material(q.local(x,y,z,yaw),'paint');
    const upper=.087,lower=.073,c=cos(roll),r=sin(roll);
    const beta=swing+Math.asin(upper*sin(roll-swing)/lower);
    const delta=upper*cos(roll-swing)-lower*cos(beta-swing);
    const drop=Math.sqrt(.257**2+(upper-lower)**2-delta**2);
    const U=cos(beta),V=sin(beta),X0=.007*r+drop*sin(swing),Y0=-.007*c-drop*cos(swing);
    const frame=(x,y,z)=>[x*c-y*r,x*r+y*c,z];
    const shell=(x,y,z)=>[X0+x*U-(y-.177)*V,Y0+x*V+(y-.177)*U,z];
    const shape=x=>Math.sign(x)*Math.abs(x)**.298;
    const edge=(w,d,y,z=0)=>polar(40).map(([u,v])=>shell(shape(u)*w,y+.004*(1-u*u),z+shape(v)*d));
    const panel=[
      [.158,.048,.002,'#141421'],[.164,.053,.008,'#11101b'],
      [.165,.055,.017,'#242234'],[.164,.054,.023,'#16151f'],
      [.161,.051,.064,'#191d2d'],[.154,.047,.116,'#20202c'],[.147,.042,.154,'#252532'],
      [.144,.038,.163,'#383644'],[.142,.033,.166,'#17151e'],
      [.135,.003,.159,'#13111a']];
    // A broad, quiet reflection across the leather dies at the seam.
    const light=(i,y)=>{
      const [u,v]=polar(40)[i];
      return abs(v)**.82*max(0,1-((y-.105)/.102)**2)*(.78+.22*u);
    };
    let prev,level;
    for(const [w,d,y,col] of panel){
      const ring=edge(w,d,y).map(p=>g.p(...p));
      if(prev)for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        const t=polar(40)[i][1];
        if(y>.023&&y<.16&&g.wash){
          g.wash(prev[i],prev[j],ring[j],ring[i],'#11101b','#2d3950',
            light(i,level),light(j,level),light(j,y),light(i,y));
        }else g.face(prev[i],prev[j],ring[j],ring[i],abs(t)<.44?'#171520':col);
      }
      prev=ring;level=y;
    }
    const bottom=edge(.158,.048,.002);
    for(let j=0;j<bottom.length;j++)g.face(g.p(...bottom[j]),g.p(...bottom[(j+1)%bottom.length]),g.p(...shell(0,.002,0)),null,'#101019');
    // Rolled edges follow the taper of the leather. A narrow second
    // highlight on the lit edge keeps the panel legible against the tights.
    const coal='#15151f',piping='#373442';
    for(const d of both){
      const z=d*.043;
      sweep(g,7,[[-.133,.139,z*.91],[-.121,.139,z*1.008],[-.01,.131,z*1.072],
        [.11,.139,z*1.008],[.133,.139,z*.91]].map(p=>[...shell(...p),.0021]),coal,5,2);
      sweep(g,6,[[-.132,.024,d*.049],[-.062,.02,d*.055],[.04,.02,d*.055],
        [.132,.024,d*.049]].map(p=>[...shell(...p),.0015]),piping,4,2);
      for(const s of both){
        const X=s*lower;
        g.ell(...shell(X,.148,z),.01,.02,.0048,coal,12,6);
        g.ell(...shell(X,.146,z+d*.004),.0027,.0027,.0017,'#ac8563',10,5);
        // Brass ring and a doubled leather handle, gathered at the top.
        const loop=polar(18).map(([u,v])=>[...shell(X+.0065*u,.173+.008*v,z),.00166]);
        sweep(g,7,[...loop,loop[0]],'#91715d',1,2);
        const from=shell(X,.177,z),to=frame(s*upper,-.007,d*.003);
        const strap=[from,between(from,to,.17),between(from,to,.46),between(from,to,.76),
          between(from,to,.91),between(from,to,.976),to,frame(s*(upper-.009),-.002,.002*d)];
        sweep(g,10,strap.map(([x,y,k])=>[x,y,k,.0039,.0033]),coal,4,2);
        sweep(g,6,strap.map(([x,y,k])=>[x-.001,y,k+d*.00292,.00072]),'#5d555d',4,2);
      }
    }
    const grip=[[-upper,-.007,0],[-upper+.009,-.002,0],[-upper+.022,0,0],
      [-.035,0,0],[.025,0,0],[upper-.022,0,0],[upper-.009,-.002,0],[upper,-.007,0]];
    sweep(g,16,grip.map(p=>[...frame(...p),.0054,.0058]),'#201f28',5,2);
    sweep(g,7,grip.map(([x,y,z])=>[...frame(x,y,z-.0052),.0006]),'#474352',5,2);
  }

  // Both the pelvis constraint and the leg solver need the position of
  // the ankle after rolling over the toe, not the centre of the sole.
  function rolledAnkle(X,lift,Z,tilt,angle){
    const c=cos(tilt),a=sin(tilt);
    const contactZ=tilt>.091?-.182:tilt<-.015?.062:-.153;
    const sole=Math.min(.002*c+.062*a,.009*c-.185*a,.024*c-.182*a);
    const advance=contactZ*(1-c)-.116*a;
    lift+=.124*(c-1)-sole+.0025;
    return [X-advance*sin(angle),.124+lift,Z+advance*cos(angle)];
  }
  // Articulated legs with low-cut ballet flats. The ankle rolls with each step.
  function leg(g,s,sway,bob,stride,swing,m,soaring,step,run=0,air=0,velocity=0,hipTurn=0,sit=0,soft=0,sprint=0,rollHip=0,glide=soaring?1:0){
    // Rotate the boot about the active contact patch instead of the ankle.
    // The heel-to-toe roll may lift the ankle but never pierces the ground.
    const gait=step&&Number.isFinite(step.x)&&glide<1&&air<.67;
    const angle=gait?step.yaw*(1-glide)+glide*s*.071:s*.071;
    const handed=s===1?1:-1;
    const falling=Math.min(1,max(0,-velocity*.144));
    let tilt=gait?step.tilt:.376*max(0,-s*swing)+.248*max(0,s*stride);
    let X=gait?step.x:s*(.088-.016*m);
    let Z=gait?step.z:.316*stride*s+.028*s*(1-m);
    let lift=gait?step.y+(step.soleLift||0):.117*max(0,-s*swing)**1.4;
    if(air>.01){
      Z=Z*(1-air)+air*(.029+s*(.232-.101*falling));
      lift=lift*(1-air)+air*(.13+.058*s)*(1.-.61*falling);
      tilt=tilt*(1-air)+air*(.38+.29*s-.32*falling);
    }
    if(glide){
      X+=(s*(.088-.016*m)-X)*glide;
      Z+=(.202+.096*s-Z)*glide;
      lift+=((s===1?.119:.037)-lift)*glide;
      tilt+=(.51-tilt)*glide;
    }
    // Anatomical two-link solution. The thigh and lower leg preserve their
    // lengths as the pelvis passes over the planted boot.
    const hip=step?.hip||[s*.083+sway,.998+bob+s*rollHip,s*.083*sin(hipTurn)+sit],heel=step?.ankle||rolledAnkle(X,lift,Z,tilt,angle);
    if(step&&!step.ankle&&(soft||gait)&&!step.support){
      // Ease an unloaded ankle into its reach limit. Directly clamping the
      // square root in the two-link solve can snap the knee into extension.
      const span=Math.hypot(heel[0]-hip[0],heel[1]-hip[1],heel[2]-hip[2]);
      if(span>.864){
        let length=.864+.031*Math.tanh((span-.864)/.031);
        if(sprint){
          // Retain a small knee bend in flight, then return to the contact roll.
          const a=step.progress||0;
          const t=max(0,1-Math.min(a,1-a)/.13);
          length+=sprint*t*t*(3-2*t)*(Math.min(span,.898)-length);
          // On a pivot or sudden stop the retiring toe may still be beyond
          // reach. Ease out of that previous support instead of popping free.
          const delay=step.duration>0?.28:.029*Math.min(1,max(0,(-bob-.11)/.025));
          if(step.startHeight===0&&span>.898&&a<delay){
            const u=a/delay;
            soft*=u*u*(3-2*u);
          }
        }
        // The release delay and fading sprint weight can leave a free boot
        // outside the two-link reach. Ease just the excess back toward the
        // hip, keeping a small bend in the knee through the transition.
        let w=soft*(1-length/span);
        const excess=span*(1-w)-.8975;
        if(excess>0){
          w+=(excess-.0015*Math.tanh(excess/.0015))/span;
        }
        for(let i=0;i<3;i++)heel[i]+=(hip[i]-heel[i])*w;
      }
    }
    const pole=[(step?.kneeOut??(step?.hip && step.support ? .605 : .084))*handed-.36*sin(angle),0,-cos(angle*.38)];

    // Resolve the opposite knee before draping an inseam. The temporary
    // carrier is local to this figure and the right leg still draws first.
    const mate=s>0?g.trouserMate:null;

    const c=cos(tilt),a=sin(tilt);
    X=heel[0];lift=heel[1]-.124;Z=heel[2];
    const foot=g.local(X,lift,Z,angle);
    const roll=p=>{
      const Y=p[1]-.124,u=Y*c+p[2]*a;
      p[2]=p[2]*c-Y*a;p[1]=u+.124;
      if(step?.cant){
        const x=p[0],v=sin(step.cant),w=cos(step.cant);
        p[0]=w*x+v*u;p[1]=.124+w*u-v*x;
      }
    };

    const knee=avatar.lower(s,hip,heel,angle,roll,pole);
    const bones=[hip,knee,heel];
    if(layers.wide){
      // Bring the other shoe into the same frame as the cloth, including
      // the lifted toe and rolled heel of a pivoting stride.
      const at=z=>{
        const p=[0,.046,z];roll(p);
        return [heel[0]+p[0]*cos(angle)-p[2]*sin(angle),heel[1]+p[1]-.124,
          heel[2]+p[0]*sin(angle)+p[2]*cos(angle)];
      };
      bones.sole=[heel,at(.014),at(-.151)];
    }
    if(mate)mate.draw(bones);
    g.sink.section?.(s<0?'rightLeg':'leftLeg');
    const draw=other=>{
      const waist=layers.fittedWaist?{sway,bob,sit,c:cos(hipTurn),a:sin(hipTurn)}:null;
      winterLeg(g,s,hip,knee,heel,angle,foot,roll,other,waist);
      flats(g,foot,roll,s);
    };
    if(s<0)g.trouserMate={draw,bones};
    else{
      draw(mate?.bones);
      if(mate)g.trouserMate=null;
    }
    // Feed the garment driver the same solved positions in the rotating hip frame.
    const local=([x,y,z])=>[(x-sway)*cos(hipTurn)+(z-sit)*sin(hipTurn),y-bob,(z-sit)*cos(hipTurn)-(x-sway)*sin(hipTurn)];
    // Publish the same two contact points to the ground-shadow pass.
    const patch=[[0,.002,.038],[0,.009,-.133]].map(p=>{roll(p);return foot.p(...p)});
    return {hip:local(hip),knee:local(knee),ankle:local(heel),patch};
  }

  // Opaque brushed jersey. Stations run hip (0) -> knee (1) -> ankle (2).
  // A rounded join carries one continuous fabric surface over the two rigid
  // links. Keep the heel, the pole vector and the boot's contact patch intact.
  const jersey=[
    // station, half width, sagittal radius, offset to back, graphite dye
    [-.06,.074,.083,0,74],[.045,.079,.091,.003,76],[.16,.083,.099,.004,79],
    [.265,.083,.099,.004,81],[.346,.081,.095,.003,83],
    [.408,.079,.092,.003,88],[.468,.077,.089,.002,103],
    [.546,.073,.084,.001,113],[.648,.067,.076,0,119],
    [.731,.062,.070,-.001,120],[.802,.057,.064,-.001,117],
    [.849,.0535,.060,-.001,114],[.891,.050,.056,-.003,111],
    [.924,.0485,.053,-.005,112],[.952,.0478,.052,-.006,114],
    [.976,.048,.051,-.007,116],[.993,.048,.051,-.007,117],
    [1.012,.0476,.050,-.007,116],[1.032,.047,.050,-.006,114],
    [1.052,.046,.050,-.004,110],[1.075,.0445,.049,-.0025,106],
    [1.103,.0435,.048,.0005,105],[1.137,.0437,.048,.0045,107],
    [1.186,.0455,.051,.008,111],[1.252,.048,.055,.012,115],
    [1.319,.049,.057,.014,117],[1.385,.048,.056,.0145,118],
    [1.46,.045,.052,.0125,117],[1.536,.041,.047,.010,114],
    [1.606,.037,.042,.0075,111],[1.632,.036,.0405,.007,108],
    [1.651,.0353,.040,.0065,106],[1.669,.0345,.039,.006,102],
    [1.687,.034,.0385,.005,107],[1.704,.0335,.037,.004,109],
    [1.74,.032,.036,.003,110],[1.798,.0305,.035,.002,106],
    [1.845,.030,.034,.002,104],[1.887,.0298,.0335,.002,106],
    [1.922,.0295,.034,.002,107]
  ];
  // Shared last for the stocking and the binding. The instep stops just
  // under the turned edge, so the lining meets the sock on a rolling foot.
  function throat(u,v,s){
    const front=max(0,-v),back=max(0,v);
    const width=.0358-.0049*v+.0009*u*s;
    return [u*width-.0015*s*front,.0505+.0115*front**2+.028*back**2-.0018*u*s,
      -.032+.082*v-.002*s*u*front];
  }

  // Pattern pieces are cut on the unpitched last. Build once per side and
  // apply the same ankle roll to every layer, including the stitching.
  const uppers=new Map();
  function closedUpper(foot,roll,s,last,lace){
    const key=lace?2*s:s;
    if(!uppers.has(key))uppers.set(key,makeUpper(s,last,lace));
    const {vertices,faces}=uppers.get(key);
    const world=vertices.map(([p])=>{
      const a=p.slice();roll(a);return foot.p(...a);
    });
    for(const [i,j,k,kind] of faces)
      foot.sink.add(world[i],world[j],world[k],vertices[i][1],vertices[j][1],vertices[k][1],kind);
  }
  function makeUpper(s,last,lace){
    const vertices=[],faces=[];
    const hide=19,metal=20,thread=14;
    const shade=l=>lace?[l+111,l+97,l+78]:[l+10,.67*l+7,.456*l+8];
    function sheet(n,rows,point,kind=hide){
      let prev=-1;
      for(const row of rows){
        const start=vertices.length;
        for(let j=0;j<=n;j++)vertices.push(point(2*j/n-1,row));
        if(prev>=0)for(let i=0;i<n;i++){
          const a=prev+i,b=start+i;
          faces.push([a,b,b+1,kind],[a,b+1,a+1,kind]);
        }
        prev=start;
      }
    }
    // The opening follows the final stocking courses, higher at the heel
    // and over the tongue. Leave a narrow allowance for the turned edge.
    function shape(a,k,h=0){
      const u=sin(a),v=-cos(a),f=max(0,-v),b=max(0,v);
      const [w,shift,rise]=last(u,v),edge=[.049*w+shift,.020+rise,-.060+.122*v];
      const t=(lace?.455:.53)+.21*v-.24*f*f,r=t*t*(2-t),lip=throat(u,v,s);
      const rim=between([u*(.033-.003*v),.095,-.010+.053*v],lip,r);
      rim[0]+=(.0021+.0008*sin(PI*t))*u;
      rim[1]=.095+(lip[1]-.097)*t+.002*sin(PI*t)*f;
      rim[2]+=.0021*v;
      const wall=[.049*w+shift+u*(.0015+(lace?.002:.006)*f*f),.039+rise,.001*v+edge[2]];
      const box=[u*(.045+(lace?.001:.005)*f*f-.003*b)+shift,.055+(lace?.003:.006)*f*f+.005*b,-.052+.107*v+.002*b];
      const instep=between(box,rim,.598);
      instep[0]+=.004*u;instep[1]+=.004+.003*f*f;
      const p=curve([edge,wall,box,instep,rim],k);
      const top=Math.min(1,max(0,(k-1.2)*.89))*f*f;
      p[0]+=h*u*(1-.42*top);p[1]+=h*(.15+.88*top);p[2]+=h*v*(1-.57*top);
      return p;
    }
    const cuts=[0,.087,.234,.51,.912,1.24,1.53,1.8,2,2.28,2.60,2.96,3.28,3.63,3.89,4];
    sheet(48,cuts,(q,k)=>{
      const a=q*PI,heel=max(0,-cos(a)),toe=max(0,cos(a));
      const dye=72+24*sin(.83*k)+4*s*sin(a)+9*toe**3-7*heel**4-19*max(0,1-3*k)-20*max(0,(k-3.54)/.46);
      return [shape(a,k),shade(dye)];
    });
    // Rolled topline with the return seated inside the sock.
    sheet(48,[[.002,-.0025,43],[.0022,.0003,77],[.0009,.0016,116],[-.0007,.0013,65],[-.00108,.00012,31]],(q,[out,y,l])=>{
      const p=shape(PI*q,4);p[0]+=out*sin(PI*q);p[1]+=y;p[2]-=out*cos(PI*q);
      return [p,shade(l)];
    });
    const facing=(a,k,h,l)=>[shape(a,k,h),shade(l)];
    // Reinforced heel counter, with a raised centre seam.
    sheet(20,[[0,.0003,51],[.23,.0012,76],[.9,.0015,76],[1.4,.0016,80],[1.85,.0016,79],[2.1,.0014,77],[2.17,.0013,104],[2.24,.0005,59]],(q,[k,h,l])=>
      facing(PI+q*(1.08-.097*k),k,h+.0009*max(0,1-8*abs(q)),l));
    // Burnished edge where the welt meets the hand-stitched upper.
    sheet(48,[[.04,.0002,25],[.086,.0015,44],[.204,.0015,106],[.25,.0002,43]],(q,[k,h,l])=>facing(q*PI,k,h,l));
    if(lace){
      laceUpper(sheet,shape,facing,metal,thread);
      return {vertices,faces};
    }
    // Raised apron folds over the front seam. Mark each saddle stitch
    // individually so the thread follows the turn around the toe.
    const apron=(q,k,h)=>shape(1.012*q,1.762+.412*q*q+k,h*(1-.83*q**8));
    sheet(32,[[-.119,.00025,33],[-.077,.0016,75],[-.02,.0026,122],[.021,.0022,99],[.057,.0007,40],[.093,.00042,87]],
      (q,[k,h,l])=>[apron(q,k,h),shade(l)]);
    for(let j=0;j<20;j++)sheet(1,[.102,.143],(v,k)=>
      [apron(.916*((j+.5+.31*v)/10-1),k,.00091),[192,144,100]],thread);
    // Saddle ends curve down to the quarters. The bit and its leather
    // keepers share these pattern coordinates with the broad strap.
    const saddle=(x,v,h)=>shape((1.31+.116*v)*x,3.08+.234*v-2.34*abs(x)**3,h*(1-.956*x**14));
    sheet(30,[[-1,.0006,41],[-.94,.002,105],[-.79,.0025,84],[-.69,.0025,67],
      [.31,.0029,91],[.81,.0024,86],[.946,.0022,108],[1,.0005,44]],
      (q,[v,h,l])=>[saddle(q,v,h),shade(l-19*abs(q)**6)]);
    const gold=[[88,51,24],[184,118,54],[249,221,159],[206,158,81],[134,89,45],[71,45,29],[88,51,24]];
    for(const d of both){
      sheet(5,[[-.46,.003,48],[-.39,.005,103],[0,.0055,89],[.39,.005,99],[.46,.003,42]],
        (q,[v,h,l])=>[saddle(d*(.488+.111*q),v,h),shade(l)]);
      sheet(14,gold.map((tone,i)=>[i*PI/3,tone]),(q,[a,tone])=>{
        const x=d*(.313+(.114+.023*cos(a))*cos(q*PI));
        const v=(.49+.102*cos(a))*sin(q*PI);
        return [saddle(x,v,.0054+.00145*sin(a)),tone];
      },metal);
    }
    sheet(12,gold.map((tone,i)=>[i*PI/3,tone]),(q,[a,tone])=>{
      const w=.113*(1+.43*q**6+.48*(1-abs(q))**6);
      return [saddle(.254*q,w*cos(a)+.033*q,.0065+.0018*sin(a)),tone];
    },metal);
    return {vertices,faces};
  }

  function laceUpper(sheet,shape,facing,metal,thread){
    // A short toe cap with a doubled seam, curving into the welt.
    const cap=(x,v,h)=>shape(1.22*x,2.004-1.789*x*x+v,h*(1-.81*x**12));
    sheet(32,[[-.134,.0004,102],[-.089,.0018,121],[-.026,.0018,108],[0,.0006,46],[.066,.0003,84]],
      (q,[v,h,l])=>[cap(q,v,h),[l+104,l+87,l+64]]);
    for(let i=0;i<20;i++)sheet(1,[-.127,-.102],
      (q,k)=>[cap(.91*((i+.5+.292*q)/10-1),k,.0017),[168,135,96]],thread);
    // A padded tongue under two floating quarters. The eyelet flaps
    // widen and settle against the last towards the outside of each shoe.
    sheet(10,[[2.15,.0004,57],[2.32,.001,76],[2.68,.0013,79],[3.06,.0014,77],
      [3.47,.0016,70],[3.85,.002,68],[3.95,.004,106],[4,.006,119]],(q,[k,h,l])=>{
      const p=shape(q*(.364+.046*(k-2)),k,h);
      const top=max(0,(k-3.5)*2);
      p[1]+=(.006-.003*q**4)*top;p[2]+=.0034*top;
      return [p,[l+103,l+85,l+65]];
    });
    const eye=(j,d)=>[d*(.345+.034*j),2.483+.342*j];
    const brass=[[.086,.0023,[120,91,67]],[.074,.0036,[217,179,107]],
      [.058,.0039,[244,220,171]],[.042,.0031,[99,64,37]],[.034,.002,[71,45,32]]];
    for(const d of both){
      sheet(18,[[0,.0014,54],[.029,.002,107],[.064,.0022,77],[.127,.0022,85],
        [.212,.0022,86],[.323,.0022,87],[.452,.0022,88],[.59,.0022,86],
        [.704,.0022,86],[.812,.0022,83],[.915,.0021,87],[.965,.0021,101],[1,.0007,63]],
        (q,[v,h,l])=>{
          const u=.5*(q+1),a=.18+.095*v+1.47*u;
          const k=(2.215-1.98*u**1.56)*(1-v)+v*(3.982-.144*u);
          return facing(d*a,k,h*(1-.73*u**14),l-8*u-17*max(0,1-13*u));
        });
      for(let j=0;j<4;j++){
        const [a,v]=eye(j,d);
        sheet(10,brass,(q,[r,h,c])=>[shape(a+r*cos(PI*q),v+1.04*r*sin(PI*q),h),c],metal);
      }
    }
    // Alternate the raised and lowered crossings instead of drawing a
    // single X on the vamp. The last pair disappears inside the knot.
    const cord=[[-1,-.0003,[151,125,96]],[-.658,.0006,[239,216,185]],
      [.17,.0008,[254,238,211]],[.77,.00055,[226,201,167]],[1,-.00047,[153,124,94]]];
    function pass(from,to,lift){
      sheet(10,cord,(q,[w,h,c])=>{
        const u=(q+1)*.5,arch=1-q*q;
        const a=from[0]+(to[0]-from[0])*u;
        const k=from[1]+(to[1]-from[1])*u+.029*arch+w*.044;
        return [shape(a,k,.0031+arch*lift+h),c];
      });
    }
    pass(eye(0,-1),eye(0,1),.0014);
    for(let j=0;j<3;j++)for(const d of both)
      pass(eye(j,d),eye(j+1,-d),d===1?.0036:.0011);
    for(const d of both)pass(eye(3,d),[0,3.716],.0039);
    const knot=shape(0,3.76,.0079);
    // Flat woven bows: two returning loops and two shorter tipped ends.
    function ribbon(points,d,tip){
      const end=points.length-1;
      sheet(end*3,cord,(q,[w,h,c])=>{
        const t=.5*(q+1)*end,[x,y,z]=curve(points,t);
        const a=curve(points,max(0,t-.14)),b=curve(points,Math.min(end,t+.14));
        const dx=b[0]-a[0],dz=b[2]-a[2],scale=.00232*w/Math.hypot(dx,dz);
        return [[knot[0]+d*(x+scale*dz),knot[1]+y+h,knot[2]+z-scale*dx],tip&&t>end-.48?[182,143,96]:c];
      });
    }
    for(const d of both){
      ribbon([[0,0,0],[.009,.003,.001],[.02,.003,.001],[.028,.0004,.005],
        [.026,-.002,.012],[.016,-.002,.009],[.006,.0017,.005],[0,-.001,0]],d);
      ribbon([[0,0,0],[.009,.0005,-.003],[.016,-.004,-.009],[.023,-.009,-.016],
        [.029,-.017+.0017*d,-.024+.004*d]],d,true);
    }
    sheet(8,[[-1,.0021],[0,.0034],[1,.0024]],(q,[u,r])=>
      [[knot[0]+u*.0046,knot[1]+r*cos(q*PI),knot[2]+r*sin(q*PI)],q<0?[235,210,177]:[203,176,147]]);
  }

  // The front of the last extends past the toe contact. Its upturned
  // lip lets the forefoot roll over that same patch on push-off.
  function bootLast(u,v,s){
    const f=max(0,-v),b=max(0,v),waist=Math.exp(-((v-.39)**2)/.098);
    const x=.049*u*(1-.185*waist+.145*b**3-.132*f**3)-.0034*s*f**4;
    const k=Math.min(1,max(0,(v+.216)/.987));
    return [x,.021+.024*k*k*(3-2*k)+.005*waist+.0075*f**5,-.060+.122*v-.012*f**5];
  }

  function chelseaUpper(g,s,frame,foot,roll,cuff,long){
    const n=64,circle=polar(n),rows=[],hide=19;
    const dye=l=>[l,.733*l+1,.645*l+3];
    const atFoot=p=>{roll(p);return foot.p(...p)};
    const ankle=(u,v,h,w,d,z,weight)=>{
      const a=atFoot([u*w,h,z+v*d]);
      if(weight===1)return a;
      const b=frame([2-(h-.124)/.448,w,d,z])(u,v);
      return between(g.p(...b),a,weight);
    };
    // The upper shaft travels with the shin. The lower folds and the
    // vamp follow the shoe. Under trousers the last ring is sewn directly
    // to the turned-in cuff, so that pivots cannot expose the ankle.
    const shaft=long?[[.134,.036,.040,.001,.732,54],[.143,.035,.039,.002,.562,42]]:
      [[.138,.0365,.041,.001,.70,54],[.150,.037,.042,.001,.60,46],
       [.159,.038,.043,.002,.495,58],[.173,.038,.043,.002,.357,48],
       [.196,.0395,.044,.003,.149,51],[.215,.0405,.045,.003,0,47],
       [.218,.041,.0455,.003,0,67],[.221,.040,.044,.003,0,75],
       [.222,.033,.037,.003,0,35],[.217,.032,.037,.003,0,22]];
    const colors=[36,51,62,68,60,56,59,51,57,45,59,48,...shaft.map(x=>x[5])];
    const point=(i,k)=>{
      const [u,v]=circle[i],tip=max(0,-v),back=max(0,v);
      if(k<7){
        const [x,y,z]=bootLast(u,v,s),h=back*back;
        const ball=u*(.0462-.0056*tip**3-.005*back)-.0028*s*tip;
        const p=[[x,y,z],[x+.0005*u,y+.0017,z+.0004*v],
          [x+.0008*u,.037+.022*h+.002*tip,z+.0027*tip**4+.001*back],
          [ball,.049+.018*h+.0034*tip,-.055+.116*v-.009*tip],
          [.042*u-.0019*s*tip,.062+.011*h+.001*tip,-.038+.095*v],
          [.040*u-.001*s*tip,.073+.007*h+.002*tip,-.023+.077*v],
          [.0385*u,.087+.003*h,-.013+.063*v]][k];
        return atFoot(p);
      }
      const fold=.0021*sin(3*v+.6*s);
      if(k===7)return atFoot([.037*u,.097+fold,-.007+.054*v]);
      if(k===8)return atFoot([.0378*u,.104+fold,-.005+.049*v]);
      if(k===9)return atFoot([.0361*u,.112+fold,-.003+.045*v]);
      if(k===10)return ankle(u,v,.118-.7*fold,.037,.044,-.001,.957);
      if(k===11)return ankle(u,v,.126-.55*fold,.0361,.042,0,.837);
      const [H,w,d,z,weight]=shaft[k-12];
      const p=ankle(u,v,H,w,d,z,weight);
      if(!long)return p;
      const j=i>>1,lip=i%2?between(cuff[j],cuff[(j+1)%32],.5):cuff[j];
      return between(p,lip,k===12?.16:1);
    };
    function strip(lines,segments,get,kind=hide){
      let last;
      for(const k of lines){
        const row=[];
        for(let j=0;j<=segments;j++)row.push(get(j,k));
        if(last)for(let j=0;j<segments;j++){
          const [a,A]=last[j],[b,B]=row[j],[c,C]=row[j+1],[d,D]=last[j+1];
          foot.sink.add(a,b,c,A,B,C,kind);foot.sink.add(a,c,d,A,C,D,kind);
        }
        last=row;
      }
    }
    for(let k=0;k<colors.length;k++)rows.push(circle.map((_,i)=>point(i,k)));
    const profile=[];
    for(let i=0;i<rows.length;i++){
      profile.push(i);
      if(i>=1&&i<=5)profile.push(i+.5);
    }
    profile.pop();
    strip(profile,n,(j,k)=>{
      const i=j%n,[u,v]=circle[i],toe=max(0,-v)**4;
      const r=Math.floor(k),p=rows[r][i];
      const vertex=k===r?p:p.map((x,d)=>(9*(x+rows[r+1][i][d])-rows[r-1][i][d]-rows[r+2][i][d])/16);
      const burnish=toe*(k<5?11*sin(1.36*k+2):0);
      const l=k===r?colors[r]:.5*(colors[r]+colors[r+1]);
      return [vertex,dye(l+burnish+3.8*u*s-2.6*v)];
    });
    // Match two shaft intervals to one sock or trouser interval using
    // the exact endpoints, without a split along the turned edge.
    {
      const k=rows.length-2,leather=dye(colors[k]),lining=dye(colors[k+1]),ring=rows[k];
      for(let i=0;i<n;i+=2){
        const l=cuff[i/2],r=cuff[(i/2+1)%cuff.length],m=ring[i+1];
        foot.sink.add(ring[i],l,m,leather,lining,leather,hide);
        foot.sink.add(m,l,r,leather,lining,lining,hide);
        foot.sink.add(m,r,ring[(i+2)%n],leather,lining,leather,hide);
      }
    }
    // Sample cut pieces on the actual posed leather, not on a rigid
    // cylinder. The side gussets taper into the curved quarter seam.
    const sample=(a,k,h)=>{
      let x=a*n/(PI*2);x-=Math.floor(x/n)*n;
      const i=Math.floor(x)%n,j=(i+1)%n,t=x-Math.floor(x),r=Math.floor(k);
      const p=between(between(rows[r][i],rows[r][j],t),between(rows[r+1][i],rows[r+1][j],t),k-r);
      const b=between(between(rows[r][(i+32)%64],rows[r][(j+32)%64],t),
        between(rows[r+1][(i+32)%64],rows[r+1][(j+32)%64],t),k-r);
      const w=h*foot.s/Math.hypot(p[0]-b[0],p[1]-b[1],p[2]-b[2]);
      return between(p,b,-w);
    };
    const rim=long?12.75:17.89;
    for(const d of both){
      const side=(q,k,h)=>sample((d>0?0:PI)+d*(q*.531+.059-.165*(1-k)),6.1+(rim-6.1)*k+1.85*q**4*(1-k),h);
      strip([0,.033,.094,.18,.255,.33,.42,.52,.61,.72,.86,.97,1],24,(i,k)=>{
        const q=i/12-1,edge=abs(i-12),lip=edge===12||k===0;
        const value=lip?25:edge===11||k===.033?57:i%2?38:26;
        return [side(q,k,lip?.00042:edge===11?.0021:.00139+.0004*(i%2)),[value,value*.868,value*.887]];
      });
      for(const edge of both)for(let j=0;j<(long?7:12);j++){
        strip([.901,.934],1,(i,q)=>[side(edge*q,.05+.916*(j+.57*i)/(long?7:12),.0023),[95,71,56]]);
      }
    }
    // The returned heel tab is covered by the trouser cuff.
    if(!long)strip([[.178,.043,38],[.181,.046,41],[.184,.047,61],[.204,.049,55],
      [.225,.054,62],[.235,.053,70],[.239,.050,80],[.238,.046,65],[.235,.044,50],[.214,.040,30]],6,(i,[y,z,l])=>{
      const u=i/3-1;
      const p=frame([2-(y-.124)/.448,.008,.001,z])(u,0);
      return [g.p(...p),dye(l+(abs(i-3)===2?17:abs(i-3)===3?-12:0))];
    });
    // A narrow leather welt and short lengths of contrasting thread.
    strip([[.12,.0005,33],[.49,.0019,76],[.99,.002,88],[1.16,.0006,43]],64,
      (i,[k,h,l])=>[sample(PI*i/32,k,h),dye(l)]);
    for(let j=0;j<58;j++)strip([.58,1.015],1,
      (i,k)=>[sample(PI*2*(j+.19+.62*i)/58,k,.00228),[138,97,62]]);
  }

  // Keep the heel and the forefoot contact patches used by footwork.js.
  // Let the welt turn up toward the toe and narrow below the inner arch.
  function flats(g,foot,roll,s){
    const shoe=worn.shoes?.id,lace=shoe==='lace',closed=lace||shoe==='loafer';
    const boot=layers.boot;
    const ink=lace?'#46332b':closed?'#211b1c':'#15141b',sole=lace?'#74523d':closed?'#302323':'#201e24';
    const facing=boot?'#785037':lace?'#b38051':closed?'#5e3728':'#39343a';
    const curveLast=(u,v)=>{
      const arch=Math.exp(-((v-.34)**2)/.172);
      const taper=-.071*max(0,v)**5+.026*max(0,v)+.11*max(0,-v)**4;
      const shift=-s*(.0029*max(0,-v)**3-.0021*arch);
      return [(1-taper-.126*arch)*u,shift,.0058*arch+.0034*max(0,-v)**6];
    };
    const soleShape=(p,u,v,i)=>{
      if(boot){
        const [x,y,z]=bootLast(u,v,s);
        if(i>1){
          const t=[0,0,.33,.59,.86,.96,1][i];
          p[0]+=t*(x-.049*u);p[2]+=t*(z+.060-.122*v);
          p[1]+=(y-.020)*(v>0?1:t);
        }else if(v>0)p[1]+=max(0,y-.020)*v*v;
      }else if(i>1){
        const [a,shift,rise]=curveLast(u,v),k=Math.min(1,(i-1)*.56);
        p[0]+=(shift+(a-u)*.05)*k;p[1]+=rise*k;
      }
      roll(p);
    };
    shell(foot,32,[[.008,.001,.001,ink,-.092],[.009,.046,.101,ink,-.084],
      [.011,.049,.115,sole,-.068],[.014,.050,.122,lace?'#765038':'#26232a',-.06],
      [.0162,.050,.1225,facing,-.06],[.0178,.049,.122,ink,-.06],
      [.020,.049,.122,lace?'#98704e':'#353039',-.06]],soleShape);

    if(closed)closedUpper(foot,roll,s,curveLast,lace);
    else if(!boot)bowUpper(foot,roll,s,curveLast);
    shell(foot,16,boot?[[.002,.031,.024,ink,.038],[.006,.031,.024,sole,.038],
      [.0075,.031,.024,'#7a5740',.038],[.01,.031,.024,'#352621',.038],
      [.015,.031,.024,'#47342c',.038],[.0165,.031,.024,'#36251f',.038],
      [.024,.0315,.024,'#50392b',.037],[.0252,.0315,.024,'#352821',.037],
      [.033,.032,.025,'#543c30',.036],[.035,.032,.025,'#382921',.036],
      [.038,.032,.025,'#665042',.036],[.043,.032,.025,ink,.036],
      [.0431,.0001,.0001,sole,.036]]:
      [[.002,.031,.024,ink,.038],[.0055,.031,.024,sole,.038],
      [.0068,.031,.024,lace?'#9c7757':'#413838',.038],[.008,.031,.024,ink,.038],
      [.015,.031,.024,lace?'#745139':'#252129',.038],[.018,.0315,.0245,ink,.037],
      [.0185,.022,.017,sole,.035],[.0186,.0001,.0001,sole,.034]],roll);
  }
  function bowUpper(foot,roll,s,curveLast){
    const leather=material(foot,'leather'),patent=material(foot,'patent');
    // Rounded box, flexible side wall, finished opening. Row positions
    // are sampled in cross section before applying pitch and terrain cant.
    function upper(u,v,k){
      const [a,dx,rise]=curveLast(u,v),f=max(0,-v),b=max(0,v);
      const edge=[.049*a+dx,.020+rise,-.060+.122*v];
      const rim=throat(u,v,s);
      const rollIn=k*k*(1.5-.5*k),t=1-(1-k)**2;
      const p=between(edge,rim,rollIn);
      const arch=Math.exp(-((v-.24)**2)/.13)*u*u;
      p[1]=edge[1]+(rim[1]-edge[1])*(t*(.92-.34*b)-.08*k*(1-k)+(.08+.34*b)*k);
      const toe=f**5;
      // The side panel runs beneath the ball of the foot. A little
      // extra room over the toes softens the edge of the patent cap.
      p[0]+=u*Math.sin(PI*k)*(.0015+.0037*arch+.0019*f);
      p[1]+=toe*(.0022*Math.sin(k*PI)-.0029*Math.sin(2*PI*k))+.0019*Math.sin(k*PI)*b;
      p[2]+=.0014*v*Math.sin(k*PI);
      return p;
    }
    const toWorld=p=>{roll(p);return foot.p(...p)};
    const row=(prev,next,q)=>{
      for(let j=0;j<next.length;j++){
        const i=(j+1)%next.length;
        q.sink.add(prev[j].p,next[j].p,next[i].p,prev[j].c,next[j].c,next[i].c,q.kind);
        q.sink.add(prev[j].p,next[i].p,prev[i].p,prev[j].c,next[i].c,prev[i].c,q.kind);
      }
    };
    let prev;
    const circle=polar(64);
    for(const k of [0,.078,.167,.265,.36,.45,.54,.631,.714,.80,.88,.941,.977,1]){
      const next=circle.map(([u,v])=>{
        const p=upper(u,v,k);
        const l=29+8*Math.sin(k*PI)+2*s*u-5*max(0,-v)-9*k**8;
        return {p:toWorld(p),c:[l,l+.7,l+4]};
      });
      if(prev)row(prev,next,leather);
      prev=next;
    }
    // A separate crescent of polished leather. The curved seam lies
    // forward of the bow, inset into the leather at each side.
    const cap=(a,t)=>{
      const u=sin(a),v=-cos(a),k=t*(.814-.41*a*a-.046*s*u);
      const p=upper(u,v,k);
      p[1]+=.0009*t;p[2]-=.00063;p[0]+=.00072*u;
      return p;
    };
    prev=null;
    const count=32;
    for(const k of [0,.117,.23,.349,.46,.571,.67,.772,.864,.938,.969,.986,1]){
      const next=[];
      for(let j=0;j<=count;j++){
        const a=1.346*(2*j/count-1),p=cap(a,k);
        const l=k===1?11:k===.986?41:k===.969?17:19+9*k+1.6*s*a;
        next.push({p:toWorld(p),c:[l,l+1,l+5]});
      }
      if(prev)for(let j=0;j<count;j++){
        const a=prev[j],b=next[j],c=next[j+1],d=prev[j+1];
        patent.sink.add(a.p,b.p,c.p,a.c,b.c,c.c,patent.kind);
        patent.sink.add(a.p,c.p,d.p,a.c,c.c,d.c,patent.kind);
      }
      prev=next;
    }
    // A rolled binding with a dark turned-in underside.
    prev=null;
    for(const [w,y,l] of [[.0028,-.0024,15],[.0029,-.0002,39],[.0021,.001,55],
                          [.0006,.0014,48],[-.0008,.0006,27],[-.001,-.0038,12]]){
      const next=circle.map(([u,v])=>{
        const p=throat(u,v,s);p[0]+=w*u;p[1]+=y;p[2]+=w*v;
        return {p:toWorld(p),c:[l,l,l+4]};
      });
      if(prev)row(prev,next,leather);
      prev=next;
    }

    // Flat grosgrain bows. Each loop twists along the bridge, showing
    // a lit selvage, the fold and the charcoal reverse of the ribbon.
    function tape(rows,d){
      const points=rows.map(([x,y,z,w,twist])=>[x*d,y,z,w,twist*d]);
      let last;
      for(let j=0;j<=(points.length-1)*3;j++){
        const t=j/3,[x,y,z,w,r]=curve(points,t);
        const a=curve(points,max(0,t-.12)),b=curve(points,Math.min(points.length-1,t+.12));
        const dx=b[0]-a[0],dz=b[2]-a[2],inv=1/Math.max(.00001,Math.hypot(dx,dz));
        const across=[dz*inv*cos(r),sin(r),-dx*inv*cos(r)];
        const ring=[];
        for(const [e,h,l] of [[-1,0,17],[-.79,1,63],[.12,1.3,40],[.83,.93,31],[1,0,19],[.79,-1,16],[-.79,-1,21]]){
          const g=1.13*l+11*sin(r*2.6+t);
          ring.push({p:toWorld([x+e*w*across[0],y+e*w*across[1]+.00072*h,z+e*w*across[2]]),c:[g,g,g+5]});
        }
        if(last)row(last,ring,leather);
        last=ring;
      }
    }
    for(const d of both){
      const end=d===s?.002:0;
      tape([[.0005,.065,-.116,.002,.12],[.011,.072,-.113,.0027,-.43],
        [.023,.076-end,-.107,.0029,-.8],[.028,.075-end,-.101,.0028,-.43],
        [.023,.071,-.095,.0028,.31],[.012,.067,-.101,.0024,.55],
        [.0015,.065,-.114,.0023,.31]],d);
      tape([[.001,.064,-.116,.0026,.36],[.008,.064,-.122,.0023,.11],
        [.015,.063,-.128,.0025,-.25],[.020,.058-end,-.137+end,.0023,-.42]],d);
    }
    const knot=[0,.066,-.116];roll(knot);
    leather.ell(...knot,.0048,.0046,.005,'#3c3840',10,6);
    // Four bevels on a small gunmetal stud, laid into the centre of the bow.
    const pin=toWorld([0,.071,-.119]);
    const corners=[[0,.0695,-.114],[.0036,.069,-.117],[0,.066,-.123],[-.0036,.069,-.117]].map(toWorld);
    const enamel=['#8c8180','#655d60','#b8ae9d','#827b79'];
    for(let i=0;i<4;i++)leather.face(corners[i],pin,corners[(i+1)%4],null,enamel[i]);
  }
  function pantYarn(taupe,light,u,v,wide=false){
    if(wide){
      const r=Math.min(251,max(44,225*light));
      return [r,r-10+.375*u,r-27+.375*v];
    }
    const r=taupe?Math.min(228,max(54,163*light)):Math.min(192,max(13,48*light));
    return [r,r+(taupe?-24:17)+.375*u,r+(taupe?-46:36)+.375*v];
  }

  function inseamFit(hip,knee,heel,mate,sole){
    // Use the nearest points of both articulated leg axes. This separator
    // follows a crossing stride in depth instead of forcing both knees apart.
    const mine=[hip,knee,heel],left=[],right=[];
    const press=(x,r)=>x<=-r?0:x>=r?x:(x+r)**2/(4*r);
    function closest(p,axis,q){
      let best=Infinity;
      for(let i=0;i<2;i++){
        const a=axis[i],b=axis[i+1],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
        const u=p[0]-a[0],v=p[1]-a[1],w=p[2]-a[2];
        const k=max(0,Math.min(1,(x*u+y*v+z*w)/(x*x+y*y+z*z)));
        const d=(u-x*k)**2+(v-y*k)**2+(w-z*k)**2;
        if(d<best){
          best=d;q[0]=a[0]+x*k;q[1]=a[1]+y*k;q[2]=a[2]+z*k;
        }
      }
      return best;
    }
    return (p,margin,f=0)=>{
      const far=closest(p,mate,right);
      if(far<.0169){
        const near=closest(p,mine,left),x=left[0]-right[0],y=left[1]-right[1],z=left[2]-right[2];
        const size=Math.sqrt(x*x+y*y+z*z)||1;
        const shift=press(margin-.5*(far-near)/size,.006)/size;
        p[0]+=x*shift;p[1]+=y*shift;p[2]+=z*shift;
      }
      if(sole&&f>1.07){
        // A raised sole can pass the other shin well above the ankle.
        // Displace only fabric caught inside its swept volume.
        const dist2=closest(p,mate.sole,right);
        if(dist2<.005329){
          const distance=Math.sqrt(dist2)||1;
          const bias=press(.061-distance,.012)/distance;
          for(let j=0;j<3;j++)p[j]+=(p[j]-right[j])*bias;
        }
      }
      return p;
    };
  }

  // A continuous trouser leg replaces both the shorts and the visible
  // stocking. The turned hem closes onto the same ankle as the flats.
  function trouserLeg(g,s,frame,fold,kind,taupe,hip,knee,heel,mate,yaw,roll,wide){
    const clear=inseamFit(hip,knee,heel,mate,wide);
    const press=(x,r)=>x<=-r?0:x>=r?x:(x+r)**2/(4*r);
    const up=[0,1.124,0];roll(up);
    const U=up[0]*cos(yaw)-up[2]*sin(yaw),V=up[1]-.124,W=up[0]*sin(yaw)+up[2]*cos(yaw);
    // Keep the opening clear of the boot shaft on a sharply rotated ankle.
    const follow=wide?.58:.47;
    function fit(p,f,u,v,w,d,z){
      if(f>1.22){
        // Ease into the exact 47% shoe-frame blend used by the first
        // stocking ring, so even a pivot cannot expose it through the cuff.
        const a=[u*(w-.003*v),.124+(2-f)*.448,z+v*d];roll(a);
        const k=follow*(smooth((f-1.6)/.245)*(1-release)+smooth((f-1.22)/.625)*release);
        p[0]+=k*(heel[0]+a[0]*cos(yaw)-a[2]*sin(yaw)-p[0]);
        p[1]+=k*(heel[1]+a[1]-.124-p[1]);
        p[2]+=k*(heel[2]+a[0]*sin(yaw)+a[2]*cos(yaw)-p[2]);
        // On a fast reversal the heel rolls underneath the returning cuff.
        const h=(p[0]-heel[0])*U+(p[1]-heel[1])*V+(p[2]-heel[2])*W;
        const lift=press((wide?-.007:.020)-h,.008)*smooth((f-1.6)/.22);
        p[0]+=U*lift;p[1]+=V*lift;p[2]+=W*lift;
      }
      clear(p,wide?.009:taupe?.005:.003,f);
      return g.p(...p);
    }
    const kneeY=knee[1];
    const circle=polar(32),n=circle.length;
    const bell=x=>Math.exp(-x*x);
    const smooth=x=>{x=Math.min(1,max(0,x));return x*x*(3-2*x)};
    // Each longitudinal fold hangs between the thigh and the ankle. A
    // pressed front has only a little play around the kneecap, while the
    // back can bridge the hollow of the knee. Deep bends take up the slack.
    const bendSize=Math.hypot(knee[0]-(hip[0]+heel[0])*.5,knee[1]-(hip[1]+heel[1])*.5,knee[2]-(hip[2]+heel[2])*.5);
    const clearance=Math.hypot(knee[0]-mate[1][0],knee[1]-mate[1][1],knee[2]-mate[1][2]);
    const free=smooth((clearance-.105)/.069);
    const release=free*(1-.87*smooth((kneeY-.57)/.215))*(1-.81*smooth((bendSize-.146)/.114));
    const capacity=wide?.094:taupe?.053:.029;
    const hang=release*capacity/Math.hypot(capacity,.54*bendSize);
    function suspended(f,w,d,z){
      const point=frame([f,w,d,z]);
      if(f<=.42||f>=1.856)return point;
      const from=frame([.37,w,d,z]),to=frame([1.956,w,d,z]);
      const t=(f-.37)/1.586;
      const flow=hang*smooth((f-.42)/.34)*(1-smooth((f-1.61)/.246));
      return (u,v,pad=0)=>{
        const p=point(u,v,pad),a=from(u,v,pad),b=to(u,v,pad);
        const back=(v+1)*.5;
        const ease=flow*(wide?.63+.35*back:taupe?.37+.46*back:.26+.34*back);
        for(let j=0;j<3;j++)p[j]+=ease*(a[j]+(b[j]-a[j])*t-p[j]);
        return p;
      };
    }

    // RGB remains a useful diffuse colour in fallback renderers. The
    // small fractional parts encode U, V for the close-up weave.
    const ringColor=(v,i,f)=>pantYarn(taupe,v,i/n,(f+.06)/2.17,wide);
    let prev,shade;
    function stitch(ring,tone){
      tone.push([tone[0][0],tone[0][1]+.375,tone[0][2]]);
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        g.sink.add(prev[i],prev[j],ring[j],shade[i],shade[i+1],tone[i+1],kind);
        g.sink.add(prev[i],ring[j],ring[i],shade[i],tone[i+1],tone[i],kind);
      }
      prev=ring;shade=tone;
    }
    if(wide){
      // A pressed centre line runs into a broad, blind-stitched hem. The
      // cut stays trim under both coats and drapes clear of the calves.
      function panel(f,w,d,z,cut=0,hem=1,inside=false){
        const fall=smooth((f-.43)/.43)*(1-.95*smooth((kneeY-.525)/.21)*(1-smooth((f-.84)/.47)));
        const cuff=smooth((f-1.16)/.84),flare=max(0,f-.78);
        const joint=bell((f-1.04)/.176),step=smooth((f-.29)/.36);
        const ease=(.018*step+.001*(1-step)+.008*joint)*(1-.79*smooth((kneeY-.52)/.23)*(1-smooth((f-.85)/.38)));
        const width=w+ease+(.081+.026*flare-w-ease)*fall+cut;
        const depth=d+ease+(.083+.018*flare-d-ease)*fall+cut;
        const bias=z+(.004-z)*fall;
        const X=inside?.030:width,Y=inside?.034:depth,Z=inside?.002:bias;
        const point=suspended(f,X,Y,Z);
        const ring=[],tone=[];
        for(let i=0;i<n;i++){
          const [u,v]=circle[i],side=u*s,inner=max(0,-side),front=max(0,-v),back=max(0,v);
          const line=front**56,shadow=front**10-line,backLine=back**22;
          const pressure=fold*joint,slack=1-.69*pressure;
          const pleat=bell((side-.56-.09*sin(f*3+s))/.156)*front;
          const bend=smooth((f-1.48)/.44);
          const wave=bell((f-1.88-.06*side+.06*v)/.073)*(.2+.8*front);
          const fleck=bell((f-1.8-.06*side+.06*v)/.049)*front;
          const hollow=bell((f-1.025-.06*side)/.066)*back;
          const lip=bell((f-1.113+.043*side)/.05)*back;
          const drape=.013*line-.007*shadow-.012*pleat+.005*backLine+.003*cos(5*u+1.3*s+.86*f)*v;
          const tuck=.008*wave-.005*fleck+(.17+.87*fold)*(.006*lip-.008*hollow);
          const allowance=(.70*ease+.0021)*inner**3*(1-fall)-.0011*step*max(0,side)**28;
          const pad=inside?0:(slack*drape+tuck)*fall-.004*inner*inner*(1-step)-allowance;
          const at=f+bend*(.009*v+.008*side+.004*sin(4*u+s));
          const tip=X+pad,deep=Y+pad;
          const p=point(u,v,pad);
          if(at!==f){
            for(let j=0;j<3;j++)p[j]+=(at-f)*(heel[j]-knee[j]);
          }
          p[0]+=s*(.002*fall+.010*cuff)*(inside?0:1);
          ring.push(fit(p,at,u,v,tip,deep,Z));
          const light=.921+.05*side+.066*front-.158*inner**2-.066*back-.195*(1-step)
            +(.122*line-.135*shadow-.109*pleat+.024*backLine+.034*cos(6*u+s+f*.8)*v)*step*slack
            +tuck*9-.07*(side**34)*step;
          tone.push(ringColor(light*hem,i,f));
        }
        stitch(ring,tone);
      }
      for(const [f,w,d,z] of jersey){
        if(f>1.845)break;
        panel(f,w,d,z);
      }
      g.sink.section?.(s<0?'rightShorts':'leftShorts');
      for(const [f,cut,gain] of [[1.89,0,1],[1.927,0,.98],[1.933,-.001,.88],[1.94,.0005,1.01],
        [1.992,.0006,1],[2.001,-.0005,.88],[2,-.005,.52],[1.98,-.008,.47]]){
        panel(f,.03,.034,.002,cut,gain);
      }
      panel(1.905,.03,.034,.002,0,.38,true);
      return [prev,shade];
    }
    for(const [f,w,d,z] of jersey){
      if(f>1.845)break;
      const step=smooth((f-.29)/.36),seat=1-step;
      const knee=bell((f-1)/.23),shin=bell((f-1.43)/.21);
      const ankle=smooth((f-1.41)/.38);
      const space=taupe?.018:.011;
      const lift=smooth((kneeY-.52)/.23)*(1-smooth((f-.85)/.38));
      const ease=(space*step+.001*seat+knee*(taupe?.008:.005))*(1-.79*lift);
      const loosen=taupe?.010:.006;
      const kneeEase=loosen*bell((f-1.041)/.179)*release;
      const lineWidth=w+ease+.006*ankle+kneeEase*.71,lineDepth=d+ease+.004*ankle+kneeEase;
      const point=suspended(f,lineWidth,lineDepth,z+.65*kneeEase);
      const ring=[],tone=[];
      for(let i=0;i<n;i++){
        const outer=i===(s>0?0:16);
        // Concentrate the two neighbouring vertices at the topstitched
        // outseam. Its narrow raised welt is part of the trouser leg.
        const [x,y]=circle[i],edge=x*s>.97;
        const u=edge&&!outer?s*.9982:x,v=edge&&!outer?Math.sign(y)*.06:y;
        const side=u*s,inside=max(0,-side),face=max(0,-v),rear=max(0,v);
        const seam=outer?.0021:edge?-.00045:0;
        const bias=.044*side+.019*s;
        const tuck=bell((f-1.011-bias)/.034)*(.23+.77*rear);
        const lip=bell((f-1.063+.046*side)/.031)*(.32+.68*rear);
        const saddle=bell((f-.91+.066*side)/.045)*max(0,side+.18);
        const front=bell((f-1.119-.052*side)/.027)*face;
        const diagonal=bell((f-.907+.082*side+.015*s)/.022)*face*max(0,.55+.60*side);
        const ridge=bell((f-.956+.051*side+.018*s)/.032)*face*max(0,.49+.5*side);
        const breakLine=bell((f-1.676+.026*side+.023*v)/.033)*(.6+.4*face);
        const stack=bell((f-1.742-.038*side+.021*v)/.036);
        const tension=.32+.83*fold;
        const wrinkle=tension*(-.005*tuck+.005*lip+.004*saddle-.0046*front-.0044*diagonal+.0049*ridge)
          +.0037*breakLine-.0026*stack;
        const crease=taupe?face**32*step*(1-(.31+.50*fold)*knee):0;
        const pad=wrinkle+seam*step+.004*crease-.004*inside*inside*seat
          -(.70*ease+.0021)*inside**3*(1-.60*ankle)+.0016*shin*rear;
        const p=point(u,v,pad);
        p[0]+=s*(-.0038*knee+.0017*shin);
        ring.push(fit(p,f,u,v,lineWidth+pad,lineDepth+pad,z+.65*kneeEase));
        const fade=step*(.18*face**4+.087*shin+.10*knee*face);
        const light=.84+fade+.048*side-.18*inside**2-.09*rear-.19*seat
          +.134*crease+wrinkle*64+(outer?(taupe?.083:.43)*step:edge?-.245*step:0);
        tone.push(ringColor(light,i,f));
      }
      stitch(ring,tone);
    }
    // Keep the marker for the separate folded edge. Its outer roll, dark
    // underside and inner return have real thickness even in silhouette.
    g.sink.section?.(s<0?'rightShorts':'leftShorts');
    const depth=taupe?.053:.047;
    const cuff=taupe?
      [[1.864,-.0004,.78],[1.871,-.001,.57],[1.876,.0008,.96],[1.894,.0009,.96],
       [1.916,.0005,.91],[1.921,-.001,.65],[1.918,-.004,.44],[1.907,-.006,.37],[1.905,.030-depth,.46]]:
      [[1.853,-.001,.61],[1.858,.002,1.13],[1.864,.003,1.53],[1.875,.003,1.36],
       [1.918,.0028,1.34],[1.924,.002,1.62],[1.928,-.0007,.87],[1.922,-.005,.4],[1.909,.030-depth,.43]];
    for(const [f,pad,shade] of cuff){
      const ring=[],tone=[];
      for(let i=0;i<n;i++){
        const [u,v]=circle[i],side=u*s;
        const bias=.004*v+.003*side+.003*sin(5*v+.4*s);
        const edge=frame([f+bias,depth+pad,depth+pad+.004,.002]);
        ring.push(fit(edge(u,v),f+bias,u,v,depth+pad,depth+pad+.004,.002));
        tone.push(ringColor(shade*(.964+.072*side-.067*v),i,f));
      }
      stitch(ring,tone);
    }
    return [prev,shade];
  }
  function winterLeg(g,s,hip,knee,heel,yaw,foot,roll,mate,waist){
    const U=knee.map((v,i)=>v-hip[i]),V=heel.map((v,i)=>v-knee[i]);
    const bend=1-(U[0]*V[0]+U[1]*V[1]+U[2]*V[2])/(avatar.thigh*avatar.shin);
    const joint=.182+.079*bend,side=.15*sin(yaw);
    function frame([f,w,d,z]){
      const a=f-1,b=Math.min(1,max(0,(a+joint)/(2*joint)));
      const c=a>joint?a:b*b*joint;
      const P=knee.map((v,i)=>v+a*U[i]+c*(V[i]-U[i]));
      const t=between(U,V,b),h=1/(Math.hypot(...t)||1);
      const x=t[0]*h,y=t[1]*h,k=t[2]*h,e=x+side*k;
      // Orthogonalised lateral and posterior axes keep the side piping
      // parallel to the outside of the shin, even on a banked turn.
      const l=1/(Math.hypot(1-e*x,e*y,side-e*k)||1);
      const X=l*(1-e*x),Y=-l*e*y,Z=l*(side-e*k);
      const B=y*Z-k*Y,C=k*X-x*Z,D=x*Y-y*X;
      return (u,v,pad=0)=>{
        const r=(w+pad)*u,q=(d+pad)*v+z;
        const p=[P[0]+r*X+q*B,P[1]+r*Y+q*C,P[2]+r*Z+q*D];
        if(waist&&f<.153){
          // Under a short jacket both leg openings turn into the waistband.
          // Anchor the top ring in the hips, even when one thigh is raised.
          const t=Math.min(1,(.153-f)/.188),mix=t*t*(3-2*t);
          const rise=Math.min(1,max(0,(f+.041)/.084));
          const lateral=.066*s+.056*u+rise*(.011*s+.020*u),depth=.002+(.045+.048*rise)*v;
          p[0]+=mix*(waist.sway+waist.c*lateral-waist.a*depth-p[0]);
          p[1]+=mix*(waist.bob+1.025-.50*f-p[1]);
          p[2]+=mix*(waist.sit+waist.a*lateral+waist.c*depth-p[2]);
        }
        return p;
      };
    }
    const n=32,circle=polar(n);
    let prev,shade;
    const pants=worn.pants?.id,taupe=pants==='taupe',wide=layers.wide,long=layers.trousers;
    const cloth=material(g,'jersey');
    const bell=x=>Math.exp(-x*x);
    const fold=Math.min(1,bend*.92);
    if(long){
      [prev,shade]=trouserLeg(g,s,frame,fold,cloth.kind,taupe,hip,knee,heel,mate,yaw,roll,wide);
    }else{
      const clear=inseamFit(hip,knee,heel,mate,false);
      for(const station of jersey){
        // End the stocking inside the boot's return, 7.5 mm below its lip.
        if(layers.boot&&station[0]>1.798)break;
        const [f,,,,light]=station,point=frame(station),ring=[],tone=[];
        const patella=bell((f-.984)/.064),thigh=bell((f-.81)/.123);
        const outerHead=bell((f-1.28)/.105),innerHead=bell((f-1.351)/.128);
        const tibia=bell((f-1.38)/.274);
        // Follow a subtle inward line from hip to knee and ease away again
        // toward the ankle. The inner and outer heads peak at different levels.
        const align=-.012*bell((f-.935)/.34)+.0018*outerHead-.0009*innerHead;
        const ankle=bell((f-1.894)/.028);
        for(let i=0;i<n;i++){
          const [u,v]=circle[i],outer=u*s,inside=max(0,-outer),outside=max(0,outer);
          const post=max(0,v),front=max(0,-v);
          const hollow=bell((f-1.021-.031*outer)/.036)*post*post;
          const crease=bell((f-.988-.033*outer)/.013)*post;
          const fan=bell((f-1.061+.039*outer)/.014)*post;
          const turn=bell((f-1.863-.02*outer-.009*v)/.012);
          const taper=inside*inside*thigh;
          const muscle=innerHead*inside*inside+outerHead*outside*outside;
          const shin=tibia*max(0,.24*outer-.971*v)**7;
          const pad=.0053*taper+.0032*muscle+.0033*patella*front**4+.0016*shin
            -(.0019+.0035*fold)*hollow+(.0004+.00185*fold)*(crease+fan)+.0012*turn+.0007*ankle;
          // The upper stocking is covered by both the waistband and the shorts.
          const lining=f<.16?.64:f<.425?.79:f<.5?.86:f<.56?.965:1;
          const p=point(u*lining,v*lining,pad);p[0]+=s*align;
          ring.push(p);
          // The yarn is opaque. Fold shadows narrow under tension, leaving
          // a soft penumbra under the coat and on the medial side of the calf.
          const ridge=max(0,.512*outer-.86*v);
          const gray=light+8*ridge*ridge+3*shin+3*patella*front+3*muscle
            -13*inside*inside-4*post-(7+11*fold)*hollow-(1.5+7*fold)*(crease+fan)
            -5*turn+2*ankle-4*bell((outer+.72)/.066)*post-9*bell((f-.48)/.071);
          // The two sub-byte differences encode a continuous, seam-split UV.
          // Ordinary RGB consumers still read a neutral gray (within 0.375).
          tone.push([gray,gray+.375*i/n,gray+.375*(f+.06)/2.17]);
        }
        // Follow the weighted skin from mid-thigh down to the ankle.
        // At the rolled boot seam retain the exact, shared pattern edge.
        if(f>.45&&f<1.79){
          const mix=Math.min(1,(f-.45)/.22,(1.79-f)/.21);
          avatar.fitLeg(s,f,ring,.68*mix*(1-.66*fold));
        }
        for(let j=0;j<ring.length;j++){
          if(f<1.61)clear(ring[j],f<.55?.009:.003);
          ring[j]=g.p(...ring[j]);
        }
        tone.push([tone[0][0],tone[0][0]+.375,tone[0][2]]);
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          g.sink.add(prev[i],prev[j],ring[j],shade[i],shade[i+1],tone[i+1],cloth.kind);
          g.sink.add(prev[i],ring[j],ring[i],shade[i],tone[i+1],tone[i],cloth.kind);
        }
        prev=ring;shade=tone;
      }
      // Two softly tailored shorts legs sit over the opaque layer. The
      // outseam is a little shorter and the inturned hem casts a fine shadow.
      g.sink.section?.(s<0?'rightShorts':'leftShorts');
      let last,dyed;
      for(const [f,w,d,z,gain] of [
        [-.048,.073,.091,0,.35],[.065,.081,.103,.002,.46],[.165,.085,.105,.004,.48],
        [.285,.086,.104,.005,.54],[.35,.086,.102,.004,.61],[.388,.086,.101,.004,.60],
        [.423,.087,.1,.004,.53],[.432,.087,.1,.004,.38],[.455,.087,.1,.004,.61],
        [.461,.085,.098,.004,.27],[.462,.076,.089,.004,.12]
      ]){
        const coords=[],value=[];
        for(let j=0;j<n;j++){
          const [u,v]=circle[j],side=s*u,turn=side*.032*f+.026*f*v;
          const wave=(.0017*cos(j*PI*.25)+.0013*sin(.71*j+f))*(max(0,side)+.3);
          const ix=side<0?max(.003,-side*.005):0;
          const point=frame([f-turn,w-ix,d,z]);
          const p=point(u,v,wave);p[0]-=.0017*s;
          clear(p,.003);
          coords.push(g.p(...p));value.push(gain+.11*side-.096*v+.07*cos(.57*j));
        }
        if(last)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          g.wash(last[i],last[j],coords[j],coords[i],'#12131d','#323341',dyed[i],dyed[j],value[j],value[i]);
        }
        last=coords;dyed=value;
      }
    }
    // "Boot" is kept as the motion tools' anatomical footwear marker.
    // Continue the stocking onto the instep in the tilted shoe frame.
    g.sink.section?.(s<0?'rightBoot':'leftBoot');
    if(layers.boot){
      chelseaUpper(g,s,frame,foot,roll,prev,layers.coveredShaft);
      return;
    }
    const ankle=[
      [.150,.030,.035,.002,.47],[.138,.0304,.0355,.001,.78],
      [.126,.031,.037,-.001,1],[.115,.032,.04,-.003,1],
      [.105,.0325,.046,-.006,1],[.095,.033,.053,-.010,1]
    ];
    for(let k=0;k<ankle.length+6;k++){
      const instep=k>=ankle.length;
      const [y,w,d,z,follow]=ankle[instep?ankle.length-1:k],ring=[],tone=[];
      const shank=frame([1.945+.031*k,w,d,z]);
      const t=instep?(k-ankle.length+1)/6:0;
      for(let i=0;i<n;i++){
        const [u,v]=circle[i],a=[u*(w-.003*v),y,z+v*d];
        if(instep){
          const lip=throat(u,v,s);
          const r=t*t*(2-t);
          a[0]+=(lip[0]-a[0])*r+.0008*sin(t*PI)*u;
          a[1]+=(lip[1]-.002-a[1])*t+.002*sin(t*PI)*max(0,-v);
          a[2]+=(lip[2]-a[2])*r;
        }
        roll(a);
        const p=foot.p(...a);
        ring.push(follow<1?between(g.p(...shank(u,v)),p,follow):p);
        // Pressure at the topline darkens only the last few millimetres.
        const grey=106+6*max(0,-v)-8*max(0,-s*u)+4.5*sin(PI*t)-22*t**6;
        const course=instep?.957+.039*t:.919+.0076*k;
        if(long){
          const w=(grey/106)*(.72+.28*Math.min(1,k*.36));
          tone.push(pantYarn(taupe,wide?.38*w:w,i/n,course,wide));
        }else tone.push([grey,grey+.375*i/n,grey+.375*course]);
      }
      tone.push([tone[0][0],tone[0][1]+.375,tone[0][2]]);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        g.sink.add(prev[i],prev[j],ring[j],shade[i],shade[i+1],tone[i+1],cloth.kind);
        g.sink.add(prev[i],ring[j],ring[i],shade[i],tone[i+1],tone[i],cloth.kind);
      }
      prev=ring;shade=tone;
    }
  }

  // Double-faced wool hangs from the dropped shoulder. The weight of
  // each panel carries past the waist before it catches the moving leg.
  // Fit the three deformed panels in the same chest frame. A support
  // plane through each armhole shares compression between the sleeve and
  // the chest. Lower down the changing forearm angle needs local contacts.
  function fitWool(g,q,body){
    const {min,hypot}=Math;
    const sat=t=>min(1,max(0,t));
    const smooth=t=>{t=sat(t);return t*t*(3-2*t)};
    const press=(v,h)=>v<=-h?0:v>=h?v:(v+h)*(v+h)/(4*h);
    const dx=q.x-g.x,dz=q.z-g.z,inv=1/(q.s*q.s);
    const tx=(dx*q.a+dz*q.b)*inv,ty=(q.y-g.y)/q.s,tz=(dz*q.a-dx*q.b)*inv;
    const c=cos(q.yaw-g.yaw),s=sin(q.yaw-g.yaw);
    const panels=q.panels,margin=.005;
    const coat=[];
    for(const {ring} of body)for(const p of ring){
      const x=p[0]*c+p[2]*s-tx,y=p[1]-ty,z=p[2]*c-p[0]*s-tz;
      if(y>.73)coat.push([x,y,z]);
    }
    // Preserve the outside of the sleeve. Spread the force through the
    // inside arc, using the same deformation for the turned-back cuff.
    const layers=[];
    for(let side=0;side<2;side++){
      const arm=panels[side];
      let cx=0,cz=0;
      for(let j=10;j<16;j++)for(let i=0;i<arm[j].ring.length-1;i++){
        const p=arm[j].ring[i];cx+=p[0];cz+=p[2];
      }
      const len=hypot(cx,cz),nx=len?cx/len:2*side-1,nz=len?cz/len:0;
      const tilt=.13;
      const dot=p=>p[0]*nx+p[2]*nz+(p[1]-1.29)*tilt;
      let high=-1,low=1;
      for(const p of coat)if(p[1]>1.158)high=max(high,dot(p));
      for(let j=9;j<=18;j++)for(const p of arm[j].ring)low=min(low,dot(p));
      const load=press(high-low+margin,.01);
      if(load<1e-6)continue;
      // Retain a positive slope through a deep contact. A hard clamp
      // would fold adjacent triangles together inside the bent elbow.
      const split=high-.57*load;
      const reach=split+margin+.38*max(0,split+margin-low);
      layers.push({nx,nz,dot,limit:split-.22*max(0,high-split)});
      for(let j=1;j<arm.length;j++){
        const w=smooth((j-2)/7);
        if(!w)continue;
        for(const p of arm[j].ring){
          const k=w*smooth((p[1]-1.118)/.14)*.73*press(reach-dot(p),.025);
          p[0]+=nx*k;p[2]+=nz*k;
        }
      }
    }
    // A cuff can pass across the front, so the armhole plane alone is
    // insufficient. Build horizontal supports of the compressed coat in
    // overlapping 40 mm strips. Adjacent heights share a continuous field.
    const L=16,D=24,base=.756,pitch=.02;
    const normals=polar(L),field=new Float64Array(L*D).fill(-1);
    const touches=[];
    for(const p of coat){
      const y=p[1],row=Math.round((y-base)/pitch);
      if(row<0||row>=D)continue;
      let x=p[0],z=p[2];
      for(const layer of layers){
        const k=.82*press(layer.dot(p)-layer.limit,.022)*smooth((y-1.053)/.119);
        x-=k*layer.nx;z-=k*layer.nz;
      }
      const from=max(0,row-1)*L,to=min(D-1,row+1)*L;
      for(let i=0;i<L;i++){
        const n=normals[i],d=x*n[0]+z*n[1];
        for(let r=from+i;r<=to+i;r+=L)if(field[r]<d)field[r]=d;
      }
    }
    for(const arm of panels){
      for(let j=12;j<arm.length;j++)for(const p of arm[j].ring){
        const [x,y,z]=p;
        if(y>=1.206||y<base||abs(x)>.32||abs(z)>.29)continue;
        const h=(y-base)/pitch,r=Math.floor(h),f=h-r;
        let gap=-2,axis=0;
        for(let i=0;i<L;i++){
          const n=normals[i],k=r*L+i;
          const d=x*n[0]+z*n[1]-field[k]*(1-f)-field[k+L]*f;
          if(d>gap){gap=d;axis=i}
          if(gap>.012)break;
        }
        if(gap>=.012)continue;
        const [nx,nz]=normals[axis];
        const depth=press(.005-gap,.007)*smooth((1.206-y)/.064);
        p[0]+=.74*depth*nx;p[2]+=.74*depth*nz;
        // Share the reaction with a patch of fabric rather than denting
        // a single nearest vertex. Keep one peak per support and height.
        if(depth>.0002){
          const cell=axis+r*L,prev=touches.find(t=>t.cell===cell);
          if(!prev||depth>prev.depth){
            const a={cell,x:x-gap*nx,y,z:z-gap*nz,nx,nz,depth};
            if(prev)Object.assign(prev,a);else touches.push(a);
          }
        }
      }
    }
    // Test the two turned edges as parts of their sleeves. A separating
    // plane follows the wrists, including the case of one passing behind
    // the other. Reject disjoint bounds before looking for a contact.
    function extreme(arm,nx,ny,nz,sign){
      let d=2;
      for(let j=9;j<arm.length;j++)for(const p of arm[j].ring)
        d=min(d,sign*(nx*p[0]+ny*p[1]+nz*p[2]));
      return d;
    }
    function cuffs(){
      let gap=-2,axis;
      for(const normal of [[1,0,0],[.8,0,.6],[.8,0,-.6],[.8,.6,0],[.8,-.6,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]]){
        const [nx,ny,nz]=normal;
        const a=extreme(panels[0],nx,ny,nz,-1),b=extreme(panels[1],nx,ny,nz,1);
        if(a+b>=.012)return;
        if(a+b>gap){gap=a+b;axis={nx,ny,nz,mid:(b-a)*.5}}
      }
      const {nx,ny,nz,mid}=axis;
      for(let i=0;i<2;i++){
        const sign=2*i-1,arm=panels[i];
        for(let j=9;j<arm.length;j++)for(const p of arm[j].ring){
          const penetration=.003-sign*(nx*p[0]+ny*p[1]+nz*p[2]-mid);
          const k=.7*sign*press(penetration+.215*(.006-gap),.006)*smooth((j-9)/6);
          p[0]+=k*nx;p[1]+=k*ny;p[2]+=k*nz;
        }
      }
    }
    cuffs();
    // Local skylight occlusion follows the bent sleeve after collision.
    // Estimate its varying cross section from the actual solved cloth.
    // Compare against a chain of tapered segments in the yoke frame.
    const arcs=[];
    for(const arm of panels){
      let start;
      for(let j=6;j<arm.length;j+=3){
        const ring=arm[j].ring,n=ring.length-1;
        let x=0,y=0,z=0,r2=0;
        for(let i=0;i<n;i++){
          const p=ring[i];x+=p[0];y+=p[1];z+=p[2];
          r2+=p[0]*p[0]+p[1]*p[1]+p[2]*p[2];
        }
        x/=n;y/=n;z/=n;
        const r=Math.sqrt(max(0,r2/n-x*x-y*y-z*z));
        if(start){
          const dx=x-start.x,dy=y-start.y,dz=z-start.z;
          arcs.push({start,dx,dy,dz,dr:r-start.r,inv:1/max(1e-7,dx*dx+dy*dy+dz*dz),
            bottom:min(y-r,start.y-start.r)-.079,top:max(y+r,start.y+start.r)+.079});
        }
        start={x,y,z,r};
      }
    }
    function occlusion(x,y,z,rgb){
      let shade=0;
      for(const a of arcs){
        if(y<a.bottom||y>a.top)continue;
        const {start,dx,dy,dz,inv,dr}=a;
        const u=x-start.x,v=y-start.y,w=z-start.z;
        const t=sat((u*dx+v*dy+w*dz)*inv);
        const d2=(u-dx*t)**2+(v-dy*t)**2+(w-dz*t)**2;
        const r=start.r+dr*t;
        if(d2<(r+.078)**2)shade=max(shade,smooth((r+.078-Math.sqrt(d2))/.086));
      }
      // Identical offsets keep both fabric coordinates intact.
      const k=min(max(0,rgb[0]-12),shade*(9+9*shade));
      rgb[0]-=k;rgb[1]-=k;rgb[2]-=k;
    }
    function chest(p,rgb){
      const y=p[1]-ty;
      if(rgb)occlusion(p[0]*c+p[2]*s-tx,y,p[2]*c-p[0]*s-tz,rgb);
      if((y<1.053&&!touches.length)||y>1.52)return p;
      const pt=[p[0]*c+p[2]*s-tx,y,p[2]*c-p[0]*s-tz];
      const w=smooth((y-1.053)/.119)*(1-smooth((y-1.395)/.107));
      for(const {nx,nz,dot,limit} of layers){
        const k=.82*press(dot(pt)-limit,.022)*w;
        if(!k)continue;
        p[0]-=k*(c*nx-s*nz);p[2]-=k*(s*nx+c*nz);
      }
      let peak=0,dx=0,dz=0;
      for(const t of touches){
        const d2=(pt[0]-t.x)**2+(y-t.y)**2+(pt[2]-t.z)**2;
        if(d2>.0064)continue;
        const k=.26*t.depth*(1-d2/.0064)**2;
        if(k>peak){peak=k;dx=k*t.nx;dz=k*t.nz}
      }
      p[0]-=c*dx-s*dz;p[2]-=s*dx+c*dz;
      return p;
    }
    return chest;
  }

  function wrapCoat(g,knees,lean,bank,detail,m,t,phase,run,turn,jump,twist,spine,cloth=null,shirt=null){
    g.sink.section?.('hips');
    if(layers.fittedWaist){
      // Join the two upper leg tubes with matching twill at the seat. Pull
      // the waist inside the ribbing, even when leaning onto a single leg.
      const pants=worn.pants?.id;
      const belt=[[.916,.067,.048,.012],[.934,.122,.068,.007],[.963,.149,.081,.004],
        [.995,.145,.083,.002],[1.024,.139,.078,0],[1.062,.125,.070,0],[1.112,.108,.061,0]];
      if(pants==='tights')shell(g,32,belt.map(([y,w,d,z])=>[y,w,d,'#1c2033',z]));
      else{
        const n=36,kind=material(g,'jersey').kind;let last,tint;
        for(const [y,w,d,z] of belt){
          const pts=[],tone=[];
          for(let i=0;i<=n;i++){
            const t=i/n,u=sin(2*PI*t),b=cos(2*PI*t);
            // Arch the saddle inside the two trouser tubes. Recess the
            // lower seam and shade it progressively into the inseam.
            const rise=Math.min(1,max(0,(.995-y)/.079)),arch=rise*rise;
            pts.push(g.p(u*w,y+.011*arch*(1-u*u),z+b*d*(1-.23*rise)));
            // Ivory carries a brighter inner-thigh fill than the denims.
            // Match the leg's seat exposure under the jacket shadow.
            const light=pants==='wide'
              ?.721+.055*abs(u)-.083*max(0,b)-.161*rise**1.35*(1-.53*abs(u))
              :.56+.093*abs(u)-.069*max(0,b)-.075*Math.exp(-Math.pow((y-1.03)/.035,2));
            tone.push(pantYarn(pants==='taupe',light,t,(1.12-y)*.36,pants==='wide'));
          }
          if(last)for(let j=0;j<n;j++){
            g.sink.add(last[j],last[j+1],pts[j+1],tint[j],tint[j+1],tone[j+1],kind);
            g.sink.add(last[j],pts[j+1],pts[j],tint[j],tone[j+1],tone[j],kind);
          }else{
            const seat=g.p(0,y+.002,z),shade=pantYarn(pants==='taupe',.493,.5,.079,pants==='wide');
            for(let j=0;j<n;j++)g.sink.add(seat,pts[j+1],pts[j],shade,tone[j+1],tone[j],kind);
          }
          last=pts;tint=tone;
        }
      }
    }else shell(g,28,[[.917,.082,.077,'#1c2033',.018],[.948,.138,.091,'#1c2033',.01],
      [.987,.145,.092,'#1c2033',.008],[1.038,.14,.082,'#1c2033',.005],
      [1.104,.122,.075,'#1c2033']]);
    g.sink.section?.('top');
    const sat=x=>Math.min(1,max(0,x));
    const smooth=x=>{x=sat(x);return x*x*(3-2*x)};
    const roundMax=(a,b,r)=>max(a,b)+max(0,r-abs(a-b))**2/(4*r);
    const arc=knees.map(({knee:p,hip:q})=>({
      x:p[0]-q[0],z:p[2]-q[2],dy:q[1]-p[1],inv:1/Math.hypot(p[2]-q[2],q[1]-p[1]),rise:max(0,p[1]-.546)
    }));
    const frame=detail?64:40;
    const spread=spine.balance?0:smooth((max(arc[0].rise,arc[1].rise)-.05)/.15);
    const simulated=!!cloth?.sample;
    const drag=simulated?0:.009*sin(phase-1.3)*m+.006*turn+.002*sin(t*1.73);
    const float=(jump?.swing||0)*.012;
    const crossSection=[
      // Upper body, waist to the turned-up collar.
      [.201,.134,-.006],[.203,.137,-.004],[.206,.138,-.005],
      [.210,.141,-.009],[.214,.143,-.01],[.218,.138,-.007],
      [.221,.124,-.005],[.207,.109,0],[.15,.092,0],[.066,.064,0]
    ];
    // One long fold hangs from the fastening. A second, softer valley
    // opens below the other armhole. Their feet trail the hip rotation.
    const bell=x=>Math.exp(-x*x);
    // Use the slip between hem and chest to steer the long folds.
    // Their tops stay put at the fastening and the underarm seam.
    const drift=a=>(cloth?.sample?.(a,.852)?.[0]||0)-(cloth?.sample?.(a,1.292)?.[0]||0);
    const biasTurn=simulated?Math.tanh((drift(.47)+drift(-.37))/.036):0;
    const follow=simulated ? .084*biasTurn : .063*m*sin(phase-1.1)+.028*turn;
    const flute=(d,r)=>.67*bell((d+1.26*r)/(1.65*r))-bell(d/r);
    function shaping(l,b,v){
      if(v<=-.53)return 0;
      const drop=smooth((v+.53)/.412),tail=smooth((v-.035)/.931);
      const path=l-follow*tail;
      let folds=0;
      if(b>-.04){
        const fall=path-.363+.208*v+.059*sin(3.02*v+.256);
        const lap=flute(fall,.101+.037*tail)*(.52+.62*smooth((v+.22)/.89));
        const slack=flute(-path-.532+.156*v-.074*sin(3.82*v+.1),.119)*(.45+.55*bell((v-.013)/.41));
        const shoulder=flute(-path-.72+.126*v,.104)*bell((v+.21)/.402);
        const center=flute(path+.198-.112*cos(v*4.43),.119)*bell((v-.758)/.334);
        const seam=flute(path-.752+.224*v,.094)*bell((v-.369)/.62);
        const bias=flute(v+.373-.273*(.436-l),.058)*bell((l-.194)/.446);
        const dart=flute(v+.173+.274*l-.146*l*l,.067)*bell((l-.095)/.348);
        const release=flute(path+.458+.177*v-.092*sin(v*6.1),.093)*bell((v-.317)/.28);
        const gather=flute(path+.553+.148*tail,.095)*bell((v-.757)/.292);
        const chest=1.18*lap+.84*slack+.84*shoulder+1.08*center+.56*bias+.73*seam+
          .81*dart+.90*gather+.59*release;
        const tension=spine.balance?
          .96*flute(v+.462*l-.485-.097*l*l,.084)*bell((l-.21)/.69)+
          .88*flute(path+.31+.42*(v-.52),.105)*bell((v-.823)/.27):0;
        folds=smooth((b+.04)/.604)*(chest+tension);
      }
      if(b<.07){
        // A pair of unequal flutes below the rear yoke replaces the rigid
        // flare. They open as the leading thigh pulls on the front panel.
        const yoke=flute(path-.045*cos(v*3.8),.111);
        const back=.74*yoke+(.54+.38*tail)*flute(-path-.46-.13*v,.128)+
          .68*flute(path-.488-.11*v,.145)+.67*tail*tail*flute(path-.241-.027*v,.118);
        folds+=smooth((.07-b)/.56)*back;
      }
      return drop*folds;
    }
    const cut=shirt?.cut||coats[0],flight=cut.flight;
    function patternPoint(a,v,pad=0,fold=shaping(sin(a),cos(a),v)){
      if(flight&&v>0){
        // Sample only the part of the cloth simulation actually worn.
        // A softly gathered bag sits above the doubled stretch waistband.
        const waist=smooth((v-.595)/.192),sides=smooth((abs(sin(a))-.7)/.28);
        pad+=(.008-.006*sides)*bell((v-.435)/.265)-(.016+.010*sides)*waist+
          .0037*bell((v-.625)/.111)*sin(11*a+.56*cos(6*a))+.002*bell((v-.787)/.043);
        fold*=1-.89*waist;
        v*=.512;
      }
      // Smooth the centreline as the two vent edges pass over a raised
      // thigh. A fractional power alone kinks at the centre of the cut.
      const l=sin(a),b=cos(a),z=-Math.sign(b)*abs(b)**.823;
      const u=spine.balance?Math.sign(l)*abs(l)**.853:l*(l*l+.018)**(-.0735);
      const rolled=max(0,z)*smooth((v-.67)/.33);
      pad+=(spine.balance?.0078:.0165)*fold*(1-.33*rolled);
      // Evaluate every piece in its undeformed cut, before resting the
      // front and back over the thighs. Never sample by world height.
      const d=v>-.414 && cloth?.sample?.(a,1.207-v*(v<0 ? .313/.636 : .393));
      let shiftX=0,shiftY=0,shiftZ=0;
      if(d){
        // Retain the full fall at the centre. Near the side seams the
        // hanging sleeve and fingers hold the cloth against the hip.
        const arm=smooth((abs(l)-.64)/.318);
        const hand=spine.balance?smooth((u+.12)/.684):smooth((-spine.x-.002)/.019);
        const palm=hand*smooth((v-.181)/.274)*smooth((l-.128)/.187)*smooth((b+.18)/.338);
        const cuff=arm*(.49+.43*hand)*smooth((b+.626)/.69);
        const press=max(cuff,.978*palm);
        const free=smooth((v+.414)/.455)*(1-press)*(spine.balance ? .22+.54*smooth(-u) : 1);
        // At the rear, air can lift the turned edge clear of the body
        // while the upper panel still sits under the long lengths of hair.
        const back=smooth((z-.32)/.536)*(1-smooth((v-.54)/.358));
        const inward=arm*smooth(-u*d[0]/.007)*smooth((v-.63)/.226);
        shiftX=d[0]*free*(1-.57*back)*(1-.60*arm)*(1-.86*inward);
        shiftY=d[1]*free;
        shiftZ=d[2]*free*(1-.914*back);
      }
      // When leaning over the bag the loaded-side panel drops almost
      // vertically behind the hands. The opposite panel rides the thigh.
      const hang=spine.balance?smooth((u+.052)/1.052)*(.094*smooth((v+.36)/.45)+
        .068*smooth((v+.055)/.691)-.008*smooth((v-.68)/.32)):0;
      if(v<0){
        const k=Math.min(1,-v/.636),q=smooth(k);
        const [w,d,bias]=curve(crossSection,k*9);
        const rib=spine.balance?smooth((k+.64)/1.456):smooth((k+.095)/.863);
        const underarm=spine.balance?.016*smooth((.716-k)/.41):0;
        const angle=twist*rib,x=(.201-underarm+pad)*(1-q)*u+q*(w-underarm+pad)*l+hang;
        const chest=spine.balance?.122:.134;
        // Keep the centre back clear of the spine down to the yoke.
        const backEase=spine.balance?0:.016*smooth((.688-k)/.568)*smooth((z+.031)/.827);
        const depth=((chest+pad)*(1-q)*z+q*(-b*(d+pad)))+bias*(spine.balance?q:1)+backEase;
        return [x*cos(angle)-depth*sin(angle)+(.079+.356*q)*bank+spine.x*rib+shiftX,
          1.207+.313*k+rib*(spine.y+spine.drop*u+.011*abs(l)**2)+shiftY,x*sin(angle)+depth*cos(angle)-(.26+.74*q)*lean+shiftZ];
      }
      const lo=smooth((v-.048)*2.07),r=smooth((v-.173)/.90);
      const w=smooth(.5+.74*u),right=arc[0],left=arc[1];
      const fore=max(0,-z),back=max(0,z),side=abs(u)**7;
      const near=right.rise*(1-w)+left.rise*w,far=right.rise*w+left.rise*(1-w);
      const dx=right.x*(1-w)+left.x*w;
      const nearZ=right.z*(1-w)+left.z*w,farZ=right.z*w+left.z*(1-w);
      let front=roundMax(-nearZ,-farZ*(1-.86*u*u),.038);
      let rise=roundMax(near,far*(1-.88*u*u),.023);
      // When one knee rises sharply, heavy wool bridges the space to
      // the other leg. Averaging opposite velocities would pinch the
      // opening in the centre and turn the edge back through itself.
      if(spread){
        const wr=smooth((.76-u)/.92),wl=smooth((.76+u)/.92);
        const support=roundMax(-right.z*wr,-left.z*wl,.042);
        const bridge=roundMax(right.rise*wr,left.rise*wl,.024);
        front+=spread*roundMax(0,support-front,.057);
        rise+=spread*roundMax(0,bridge*fore-rise,.03);
      }
      const rear=roundMax(nearZ,farZ*(1-.86*u*u),.042);
      const lift=rise*(.235+.21*fore-.213*back)+.006*side-.011*back;
      const easeOut=smooth((v-.61)/.42);
      const billow=Math.exp(-((v-.746)**2)/.014);
      const pleat=.003*sin(6*a+.29*biasTurn+v*2.4)+.0018*cos(9*a+.7*v);
      // Little pressure hollows under the hanging forearms, released
      // as the arms pass forward. Keep the centre and rear panels loose.
      const hollow=spine.balance?0:.013*(1-m)*bell((v-.46)/.18)*smooth((abs(l)-.66)/.22)*smooth((b+.12)/.36);
      // A resting hand presses the side seam back over the shorts. Let
      // the flare return when the arm swings clear of the hip.
      const underarm=spine.balance?0:smooth((abs(l)-.793)/.201)*(
        .013*bell((v-.193)/.29)*smooth(v/.084)+(.019-.011*m)*easeOut);
      const wrist=spine.balance?0:smooth((-spine.x-.008)/.016)*(1-.74*(jump?.load||0))*
        smooth((v-.26)/.344)*(.014+.009*smooth((v-.679)/.205))*bell((l-.846)/.169)*smooth((b+.134)/.458);
      const contact=spine.balance?0:wrist+smooth((v-.508)/.358)*(1-.52*m)*
        (.033*bell((l-.822)/.288)*smooth((b+.19)/.421)+.008*bell((l+.902)/.209));
      const turnIn=spine.balance?0:.008*smooth((abs(u)-.868)/.123)*smooth((v-.578)/.322);
      const hips=spine.balance?0:.014*(1-smooth((v-.057)/.46))+.006*lo;
      // The back is cut fuller than the front. Fall clear of the seat
      // before rolling back in a little over the hem allowance.
      const relief=spine.balance?0:smooth((.22-b)/.67);
      const f=.187+hips+.017*lo+.002*billow+.012*relief*smooth(v/.43)*(1-.27*easeOut)+.021*easeOut+.71*pleat*lo-hollow-.67*turnIn-underarm-contact+
        .016*smooth((v-.29)/.66)*smooth((b-.13)/.473);
      const ease=spine.balance?0:.017*(1-lo)+.008*lo;
      const drapeBack=relief*(.029+.008*bell((v-.32)/.32)-.023*smooth((v-.46)/.54));
      const h=.122+.028*lo+cut.room*lo*(spine.balance?0:1)*(.44+.56*back)+.004*billow+pleat*lo-.007*back*(1-r)+.014*easeOut+ease*fore+drapeBack;
      const hem=v*v*(.6+.4*v);
      const tension=spine.balance?1:smooth((run-.12)/.57);
      // Below the leading knee, let the last few centimetres drop back
      // under their own weight instead of following the thrust of the leg.
      const curl=.024*m*(1-tension)*smooth((front-.09)/.20)*smooth((v-.742)/.258)*
        smooth((fore-.16)/.394)*bell((abs(u)-.692)/.311);
      const rim=spine.balance?0:.007*fore*smooth((v-.871)/.129)*(1-.87*spread)+curl;
      const x=(f+pad-rim)*u+(.249+.188*tension)*r*dx*abs(u)+hem*drag+.079*bank*(1-lo)+hang+shiftX;
      // Heavier ridges hang lower, while the return beside each pocket
      // and the short side of the wrap sit just above the lowest fold.
      const sag=spine.balance?0:(1-.66*spread)*(
        .013*bell((u+.19)/.431)*fore-.007*bell((u+.56)/.196)*fore+
        .017*bell((u+.24)/.414)*back-.009*bell((u-.61)/.296)*back);
      const up=lift+float+.008*run*m+.003*fore**12+.009*sin(a*3+.77)+.003*l-
        (.010+(spine.balance?0:.006)*fore)*fold*(1-.58*rolled)-sag;
      // Distribute lift over the panel, keeping the same hem height and
      // letting the last centimetre of the turned edge hang down.
      const drape=hem+1.5*spread*v*v*(1-v)*smooth((up-.024)/.086);
      // Stand away from the body behind the seat. The turned edge sits
      // higher at the centre back and stays low at the side seams.
      const kick=back**1.45*smooth((v-.192)/.804);
      const flare=kick*(spine.balance?.33:1-.53*spread);
      const drop=spine.balance?0:(.039+.004*l+.012*relief)*(1-.68*spread);
      const y=1.207-.354*v+cut.short*v*(1-.17*back)+up*drape+.041*flare*(.58+.42*hem)-drop*v*(.58+.42*v);
      const free=spine.balance?1:smooth((max(abs(nearZ),abs(farZ))-.144)/.234);
      const limit=(.193+.122*free+.182*max(tension,spread)*free)*r+.027*lo;
      const tail=(.004+.008*m)*back*hem+.03*flare*(.74+.26*v)-.003*rolled*smooth((v-.93)/.07);
      const reach=z<0?max(0,front-.01):max(0,rear-.022);
      const rollIn=spine.balance?0:.022*fore*smooth((v-.844)/.156)*(1-spread)+curl;
      const depth=z*(h+pad+limit*reach-rollIn)+tail+.38*contact*fore;
      let yy=y+shiftY,zz=depth+.003*lo-.26*lean*(1-lo)+shiftZ;
      // The underlap is folded back toward the shorts. Catch inward
      // pressure at the turn so that the lining clears the leading leg.
      if(!spine.balance)zz-=fore**4*hem*(.004*spread+.61*max(0,shiftZ));
      // Project the short front and back panels onto the rounded section
      // of each moving thigh. The normal rotates upward when a knee rises.
      // A slanted support plane stays continuous at the top of a fast jump.
      for(let i=0;i<2;i++){
        const link=arc[i],hip=knees[i].hip,sign=z<0?-1:1;
        const ny=sign*link.z*link.inv,nz=sign*link.dy*link.inv;
        const Y=yy-hip[1],Z=zz-hip[2];
        const projected=(Z*link.z-Y*link.dy)*link.inv**2,along=sat(projected);
        const lateral=(i*2-1)*(x-hip[0]-link.x*along);
        const across=abs(lateral)*(1-.31*smooth(-lateral/.088));
        const cap=.121-.041*smooth((along-.37)/.48);
        const section=cap*Math.sqrt(max(.20,1-(across/.106)**2));
        // Above the thigh the projection must fade to zero. A clamped
        // value here would drag the back waist down on a high knee.
        const fade=smooth((.132-across)/.051)*smooth(abs(z)/.59)*smooth((projected+.095)/.19)*smooth(v/.31);
        // When a valley runs across the thigh, its bottom is supported
        // rather than letting the folded lining sink through the shorts.
        const support=section+roundMax(-.006,pad,.007);
        const push=roundMax(0,support-Y*ny-Z*nz,.034)*fade;
        yy+=push*ny;zz+=push*nz;
      }
      if(spine.balance){
        const side=smooth((.15-u)/1.11);
        const banked=v*(.74+.26*v)*side;
        const arc=smooth((.64-v/.636)/1.456);
        const frontFold=hem*smooth(-z)*(.91+.3*side);
        const fall=.075*hem*(1-side)+.053*frontFold;
        // The elbow presses a diagonal hollow into the front panel.
        // The fullness rolls out again over the raised thigh.
        const press=bell((u+.89-1.22*v)/.357)*bell((v-.286)/.238)*smooth(fore/.39);
        const ripple=hem*smooth((v-.45)/.47)*smooth(fore/.54)*(
          .02*bell((u+.54)/.19)-.012*bell((u+.28)/.16)-.012*bell((u+.813)/.13));
        return [x+.034*banked+arc*spine.x+.013*press, yy+.059*banked-fall+arc*(spine.y+u*spine.drop)+ripple,
          zz-.041*banked-.014*frontFold+.049*press-.85*Math.hypot(ripple,.002*frontFold)];
      }
      return [x,yy,zz];
    }
    // A double-faced wrap fastens just below the scarf. The two sides
    // separate below the pocket line and leave a slim glimpse of navy.
    const wool=material(g,'melton'),rows=[-.636,-.602,-.561,-.512,-.446,-.384,-.323,-.264,
      -.207,-.157,-.1,-.05,0,.058,.12,.19,.26,.32,.405,.485,.565,.64,.70,.75,.80,
      .84,.875,.902,.917,.929,.955,.98,.995,1];
    // Keep the interior of the turned edge dark without clipping the
    // fractional yarn coordinates stored in the colour differences.
    function melton(shade,u,v,pile=false){
      const value=max(12,shade);
      return woolColor(cut,value,u,v,pile);
    }
    const front=v=>flight?0:cut.cream?.545-.432*smooth((v+.426)/1.258):.606-(spine.balance?.527:.577)*smooth((v+.443)/1.8)+.018*cos(4*v);
    const vent=v=>flight?0:(spine.balance?.038:.062)*smooth((v-.62)/.417);
    const sideAt=(s,v,pad=0)=>surface(front(v)+s*vent(v),v,pad);
    const opening=(t,da)=>flight?[-(1.045-.351*t+.023*sin(PI*t)+da),.243+.508*t+.23*da]:[-((cut.cream?.955:1.021)-.23*t+.023*sin(PI*t)+da),
      cut.cream?.251+.312*t+.054*da:.268+.331*t+.091*da];
    // Load the fabric before solving the elbow. The tessellated coat, wrist,
    // folded returns and facing all sample this same deformed pattern.
    let rawSurface=patternPoint;
    if(shirt?.pocket){
      const world=shirt.p(-.179,1.447-shirt.pocket.drop,.006);
      const dx=world[0]-g.x,dz=world[2]-g.z,inv=1/(g.s*g.s);
      const shoulder=[(dx*g.a+dz*g.b)*inv,(world[1]-g.y)/g.s,(dz*g.a-dx*g.b)*inv];
      rawSurface=window.fitSnowPocket(patternPoint,opening,shoulder,flight);
    }
    const shellRows=[];
    for(const v of rows){
      const ring=[],tone=[],a0=front(v),split=vent(v);
      for(let i=0;i<=frame;i++){
        const t=i/frame,a=a0+split+(2*PI-2*split)*t,u=sin(a),b=cos(a);
        const crease=shaping(u,b,v),p=rawSurface(a,v,v===1?-.004:v>.98?-.001:0,crease);
        ring.push(p);
        const fold=cos(7*a+v*1.69)-.5*sin(12*a+.9*v)+.3*sin(4*a-.4*v);
        const shadow=v<-.345?11*smooth((-v-.345)/.21):v===1?22:v===.995?6:0;
        const collar=bell((v+.416-.077*u)/.143)*max(0,b);
        const neckShadow=9*collar+(layers.innerCollar?0:
          12*bell((v+.507+.042*u)/.117)*(1-.5*abs(u)));
        const roll=bell((t-.008)/.013)*(7+23*smooth((v+.418)/.296))-bell((t-.041)/.027)*5;
        const cast=spine.balance?max(0,b)*14*bell((v-.389-.21*u)/.174):0;
        const light=104-cast-11*abs(u)**3+3*b+fold*(1.4+max(0,v))+
          42*crease-neckShadow-roll+
          2*sin(7*v-.6*u)-shadow-(i===0?9:i===frame?-4:0)-(v===.917?12:v===.929?-3:0);
        const rib=flight&&v>=.75;
        const dye=rib?73+5*cos(a*27)-8*abs(u)+3*b+(v===.75?-14:v===.8?8:v===1?-18:0):
          flight?light+roll+(i===0?9:i===frame?-4:0)-10*bell((v-.698)/.04)+
            3.4*bell((v-.61)/.15)*sin(11*a+.56*cos(6*a)):light;
        tone.push(melton(dye,t,(v+.636)/1.636));
      }
      shellRows.push({ring,tone});
    }
    // Evaluate both raglan sleeves and the torso at the same instant.
    // The facings, placket and pocket lips share the outer panel's map.
    if(shirt?.pocket)pocketArm(g,shirt,rawSurface,opening);
    const contact=shirt?.panels&&fitWool(g,shirt,shellRows);
    function surface(...args){
      const p=rawSurface(...args);
      return contact?contact(p):p;
    }
    if(shirt?.pocket){
      const {N}=shirt.pocket,c=cos(shirt.yaw-g.yaw),s=sin(shirt.yaw-g.yaw);
      const normal=[N[0]*c-N[2]*s,0,N[2]*c+N[0]*s];
      shirt.pocket.lip=(t,da,r)=>surface(...opening(t,da)).map((v,i)=>v+r*normal[i]);
    }
    let prev,shade;
    for(const {ring,tone} of shellRows){
      for(let i=0;i<=frame;i++){
        const p=ring[i];
        ring[i]=g.p(...(contact?contact(p,tone[i]):p));
      }
      if(prev)for(let i=0;i<frame;i++){
        g.sink.add(prev[i],prev[i+1],ring[i+1],shade[i],shade[i+1],tone[i+1],wool.kind);
        g.sink.add(prev[i],ring[i+1],ring[i],shade[i],tone[i+1],tone[i],wool.kind);
      }
      prev=ring;shade=tone;
    }
    // Sew each extra facing to the same moving cut. Keep pattern-space
    // coordinates fixed so the nap follows the fold into the turn.
    function facing(length,width,cut,pile=false){
      let last,shade;
      for(let i=0;i<=length;i++){
        const ring=[],dye=[];
        for(let j=0;j<=width;j++){
          const [p,value,U,V]=cut(i/length,j/width,i,j);
          ring.push(g.p(...p));
          dye.push(melton(value,U,V,pile));
        }
        if(last)for(let j=0;j<width;j++){
          g.sink.add(last[j],last[j+1],ring[j+1],shade[j],shade[j+1],dye[j+1],wool.kind);
          g.sink.add(last[j],ring[j+1],ring[j],shade[j],dye[j+1],dye[j],wool.kind);
        }
        last=ring;shade=dye;
      }
    }
    const ink=material(g,'paint');
    function seam(points,width,tone){
      sweep(ink,5,points.map((p,i)=>[...p,typeof width==='number'?width:width(i/(points.length-1))]),tone);
    }
    if(flight){
      // The non-stretch zipper tape bridges the rotation between rib cage
      // and pelvis. Follow the cloth in depth, keeping its transverse
      // position on the line between the high chest and lower stop.
      const C=cos(.31*twist),S=sin(.31*twist);
      const along=p=>p[0]*C+p[2]*S;
      const top=along(surface(0,-.388)),bottom=along(surface(0,.847));
      const ribs=new Map();
      const center=v=>{
        if(ribs.has(v))return ribs.get(v);
        const h=sat((v<0?-.488*v+.173:.173-.173*v)/.385);
        const x=bottom+(top-bottom)*(.287+.243*h);
        let a=0;
        for(let i=0;i<3;i++)a+=Math.min(.23,max(-.23,(x-along(surface(a,v)))*4.33));
        a*=smooth((v+.636)/.18);ribs.set(v,a);return a;
      };
      const line=(d,v,r)=>surface(center(v)+d,v,r);
      // A dark zipper tape with folded edges and fine, warm brass teeth.
      const tape=[[-.095,-.001,66],[-.078,.005,106],[-.059,.007,88],[-.038,.006,58],
        [.038,.006,59],[.059,.007,84],[.078,.005,107],[.095,-.001,71]];
      facing(rows.length-1,7,(t,u,i,j)=>{
        const [a,r,v]=tape[j];
        return [line(a,rows[i],r),v,.315+.03*u,t];
      });
      const path=rows.slice(4).map(v=>line(0,v,.0094));
      seam(path,.00255,'#70503e');
      seam(rows.slice(4).map(v=>line(-.009,v,.0109)),.0012,'#d8ae79');
      for(const s of both){
        seam(rows.slice(5).map(v=>line(.078*s,v,.0067)),.00074,'#c58659');
      }
      const [x,y,z]=line(0,-.214,.011);
      ink.ell(x,y,z,.008,.012,.004,'#916a49',10,5);
      ink.ell(x-.001,y+.002,z-.003,.005,.007,.002,'#e7bd84',10,4);
      const [u,v,w]=line(.029,-.136,.014);
      ink.beam([x,y,z-.004],[u,v,w],.0047,.0062,'#70422c',6,false);
      ink.ell(u,v,w-.004,.003,.003,.0018,'#dfb780',8,4);
      // Symmetric rolled fleece lapels. A shallow notch frames the zip.
      facing(26,9,(t,b,i,j)=>{
        const s=t<.5?-1:1,f=abs(2*t-1),width=Math.min(1,f*4.5);
        const [q,h,c]=[[0,-.004,77],[.17,.011,105],[.36,.017,115],[.56,.022,119],
          [.76,.021,116],[.91,.019,113],[.99,.015,105],[1,.009,88],[.968,.000,73],[.88,-.008,71]][j];
        const a=s*(.59*f+.095*q*width+.121*q*sin(PI*f));
        const edge=.071+(.159+.013*s)*bell((f-.354+.028*s)/.453)+.016*sin(PI*f);
        const k=-.592+.014*f+q*(.063+width*(edge-.063))+.0027*sin(t*43.+b*2.1)*q;
        const turned=a+center(k)*.66*(1-smooth(f/.83));
        return [surface(turned,k,h*(.23+.77*smooth((1-f)/.371))),c+5*sin(39*t+3*b)+3*cos(55*t-7*b),t,b];
      },true);
    }else{
    // Fold back the facing to show its darker lining in profile.
    for(const s of both){
      let edge,back;
      for(const v of rows){
        const p=sideAt(s,v),q=sideAt(s,v,-.009);
        q[0]-=.0016*s;q[2]+=.003;
        if(edge)ink.quad(edge,p,q,back,cut.cream?'#897668':'#323443');
        edge=p;back=q;
      }
      const line=rows.slice(4).map(v=>sideAt(s,v,.0014));
      seam(line,u=>s>0?.00145:.0012+.00045*u,cut.cream?(s>0?'#957f72':'#e6d6c4'):s>0?'#343442':'#747683');
    }
    // The front panel crosses the fastening and turns back on itself.
    // The lower corner hangs free of the underlap when taking a step.
    const wrap=[[-.236,-.001,105],[-.172,.002,105],[-.115,.005,106],
      [-.045,.008,109],[-.006,.010,114],[.012,.011,108],[.035,.007,52],[.036,-.002,42]];
    facing(rows.length-1,wrap.length-1,(t,u,i,j)=>{
      const v=rows[i],[da,r,shade]=wrap[j];
      const a=front(v)-vent(v)+da;
      const pad=r*(.29+.71*smooth((v+.507)/.271))*(spine.balance?1:1+.19*smooth((v-.34)/.5));
      const crease=shaping(sin(a),cos(a),v);
      const cast=spine.balance?14*bell((v-.389-.21*sin(a))/.174):0;
      const value=shade-2-cast-11*smooth((-v-.336)/.212)+2.8*sin(7*v-.6*sin(a))+
        42*crease-(v===.917?12:v===.929?-3:0)-(v===1?21:0);
      return [surface(a,v,pad,crease),value,.948+(da+.236)/6.28,(v+.636)/1.636];
    });
    // Wool folds away from the neck and reveals the dark underside.
    // It meets the standing collar under the scarf, above the button.
    const turnback=[[0,-.002,81],[.19,.016,91],[.42,.031,99],
      [.66,.041,103],[.84,.041,106],[.941,.038,105],[1,.035,90],
      [.981,.026,55],[.9,.012,56],[.827,-.002,67]];
    facing(26,turnback.length-1,(t,u,i,j)=>{
      const [f,r,shade]=turnback[j],round=smooth(t/.34)*smooth((1-t)/.307);
      const a=-.811+1.435*t+.093*(f-.8);
      const v=-.592+.024*t+f*((cut.cream?.072*round:0)+.096+.104*t+.058*sin(PI*t))*(.79+.21*round);
      // Tuck the lining a little deeper into the two collar ends so
      // the return stays beneath the outer sheet when the roll tapers.
      const inset=j>6 && round===0 ? .006 : .004;
      const pad=(.512*r+.009*bell((t-.744)/.172))*round-inset*(1-round);
      return [surface(a,v,pad),shade-9*(1-round)-11*bell((t-.26)/.176),
        .23+.205*t,.411+.118*u];
    });
    }
    // Recessed welt pocket with closed ends. Its returned upper edge
    // casts a narrow shadow onto the finger opening.
    for(const s of both){
      const welt=[[.097,-.001,90],[.051,.002,79],[.005,.0035,53],
        [-.019,.006,61],[-.028,.01,93],[-.037,.009,112],
        [-.139,.008,104],[-.211,.006,98],[-.23,.003,88],[-.236,-.001,82]];
      facing(18,welt.length-1,(t,u,i,j)=>{
        const [da,r,tone]=welt[j],end=smooth(t/.085)*smooth((1-t)/.085);
        if(s<0&&shirt?.pocket){
          const pull=smooth(t/.29)*smooth((1-t)/.29);
          const [d,h,dye]=[[-.074,.014,48],[-.019,.019,43],[.006,.021,44],
            [.017,.022,62],[.02,.025,94],[.012,.026,115],[-.028,.024,104],
            [-.144,.017,101],[-.19,.005,89],[-.211,-.001,78]][j];
          const lip=shirt.pocket.lip(t,d*(.86+.14*pull),h*(.24+.76*pull)-.006*(1-end));
          return [lip,dye-9*(1-end)-5*t,
            .41+.041*u,.38+.239*t];
        }
        const [ax,v]=opening(t,da),a=-s*ax;
        const raised=r*(cut.cream?.78:.93)*(.23+.77*end)-.005*(1-end)-.002*(1-t);
        const crease=shaping(sin(a),cos(a),v);
        return [surface(a,v,raised,crease),tone-9*(1-end)-6*t+15*crease+7*end*(j===5?1:0),
          .41+.041*u,.38+.239*t];
      });
    }
    function fastening(a,v,r,brass){
      const button=surface(a,v,.008);
      const before=surface(a-.068,v),after=surface(a+.068,v);
      const slant=Math.atan2(after[2]-before[2],after[0]-before[0]);
      const head=g.local(...button,slant,r/.019);
      const horn=material(head,'paint');
      horn.ell(0,-.002,.004,.019,.019,.008,brass?'#a18161':'#30303d',16,5);
      horn.ell(0,0,-.002,.0178,.0178,.006,brass?'#563c36':'#242430',16,5);
      horn.ell(0,0,-.006,.0138,.0138,.0032,brass?'#805947':'#42434e',14,4);
      for(const s of both){
        for(const d of both)horn.ell(.0035*s,.0035*d,-.009,.0016,.0016,.001,'#221d23',5,3);
        horn.beam([.0035*s,-.0035,-.0098],[.0035*s,.0035,-.0098],.00084,.00084,brass?'#d2b18a':'#737281',5,false);
      }
    }
    if(flight)return;
    if(cut.cream){
      for(const v of [-.237,-.045,.269]){
        for(const s of both)fastening(s*(.32-.039*v),v,.014,true);
      }
    }else fastening(front(-.326)-.124,-.326,.019,false);
  }

  function dress(q,g,knees,lean,m,t,bank,detail,land,phase,run,turn,twist,facing,jump,spine,fabric=null,plan=null){
    q.cut=worn.coat;
    if(plan)q.panels=both.map(s=>plan(q,s,true));
    wrapCoat(g,knees,lean,bank,detail,m,t,phase,run,turn,jump,twist,spine,fabric,q);
    q.sink.section?.('neck');
    avatar.neck();
    if(layers.innerCollar){
      // With the scarf off the turned edge of the knitted inner layer
      // takes over around the neck. Keep the rim below the chin.
      const neck=q.mat('paint');
      shell(neck,64,[[1.473,.083,.09,'#373444'],[1.514,.072,.075,'#494553'],
        [1.529,.072,.077,'#363440'],[1.531,.078,.081,'#262638'],
        [1.552,.076,.076,'#514956'],[1.559,.069,.069,'#5c5562'],
        [1.561,.061,.064,'#6c6270'],[1.554,.046,.046,'#282638']],(p,u,v,i)=>{
          p[1]+=.006*u+.003*sin(5*u+v+i*.17)+.007*v;
          p[2]-=.004;
        });
    }
    q.sink.section?.('neckEnd');
    return q;
  }

  // The turned-up collar occupies the mantle slot in the animation rig.
  // Draw its folded corner under the burgundy scarf. Tuck both ends into
  // the coat rather than leaving a loose dark arc across the chest.
  function cape(q,t,m,stride,aura,soaring,detail,arms){
    const cloth=material(q,'melton'),paint=material(q,'paint');
    const N=detail?76:60;
    let prev,colors;
    for(let row=0;row<=20;row++){
      const k=row/20,ring=[],tone=[];
      for(let j=0;j<=N;j++){
        const a=-.546+2*PI*j/N+.082*k,u=sin(a),b=cos(a);
        const front=max(0,b),corner=max(0,cos(a-.46))**5;
        const drop=.018*sin(a+.42)+.013*cos(2*a+.88);
        const x=(.103+.019*k+.004*sin(PI*k))*u;
        // The collar lies on a bias, creating a folded point under the
        // scarf. Keep the thickness visible along the unfinished return.
        const peak=max(0,1-abs(u-.359)*1.14)*front;
        const y=q.cut?.flight?1.523-.061*k+drop*k-.007*k*front+.026*front**5*k-.012*u*front*k-.004*front**4:1.527-.063*k+drop*k-(.017*corner+.07*peak-.018*u*front)*k;
        const z=-(.109+.011*b+.026*k+.006*sin(PI*k))*b-.009*k-.014*corner*k+(q.cut?.flight?.030*front**2*k:0);
        ring.push(q.p(x,y,z));
        const gray=73+33*k-6*front+6*sin(2*a+.6)-(row===20?27:row===19?-4:row===17?6:0);
        tone.push(woolColor(q.cut,q.cut?.flight?gray+22+3*cos(13*a+k*6):gray,j/N,k,!!q.cut?.flight));
      }
      if(prev)for(let i=0;i<N;i++){
        q.sink.add(prev[i],prev[i+1],ring[i+1],colors[i],colors[i+1],tone[i+1],cloth.kind);
        q.sink.add(prev[i],ring[i+1],ring[i],colors[i],tone[i+1],tone[i],cloth.kind);
      }
      prev=ring;colors=tone;
    }
  }

  // Six angular stations follow the same relative air as the hair. The
  // heavier hem lags behind the shoulder. Only the simulation may tick
  // these springs: an ice reflection is a second draw of the same frame.
  window.createSnowScarfMotion=function createSnowScarfMotion(){
    const n=6,pose={side:new Float64Array(n),back:new Float64Array(n),lift:new Float64Array(n),bend:new Float64Array(n)};
    const dx=new Float64Array(n),dz=new Float64Array(n),dy=new Float64Array(n);
    const {min,ceil,atan2,exp,hypot}=Math;
    let lastX,lastY,lastZ,lastYaw;
    function reset(){
      for(const v of [pose.side,pose.back,pose.lift,pose.bend,dx,dz,dy])v.fill(0);
      lastX=lastY=lastZ=lastYaw=undefined;
    }
    function tick(dt,{airflow,lift=0,turn=0,vx=0,vy=0,vz=0,yaw=0,flying=false,deploy=flying?1:0,bakedScarf=0}){
      if(!(dt>0))return;
      const steps=ceil(min(dt,.25)*120),h=min(dt,.25)/steps;
      // Project the change in world velocity into the current coat frame.
      // Braking and yaw move a hanging hem even in windless air.
      const c=cos(yaw),s=sin(yaw),gain=1-exp(-dt*19);
      // Absorb an abrupt change over time, carrying the unspent
      // impulse to the next step so that a faster screen does not
      // remove the momentum of a sudden stop.
      const deltaX=((lastX??vx)-vx)*gain,deltaZ=((lastZ??vz)-vz)*gain;
      const impulse=(lastY??vy)-vy,angle=yaw-(lastYaw??yaw);
      lastX=(lastX??vx)-deltaX;lastY=vy;lastZ=(lastZ??vz)-deltaZ;
      const limit=(a,r)=>min(r,max(-r,a));
      const surge=.72*limit(c*deltaX+s*deltaZ,5.5);
      const brake=.72*limit(c*deltaZ-s*deltaX,5.5);
      const rotation=limit(atan2(sin(angle),cos(angle))*gain,dt*7);
      lastYaw=(lastYaw??yaw)+rotation;
      const side=airflow?.side||0,back=airflow?.back||0,speed=airflow?.speed||0;
      // Quadratic drag dominates a gust. Ignore facial and hair motion
      // as a source of lift when the traveller and the air are still.
      const loaded=min(1,speed*1.9+.36*hypot(vx,vz)+.4*abs(vy));
      const cross=side*(.13+1.94*speed)-turn*loaded;
      const aft=back*(.17+2.59*speed);
      for(let j=0;j<steps;j++)for(let i=0;i<n;i++){
        const u=i/(n-1),rate=9.81/(.043+.151*u);
        const drag=12.9-5.4*u+2.45*speed**2+1.18*deploy;
        const exposed=.72+.48*u;
        if(!j){
          // The baked bend is already a response to the movement.
          // Fade it into the free links without integrating it twice.
          const w=max(0,(i-2)/3);
          pose.bend[i]=w*w*(3-2*w)*limit(bakedScarf,.20);
          if(rotation){
            const z=pose.back[i]+.13,x=pose.side[i]+.2,f=(.11+.34*u)*rotation;
            pose.side[i]=cos(f)*x+sin(f)*z-.2;
            pose.back[i]=cos(f)*z-sin(f)*x-.13;
          }
          dx[i]+=(.32+.34*u)*surge;
          dz[i]+=(.32+.34*u)*brake;
          dy[i]+=limit(.12*impulse,1)*(.8+1.2*u);
        }
        // Each link has its own settling time. The gravity and wind
        // torques are perpendicular to one another. Adjacent links
        // share bending tension, so release travels down the wool.
        const step=(a,d,force)=>{
          const w=i?.52:0,v=a[i];
          const torque=(1-w)*(force*cos(v)-sin(v))+(w?w*sin(a[i-1]-v):0);
          d[i]=(d[i]+h*rate*torque)*exp(-h*(drag+.38*abs(d[i])));
          a[i]+=h*d[i];
        };
        step(pose.side,dx,cross*exposed);
        step(pose.back,dz,aft*exposed);
        step(pose.lift,dy,.96*lift*loaded-.022*vy);
      }
    }
    return {reset,tick,pose};
  };

  // A wool scarf wraps twice at the neck. The outside band crosses the
  // front obliquely and continues into one free, lightly fringed tail.
  function winterScarf(q,t,m,stride,detail,turn=0,soaring=false,facing=0,motion,armLift=0,arm,carry=false){
    if(layers.innerCollar)return;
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
    if(worn.scarf.id==='fjord')for(const f of folds)f[2]=scarfDye(f[2]);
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
      const h=1.451+.71*(hem-1.448)+.003*cos(4*a+.7)+.58*raised+tip;
      const l=max(h+.018,1.49+.69*(lip-1.494));
      const c=1.551+.65*(crown-1.577)+.005*max(0,x);
      const r=Math.min(c-.009,max(l+.013,1.539+.65*(rim-1.563)+.003*sin(3*a-.94)));
      const heights=[h+.009,h+.001,h,h+.008,h*.44+l*.56,l-.004,l,l+.001,
        l+.003,l*.73+r*.27,l*.41+r*.59,l*.15+r*.85,r,r+.001,r-.006,
        r-.002,r*.67+c*.33,r*.29+c*.71,c-.003,c,c-.013,1.514];
      const shift=.025+.003*sin(2*a+.65)+.002*sin(5*a);
      const row=[],outer=shift+.012*max(0,-x);
      for(let i=0;i<folds.length;i++){
        const [width,depth]=folds[i];
        const wave=.0028*sin(a*5+.22*i)+.002*cos(3*a-.27*i)+.0011*cos(7*a+i*.24);
        const inward=i<8?0:Math.min(1,max(0,(.189-width)/.084));
        const bias=outer+(.01+.006*x-outer)*inward;
        row.push([x*(.861*width+wave)+bias,heights[i]+.0019*sin(3*a+.3*i),
          z*(.87*depth+wave)+.002*cos(2*a-.36*i)]);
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
      color=scarfDye(color);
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
    // Integrate unit tangents along an inextensible ribbon. Wool slips
    // over the shoulder and hangs under gravity beyond it. As the arm
    // opens the fold stays behind the seam, just in front of the wing.
    const sim=motion?.scarf,flow=motion?.airflow;
    const sat=x=>max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
    const read=(key,v,rest)=>{
      if(!sim?.[key])return rest;
      const buf=sim[key],f=sat(v)*(buf.length-1),i=Math.min(buf.length-2,Math.floor(f));
      return buf[i]+(f-i)*(buf[i+1]-buf[i]);
    };
    // The seated fold follows the shoulder seam, then peels away as
    // the arm lifts or the air starts to take the weight of the cloth.
    const deploy=sat(motion?.deploy??(soaring?1:0));
    const folded=1-deploy;
    const seated=folded*(1-smooth(m/.65+.18*armLift)),active=1-seated;
    const restDrop=carry?0:seated*(1-smooth(armLift*2));
    const drop=.71*((arm?.shoulder[1]??1.449)-1.449)+.010*armLift+.029*m*(1-m)-.014*seated-.007*restDrop-.008*active;
    const knot=[.168-.004*deploy,1.53+drop*folded+.014*deploy*folded,.008+.014*deploy];
    const tuck=-.68-.17*deploy;
    const spine=[knot],rolls=[tuck],N=40,ds=.858/N;
    // Project onto the plane of the drape. The maximum of a swept
    // paraboloid bounds the moving sleeve without a hard switching
    // point at the elbow. Distances, including the fringe, are metres.
    // Route behind the arm even in a sprint. An outward-only normal
    // would bridge the space from the collar to a swinging elbow.
    const phi=-1.13*deploy-folded*(.94*seated+.80*active),C=cos(phi),S=sin(phi);
    function edge(y,z,a,b,r){
      const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2];
      const dx=X*C-Z*S,dz=X*S+Z*C,dy=y-a[1],d=z-a[0]*S-a[2]*C;
      const k=3.82,u=sat((dy*Y+d*dz+.5*dx/k)/(Y*Y+dz*dz+.00001));
      return a[0]*C-a[2]*S+dx*u+r-k*((dy-u*Y)**2+(d-u*dz)**2);
    }
    let tx=0,ty=0,tz=0;
    // Continue the forearm capsule around the fingers. This remains
    // local to the dressed arm even as it reaches across the body.
    const fingers=arm?.wrist.map((p,i)=>p+.64*(p-arm.elbow[i])-(i===0?.012:0));
    // The take-off snapshot remains valid until the last hinge frame.
    // Fade its sleeve support as well, so releasing the snapshot cannot
    // shorten the shoulder arc in one step.
    const carryLift=armLift*folded;
    const arc=.033*seated+.027*active+.005*deploy+.003*carryLift;
    const pad=.117*seated-.006*restDrop+.127*active+.008*m*folded-.013*deploy+.023*carryLift;
    for(let j=1;j<=N+3;j++){
      const v=(j-.5)/N,free=smooth((v-.08)/.35),away=smooth((v-.12)/.37);
      const side=read('side',v,flow?.side??0),back=read('back',v,flow?.back??m);
      const lift=read('lift',v,motion?.clothLift||0);
      // The folded shoulder is the only prescribed curve. Beyond
      // contact a still, unloaded strip hangs along the gravity axis.
      const spill=Math.exp(-v*v/arc),a=spine[j-1];
      // The wing shelters the hem from the apparent headwind. Keep
      // sideways air and the same sleeve contacts through a reversal.
      // The inner feathers cross the tail before the tips open. Start
      // sheltering it early, including a quick mid-stroke reversal.
      const wind=free*(1-.90*deploy-.30*deploy*folded)*max(-.41,Math.min(1.34,back+.47*lift+read('bend',v,0)));
      const lateral=away*(.095*max(0,back)+.84*side+.12*lift+.053*turn);
      const guard=smooth((.39-a[0])/.14)*smooth((.56-abs(a[2]))/.16);
      // The rising sleeve carries the first fold outside the swept hair.
      const dx=(.74*seated-.076*restDrop+.868*active+.552*deploy)*spill+.011*deploy*free*max(0,back)+lateral+guard*max(0,-lateral);
      const dy=-(.53*seated+.545*active)*spill-(1-spill)*cos(wind);
      const dz=(folded*(.69*seated+.492*active)+.50*deploy)*spill+sin(wind);
      const yaw=-facing*free,c=cos(yaw),s=sin(yaw),scale=1/Math.hypot(dx,dy,dz);
      let x=(c*dx-s*dz)*scale,y=dy*scale,z=(s*dx+c*dz)*scale;
      if(arm){
        // Anticipate contact instead of projecting a point after it
        // collides. The latter can stack rows on top of one another.
        const u=x*C-z*S,d=x*S+z*C,L=Math.hypot(d,y);
        const base=a[0]*C-a[2]*S,across=a[0]*S+a[2]*C;
        let slope=u/L;
        for(const distance of [.028,.064,.102]){
          const t=distance/L,level=a[1]+y*t,depth=across+d*t;
          const rr=pad*smooth((v+distance/.858-.017)/.222);
          const outside=max(edge(level,depth,arm.shoulder,arm.elbow,rr),
            edge(level,depth,arm.elbow,arm.wrist,rr),edge(level,depth,arm.wrist,fingers,rr-.025));
          const gap=(outside-base)/distance-slope;
          slope+=.5*(gap+Math.hypot(gap,.056));
        }
        const push=L*slope-u;
        x+=C*push;z-=S*push;
      }
      const lag=.41;
      x+=lag*tx;y+=lag*ty;z+=lag*tz;
      const len=Math.hypot(x,y,z);
      tx=x/len;ty=y/len;tz=z/len;
      spine.push([a[0]+ds*tx,a[1]+ds*ty,a[2]+ds*tz]);
      // The pressed fold opens gradually. Its edges may untwist
      // without imposing a lateral curve on the centre of the scarf.
      // The fold leaving the shoulder untwists down the free part.
      // A small trailing torsion follows local flow and flexion only.
      // Its centre line and gravity constraint remain untouched.
      const loose=smooth((v-.42)/.49)*(1-deploy);
      const twist=loose*(.48*seated+.22*(side-read('side',v-.17,side))+
        .14*read('bend',v,0)-.13*lift);
      rolls.push(tuck*(1-free)+free*(-.426+.214*smooth((v-.15)/.78)+.42*side-.18*back+.23*lift)+twist);
    }
    // A cross-section perpendicular to the tangent keeps the knot broad
    // around the bend. The two faces share a rounded dark selvage.
    function at(v,w,inside=0){
      // The blue wrap ends higher. Trim along the same simulated centre
      // line so that changing it never moves the shoulder or the hair.
      if(worn.scarf.id==='fjord')v*=.806;
      const f=v*N,i=Math.floor(f);
      const a=spine[i],b=spine[i+1],u=f-i;
      const roll=rolls[i]+(rolls[i+1]-rolls[i])*u;
      const low=spine[max(i-1,0)],high=spine[Math.min(N+3,i+2)];
      const dx=high[0]-low[0],dy=high[1]-low[1],dz=high[2]-low[2];
      const r=Math.hypot(dx,dy)||1,l=Math.hypot(r,dz),x=-dy/r,y=dx/r;
      const width=.032+.008*smooth(v/.35)+.0035*smooth((v-.53)/.445);
      const valley=smooth((v-.32)/.4)*seated;
      const crease=.005*w*w+.0029*sin(w*5.44+2.7*v)
        +valley*(.0038*sin(3.7*w+4.1*v)+.0022*w*w)+inside*(.006-.003*w**8);
      const side=width*w*cos(roll)-crease*sin(roll),depth=width*w*sin(roll)+crease*cos(roll);
      return [a[0]+u*(b[0]-a[0])+x*side-y*dz/l*depth,
        a[1]+u*(b[1]-a[1])+y*side+x*dz/l*depth,
        a[2]+u*(b[2]-a[2])+r/l*depth];
    }
    q.sink.section?.('tail');
    const vs=[0,.037,.072,.111,.148,.184,.224,.265,.306,.348,.391,.434,.478,.52,.56,.604,.648,.693,.738,.781,.822,.851,.865,.885,.892,.94,.973,1];
    const ribs=[-1,-.93,-.72,-.45,-.21,.063,.31,.59,.84,.932,1];
    let underside;
    prev=null;
    for(const v of vs){
      const row=ribs.map(w=>at(v,w)),lining=ribs.map(w=>at(v,w,1));
      const shade=v<.2?'#692839':v<.46?'#75293a':'#862c3c';
      if(prev)for(let j=0;j<ribs.length-1;j++){
        const stripe=worn.scarf.id==='fjord'?(v===.822||v===.885||v===.94):(v===.865||v===.892);
        const tint=stripe?'#d49581':j===0||j===ribs.length-2?'#682539':j===1?'#863044':j===6?'#932f46':shade;
        q.quad(prev[j],row[j],row[j+1],prev[j+1],scarfDye(tint));
        const inside=stripe?'#c28576':j===0||j===ribs.length-2?'#552335':
          j===2?'#8b3042':j===5||j===6?'#822939':v<.25?'#65283a':'#76283a';
        q.quad(underside[j+1],lining[j+1],lining[j],underside[j],scarfDye(inside));
        if(v===1)q.quad(row[j],lining[j],lining[j+1],row[j+1],scarfDye('#582132'));
      }
      if(prev)for(const j of [0,ribs.length-1])q.quad(prev[j],underside[j],lining[j],row[j],scarfDye('#5e2336'));
      prev=row;underside=lining;
    }
    for(let i=0;i<15;i++){
      // The yarns are cut at different lengths. Only gravity and the
      // direction of the last link change their hanging angle.
      const w=i/7-1,root=at(1,w),knot=at(1.017,w);
      const end=at(1.05,w+.039*sin(i*3.34));
      const x=end[0]-knot[0],y=end[1]-knot[1]-.021,z=end[2]-knot[2];
      const length=((worn.scarf.id==='fjord'?.031:.048)+.007*sin(i*2.23))/Math.hypot(x,y,z);
      const tip=[knot[0]+length*x,knot[1]+length*y,knot[2]+length*z];
      q.beam(root,knot,.0031,.0039,scarfDye(collar),5,false);
      q.beam(knot,tip,.0037,.0012,scarfDye(i%3?'#8f2d37':'#782739'),5,false);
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
  // A one-foot photograph, independent of the footstep clock. Coordinates
  // are in player space. Facing the front lens, the -X leg opens to screen right.
  // The shoreline is sloped. Take the two derivatives in the character's
  // horizontal axes, independent of the viewing direction. The selected
  // patch is planar over the stance shoe. Sample once when entering it.
  window.snowOutfitStage=function snowOutfitStage(env){
    const x=38.5,z=.7,yaw=3.92,c=cos(yaw),s=sin(yaw),r=.08;
    const sample=(u,v)=>env.height(x+u*c-v*s,z+u*s+v*c);
    const footing={x:(sample(r,0)-sample(-r,0))/(2*r),
      z:(sample(0,r)-sample(0,-r))/(2*r)};
    return {x,z,yaw,footing};
  };

  function balancePose(t=.85,ground={x:0,z:0}){
    // Slow shifts of pressure, then a small correction. A periodic cubic
    // spline gives continuous velocity and acceleration even at the seam.
    // Sample relative to the photographed frame so the bind stays exact.
    const time=quietMotion?0:t-.85;
    const keys=[0,.38,.8,-.25,-.68,-.62,.28,.42,.08,.36,-.51,-.93,
      -.32,-.1,.94,.47,.37,-.5,-.24,-.12];
    const drift=u=>{
      const n=Math.floor(u),a=u-n,b=1-a,key=k=>keys[((n+k)%20+20)%20];
      return (key(-1)*b*b*b+key(0)*(4-6*a*a+3*a*a*a)+
        key(1)*(4-6*b*b+3*b*b*b)+key(2)*a*a*a)/6;
    };
    const follow=delay=>drift((time-delay)/1.2)-drift(-delay/1.2);
    const weight=follow(0),rib=follow(.24),shin=follow(.41),toe=follow(.57);
    // Six breaths of unequal duration over 24 s. Upper ribs expand first,
    // then the shoulder line and chin settle as the breath is released.
    const u=PI*time/12,pulse=6*u+.51*sin(u)+.18*sin(2*u)-.09*sin(3*u);
    const air=(sin(pulse)+.093*sin(2*pulse))*(.89+.11*cos(3*u));
    const release=sin(pulse-.47)+sin(.47);
    const sway=.013+.006*weight,sit=.016-.0017*release;
    const hipTurn=.018+.007*weight-.002*air,rollHip=-.022+.00135*rib;
    const half=Math.sqrt(.083*.083-rollHip*rollHip),span=.893;
    const dx=half*cos(hipTurn),dz=half*sin(hipTurn);
    // Resolve the ground normal in the left shoe's axes. Roll about Z
    // after pitching about X. Match the 2 mm heel at z=14 mm and the
    // 9 mm toe pad at z=-185 mm to the same tangent plane.
    const angle=.31,c=cos(angle),s=sin(angle);
    const cross=ground.x*c+ground.z*s,rise=ground.z*c-ground.x*s;
    const footRoll=-Math.atan(cross),base=Math.atan2(.009-.002,.014+.185);
    const pitch=base+Math.atan2(rise,Math.hypot(1,cross));
    const height=((.124-.002)*cos(base)-.014*sin(base))*Math.hypot(1,cross,rise);
    // Include the 3 mm character offset from field.js. The remaining
    // 0.8 mm keeps the contact edges above the snow depth buffer.
    // Keep the heel below the torso as banking rotates the contact
    // patch sideways about the ankle. The bag sits to her left.
    const loadX=.008+.122*sin(footRoll),loadZ=-.012;
    const level=ground.x*loadX+ground.z*loadZ;
    const planted=[loadX,level+height+.0008-.003,loadZ];
    const dy=Math.sqrt(span*span-(sway+dx-loadX)**2-(sit+dz-loadZ)**2);
    const bob=planted[1]+dy-.998-rollHip;
    const hip=s=>[sway+s*dx,.998+bob+s*rollHip,sit+s*dz];
    const free=hip(-1),reach=.895+.00095*shin,open=1.009+.011*shin-.0023*release;
    const ahead=.143+.0054*toe;
    const radial=Math.sqrt(reach*reach-ahead*ahead);
    const raised=[free[0]-radial*sin(open),free[1]-radial*cos(open),free[2]-ahead];
    const foot=(hip,ankle,yaw,tilt,cant,support=false)=>({x:ankle[0],y:ankle[1]-.124,z:ankle[2],
      yaw,tilt,cant,hip,ankle,support});
    return {sway,sit,hipTurn,rollHip,bob,lean:.039+.0021*air,twist:.048-.012*weight+.004*release,
      feet:[foot(free,raised,-.154+.009*toe,.124+.015*toe,.809-.012*shin),foot(hip(1),planted,angle,pitch,footRoll,true)],
      spine:{x:.148-.005*rib,y:-.024+.0034*air,drop:-.014-.0024*rib+.0006*release,balance:true},
      headX:-.008-.002*shin,headYaw:.086+.009*rib-.004*air,headTilt:.012-.006*shin+.003*release};
  }

  // Keep both soles flush with the bank. The resting leg is slightly
  // ahead of the support leg. The pocket pose crosses at the ankles.
  function fittingStance(t,ground={x:0,z:0},pocket=false){
    const sway=pocket?.049+.003*sin(.91*t):.042+.005*sin(.91*t);
    const sit=.009,hipTurn=pocket?.045:.078;
    const flat=(x,z,yaw)=>{
      const c=cos(yaw),s=sin(yaw),cross=ground.x*c+ground.z*s,rise=ground.z*c-ground.x*s;
      const cant=-Math.atan(cross),base=Math.atan2(.007,.199);
      const tilt=base+Math.atan2(rise,Math.hypot(1,cross));
      const height=(.122*cos(base)-.014*sin(base))*Math.hypot(1,cross,rise);
      const ankle=[x,ground.x*x+ground.z*z+height+.0008-.003,z];
      return {x,z,y:ankle[1]-.124,yaw,tilt,cant,ankle,support:true};
    };
    const feet=pocket?[flat(.043,.052,-.121),flat(-.038,-.151,.015)]:
      [flat(-.064,-.058,-.124),flat(.083,.006,.105)];
    // Keep pressure on the back heel. Turn the forward thigh inward
    // from the hip before bending the knee to clear the loaded leg.
    const limits=both.map((s,i)=>{
      const f=feet[i],x=sway+s*.083,z=sit+s*(pocket?-.034:.083*sin(hipTurn));
      f.hip=[x,0,z];
      if(!pocket)f.kneeOut=.085;
      return f.ankle[1]+Math.sqrt(.894**2-(x-f.x)**2-(z-f.z)**2);
    });
    if(pocket){
      feet[0].hip[1]=limits[0];feet[1].hip[1]=limits[1]-.018;
    }else{
      // A small counter-tilt follows weight transfer. Respect the reach
      // of both legs, even when the unloaded shoe stands on higher snow.
      const rise=.010+.002*sin(.91*t-.25);
      feet[1].hip[1]=Math.min(limits[1],limits[0]+rise);
      feet[0].hip[1]=feet[1].hip[1]-rise;
    }
    const rollHip=(feet[1].hip[1]-feet[0].hip[1])*.5,bob=feet[0].hip[1]+rollHip-.998;
    return {sway,sit,rollHip,hipTurn,bob,feet};
  }

  function voyager(mesh,phase,m,t,soaring,aura,pose){
    const balance=pose?.camera?.balance===1?balancePose(t,pose.camera.footing):null;
    const pocket=!balance&&(pose?.camera?.pocket===true||pose?.camera?.pocket===1);
    const fitting=pocket||!!pose?.camera?.outfit;
    const stance=balance||(fitting?fittingStance(quietMotion?0:t,pose.camera.footing,pocket):null);
    if(stance){
      pose={...pose,grounded:true,lean:0,land:0,bank:0,steps:null};
      soaring=false;m=0;aura=0;
    }
    // The feet stay anchored while the hip settles after a landing.
    const detail=pose?.detail!==false;
    const deploy=stance?0:pose?.motion?.deploy??(soaring?1:0);
    const source=stance?null:pose?.motion?.outgoing;
    const fade=1-deploy;
    const bank=pose?.bank||0,land=source?source.land*fade:pose?.land||0,steps=source||pose?.steps;
    const run=steps?.run||0,turn=(steps?.turn||0)*.154;
    const air=steps?.air||0;
    const jump=source?source.jump:soaring?null:steps?.jump;
    const keys=jump?.keys,sit=stance?.sit??((keys?.sit||0)*fade);
    const walk=.18*deploy+fade*(steps?steps.walk*(1.-air):m);
    const lean=balance?balance.lean:.093*deploy+fade*((.02+.056*run)*walk+.25*(pose?.lean||0)+
      (keys?keys.lean:.28*land+(jump?.039*jump.load+.046*jump.tuck+.021*jump.drive:0)));
    const beat=steps?.phase??(phase-PI*.5);
    const stride=deploy*(.18+.09*sin(t*2))+fade*cos(beat)*walk;
    const swing=-fade*sin(beat)*walk;
    const breath=sin(2.27*t);
    const ease=x=>(x=max(0,Math.min(1,x)),x*x*(3-2*x));
    // Straighten the supporting leg at rest. Keep some bend in both knees
    // through the first step and release the extra height during takeoff.
    const settled=fade*(1-ease(walk/.76))*(jump?
      (jump.land<0&&!jump.ledge?(1-ease(jump.age/.088))*(1-(jump.follow?.load||0)):jump.recover)
      :1-ease(air/.31));
    // The unloaded hip falls as the opposite foot carries the body.
    // Let the trunk absorb the step instead of driving the neck and pelvis
    // with a single vertical channel. Keep the landing keys authoritative.
    const load=fade*walk*(1-(jump?.swing||0));
    // Only transfer the last part of the weight after the turn has settled.
    // A running reversal crosses zero speed with both feet still in motion.
    const restLoad=settled*(1-ease(Math.abs(turn)*2))*(1-ease(run*2));
    const rollHip=stance?stance.rollHip:.0076*settled+.0023*restLoad-(.005-.0009*run)*load*cos(beat-.96);
    const sway=stance?stance.sway:settled*(.033+.0035*sin(.942*t))+restLoad*(.014+.001*sin(.942*t))+fade*(steps?steps.sway:.025*stride)+.004*sin(t*1.58)+.285*bank-fade*(keys?jump.lead*keys.shift:0);
    let bob=stance?stance.bob:.0032*breath+(.0168-.0025*breath)*settled+fade*(steps?steps.heave:.042*abs(swing)-.049*walk)-land;
    if(jump)bob-=fade*.68*jump.load*steps.heave;
    const hipTurn=stance?stance.hipTurn:.091*settled+.015*restLoad+(.102-.012*run)*stride-fade*(jump?jump.lead*(keys?keys.hip:.086*jump.swing):0);
    const sprint=steps&&!soaring&&(pose?.grounded||jump)?ease((run-.025)/.18):0;
    // Allow both feet to influence the hip across the edges of a step.
    // This prevents a step down on the exact frame the heel strikes.
    const strideSupport=steps&&pose?.grounded&&!jump&&!soaring;
    const walkLoad=strideSupport?1-ease(run/.025):0;
    const heelHold=jump?.land<0&&!jump.ledge?1-ease(jump.age/.072):0;
    const push=heelHold*sprint;
    const soft=keys?ease(jump.age/.072)*(1-ease((jump.land-.183)/.153)):0;
    // The lower foot constrains the pelvis on a slope or a long step.
    if(steps&&(pose?.grounded||heelHold)){
      for(const f of steps.feet){
        if(!Number.isFinite(f.x))continue;
        // A walking jump can begin in double support. Keep the back
        // heel loaded until the crouch naturally takes over. At a run
        // the push phase uses the captured foot and unloads much sooner.
        if(heelHold&&sprint<1&&f.takeoff?.planted){
          const [x,y,z]=rolledAnkle(f.x,f.y+(f.soleLift||0),f.z,f.tilt,f.yaw);
          const u=x-f.s*.083-sway,v=z-f.s*.083*sin(hipTurn)-sit;
          const limit=y+Math.sqrt(max(.391,.898*.898-u*u-v*v))-.998-f.s*rollHip;
          bob+=Math.min(0,max(-.17,limit)-bob)*(1-sprint);
        }
        if(!sprint&&!strideSupport&&!f.support)continue;
        // A jump can interrupt either part of the stride. Retain its load
        // for the push only. A braking step also starts at its previous lift.
        const planted=push?f.takeoff?.planted:f.support;
        const a=f.progress||0;
        const brake=!planted&&f.duration>0?Math.sqrt((f.startHeight||0)/.76):0;
        const edge=planted?0:Math.min(max(a,brake),1-a);
        // A walking foot transfers weight over more of its swing. The
        // trailing toe takes a little longer to lift on a steep ascent.
        const uphill=strideSupport&&f.duration>0&&a<.5?ease((-(f.lag||0)-.065)/.05):0;
        const release=.20+.14*walkLoad+.08*uphill;
        if(edge>=release)continue;
        const lat=f.x-(f.s*.083+sway),back=f.z-f.s*.083*sin(hipTurn)-sit;
        const span=Math.sqrt(max(.391,.897*.897-lat*lat-back*back));
        const heel=abs(sin(f.tilt))*(f.tilt>0?.15:.05);
        let limit=f.y+(f.soleLift||0)+.124+heel+span-.998-f.s*rollHip;
        if(soft||sprint||strideSupport){
          const foot=push&&f.takeoff?f.takeoff:f;
          const [x,y,z]=rolledAnkle(foot.x,foot.y+(foot.soleLift||0),foot.z,foot.tilt,foot.yaw);
          const u=x-f.s*.083-sway,v=z-f.s*.083*sin(hipTurn)-sit;
          // Allow room for forward travel before heel strike. Carry the
          // dip into early stance so the hip does not bounce on contact.
          // Reserve a few centimetres at heel strike as the front foot
          // finishes braking. Ease out before the shin passes vertical.
          const cushion=planted&&v<0?(.027+.53*a)*(1-ease(a/.24))*sprint:0;
          const approach=!planted&&a>.5?sprint:0;
          const reach=max(0,abs(v)+cushion-(1.5-.35*approach)*edge*ease(edge/.052));
          const exact=y+Math.sqrt(max(.391,.893*.893-u*u-reach*reach))-.998-f.s*rollHip;
          limit+=(exact-limit)*max(soft,sprint);
          if(!planted){
            const unload=strideSupport&&f.startHeight===0&&a<.5?1:max(sprint,walkLoad);
            limit=bob+(limit-bob)*unload*(1-ease(edge/release));
          }else if(strideSupport){
            // Lower the hip over an obliquely rolled support ankle. Do
            // not move the planted boot or its world-space contact.
            const locked=y+Math.sqrt(max(.391,.898*.898-u*u-v*v))-.998-f.s*rollHip;
            limit=Math.min(limit,locked);
          }
          if(push)limit=bob+(limit-bob)*push;
        }
        bob=Math.min(bob,max(-.17,limit));
      }
    }
    mesh.sink.section?.('coat');
    const g=material(mesh,'fabric');
    const pelvis=g.local(sway,bob,sit,hipTurn);
    avatar.begin(g,pelvis);
    const knees=both.map((s,i)=>leg(g,s,sway,bob,stride,swing,walk,soaring,stance?.feet[i]||steps?.feet[i],run,jump?0:air,steps?.velocity||0,hipTurn,sit,max(soft,sprint),pose?.grounded?sprint:push,rollHip,pose?.grounded&&!soaring?0:deploy));
    if(pose?.camera)pose.camera.soles=knees.flatMap(leg=>leg.patch);
    // A portrait looks back over one shoulder. Fitting has its own
    // anchored feet and small counterturn, even during a portrait fade.
    const portrait=stance?0:pose?.acting?.portrait||0;
    const facing=-.607*portrait;
    const easeBack=settled*(1-portrait);
    const spine=balance?.spine||{
      x:-.025*settled+.007*load*cos(beat-1.21),
      y:.008+.0018*breath-.30*load*(bob+.034+.019*run)+.0035*load*sin(2*beat-.95-.97*run),
      drop:-.015*settled+(.0055+.0016*run)*load*cos(beat-1.28)
    };
    if(fitting&&!balance){
      const time=quietMotion?0:t;
      spine.x=(pocket?-.022:-.016)+.002*sin(1.07*time+.31);
      spine.drop=(pocket?-.011:-.009)+.0016*sin(1.72*time-.27);
    }
    // Closing just above the snow can engage the planted-foot solver
    // before the arm sweep finishes. Let the spine absorb that brief
    // reach correction without moving a boot or changing flight speed.
    if(deploy>0&&pose?.grounded&&!soaring&&!balance)
      spine.y+=.64*ease(deploy*7)*((steps?.heave||0)-land-bob);
    const twist=balance?balance.twist:-hipTurn-(pocket?.176:.134)*easeBack-(.093+.034*run)*cos(beat-.13+.33*run)*walk+.114*turn+facing+fade*(keys?jump.lead*keys.twist:0);
    const armPhase=beat-.082+.785*run;
    const foreSwing=cos(armPhase-.125-.045*run)*walk;
    const plan=(q,s,fit)=>{
      if(pocket&&s<0){
        if(fit){q.pocket={t,drop:spine.drop,fabric:pose?.motion?.woolSleeves};return null;}
        const arm=q.pocket.arm;
        woolSleeve(q,s,arm.shoulder,arm.elbow,arm.wrist,0,false,q.pocket.fabric,.22);
        return arm;
      }
      return balance?carry(q,s,spine.drop,t,pose?.motion?.woolSleeves,fit):
        sleeve(q,s,cos(armPhase)*walk,walk,t,soaring,aura,run,jump,bank,settled,spine.drop,foreSwing,deploy,pose?.motion?.woolSleeves,fit);
    };
    const q=pelvis.local(.435*bank+spine.x,spine.y,-lean,twist);
    q.settle=pocket||balance?0:settled;
    q.fitting=fitting;
    avatar.torso(pelvis,q);
    const scale=.77;
    const acting=pose?.acting;
    const glance=quietMotion||acting?0:(1-walk)*(1-air)*max(0,cos(t*1.118-3.89))**3;
    const h=q.local(balance?balance.headX:fitting?-.003:-sway*.265+.157*bank,-.017+.003*breath-.046*lean+1.59*(1-scale)-bob*.204,-.25*lean,
      balance?balance.headYaw+(acting?.headYaw??.059):.066*stride+(acting?.headYaw??.028*sin(t*1.35))-.34*bank+.129*turn+.088*easeBack-.206*glance-facing,scale);
    // q and h carry only yaw relative to world up. Aim with yaw and pitch,
    // then allow a single roll about that level frame. A facial expression,
    // a turn of the shoulders and a pose must not each add a resting tilt.
    const roll=balance?balance.headTilt:fitting?
      (quietMotion?0:-.012*Math.tanh((acting?.headRoll||0)/.012)+.004*sin(1.37*t+.46)):
      .036*glance-(acting?.headRoll||0)+.006*sin(1.37*t+.46)+.024*turn-.019*stride;
    if(!quietMotion||acting)incline(h,(acting?.headPitch||0)-.098*glance+.005*breath-.048*run+.014*walk*cos(beat*2-.6),roll);
    if(pose?.camera)pose.camera.crown=h.p(0,1.765,.006);
    avatar.finish(h);
    dress(q,pelvis,knees,lean,walk,t,bank,detail,land,beat,run,turn,twist,facing,jump,spine,pose?.motion?.woolBody,plan);
    const arms=both.map(s=>plan(q,s,false));
    avatar.complete();
    if(balance)winterBag(q);
    const wind=.821*deploy+fade*(steps?steps.wind:m*.47);
    const lag=walk*cos(beat-.87);
    mesh.sink.section?.('cape');
    cape(q,t,wind,lag,aura,soaring,detail,arms);
    mesh.sink.section?.('scarf');
    winterScarf(q,t,wind,lag,detail,turn,soaring,facing,pose?.motion,jump?.swing,arms[1],!!balance);
    mesh.sink.section?.('face');
    drawSnowFace(h,detail,acting);
    mesh.sink.section?.('hair');
    // Give the hair guides access to the posed coat and upper-arm frames.
    h.support={q,arms,pelvis,hero:mesh};
    hairdo(h,t,wind,.72*lag+.224*turn,detail,pose?.camera,pose?.motion);
  }

  // The two ashwood spars support two rows of overlapping white feathers.
  // Longer primaries are darker at the tips and bank with a slight delay.
  window.drawGlider=function drawGlider(g,t,deploy=1){
    // Gather the hair before the folded spars leave the two shoulder
    // mounts. On the way down they fold back before the hair is released.
    if(!(deploy>.173))return;
    const ease=t=>{const u=max(0,Math.min(1,t));return u*u*(3-2*u)};
    const open=ease((deploy-.173)/.34);
    const wing=g.mat('fabric'),frame=g.mat('wood');
    const spars=[[.12,0],[.32,.187],[.61,.374],[.907,.48],[1.27,.524],[1.65,.59],[2.1,.784]];
    const tips=[[.368,-.466],[.56,-.519],[.783,-.512],[1.024,-.417],
      [1.28,-.324],[1.558,-.209],[1.81,-.047],[2.028,.162],[2.18,.374],[2.27,.621],[2.293,.914]];
    for(const s of both){
      // Fan the primaries from behind the shoulders. The ends are still
      // sweeping out as the root reaches the flight attitude.
      const mount=(x,y,z,feather=false)=>{
        const d=deploy*(1-.32*(1-deploy)*x/2.3);
        const fold=1-d,sweep=1.18*fold;
        const span=(x-.12)*(.09+.91*d);
        const rise=d*(y+x*.113*sin(3.65*t-.32*x))-.56*fold*span;
        // The leading edge starts at the same hinge. Curve away from
        // the nape, then smoothly return to the original wing tips.
        const root=(feather?1:ease((x-.12)/.076))*(1-ease((x-.23)/.94));
        const width=span*cos(sweep)+(feather?.214:.115)*root;
        const depth=z-.079+.169*(x-.12)+span*sin(sweep)+.103*root;
        return [s*(.12+open*width),1.352+open*rise,.21828+open*depth];
      };
      const rail=(u,h,z)=>{
        const [x,y]=curve(spars,u*6);
        // Taper the lower web on the inside, leaving room for the ends
        // to swing under the spar during a turn.
        return mount(x,y+h*(1-.925*max(0,1-4*u)**2),z);
      };
      let top,bead,base;
      for(let i=0;i<=24;i++){
        const f=i/24,a=rail(f,0,.079),b=rail(f,-.094*(1-f)-.034,.102),c=rail(f,-.197*(1-f)-.036,.077);
        if(i){
          wing.quad(top,a,b,bead,milk);wing.quad(bead,b,c,base,'#a8aebe');
          frame.beam(top,a,open*(.023-.012*f),open*(i===24?.004:.022-.012*f),walnut,6,false);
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
              .04+.129*layer+.103*u+.045*bend+width*d-.04*r,true);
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
