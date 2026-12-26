// Three-dimensional guide curves in head space, in metres. Layers share a gust,
// with progressively more time lag and lift toward the tips. No screen-space
// offset: the same silhouette is used in profile, in a mirror and in Blender.
'use strict';
window.snowLocks=function snowLocks({t,m,stride,detail,brush,fringe,line,ink,inner,shadow,brown,chestnut,light,edge}){
  const {sin,cos,abs,PI,min,max}=Math;
  const auburn='#75504d',low='#49313b',cool='#493643',umber='#392737';
  const wind=(a,v=0)=>.57*sin(1.66*t-3.7*a+v)+.27*sin(2.71*t-5.82*a+v*1.73)
    +.16*sin(.82*t-1.31*a-.35*v);
  const air=.60+.29*sin(1.66*t)+.11*sin(2.71*t);
  const eddy=wind(.14)*.006+.0036*stride+.003*m;
  // A loose off-centre part. The underpainting covers only the roots. The
  // longer locks break into short, tapered points above the eye openings.
  fringe([[.021,1.902,.017,.018,.009],[.005,1.905,-.048,.047,.012],
    [-.039,1.874,-.106,.053,.013],[-.084,1.829,-.105,.04,.011],
    [-.113,1.761,-.088,.024,.008],[-.122,1.704,-.083,0,0]],brown,shadow,light,1);
  fringe([[.02,1.901,.006,.018,.009],[.063,1.896,-.058,.041,.014],
    [.099,1.853,-.086,.044,.011],[.117,1.802,-.078,.032,.009],
    [.123,1.73,-.072,.017,.006],[.124,1.659,-.051,0,0]],brown,shadow,light,6);
  // Width and depth are individually painted, not scaled copies. Narrow
  // triangular windows intentionally expose part of the brow on each side.
  const cuts=[
    [[.017,1.906,-.029,.014,.006],[-.016,1.887,-.088,.039,.011],[-.055,1.853,-.12,.039,.01],
      [-.088,1.797,-.124,.025,.008],[-.097,1.744,-.104,.013,.005],[-.112,1.688,-.089,0,0]],
    [[.02,1.902,-.041,.012,.005],[-.008,1.878,-.108,.032,.012],[-.043,1.841,-.146,.034,.01],
      [-.063,1.788,-.136,.022,.007],[-.082,1.745,-.122,.012,.0045],[-.107,1.719,-.098,0,0]],
    [[.014,1.897,-.057,.012,.004],[-.004,1.874,-.119,.031,.009],[-.025,1.828,-.154,.025,.008],
      [-.038,1.786,-.155,.014,.005],[-.048,1.758,-.141,.007,.003],[-.065,1.742,-.121,0,0]],
    [[.018,1.899,-.057,.015,.007],[.009,1.859,-.132,.024,.009],[-.006,1.82,-.159,.019,.007],
      [-.016,1.776,-.15,.011,.004],[-.015,1.761,-.144,.004,.0026],[-.021,1.74,-.136,0,0]],
    [[.024,1.895,-.063,.009,.004],[.021,1.853,-.139,.019,.008],[.017,1.816,-.159,.014,.0058],
      [.008,1.78,-.155,.008,.0038],[.007,1.758,-.15,.0035,.002],[.011,1.727,-.14,0,0]],
    [[.023,1.901,-.043,.009,.006],[.039,1.866,-.122,.022,.009],[.043,1.822,-.152,.021,.006],
      [.038,1.79,-.147,.013,.004],[.029,1.766,-.137,.004,.002],[.029,1.751,-.133,0,0]],
    [[.023,1.898,-.033,.013,.007],[.055,1.874,-.103,.026,.009],[.073,1.835,-.125,.029,.01],
      [.076,1.791,-.139,.015,.006],[.072,1.768,-.131,.009,.005],[.071,1.742,-.117,0,0]],
    [[.016,1.905,-.022,.009,.005],[.068,1.889,-.071,.03,.01],[.092,1.855,-.107,.032,.009],
      [.101,1.794,-.11,.019,.006],[.096,1.744,-.105,.011,.004],[.08,1.702,-.103,0,0]]
  ];
  const base=[brown,chestnut,brown,chestnut,brown,chestnut,brown,chestnut];
  for(let i=0;i<cuts.length;i++){
    const rows=cuts[i],phase=sin(i*5.4);
    for(let j=2;j<rows.length;j++){
      const k=(j-1)/4,amp=k*k*(.78+.26*phase);
      rows[j][0]+=amp*(.002+eddy+.004*sin(2.61*t+1.11*i-1.4*k));
      rows[j][1]+=amp*(.0015+.0021*air+.0018*sin(2.39*t-.7*i-2*k));
      rows[j][2]-=amp*(.002+.0036*air+.0018*wind(.23,i));
    }
    fringe(rows,base[i],i%3?shadow:low,i%3?light:edge,13+i);
    if(!detail)continue;
    const s=i%2?1:-1;
    // Split a few tapering ends into separate strokes. Their velocity and
    // length vary even when they leave the same lock.
    const close=rows.slice(1).map(([x,y,z,w],j)=>[
      x+s*w*(.7+.18*cos(j*2.72+i))+(j===4?s*(.005+.003*sin(t*1.9+i)):0),
      y-(j===4?.004:.002),z+(j===0?.006:-.004)-.007*sin(j*.82),[.00009,.00078,.00091,.00067,.00006][j]]);
    line(close,i%3===1?inner:low,5);
  }
  if(detail){
    const f=eddy*.8+.001;
    // Dry, curved strokes across the larger planes. Avoid a continuous
    // specular band around the crown.
    line([[.017,1.905,-.043,.00046],[-.019,1.886,-.123,.0009],[-.044,1.833,-.165,.00093],
      [-.04+f*.22,1.782,-.162,.00077],[-.048+f,1.748,-.144,.00005]],inner,6);
    line([[.018,1.884,-.1,.00042],[.013,1.839,-.171,.00081],[.002,1.783,-.167,.00084],
      [-.001+f,1.735,-.152,.00066],[.007+f,1.716,-.142,.00005]],ink,7);
    line([[.027,1.872,-.116,.00038],[.036,1.842,-.162,.00072],[.028,1.787,-.158,.00107],
      [.021+f,1.75,-.144,.00064],[.02+f,1.738,-.139,.00007]],inner,6);
    line([[.056,1.874,-.103,.00055],[.079,1.83,-.146,.00087],[.086,1.772,-.129,.00094],
      [.073+f,1.719,-.116,.00006]],inner,6);
    line([[-.047,1.866,-.109,.00042],[-.091,1.824,-.135,.00093],
      [-.103,1.768,-.115,.00118],[-.093+f,1.713,-.106,.00004]],inner,6);
    line([[-.024,1.834,-.164,.0001],[-.029,1.814,-.168,.00069],
      [-.031,1.79,-.162,.00011]],light,4);
    line([[.052,1.845,-.145,.00011],[.058,1.831,-.156,.00084],[.059,1.813,-.154,.00012]],edge,5);
    line([[-.089,1.88,-.064,.00061],[-.061,1.912,-.079,.00092],[-.012,1.923,-.067,.0008],
      [.027+.004*air,1.901,-.071,.00017]],inner,6);
    line([[.007,1.894,-.079,.00068],[.044,1.916,-.038,.00082],[.089,1.901,.014,.00088],
      [.133+eddy,1.851,.06,.00007]],shadow,6);
  }
  // The near-side locks skim the cheek, clear the edge of the collar and
  // continue in front of the cape. The opposite side is tucked behind the
  // ear, where the current can lift it off the shoulder.
  for(const s of [-1,1]){
    const a=.018*wind(.32,s*.41)+.012*stride+.014*m;
    const b=.046*wind(.69,s*.66)+.017*stride+.021*m;
    const c=.071*wind(.98,.47*s)+.021*stride+.032*m;
    const sweep=.021+.017*air;
    const end=1.241+.022*s;
    const lit=s>0?chestnut:brown;
    fringe([[.016,1.902,.016,.021,.008],[s*.077,1.888,.009,.047,.015],
      [s*.115,1.841,-.013,.046,.015],[s*.137,1.779,-.027,.04,.013],
      [s*.148,1.703,-.007,.035,.012],[s*.146+.12*a,1.63,.029,.034,.011],
      [s*.167+.42*a,1.559,.081,.019,.008],[s*.184+a,1.49,.144,0,0]],
      s>0?brown:shadow,low,light,8+s);
    fringe([[s*.069,1.872,-.067,.012,.006],[s*.108,1.824,-.069,.027,.011],
      [s*.126,1.755,-.076,.019,.009],[s*.124+.14*a,1.685,-.087,.015,.007],
      [s*.128+.32*a,1.62,-.117,.011,.004],[s*.118+.63*a,1.576,-.147,.005,.003],
      [s*.111+.62*a,1.551,-.161,0,0]],brown,shadow,light,10+s);
    const temple=[[s*.085,1.855,-.084,.017,.009],[s*.11,1.798,-.094,.026,.01],
      [s*.114,1.737,-.11,.019,.007],[s*.108,1.672,-.116,.012,.006],
      [s*.129+.35*a,1.61,-.139,.015,.007],[s*.147+.72*a,1.553,-.181,.016,.005],
      [s*.14+a,1.497,-.21,.012,.005],[s*.112+.64*a+.43*b,1.436,-.226,.008,.004],
      [s*.107+.71*b+.26*c,1.378-.008*s,-.245,.0048,.002],
      [s*.129+.68*c+sweep*.46,1.301-.016*s+.023*air,-.251,0,0]];
    fringe(temple,lit,shadow,edge,12+s);
    fringe([[s*.116,1.821,-.043,.014,.006],[s*.139,1.768,-.055,.027,.011],
      [s*.149,1.683,-.062,.02,.009],[s*.153+.35*a,1.607,-.1,.015,.006],
      [s*.186+a,1.537,-.14,.019,.008],[s*.183+.87*a+.33*b,1.458,-.18,.018,.007],
      [s*.168+.78*b+.006,1.403,-.205,.012,.006],[s*.161+.49*b+.5*c+sweep*.42,end+.065,-.228,.006,.003],
      [s*.18+c+sweep*.79,end+.014*air,-.238,0,0]],s<0?low:brown,inner,null,14+s);
    // A pair of thin locks stand off from the larger silhouette.
    if(detail){
      line([[s*.103,1.793,-.103,.00063],[s*.101,1.739,-.115,.001],
        [s*.099+.19*a,1.679,-.126,.00089],[s*.108+.29*a,1.625,-.138,.00079],
        [s*.139+.49*a,1.573,-.166,.00038],[s*.144+.71*a,1.535,-.189,.00004]],inner,6);
      line([[s*.113,1.692,-.099,.00016],[s*.129,1.647,-.141,.001],
        [s*.164+.6*a,1.58,-.182,.00108],[s*.171+a,1.514,-.207,.00096],
        [s*.156+.51*b,1.448,-.228,.00071],[s*.12+.84*b,1.417,-.237,.00004]],low,6);
      line(temple.slice(2).map(([x,y,z,w],i)=>[
        x+s*(.83*w+.011*sin(i*.94)),y-.007*i*i/8,z+(i===0?.017:-.009),.00082*(i===7||i===0?.08:1)]),inner,5);
      line([[s*.12,1.79,-.045,.00043],[s*.156+.24*a,1.72,-.083,.00101],
        [s*.153+.31*a,1.642,-.101,.0007],[s*.171+a,1.584,-.162,.00008]],inner,6);
      line([[s*.114,1.772,-.067,.00063],[s*.151+.27*a,1.677,-.113,.0009],
        [s*.209+.67*a,1.57,-.162,.00104],[s*.212+.66*b,1.479,-.19,.00088],
        [s*.172+.84*b,1.409,-.209,.00006]],shadow,7);
      line([[s*.086,1.866,-.047,.00049],[s*.148,1.803,-.067,.0009],
        [s*.16+.38*a,1.742,-.063,.00078],[s*.152+.49*a,1.693,-.061,.00006]],shadow,6);
      line([[s*.14,1.709,-.057,.00044],[s*.186+.73*a,1.576,-.126,.00085],
        [s*.187+.84*a,1.493,-.185,.00081],[s*.139+.96*b,1.377,-.218,.00006]],auburn,5);
    }
  }
  // A denser inner fall stays close to the neck. The outer layer has more
  // surface area in the wind. Speed carries it back rather than stretching it.
  const velocity=min(1,max(m,0)),up=.087*velocity+.037*velocity*velocity;
  const cross=1-.51*velocity;
  function flutter(u,k,seed,lift){
    const v=wind(k,.51*u+.16*seed);
    const second=sin(2.29*t-6.35*k+1.62*seed);
    const yaw=k*k*(3-2*k);
    const gust=cross*(.168+.113*v+.043*second+.028*u)*lift;
    const ripple=.019*sin(6.2*k-1.74*t+.86*seed)*k;
    return [yaw*(gust+.057*stride)+ripple,
      k*k*(up+gust*(.235+.23*lift)+.022*second)+.012*k*v,
      k*(.353*velocity+.037*v)+.018*k*k*second];
  }
  // The wind field describes the directions in which strands want to
  // move. Rebuild their centre lines with the original length of each segment.
  // One pass over adjacent tangents distributes the bend of a gust over a
  // few knots, so a tip cannot stretch or fold back on its neighbour.
  function settle(guide,root,lengths,weight){
    const n=guide.length-1,tangent=[];
    for(let i=root;i<=n;i++){
      const a=guide[i-1],b=guide[i];
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
      // A knot may momentarily reach its neighbour. A finite rest
      // length keeps the heading continuous through that crossing.
      const distance=Math.hypot(x,y,z),base=lengths[i-root-1]||distance;
      const d=1/Math.max(.00001,.31*distance+.69*base);
      tangent.push([x*d,y*d,z*d]);
    }
    let previous=tangent[0];
    for(let i=root+1;i<=n;i++){
      const j=i-root,v=j/(n-root);
      const a=tangent[j-1],b=tangent[j],c=tangent[Math.min(j+1,n-root)];
      const smooth=.119+.079*v,drag=.076+.202*v;
      const d=1-smooth*2;
      const x=d*b[0]+smooth*(a[0]+c[0])+drag*previous[0];
      const y=d*b[1]+smooth*(a[1]+c[1])+drag*previous[1]-weight*v*v;
      const z=d*b[2]+smooth*(a[2]+c[2])+drag*previous[2];
      // Near the end, large gusts can aim a segment back towards its
      // parent. Add a smooth restoring component along the last tangent.
      const dot=x*previous[0]+y*previous[1]+z*previous[2];
      const bend=.98*Math.hypot(x,y,z)-dot;
      const torque=.5*(Math.sqrt(bend*bend+.0025)+bend);
      const tx=x+torque*previous[0],ty=y+torque*previous[1],tz=z+torque*previous[2];
      const k=1/Math.max(.00001,Math.hypot(tx,ty,tz));
      const before=guide[i-1],p=guide[i],len=lengths[j-1];
      previous=[tx*k,ty*k,tz*k];
      for(let axis=0;axis<3;axis++)p[axis]=before[axis]+previous[axis]*len;
    }
  }
  function drape(guide,u,seed,lift){
    const lengths=[];
    for(let i=guide.length-1;i>4;i--){
      const a=guide[i-1],b=guide[i];
      lengths[i-5]=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*1.035;
      const f=flutter(u,(i-4)/(guide.length-5),seed,lift);
      for(let n=0;n<3;n++)b[n]+=f[n];
    }
    settle(guide,4,lengths,.273-.129*velocity);
  }
  // A fixed ring count is used in each layer, including near the scalp.
  // This makes the animated geometry suitable for morph targets.
  const lengths=[1.102,1.047,.958,.989,1.015,.987,1.053,1.112,1.09];
  for(let j=-4;j<=4;j++){
    const u=j/4,v=u*u,ang=u*1.491,end=lengths[j+4];
    const x=.135*sin(ang),z=.021+.154*cos(ang);
    const under=[[.02+.01*u,1.9,.021,.012,.006],[x*.57+.003,1.879-.019*v,z*.58,.051,.015],
      [x*.89,1.832-.015*v,z*.855,.049,.015],[x,1.769,z,.045,.013],
      [x,1.674,z+.004,.041,.013],[.154*u,1.582,.199-.098*v,.044,.014],
      [.184*u-.008,1.46-.009*v,.263-.081*v,.048,.017],
      [.193*u-.014,1.31+.036*v,.296-.068*v,.048,.016],
      [.191*u+.008,end+.149,.314-.048*v,.036,.014],
      [.172*u+.017*cos(j*3.3),end+.074,.335-.026*v,.02,.008],
      [.182*u-.027*sin(j*3.17+.4),end,.348-.021*v,0,0]];
    drape(under,u,.46*j,.65+.12*u);
    brush(under,1,j%2?shadow:low,inner,null,j+6,2);
  }
  const outerEnd=[1.095,.975,.947,.872,.93,.886,.931,1.007,1.124];
  const colors=[cool,brown,shadow,chestnut,brown,low,chestnut,brown,low];
  for(let j=-4;j<=4;j++){
    const u=j/4,v=u*u,angle=u*1.43,x=.147*sin(angle),z=.028+.166*cos(angle);
    const end=outerEnd[j+4],offset=.022*cos(2.42*j),s=j<0?-1:1;
    const outer=[[.018+.018*u,1.905-.006*v,-.023+.022*v,.011,.005],
      [.015+.051*u,1.906-.012*v,.041,.033,.011],
      [.014+x*.72,1.872-.024*v,.139-.086*v,.046,.014],
      [x+.004,1.789,z,.044,.012],[x*.969,1.695,z+.003,.045,.013],
      [.157*u-.005,1.574,.235-.106*v,.045,.016],
      [.184*u-.022,1.432-.016*u,.294-.083*v,.05,.014],
      [.205*u-.035+offset*.44,1.311-.016*u,.343-.06*v,.047,.014],
      [.227*u-.039+offset,1.158+(end-.914)*.6,.373-.041*v,.039,.012],
      [.238*u-.035+offset,end+.127,.391-.026*v,.022,.009],
      [.234*u-.008+offset,end+.058,.4-.021*v,.01,.004],
      [.249*u+.019+offset,end,.392-.022*v,0,0]];
    drape(outer,u,j,.95+.38*v+.13*sin(j*1.28));
    brush(outer,1,colors[j+4],j%2?low:inner,light,j+12,detail?3:2);
    if(detail){
      // A fine highlight rides the ridge. Its tip separates in silhouette.
      const dart=outer.slice(3).map(([x,y,z,w,d],i)=>{
        const k=i/8;
        return [x+s*(.32*w+.03*k*k*sin(3.21*k+1.87*j-.97*t)),y-k*k*.024,
          z+d+.004*k,.00106*(.05+sin(k*PI)**.64)];
      });
      line(dart,j%2?inner:umber,3);
      if(abs(j)===4||j===1||j===-2){
        const wing=outer.slice(2).map(([x,y,z,w,d],i)=>{
          const k=i/9,reach=Math.min(1,k*3.15);
          return [x+s*((1.11*reach-.34)*w+.038*sin(PI*k)*reach+k*.018*wind(k,j)),y+.018*k,
            z+.62*d*reach+.023*k,.00096*(.09+.91*sin(k*PI)**.55)];
        });
        line(wing,shadow,4);
      }
    }
  }
  // Wisps peel away at the temples in two distinct arcs. The crosswind
  // enters from the same side as the scarf. Some of the ends turn back.
  for(const s of [-1,1]){
    for(let j=0;j<(detail?4:2);j++){
      const k=j/3,seed=j*2.18+s*.54;
      const u=wind(.4,seed*.14),v=wind(.74,seed*.17),w=wind(1,seed*.14);
      const near=s>0;
      const lift=near?.068+.031*k:.027+.016*k;
      const sweep=near?1:.37;
      const plane=.033*j;
      const dx=f=>cross*sweep*f;
      const locks=[[.105*s,1.843,.059+.49*plane,.012,.006],
        [.143*s,1.76-.032*k,.055+.69*plane,.022-.007*k,.008],
        [s*(.163+.019*k)+dx(.008+.012*u),1.662-.018*k,.066+plane,.016-.006*k,.007],
        [s*(.184+.012*k)+dx(.036+.029*u),1.59-.065*k+lift*.39*u,.116+.73*plane+.063*m,.015-.006*k,.006],
        [s*(.205+.032*k)+dx(.083+.047*v),1.518-.131*k+lift*.6*(.35*u+.65*v)+.046*m,.185+.64*plane+.136*m,.012-.004*k,.005],
        [s*(.214+.058*k)+dx(.139+.074*v),1.46-.184*k+lift*.83*v+.075*m,.209+.66*plane+.205*m,.009-.004*k,.004],
        [s*(.218+.051*k)+dx(.192+.089*(.41*v+.59*w)),1.41-.235*k+lift*(.39*v+.61*w)+.121*m,.249+.52*plane+.261*m,.004-.002*k,.003],
        [s*(.229+.052*k)+dx(.243+.099*w+.024*stride),1.368-.293*k+lift*w+.153*m,.281+.52*plane+.302*m,0,0]];
      // A loose curl across the scarf. Avoid near-coincident guide points
      // even when the current is opposing a sharp turn.
      for(let i=3;i<locks.length;i++){
        const q=(i-2)/5;
        if(s<0)locks[i][0]-=.039*sin(PI*q);
        locks[i][1]+=(s>0?.052:.031)*q*sin(4.9*q+seed-.96*t);
      }
      if(j>=2){
        for(let i=2;i<locks.length;i++){
          locks[i][0]+=.019*sin(.83*i+seed)*((i-2)/6);
          locks[i][1]+=.024*cos(.83*i+seed);
          locks[i][3]*=.48;locks[i][4]*=.46;
        }
      }
      // The exposed locks catch more air than the heavier underlayer.
      // Deflect upward along the current, especially at the outside tips.
      const catchWind=(s>0?1:.39)*(.5+.28*sin(1.66*t-.54*j-.92)+.22*sin(2.33*t+1.19*j-.81));
      for(let i=3;i<locks.length;i++){
        const a=(i-2)/5,reach=a*a*(3.-2.*a);
        locks[i][0]+=reach*cross*(.11*catchWind+.027*sin(seed-.91*t));
        locks[i][1]+=cross*(.18*catchWind*reach-.028*a*cos(.96*t-2.45*a+seed));
      }
      const length=near?.517+.214*k:.416+.262*k;
      settle(locks,2,[.19,.223,.221,.197,.169].map(w=>w*length),.102);
      brush(locks,1,j%2?brown:shadow,inner,j===0?light:null,24+j+s,4);
      if(detail){
        const fly=locks.map(([x,y,z,r],i)=>{
          const k=i/7,reach=min(1,k*3.3);
          return [x+s*((1.15*reach-.51)*r+.016*reach*sin(k*PI))+.019*k*wind(k,j),
            y+.018*reach*sin(6*k+seed),z-.009,.00088*(.04+.96*sin(k*PI)**.56)];
        });
        line(fly,j%2?shadow:inner,6);
      }
    }
  }
};
