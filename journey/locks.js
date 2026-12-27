// Three-dimensional guide curves in head space, in metres. Layers share a gust,
// with progressively more time lag and lift toward the tips. No screen-space
// offset: the same silhouette is used in profile, in a mirror and in Blender.
'use strict';
window.snowLocks=function snowLocks({t,m,stride,detail,brush,fringe,line,ink,inner,shadow,brown,chestnut,light,edge}){
  const {sin,cos,abs,PI,min,max}=Math;
  const auburn='#79545a',low='#463343',cool='#433345',umber='#342636';
  const wind=(a,v=0)=>.57*sin(1.66*t-3.7*a+v)+.27*sin(2.71*t-5.82*a+v*1.73)
    +.16*sin(.82*t-1.31*a-.35*v);
  const air=.60+.29*sin(1.66*t)+.11*sin(2.71*t);
  // Controls below are in millimetres, measured from the chin looking at
  // the model head-on. Depth is positive towards the nose. The hairline
  // sweeps across the forehead, then folds over the ear under the clasp.
  const gust=3.7+6.8*wind(.12)+2.1*stride+2.6*m;
  const deep='#3d2d3d',mahogany='#50394a',umberLight='#674450';
  const layers=[
    // The two large root shapes sit below all the transparent gaps.
    [[16,294,47,9,6],[-15,289,96,39,12],[-52,259,118,49,13],[-76,211,104,41,10],[-94,175,84,24,8],[-113,133,64,0,0]],
    [[12,295,52,10,6],[47,282,96,43,12],[78,247,95,48,10],[93,206,86,35,12],[111,173,47,21,6],[124,153,19,0,0]],
    // Long side part, shorter centre locks and their narrow split tips.
    [[19,291,83,10,5],[-19,273,128,38,11],[-53,240,136,43,11],[-81,192,117,24,7],[-104,152,100,10,4],[-123,129,77,0,0]],
    [[23,284,102,7,5],[-14,252,146,27,8],[-47,211,144,23,7],[-60,179,136,11,4],[-78,150,123,4,2],[-86,134,115,0,0]],
    [[19,272,106,8,4],[-6,246,149,17,7],[-35,214,155,15,5],[-46,184,142,8,3],[-45,159,133,3.8,2],[-39,146,126,0,0]],
    [[17,271,113,5,4],[6,247,148,11,4.5],[-6,208,155,10,4],[-22,180,147,5.7,2.4],[-24,153,137,2.1,1],[-14,133,125,0,0]],
    [[16,279,90,7,5],[18,257,140,10,5],[19,215,153,8.1,4.7],[14,175,151,4.6,2.8],[4,147,140,1.94,1.16],[-8,134,131,0,0]],
    [[16,277,106,4,2],[26,246,143,4.2,2.4],[31,211,146,3.1,1.6],[30,183,141,2.2,1.2],[24,158,131,.76,.39],[16,145,124,0,0]],
    [[17,282,106,6,3],[38,252,141,16,5.2],[48,220,138,10,4.5],[49,196,132,6.7,2.8],[46,171,123,2.5,1.45],[38,154,119,0,0]],
    [[17,291,94,7,3],[49,267,129,26,7],[64,232,126,20,6],[77,204,113,10,4],[89,178,96,4,1.5],[96,160,84,0,0]],
    // A continuous sweep towards the ear makes the profile readable.
    [[14,301,68,6,5],[55,286,97,34,10],[85,250,100,31,10],[100,213,87,24,8],[116,184,60,16,5],[129,158,12,0,0]],
    [[23,263,126,6,3.5],[54,234,130,15,5],[76,215,118,14,5],[98,195,101,11,4.6],[116,181,77,8,3],[131,172,32,0,0]],
    [[46,239,132,4,2],[69,211,124,8,3],[87,184,107,7,3],[103,163,82,5.8,3],[114,159,61,4,2],[125,162,38,0,0]],
    [[58,236,125,4,2],[83,204,111,5,2.6],[94,180,100,4,2],[99,160,92,2.4,1.2],[98,140,88,.78,.51],[92,118,92,0,0]]
  ];
  const tones=[deep,deep,brown,chestnut,mahogany,brown,chestnut,brown,chestnut,brown,brown,mahogany,chestnut,brown];
  const strand=(r,k=1)=>[-r[0]*.001,1.588+r[1]*.001,-r[2]*.001,r[3]*k*.001,(r[4]??r[3])*k*.001];
  for(let i=0;i<layers.length;i++){
    const roots=layers[i],amp=i<2||i>9?.13:i===2?.67:i===6?.84:.75;
    for(let j=2;j<roots.length;j++){
      const f=(j-1)/4,a=f*f*amp;
      roots[j][0]-=a*(gust+3.1*wind(f*.52,.38*i)+1.79*sin(2.43*t-i));
      roots[j][1]+=a*(4*air+1.96*wind(f,.23*i)+2.1*m);
      roots[j][2]+=a*(1.6+3.3*air+1.46*sin(1.74*t+.89*i-f));
    }
    fringe(roots.map(r=>strand(r)),tones[i],i%3?low:deep,i===2||i===10?edge:i%3?light:null,i+11);
    if(!detail||i<2||i===10||i===11)continue;
    // A fine broken secondary stroke peels off the tip of individual locks.
    const sign=i<6?-1:i===7?-1:1;
    line(roots.slice(1).map(([x,y,z,w],j)=>{
      const split=j===4?sign*(4.7+1.9*wind(.2,.5*i)):0;
      return strand([x+sign*w*(.78+.27*sin(j*1.48+i))+split,
        y+(j===4?4.7*cos(.7*i):0),z+1.3+(j===2?4:0),[.085,.59,.51,.41,.038][j]]);
    }),i===4?low:inner,6);
  }
  const sketch=(col,pts,n=6)=>{if(detail)line(pts.map(r=>strand(r)),col,n)};
  // Soft flyaways over the part and loose contours, in front of the fringe.
  // Broad curves roll from the part over the loose side. Keeping the
  // start of each strand under the preceding fold avoids little flat caps.
  const sweepLeft=(pts,main,under,j)=>fringe(pts.map(r=>strand(r)),main,under,null,80+j);
  sweepLeft([[23,272,92,3,2],[7,289,107,17,7],[-33,270,138,27,8],[-70,225,133,26,6],
    [-105-gust*.3,179,108,22,6],[-124-gust*.8,138,85,16,4.6],[-134-gust,85,64,7,2],
    [-170-gust*2,44+8*air,29,0,0]],brown,deep,0);
  sweepLeft([[16,285,87,2,1.4],[-8,302,79,20,6],[-60,278,107,32,10],[-99,227,100,31,9],
    [-131-gust*.47,189,80,20,7],[-162-gust*1.21,161,58,10,4],
    [-191-gust*1.89,142+6*air,37,4.4,1.3],[-225-gust*2.5,119+17*air,4,0,0]],chestnut,low,1);
  sweepLeft([[19,292,86,3,2],[45,295,98,17,5],[77,270,111,20,7],[99,235,105,19,4.5],
    [105,199,97,8,3],[117,183,78,0,0]],brown,shadow,2);
  // A softly raised root and a hair-thin division above it keep the
  // part visible between the sweeping bangs at a three-quarter angle.
  sweepLeft([[18,286,96,3,2],[2,302,89,10,4],[-32,298,100,16,5],[-71,268,113,14,5],
    [-101,229,108,8,3],[-124-gust*.5,201,92,0,0]],brown,deep,3);
  sweepLeft([[15,297,69,1.6,1],[25,310,65,4,2],[26,320,58,4.1,2],[13,325,63,2.8,1.1],
    [-11,320,72,1.4,.65],[-37,307,74,0,0]],chestnut,low,4);
  sketch('#a16a5e',[[52,293,108,.1],[74,276,117,1.8],[96,247,111,.93],[111,225,90,.13]]);
  sketch(inner,[[-123,177,76,.054],[-95,245,121,.53],[-41,295,115,.5],[5,308,91,.46],[15,295,84,.11]]);
  sketch(inner,[[13,282,112,.13],[-9,282,138,.61],[-53,243,151,.73],[-96,192,126,.47],
    [-124-gust,136,98,.21],[-130-gust*1.4,102,75,.04]]);
  sketch(ink,[[6,298,101,.07],[-53,274,132,.59],[-101,219,116,.64],[-138-gust,183,88,.43],
    [-179-gust*1.7,156+5*air,65,.46],[-209-gust*2.55,123+11*air,25,.29],[-221-gust*3,85+16*air,2,.04]]);
  sketch('#c18468',[[-60,281,116,.07],[-98,231,115,1.15],[-130-gust*.62,198,95,.93],
    [-167-gust,164+4*air,69,.52],[-191-gust*2,150+10*air,46,.06]]);
  sketch(ink,[[13,292,106,.1],[42,296,115,.56],[76,270,120,.7],[101,233,108,.22]]);
  sketch('#bc7a61',[[20,312,61,.04],[54,306,76,1.25],[87,280,90,1.04],[106,252,90,.14]]);
  sketch(ink,[[-29,303,83,.05],[-2,321,42,.48],[22,324,47,.72],[32,312,56,.74],[20,288,98,.21]]);
  sketch(inner,[[-15,312,68,.16],[12,326,55,.38],[21,312,75,.57],[19,288,105,.18]]);
  sketch(brown,[[-107,231,80,.06],[-70,282,84,.34],[-24,311,62,.43],[13,314,43,.58],[27,298,74,.11]]);
  sketch(ink,[[18,294,83,.11],[34,311,76,.48],[66,297,75,.45],[101,263,76,.05]]);
  sketch(inner,[[11,290,111,.13],[-12,251,150,.61],[-32,201,160,.53],[-44-gust*.44,161,146,.34],[-38-gust*.78,138,133,.03]]);
  sketch(inner,[[17,263,135,.06],[11,226,156,.46],[2,190,157,.43],[-12-gust*.63,157,147,.36],[-24-gust,139,127,.04]]);
  sketch(low,[[10,263,135,.14],[6,226,156,.56],[5,184,157,.49],[-5-gust*.49,152,148,.37],
    [-22-gust*.78,132+1.8*air,139,.053]]);
  sketch(deep,[[19,249,147,.1],[23,217,157,.53],[23,176,152,.46],[18-gust*.34,153,146,.32],
    [5-gust*.75,134+2*air,136,.042]]);
  sketch(inner,[[-42,239,153,.06],[-50,193,148,.61],[-49-gust*.33,162,142,.54],
    [-36-gust*.7,141,139,.41],[-25-gust*.9,137+2*air,135,.051]]);
  sketch(inner,[[40,249,143,.14],[55,222,139,.38],[62,184,130,.48],[58-gust*.35,159,120,.1]]);
  sketch(inner,[[46,248,139,.07],[62,225,128,.46],[79,194,117,.48],[83,156,101,.38],[80-gust*.21,140,98,.04]]);
  sketch(deep,[[33,258,144,.05],[76,225,126,.72],[103,200,104,.64],[122,190,69,.23]]);
  sketch(umberLight,[[-33,251,154,.1],[-60,220,145,.64],[-76,188,128,.13]]);
  sketch(inner,[[-51,232,142,.1],[-76,190,134,.54],[-90-gust*.46,144,115,.46],
    [-86-gust*.89,116,104,.32],[-74-gust,104,103,.06]]);
  // The viewer's left side is loose. The other side leaves the entire
  // ear and eyelid in silhouette, with just two light tendrils on the cheek.
  for(const s of [-1,1]){
    const free=s<0?1:.33;
    const breeze=(.33+.67*air)*free;
    const a=gust*free,b=(21+16*wind(.41,s*.14)+9*stride+7*m)*free;
    const f=(47*wind(.78,.14*s)+26*stride+21*m)*free;
    const c=31*breeze+f;
    function drapeSide(points,tone,hi,id){
      fringe(points.map(([x,y,z,w,d])=>strand([x*s,y,z,w,d])),tone,low,hi,id);
    }
    // Roots and nape sit behind the ear. Only the free side touches the face.
    drapeSide([[20,310,5,12,6],[86,282,17,49,12],[120,229,20,43,11],[136,169,9,32,10],
      [141,113,-28,29,9],[143-s*.32*b,56,-60,31,10],[150-s*b,5,-95,22,6],[149-s*c,-62,-150,0,0]],brown,light,2+s);
    drapeSide([[52,279,68,5,3],[99,249,67,32,10],[127,214,55,29,9],[142,156,18,15,5],
      [145-s*a,113,-13,12,4],[151-s*.41*b,68,-59,7,2.4],[155-s*b,35,-102,0,0]],chestnut,null,31+s);
    if(s<0){
      drapeSide([[2,299,55,12,6],[72,269,91,43,11],[107,226,84,39,12],[122,176,74,30,9],
        [124+.5*a,124,64,24,8],[133+b*.63,64,60,21,7],[157+b*1.26,25,29,17,6],
        [168+c*.91,2+m*28,-17-43*m,9,3],[167+c,-37+f*.49+48*m,-68-99*m,0,0]],mahogany,edge,35);
      drapeSide([[46,263,114,7,4],[92,215,103,26,8],[107,175,99,18,6],[112+a*.48,135,72,16,5],
        [114+.47*b,87,67,9,3],[118+.84*b,62,80,4,2],[137+c*.4,34+3*air,77,0,0]],brown,null,36);
      drapeSide([[87,202,95,5,2.5],[101,159,86,9,3],[98+.29*a,132,79,6.4,2.7],[101+.27*a,100,88,4.5,2],
        [118+b*.29,70,106,4,1.64],[127+c*.32,48+7*air,128,2.3,1],[113+c*.39,21+12*air,144,0,0]],chestnut,null,40);
      // A single lock arcs over the scarf. Nothing swings through the eye.
      drapeSide([[122,170,48,3,1],[133+a*.55,89,45,11,4],[149+b,39,75,9,3],
        [171+c*.75,-11+12*air,123-35*m,6,2.5],[168+f*.56,-69+15*air,160-29*m,3,1.2],
        [123+c*.49,-100+13*air,185-20*m,0,0]],brown,light,42);
      sketch(ink,[[-84,193,112,.05],[-94,150,105,.53],[-88-a*.21,124,105,.53],
        [-76-b*.28,100,115,.46],[-54-.19*b,94+3*air,127,.05]]);
      sketch(inner,[[-105,168,90,.06],[-99-a*.18,125,107,.7],[-90-b*.21,91,121,.7],
        [-69-c*.2,65,139,.57],[-63-c*.28,43,145,.43],[-73-c*.33,30+5*air,151,.04]]);
      sketch(low,[[-101,145,106,.08],[-87-a*.25,117,114,.62],[-71-b*.24,107,121,.36],
        [-58-b*.26,111+air,135,.05]]);
      sketch(inner,[[-106,145,91,.07],[-102-a*.49,102,96,.59],[-120-.38*b,66,120,.62],
        [-135-c*.4,33+6*air,141,.41],[-122-c*.54,8+8*air,152,.08]]);
      sketch(deep,[[-102,202,90,.05],[-142-.4*b,134,74,.52],[-153-b,75,39,.54],
        [-142-c*.97,28,-24,.37],[-172-c,-8+f*.54,-69,.03]]);
    }else{
      drapeSide([[65,231,120,2,1],[93,187,98,7.5,3],[104,154,76,6,2.6],
        [105-a*.49,132,62,3.4,1.4],[99-b*.35,101,78,1.67,.84],[86-b*.44,88+3*air,86,0,0]],brown,null,43);
      drapeSide([[93,198,94,1,1],[108,167,74,5,1.5],[109,133,52,3.3,1.6],
        [116+a*.24,93,48,2.1,.91],[134+b*.47,60,49,1.2,.67],[124+f*.52,33+3*air,63,0,0]],mahogany,null,44);
      sketch(inner,[[111,159,71,.06],[109,128,75,.66],[101-b*.39,94,92,.69],
        [86-c*.28,65+5*air,109,.51],[87-c*.29,46+4*air,107,.06]]);
      sketch(deep,[[99,168,98,.05],[112,131,76,.57],[107-b*.35,105,83,.54],
        [94-c*.3,84+3*air,104,.42],[91-c*.33,63+6*air,107,.04]]);
      sketch(low,[[128,190,48,.1],[151+a*.23,159,34,.72],[155+b*.29,123,27,.59],
        [139+c*.27,91,31,.64],[128+c*.29,62,39,.51],[134+c*.22,46+4*air,48,.21]]);
      sketch(low,[[121,215,74,.03],[145+b*.21,165,47,.64],[132+a*.31,122,15,.49],
        [128+b*.53,82,18,.31],[149+f*.47,58+2*air,12,.09]]);
      sketch(brown,[[125,128,-6,.08],[124-b*.42,82,29,.48],[141+c*.42,52,21,.73],
        [147+f*.7,22+air*11,-9,.38],[135+f*.64,-3+8*air,-33,.07]]);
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
    const gust=cross*(.265+.113*v+.043*second+.028*u)*lift;
    const drift=cross*(1-(1-k)**3)*(.148-.087*u+.025*v);
    const ripple=.019*sin(6.2*k-1.74*t+.86*seed)*k;
    return [yaw*(gust+.057*stride)+ripple+drift,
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
  // Shorter locks peel off the mass in the crosswind. Each inter-knot
  // distance is built from its rest length, including the upturned ends.
  // The free fall returns behind the shoulders when running.
  const loose=[
    // temple height, length, breadth, wave phase, side curl, depth
    [1.812,.442,.012,1.6,.143,-.075],
    [1.762,.544,.027,.43,.093,-.035],
    [1.764,.655,.037,2.52,-.087,-.008],
    [1.752,.608,.014,3.83,.11,-.057],
    [1.733,.56,.035,4.39,-.201,.005],
    [1.754,.629,.044,5.44,-.383,.032],
    [1.713,.621,.026,6.11,-.22,.021],
    [1.689,.564,.015,.39,.12,-.016]
  ];
  for(let j=0;j<loose.length;j++){
    if(!detail&&(j===0||j===3||j===7))continue;
    const [y,len,width,phase,curl,depth]=loose[j];
    const x=j===0?.073:j===1?.107:.127;
    const r=[[x-.047,y+.053,depth-.009,width*.48,width*.15],
      [x,y,depth,width*.87,width*.26]];
    let prev=r[1];
    const knots=14;
    for(let i=1;i<=knots;i++){
      const q=i/knots,u=(i-.5)/knots,lag=.27*phase-3.9*u;
      const wave=wind(u*.94,.096*phase);
      const breathe=.12*sin(1.09*t+phase*.3-1.6*u)+.096*wave;
      const roll=sin(6.4*u+phase-.76*t)*.265+cos(11.2*u+phase-.95*t)*(.113+.436*u);
      const drift=.61+.14*velocity-.27*wave+.074*cos(t*.9-.34*j)+.086*stride;
      const lift=1.22+curl-.33*u-.63*max(0,1-u*3.22);
      // Some ends loop under the neighbouring tress while others turn
      // upwards. Retain each segment's length through the whole curl.
      const end=max(0,(u-.68)/.32),curlBack=end*end*(2-end)*(1-velocity*.75);
      const tip=[-1.47,-1.42,-.61,-1.93,.89,-.86,.72,-1.23][j]*curlBack;
      const ripple=sin(15*u-.83*t+phase)*(.22+.1*(j%2))*u*(1-.78*velocity);
      const theta=clampAngle(lift+breathe+roll+.109*cos(1.88*t+lag)+.06*velocity+tip+ripple,-.96,2.34);
      const side=1.47-.061*u+.119*wave-velocity*(1.42-.19*u)-.129*drift;
      const dx=sin(theta)*sin(side),dy=-cos(theta),dz=sin(theta)*cos(side);
      const amount=len/knots;
      const w=width*(1+.31*sin(q*PI*2+phase))*(1-.16*q)*(1-q**3.4);
      const row=[prev[0]+amount*dx,prev[1]+amount*dy,
        prev[2]+amount*dz,w,w*(.22+.09*sin(q*6.4+.3*j))];
      r.push(row);prev=row;
    }
    // A little of the sky colour lifts the underside between the waves.
    fringe(r,[brown,chestnut,mahogany,cool,shadow,cool,low,mahogany][j],j%3===1?deep:inner,null,64+j);
    if(detail){
      const filament=r.map(([x,y,z,w],i)=>{
        const u=i/(r.length-1),d=u*sin(5.1*u+phase-.82*t);
        const spread=(.78+.28*sin(3.34*u+phase))*w+.007*u+.024*d;
        return [x+.78*spread+.016*u*u,y+spread+.017*u*u,z-w*.26-.004,
          (.00048+.00017*(j%2))*(.07+sin(PI*u)**.55)];
      });
      line(filament,j%2?inner:low,4);
      if(j===0||j===3||j===6||j===7){
        // Fine strands separate at the crest and converge back towards
        // the next low point. They share the same wind and roots.
        const arc=r.slice(1).map(([x,y,z,w],i)=>{
          const u=i/knots,p=sin(PI*u),k=(1-.75*velocity);
          const lift=p*(.023+.04*sin(phase+6.37*u-.9*t))*k;
          const reach=.064*u**3+.041*p*sin(7.98*u+phase*.53-.87*t);
          return [x+reach*k+.53*w,y+.7*w+lift-.026*u**4,z-.41*w-.007*p,
            .000045+.00057*p**.52];
        });
        line(arc,j===0?'#a56c5c':deep,5);
      }
    }
  }
  function clampAngle(v,a,b){return max(a,min(b,v));}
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
      const sweep=near?1:.94;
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
        if(s<0)locks[i][0]+=.036*sin(PI*q)+.027*cos(2.14*k+t-.74*q)*q;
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
