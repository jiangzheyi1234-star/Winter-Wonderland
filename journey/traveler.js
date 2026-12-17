// Snowbell travellers. Local +Z is the back of a coat, -Z the direction of travel.
(() => {
  'use strict';
  const {sin,cos,PI,abs,max}=Math, both=[-1,1];
  const cream='#fff1ce', snow='#fffceb', gold='#ffbb37',shine='!fff2a3',
    ink='#20213e', leather='#713043', boot='#633449', teal='#167880';
  const people=[
    ['#e72548','#ae143e','#39243b','#ff931b','#332647','#ffcca0'],
    ['#358681','#1b5063','#e2dfda','#ffb431','#663456','#ffcc9c'],
    ['#974aad','#4a357a','#723441','#f7767b','#fc7693','#ffbf91'],
    ['#e98e2f','#a84d31','#352748','#20c7bc','#382e65','#d88b65']
  ];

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

  function knapsack(q){
    const g=q.local(0,.693,.272,0);
    const hide='#b05733', flap='#e28842', seam='#813637';
    // The darker backing, the rolled top lip and the twin buckled straps.
    loft(g,12,[
      [-.206,.157,.080,seam],[-.177,.218,.112,seam],[.054,.208,.116,hide],
      [.110,.197,.105,hide],[.139,.165,.070,flap]],true);
    loft(g,12,[[-.024,.209,.122,seam],[.002,.222,.136,seam],
      [.092,.222,.130,flap],[.139,.169,.093,'#f3a95e']],true);
    for(const s of both){
      g.box(.133*s,-.058,.098,.032,.244,.043,seam);
      g.box(.133*s,-.057,.122,.05,.052,.014,gold);
      g.box(.133*s,-.057,.130,.027,.024,.007,leather);
      g.box(.207*s,-.084,.012,.067,.131,.107,hide);
      g.box(.207*s,-.024,.012,.075,.027,.115,flap);
      g.box(.219*s,-.05,.068,.021,.028,.012,gold);
    }
    g.beam([0,.005,.102],[0,.005,.159],.075,.07,seam,10);
    badge(g,0,.005,.161,.068,gold,shine);
    // A mint bedroll is lashed to the top, with both spiral ends peeking out.
    const roll=(x,X,r,c)=>g.beam([x,.156,.046],[X,.156,.046],r,r,c,10);
    roll(-.252,.252,.077,'#2fa39c');
    for(const s of both){
      roll(.127*s,.167*s,.081,leather);
      roll(.248*s,.259*s,.065,'#94ecce');
      roll(.259*s,.265*s,.037,teal);
    }
  }

  function tail(q,time,b,c,swing,second){
    // Each ring twists slightly in the wind. The outer ribbon passes left
    // of the rucksack and lifts with the wearer's forward speed.
    let prev;
    const n=second?6:9;
    for(let j=0;j<=n;j++){
      const t=j/n,wave=sin(time*3.2+t*7.8+swing);
      const x=-.215-t*(second?.179:.398)+.056*t*wave;
      const y=.993-t*(second?.41:.29)+t*(.055*wave+.174*b)+.038*sin(PI*t);
      const z=.18+t*(second?.28:.5)+t*.094*b+.044*t*cos(time*2.4+5*t);
      const w=(second?.047:.065)*(1+.17*t);
      const skew=.031*sin(5*t-time*2.1);
      const row=[[x-.023,y+w,z+skew],[x+.023,y-w,z-skew],
        [x+.03,y-w,z+(.024-skew)],[x-.016,y+w,z+.024+skew]];
      if(prev){
        const color=j===n-1?cream:j===n?gold:c;
        for(let i=0;i<4;i++)q.quad(prev[i],prev[(i+1)%4],row[(i+1)%4],row[i],i===1?'#bf4326':color);
      }
      prev=row;
    }
    q.quad(...prev,gold);
  }

  window.drawTraveler=function drawTraveler(g,phase,move,time,variant=0){
    const [coat,trim,hair,scarf,leggings,skin]=people[variant]||people[0];
    const hero=variant===0, elder=variant===1, floral=variant===2, pilot=variant===3;
    const stride=sin(phase)*move, swing=cos(phase)*move, idle=sin(time*2.42);
    const bob=.008*idle+.045*(abs(swing)-.38*move), sway=.022*stride;
    const q=g.local(sway,bob,0,-.102*stride), N=hero?12:8;
    const head=q.local(-sway*.42,.001+idle*.004,-move*.028,.083*stride+.037*sin(time*1.25));
    const wool=pilot?'#7b4562':cream;

    // Opposing heel lifts and a flexing knee connect the soles to the hips.
    for(const s of both){
      const reach=.26*stride*s, lift=.152*max(0,-s*swing)**1.45;
      const x=.133*s, knee=[x,.36+lift*.42,reach*.56-.028-lift*.32];
      const ankle=[x,lift+.175,reach];
      g.beam([x+sway,.555+bob,0],knee,.111,.091,leggings,hero?8:5,false);
      g.beam(knee,ankle,.092,.077,leggings,hero?8:5,false);
      g.ell(...knee,.098,.093,.097,leggings,hero?8:6,hero?4:3);
      const bend=(knee[2]-reach)*.094/(knee[1]-lift-.175);
      const foot=g.local(x,lift,reach,s*.084);
      if(hero){
        loft(foot,10,[[.002,.122,.167,ink,-.041],[.049,.123,.167,ink,-.041],
          [.113,.116,.152,boot,-.045],[.168,.096,.10,'#8b4547'],
          [.232,.106,.108,boot,bend*.64],[.236,.119,.113,cream,bend*.65],[.276,.119,.119,cream,bend]],true);
        foot.box(0,.17,.096,.061,.073,.02,leather);
        foot.box(0,.185,.111,.038,.029,.013,gold);
      }else{
        loft(foot,6,[[0,.112,.151,ink,-.03],[.12,.108,.154,boot,-.03],
          [.222,.101,.09,boot,bend*.45],[.267,.118,.112,wool,bend]],true);
      }
    }
    // Double-layered flared coat with warm lining.
    loft(q,N,[[.441,.316,.245,trim],[.487,.321,.247,wool],
      [.66,.251,.197,coat],[.84,.289,.211,coat],[.96,.18,.16,coat]],true);
    if(hero){
      loft(q,N,[[.501,.317,.246,gold],[.518,.311,.242,gold],
        [.675,.254,.201,coat],[.709,.262,.206,trim]]);
      q.box(0,.694,-.207,.091,.064,.024,gold);
      q.box(0,.694,-.224,.062,.034,.012,teal);
      q.box(0,.809,-.215,.031,.158,.018,trim);
      for(const y of [.752,.854])q.ell(0,y,-.229,.026,.026,.013,gold,6,3);
      for(const s of both){
        q.beam([s*.168,.87,-.164],[s*.188,.932,0],.039,.043,'#944136',6,false);
        q.beam([s*.188,.932,0],[s*.144,.727,.242],.043,.035,'#944136',6,false);
        q.box(s*.154,.845,-.184,.064,.049,.030,gold);
      }
    }else{
      q.box(0,.709,-.201,.082,.065,.023,gold);
      q.box(0,.787,-.198,.033,.216,.016,scarf);
      if(pilot)q.beam([-.14,.893,-.192],[.207,.568,-.207],.036,.036,boot,4,false);
    }

    for(const s of both){
      const arm=-s*stride, spread=.013*sin(2.4*time)+move*.018;
      const shoulder=[s*.243,.847,.006];
      const elbow=[s*(.348+spread),.733+.031*abs(arm),.135*arm+.01];
      const wrist=[s*(.375+spread),.614+.103*abs(arm),.292*arm-.065];
      const hand=[s*(.382+spread),wrist[1]-.059,wrist[2]+.023*arm-.034];
      const n=hero?8:5;
      q.beam(shoulder,elbow,.121,.112,coat,n,false);
      q.ell(...shoulder,.119,.115,.127,coat,hero?8:6,hero?4:3);
      q.ell(...elbow,.112,.115,.109,coat,n,hero?4:3);
      q.beam(elbow,wrist,.112,.094,coat,n,false);
      const band=elbow.map((p,i)=>p*.29+wrist[i]*.71);
      q.beam(band,wrist,.107,.109,wool,n,true);
      q.ell(...hand,.094,.105,.102,hero?teal:leggings,n,hero?4:3);
      if(hero)q.ell(hand[0]-.064*s,hand[1]+.027,hand[2]-.065,.052,.062,.051,'#28a8a2',6,3);
    }
    if(hero){
      knapsack(q);
      tail(q,time,move,'#e85820',stride,true);
      tail(q,time,move,'#ff991e',stride,false);
    }
    loft(q,N,[[.888,.255,.222,trim],[.942,.328,.273,scarf],
      [.995,.326,.274,scarf],[1.042,.263,.229,hero?'#ffbd31':scarf]],true);
    if(hero)loft(q,N,[[.932,.318,.27,gold],[.951,.331,.277,gold]]);

    // The bangs frame the eyes. Their centres are on the front of the face,
    // not the edge of the dark hair cap behind it.
    head.ell(0,1.31,.051,.389,.345,.362,hair,hero?14:9,hero?7:5);
    head.ell(0,1.238,-.087,.337,.278,.298,skin,hero?16:12,hero?8:6);
    const blink=(time+variant*.81)%4.7;
    const open=blink<.075 ? .12 : 1;
    for(const s of both){
      const face=head.local(s*.131,1.218,-.351,.38*s);
      if(elder)face.ell(0,0,-.012,.076,.071,.012,gold,7,3);
      face.ell(0,0,-.011,.041,.061*open,.027,ink,hero?8:6,hero?5:3);
      if(open===1)face.ell(-.008,.022,-.037,.014,.014,.009,'!ffffff',5,3);
      face.ell(s*.072,-.06,.023,.051,.024,.028,'#ff8d78',6,3);
      if(hero){
        face.beam([-.039,.086,.002],[.035,.089,.006],.009,.013,hair,5,false);
        face.ell(.002,-.026*open,-.033,.022,.018*open,.006,'#a25939',6,3);
      }
      head.beam([s*.256,1.374,-.177],[s*.31,1.116,-.217],.105,.023,hair,hero?7:5,false);
      if(floral){
        head.beam([s*.313,1.241,.099],[s*.396,.877,.126],.104,.051,hair,6);
        head.ell(s*.389,.923,.126,.075,.059,.074,gold,6,3);
      }
      if(hero){
        head.beam([s*.317,1.27,.034],[s*.403,1.012,.094],.103,.016,hair,7,false);
        head.beam([s*.283,1.259,.164],[s*.265,1.005,.243],.116,.028,'#482738',7,false);
      }
    }
    if(elder){
      head.beam([-.127,1.22,-.363],[.127,1.22,-.363],.012,.012,gold,5,false);
      head.beam([0,1.15,-.233],[0,.951,-.296],.187,.055,'#fff5e0',8);
      head.ell(0,1.171,-.378,.054,.042,.042,'#f59370',6,3);
    }else{
      for(const s of both)head.beam([0,1.113,-.354],[s*.043,1.13,-.355],.009,.008,leather,5,false);
    }
    if(hero)for(let i=-2;i<=2;i++){
      const x=.105*i,z=.335-.011*i*i;
      head.beam([x,1.289,z-.033*i*i],[x+.044,1.002+.029*abs(i),z-.042-.022*i*i],
        .097,.018,i%2?'#492439':hair,7,false);
    }
    const fringe=[[-.305,1.205,-.23],[-.207,1.334,-.322],[-.217,1.312,-.327],
      [-.102,1.355,-.36],[-.065,1.327,-.378],[.03,1.354,-.382],[.001,1.296,-.384],
      [.148,1.355,-.36],[.111,1.337,-.366],[.224,1.332,-.318],[.299,1.232,-.235]];
    let last;
    for(let j=0;j<fringe.length;j++){
      const [x,y,z]=fringe[j],u=.059*j-.265;
      const high=[u,1.412,-.377+.132*(u/.29)**2];
      if(last){
        head.quad(last,high,fringe[j],fringe[j-1],hair);
        head.quad(fringe[j-1],fringe[j],[x,y+.009,z+.093],
          [fringe[j-1][0],fringe[j-1][1]+.009,fringe[j-1][2]+.093],hair);
      }
      last=high;
    }
    // Padded ear-warmers with a turquoise enamel plate and brass star.
    for(const s of both){
      const ear=head.local(s*.366,1.273,-.012,-s*PI*.5);
      ear.beam([0,0,-.04],[0,0,.066],.146,.135,trim,hero?10:7);
      if(hero){
        ear.beam([0,0,.064],[0,0,.083],.125,.119,gold,10,false);
        ear.beam([0,0,.08],[0,0,.098],.111,.103,teal,10,true);
        badge(ear,0,0,.10,.073,shine,gold,4);
      }
    }
    if(hero){
      loft(head,16,[[1.366,.403,.398,'#e8af88',.008],
        [1.39,.444,.427,'#ecd3b1',.01],[1.483,.445,.431,cream,.008],
        [1.503,.407,.402,snow,.009],[1.551,.393,.389,trim,.025],
        [1.638,.337,.331,coat,.057],[1.718,.231,.208,'#ff344c',.096,.013],
        [1.751,.111,.101,'#f7444a',.148,.034]],true);
      for(let j=0;j<16;j++){
        // Alternating diamonds sewn into the knit band.
        const a=2*PI*j/16;
        const patch=head.local(.38*cos(a),1.567,.032+.38*sin(a),a-PI*.5);
        patch.quad([-.021,0,.006],[0,-.026,.022],[.021,0,.006],[0,.028,-.009],j%2?gold:cream);
      }
      const ball=head.local(.047+stride*.017,1.783,.165+swing*.036,0);
      ball.ell(0,0,0,.121,.115,.121,cream,10,6);
      for(const s of both)ball.ell(.075*s,.011,.033,.061,.066,.076,snow,6,3);
      const pin=head.local(.243,1.439,-.345,PI-.60);
      pin.beam([0,0,-.028],[0,0,.025],.062,.062,teal,8);
      badge(pin,0,0,.027,.053,gold,shine,4);
    }else{
      const c=elder?'#633653':floral?'#fc7795':'#e2702f';
      loft(head,10,[[1.361,.428,.413,trim],[1.452,.437,.427,wool],
        [1.565,.388,.363,c,.025],[1.678,.249,.202,c,.071],
        [1.718,.126,.13,c,.091,.047]],true);
      if(floral){
        const flower=head.local(-.313,1.455,-.284,-2.4);
        badge(flower,0,0,.018,.13,cream,gold,6);
      }else if(pilot){
        for(const s of both){
          const lens=head.local(.143*s,1.462,-.385,PI-.37*s);
          lens.beam([0,0,-.022],[0,0,.027],.114,.103,leather,7);
          lens.beam([0,0,.027],[0,0,.037],.08,.08,'#6dd1de',7);
        }
      }else head.ell(.055,1.736,.111,.104,.096,.10,gold,7,4);
    }
  };
})();
