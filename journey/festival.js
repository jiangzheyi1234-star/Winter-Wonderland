// Street decorations and holiday parcels. Positions match the walkable paths.
(() => {
  'use strict';
  const {sin,cos,PI,hypot,abs}=Math,ruby='#cf1637',gold='#ffbd45',holly='#146152';
  window.holidayBow=(g,x,y,z,s=1)=>{
    const m=g.local(x,y,z,0,s);
    for(const d of [1,-1]){
      const a=d*.29;
      m.tri([0,0,.04],[a,.16,0],[a,-.09,0],ruby);
      m.tri([0,0,.04],[a,.16,0],[a*.58,.08,.09],'#ff3e48');
      m.quad([0,0,.02],[d*.14,-.008,.01],[a*.82,-.34,.03],[d*.114,-.30,.04],ruby);
      m.tri([a*.82,-.34,.03],[d*.114,-.3,.04],[d*.12,-.4,.04],ruby);
    }
    m.ell(0,0,.055,.086,.087,.07,gold,6,3);
  };
  window.garland=(g,a,b,bend,n,trim=true)=>{
    const [x,y,z]=a;
    const point=k=>[x+k*(b[0]-x),y+k*(b[1]-y)-bend*4*k*(1-k),z+k*(b[2]-z)];
    let prev=a;
    for(let j=1;j<=n;j++){
      const p=point(j/n);
      g.beam(prev,p,trim?.074:.014,trim?.078:.014,trim?holly:'#344060',5,false);
      const u=point((j-.5)/n),color=j%6===1?'!ff4952':j%5===2?'!ffbe32':'!fff2a1';
      const v=u[1]-(trim?.076:.109);
      if(!trim)g.tube(u[0],v,u[2],.028,.02,.12,'#4b3452',4,0,false);
      g.ell(u[0],v,u[2],trim?.046:.075,trim?.046:.102,trim?.046:.075,color,5,3);
      if(j%2===0||!trim){
        g.glow(u[0],v,u[2],color,trim?.295:.55);
        g.sink.lights.at(-1).twinkle=true;
      }
      prev=p;
    }
  };
  function snowman(g) {
    const white='#f0f8ff',ink='#251e3c';
    g.mat('snow').ell(0,.46,0,.58,.54,.54,white,18,12);
    g.ell(0,1.05,0,.428,.39,.4,white,13,8);
    g.ell(0,1.52,0,.34,.33,.34,white,14,9);
    g.tube(0,1.685,0,.44,.44,.06,ink,13);
    g.tube(0,1.735,0,.297,.333,.395,'#223854',13);
    g.tube(0,1.76,0,.308,.31,.111,ruby,13);
    g.ell(0,2.136,0,.34,.047,.34,white,13,5);
    g.ell(0,1.27,0,.408,.115,.384,ruby,14,6);
    g.beam([-.13,1.25,.29],[-.28,.772,.42],.095,.098,ruby,7);
    g.beam([-.29,.804,.417],[-.31,.714,.428],.10,.105,white,7);
    for(const d of [-1,1]){
      g.ell(.135*d,1.565,.305,.04,.051,.032,ink);
      g.ell(.135*d-.01,1.579,.334,.012,.012,.009,'!ffffff',5,3);
      g.ell(.22*d,1.48,.256,.054,.031,.021,'#fe9d9c');
      g.beam([.31*d,1.04,0],[.819*d,1.28,.024],.043,.018,'#68423a');
      g.beam([.66*d,1.196,.017],[.721*d,1.37,.013],.026,.015,'#68423a');
    }
    for(let i=-2;i<=2;i++)g.ell(i*.052,1.422+i*i*.012,.324,.016,.016,.014,ink,5,3);
    for(const [y,z] of [[1.09,.388],[.873,.35],[.62,.515],[.394,.534]])g.ell(0,y,z,.047,.047,.029,ink,6,4);
    g.beam([0,1.522,.33],[.048,1.551,.61],.066,.005,'#ff8e27');
    holidayBow(g,.228,1.808,.254,.63);
  }
  window.holidayParcel=(g,type=0)=>{
    const cloth=['#ba1232','#098a78','#4045a6','#941353'][type],ribbon=['#ffd360','#fff5c6','#ffae46','#fff5f6'][type];
    g.box(0,.334,0,.94,.668,.79,cloth);
    g.box(0,.662,0,1.023,.17,.86,cloth);
    for(const [w,d] of [[.16,.873],[1.03,.13]])g.box(0,.39,0,w,.74,d,ribbon);
    for(const s of [-1,1])g.ell(.14*s,.83,0,.17,.092,.103,ribbon,8,5);
    g.ell(0,.838,0,.084,.089,.105,'#ffd752');
    g.glow(0,.96,.07,'#ffce47',.92);
  };
  window.winterFestival=(g,small,env,lamps)=>{
    let seed=9513;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const man=g.local(3.72,.015,29.36,.5,.97);
    snowman(man);env.block(man.x,man.z,.47);env.walls.at(-1).h=2.14;
    holidayParcel(g.local(4.31,0,29.96,-.15,.61),0);
    holidayParcel(g.local(4.81,0,29.78,.14,.75),1);
    for(const s of [-1,1]){
      garland(g,[4.78*s,3.27,s>0?31.4:32.2],[10.6*s,5.22,27.8],.86,13,false);
      garland(g,[4.76*s,3.28,s>0?31.4:32.2],[8.2*s,4.48,35.8],.7,10,false);
      for(let j=0;j<6;j++){
        const z=2-6*j,x=3.376*s;
        garland(g,[x,1.07,z],[x,1.07,z-6],.47,14);
        holidayBow(g,x,1.03,z+.2,.83);
      }
    }
    for(const [x,z,h] of [[-13,27.8,6],[-10.14,30,4.55],[9.35,29,5.08],[10.9,29,4.9]]){
      g.glow(x,h-2.3,z,'#ff992b',2.6);
    }
    // Drift banks are sunk halfway into the terrain and stay clear of the path.
    for(let i=0;i<240;i++){
      const z=3+rand()*43,x=(i%2?1:-1)*(3.25+rand()*9);
      if(env.road(x,z)||env.lake(x,z)||hypot(x+7.55,z-18.6)<3.9)continue;
      const r=rand()*.62+.21;
      small.mat('snow').ell(x,-.08,z,r,.1+r*.28,r*(1+rand()),i%2?'#e0edff':'#d7e7ff',14,7);
    }
    for(let i=0;i<1350;i++){
      const s=rand()*.024+.012,x=(rand()-.5)*18,z=3+39*rand();
      if(!env.road(x,z)&&i%2)continue;
      small.disc(x,.042,z,s,s*.76,i%6?'!e6f3ff':'!fbf3c5',4,i);
    }
  };
})();
