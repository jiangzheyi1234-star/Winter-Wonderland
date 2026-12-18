// Two heralds on the sky stair. The host supplies the footing of each
// companion along the curve, including the height of individual treads.
(() => {
  'use strict';
  const {sin,cos,PI,min,max,abs,hypot}=Math,tau=PI*2,sides=[-1,1];
  const still=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const brass='#e88a22',gold='#ffcf66',pearl='#fffbef',snow='#f4fdff',ice='#a1d8fa';
  const navy='#203373',lagoon='#1396c6',shine='!fffac6',blue='!77fff5';
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  function star(g,x,y,z,r,bright,dim,n=4){
    const top=[x,y,z-.27*r],back=[x,y,z+.27*r];
    let a=[x,y+r,z];
    for(let i=1;i<=n*2;i++){
      const u=i*PI/n,h=r*(i%2?.38:1);
      const b=[x+h*sin(u),y+h*cos(u),z],col=i%2?bright:dim;
      g.tri(a,b,top,col);g.tri(a,b,back,col);a=b;
    }
  }
  // Cross-sections through the animal's chest, neck, legs and muzzle.
  function loft(g,rings,n=10,along=false){
    let first,last;
    for(const [x,y,z,w,d,ink] of rings){
      const next=[];
      for(let i=0;i<n;i++){
        const a=tau*i/n,k=d*sin(a);
        next.push([x+w*cos(a),y+(along?k:0),z+(along?0:k)]);
      }
      if(last)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        g.quad(last[i],last[j],next[j],next[i],ink);
      }
      first??=next;
      last=next;
    }
    for(let i=1;i<n-1;i++){
      g.tri(first[0],first[i+1],first[i],rings[1][5]);
      g.tri(last[0],last[i],last[i+1],rings[rings.length-1][5]);
    }
  }
  // A leaf has a folded silver keel, with a warm lining visible from below.
  function plume(g,a,b,w,light,dark){
    const dx=b[0]-a[0],dy=b[1]-a[1],k=w/(hypot(dx,dy)||1);
    const x=a[0]+dx*.49,y=a[1]+dy*.49,z=(a[2]+b[2])*.5;
    for(const side of sides){
      const P=[x-dy*k*side,y+dx*k*side,z];
      const F=[x,y,z-.58*w],B=[x,y,z+.58*w];
      g.tri(a,P,F,dark);g.tri(P,b,F,light);
      g.tri(a,P,B,light);g.tri(P,b,B,dark);
    }
  }
  function eye(h,x,y,z,yaw,size,t){
    const m=h.local(x,y,z,yaw,size);
    const blink=1-.92*smooth((cos(t*1.64+1.35)-.974)*40);
    // Separate the iris and the bright crescent without overlapping balls.
    // The eye is a shallow convex cap and its highlights follow the lid.
    const iris=(u,v,d)=>[u*.067,v*.091*blink,d];
    let old;
    for(const [r,y,z,c] of [[1,0,.005],[.84,-.04,-.007,'!211c47'],
        [.67,.015,-.013,'!2561a9'],[.52,.096,-.017,'!254176'],[.0001,.096,-.022,'!152040']]){
      const row=[];
      for(let i=0;i<14;i++)row.push(iris(r*cos(tau*i/14),y+r*sin(tau*i/14),z));
      if(old)for(let i=0;i<14;i++){
        const j=(i+1)%14;
        m.quad(old[i],old[j],row[j],row[i],i>=8&&i<13&&r===.67?'!2caae4':c);
      }
      old=row;
    }
    if(blink<.48)return;
    m.ell(-.017,.035*blink,-.02,.019,.022*blink,.009,'!ffffff',7,3);
    m.ell(.021,-.046*blink,-.017,.01,.009*blink,.006,'!88ffff',5,3);
  }
  function chime(g,x,y,z,r){
    const m=g.local(x,y,z,0,r).mat('gold');
    m.tube(0,-.45,0,.86,.33,1.03,gold,7);
    m.tube(0,-.64,0,1,.86,.2,brass,7,0,false);
    m.tube(0,-.74,0,1.05,1,.1,shine,7);
    m.ell(0,-.92,0,.33,.36,.33,brass,5,3);
  }
  function sprite(g,t,walk,step){
    // A hovering pear-shaped snowdrop with a pointed hood, mittens
    // and a coronet of five enamel leaves.
    const up=.108*sin(t*2.63)+walk*.042*cos(step);
    const b=g.local(.045*sin(t*2.1),1.045+up,0,PI-.64+.46*sin(.97*t));
    const coat=b.mat('fabric'),fur=b.mat('fur'),jewel=b.mat('gold');
    loft(fur,[[0,-.37,0,.003,.004],[0,-.31,.01,.156,.133,ice],
      [0,-.23,0,.218,.203,'#c6eaff'],[0,-.105,0,.214,.2,snow],
      [0,.047,0,.148,.16,pearl]],13);
    for(const s of sides){
      const z=.087*s*sin(t*3.04+walk*step);
      fur.ell(s*.127,-.304,z,.091,.084,.112,pearl,8,4);
      const a=.69*sin(3.65*t+s*.99)+.48;
      const y=-.135+.165*a+(s>0?.14:0),x=s*(.361-.045*a);
      fur.beam([s*.138,-.061,0],[x,y,-.054],.075,.058,snow,7);
      coat.ell(x,y,-.064,.09,.112,.094,lagoon,9,5);
      coat.ell(x-s*.052,y+.014,-.136,.049,.054,.052,ice,6,3);
      jewel.beam([x*.791,y*.73-.015,-.041],[x*.857,y*.813-.01,-.045],.082,.084,gold,9,false);
      star(b,x,y,-.156,.042,shine,gold);
      // Tiny wings of frost on the back of the mantle.
      for(let j=0;j<3;j++)plume(b,[s*.107,-.12,.139],
        [s*(.48-j*.043),.24-j*.16+.05*sin(t*3.4),.27+j*.048],.066,blue,'#50afe9');
    }
    loft(coat,[[0,-.13,0,.236,.231],[0,-.113,0,.243,.232,gold],
      [0,-.035,0,.267,.245,navy],[0,.027,0,.24,.233,lagoon],[0,.081,0,.177,.211,ice]],16);
    const face=fur.local(0,.206,-.012,.17*cos(t*2.25));
    face.ell(0,0,0,.314,.269,.274,pearl,16,9);
    for(const s of sides){
      eye(face,s*.128,.008,-.248,.393*s,.91,t);
      face.ell(.177*s,-.08,-.212,.049,.021,.016,'!ffa4ae',7,3,.61*s);
      face.ell(.286*s,-.012,0,.052,.09,.1,'#80c6ea',7,4);
      plume(face,[s*.201,.137,0],[s*.367,.31,.038],.07,ice,snow);
    }
    for(let i=0;i<8;i++){
      const point=(j,k)=>{
        const u=j*.25-1;
        return [.053*u,-.066+.022*u*u-k*(1-u*u),-.271+.006*u*u];
      };
      face.quad(point(i,0),point(i+1,0),point(i+1,.043),point(i,.043),'!572646');
      if(i>1&&i<6){
        const tongue=j=>{const q=point(j,.019+.058*(j*.25-1)**2);q[2]-=.002;return q;};
        face.quad(tongue(i),tongue(i+1),point(i+1,.041),point(i,.041),'!f88394');
      }
    }
    chime(b,0,-.103,-.26,.074);
    jewel.tube(0,.417,0,.205,.17,.052,gold,14,0,false);
    for(let i=0;i<5;i++){
      const leaf=b.local(0,.439,0,i*tau/5);
      plume(leaf,[0,-.017,-.119],[0,.154,-.279],.084,'#59fed7','#138bb8');
      plume(leaf,[0,.025,-.171],[0,.158,-.278],.014,shine,gold);
    }
    const bud=jewel.local(0,.578,0,.25*sin(t*2.12));
    star(bud,0,0,0,.154,shine,gold,5);
    bud.glow(0,0,0,'#ffc33b',.44);
    for(let i=0;i<7;i++){
      const u=(i/7+t*.64)%1,a=t*1.72+i*2.4;
      star(g,(.19+.13*u)*sin(a),.46+up-.42*u,.28*cos(a),.031*(1-u),blue,shine);
    }
  }
  function stag(g,t,walk,phase,footing){
    const y=.029*sin(t*2.67)+.052*abs(sin(phase))*walk;
    const fur=g.mat('fur'),skin=fur.local(0,y,0),velvet=skin.mat('fabric'),jewel=skin.mat('gold');
    loft(skin,[[0,.737,-.447,.026,.053],[0,.74,-.37,.169,.208,pearl],
      [0,.721,-.221,.225,.248,snow],[0,.713,-.018,.215,.216,snow],
      [0,.714,.157,.213,.188,pearl],[0,.736,.281,.234,.218,pearl],
      [0,.748,.399,.174,.164,snow],[0,.75,.446,.071,.083,pearl],[0,.75,.46,.002,.002,pearl]],14,true);
    loft(skin,[[0,.641,-.283,.191,.151],[0,.807,-.32,.19,.184,snow],
      [0,.96,-.391,.149,.133,pearl],[0,1.104,-.439,.128,.135,ice],
      [0,1.21,-.464,.116,.118,pearl]],12);
    const wag=.098*sin(t*3.59);
    loft(skin,[[0,.797,.39,.029,.041],[wag*.4,.877,.454,.085,.071,ice],
      [wag*.8,.948,.483,.075,.079,snow],[wag,1.024,.5,.008,.014,pearl]],9,true);
    // Diagonally paired feet with a lift phase and a planted phase.
    for(const side of sides)for(const rear of [false,true]){
      const z=rear?.274:-.299,x=side*.138;
      const a=phase+(rear===(side>0)?PI:0),lift=max(0,sin(a)),stride=.166*cos(a)*walk;
      const dz=z+stride,dy=footing(x,dz)+.164*walk*lift;
      const knee=(rear?.119:-.048)+z+.41*stride;
      loft(fur,[[x,dy+.048,dz,.045,.046],[x,dy+.121,dz,.05,.05,ice],
        [x,dy+.143,dz,.056,.053,gold],[x,dy+.197,dz,.048,.049,'#4383c3'],
        [x,.327+dy*.56,knee,.052,.059,'#d5e8ff'],
        [x,.493+dy*.28,z+(rear?-.029:.024)+.28*stride,.077,.092,snow],
        [x*.94,.645+y,z,.091,rear?.143:.108,pearl],[x*.82,.78+y,z,.066,.073,snow]],8);
      fur.ell(x,dy+.053,dz-.015,.063,.056,.087,'#593650',7,4);
    }
    // A curved saddle cloth with double piping and a star on each flank.
    for(const s of sides){
      for(let i=0;i<11;i++){
        const a=i/11,b=(i+1)/11;
        const point=(u,k)=>[s*.246*sin(u*2.13),.719+.234*cos(u*2.13)+.014*cos(k*5),-.165+.349*k+.047*u];
        const rows=[0,.07,.21,.49,.79,.93,1];
        for(let j=0;j<rows.length-1;j++){
          const f=rows[j],r=rows[j+1];
          velvet.quad(point(a,f),point(b,f),point(b,r),point(a,r),
            i===10||j===0||j===5?gold:i===9?'#a83254':j===2||j===3?'#264588':lagoon);
        }
      }
      const disk=jewel.local(.241*s,.736,.057,PI*.5*s);
      star(disk,0,0,0,.105,gold,shine,6);
      chime(disk,0,-.133,0,.046);
      for(let j=0;j<4;j++)skin.ell(.209*s,.788+.053*sin(j*3.57),.216+.042*j,.014,.022,.019,'!fff6b0',5,3);
    }
    velvet.tube(0,.932,-.39,.17,.159,.096,'#b51446',15,0,false);
    jewel.tube(0,.927,-.39,.178,.176,.02,gold,15,0,false);
    jewel.tube(0,1.017,-.39,.167,.161,.016,gold,15,0,false);
    chime(jewel,0,.862,-.567,.078);
    const turn=.38+1.02*smooth(.5+.5*sin(t*1.14-1.74));
    const head=skin.local(-.067*turn,1.207+.021*sin(t*3.1),-.469,-turn);
    head.ell(0,0,0,.201,.215,.223,pearl,14,8);
    loft(head,[[0,-.085,-.088,.152,.108],[0,-.089,-.215,.128,.103,snow],
      [0,-.096,-.302,.084,.064,pearl],[0,-.101,-.334,.047,.036,pearl]],10,true);
    head.ell(0,-.07,-.314,.068,.049,.039,'#52344b',8,4);
    head.ell(-.019,-.052,-.354,.014,.009,.005,shine,5,3);
    for(const s of sides){
      eye(head,s*.141,.012,-.16,s*.788,.801,t+1.06);
      head.ell(.169*s,-.051,-.118,.033,.014,.011,'!feb8b4',6,3,s*.91);
      const twitch=.038*sin(t*4.8+s);
      const ear=head.local(.116*s,.101,.024,s*.3);
      loft(ear,[[0,0,0,.046,.055],[s*.112,.049,.008,.085,.069,ice],
        [s*.178,.104,.037,.073,.054,pearl],[s*.26,.156+twitch,.086,.003,.007,snow]],8);
      plume(ear,[s*.045,.013,-.058],[s*.231,.131+twitch,.027],.047,'#ffc7c6','#ec807a');
      // The forked crystal antlers grow from a pair of golden ferrules.
      const ant=head.mat('ice'),at=(x,y,z)=>[s*x,y,z];
      function stem(a,b,r,w){
        ant.beam(a,b,r,w,'#5bdcfa',6,false);
        ant.beam([a[0],a[1],a[2]-.64*r],[b[0],b[1],b[2]-.64*w],r*.4,w*.4,blue,4,false);
      }
      const root=at(.082,.141,.05),fork=at(.113,.302,.09),elbow=at(.232,.423,.093);
      head.mat('gold').beam(root,at(.093,.205,.066),.047,.033,gold,7);
      stem(root,fork,.035,.03);stem(fork,elbow,.03,.018);
      stem(elbow,at(.21,.579,.092),.021,0);
      stem(elbow,at(.341,.513,.153),.019,0);
      stem(fork,at(.069,.438,-.001),.023,0);
      stem(at(.159,.352,.09),at(.321,.346,.04),.024,0);
      star(ant,...at(.21,.579,.092),.052,shine,blue);
      ant.glow(...at(.21,.574,.092),'#89eeff',.323);
      const X=.317*s+.018*sin(t*3.3);
      head.beam(at(.313,.349,.041),[X,.254,.041],.005,.005,gold,4,false);
      chime(head,X,.237,.041,.038);
    }
    for(let j=0;j<8;j++){
      const x=.098*sin(j*2.4),y0=.142-.013*j;
      plume(head,[x,y0,.077],[x*.57,y0-.185,.224],.063,j%2?pearl:snow,'#bfd8ed');
    }
    for(const s of sides){
      head.beam([0,-.124,-.334],[s*.033,-.121,-.335],.004,.005,'!522549',5);
      head.beam([s*.033,-.121,-.335],[s*.056,-.111,-.326],.005,.002,'!522549',5);
    }
    star(head,0,.121,-.192,.068,shine,gold);
    plume(head,[0,.197,-.117],[0,.046,-.225],.033,blue,ice);
  }
  window.drawSnowPair=function(g,p,cam,time,amount,locate){
    if(!(amount>.012)||cam.macro>.2)return;
    const t=still?0:time,walk=clamp(p.move||0),k=smooth(amount);
    const a=locate(-1.83,-.52),b=locate(1.56,-.84);
    // A near pass on the free orbit must not fill the screen with a wing.
    const visibility=q=>cam.x==null?k:k*smooth(q.view??1)*smooth((hypot(cam.x-q.x,cam.y-q.y-1,cam.z-q.z)-.51)/.79);
    const left=visibility(a),right=visibility(b);
    if(left>.008)sprite(g.local(a.x,a.y,a.z,a.yaw,left),t,walk,p.phase||0);
    if(right<.008)return;
    const footing=(x,z)=>min(.21,max(-.21,locate(1.56+x,-.84+z).y-b.y));
    stag(g.local(b.x,b.y,b.z,b.yaw,right),t,walk,1.16*(p.phase||0),footing);
  };
})();
