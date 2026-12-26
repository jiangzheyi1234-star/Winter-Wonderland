// Street decorations and holiday parcels. Positions match the walkable paths.
(() => {
  'use strict';
  const {sin,cos,hypot}=Math,ruby='#9b3942',holly='#365851';
  // The lamplighter leaves a small sprig tucked into the iron collar.
  window.holidayBow=(g,x,y,z,s=1)=>{
    const m=g.mat('pine').local(x,y,z,0,s);
    // A small iron pin holds the greenery against the lantern collar.
    m.beam([0,0,-.104],[0,0,.018],.036,.039,'#654b39',6);
    for(let k=-1;k<=1;k++){
      const p=(t,w)=>[.169*k*t+w,-(.293-.074*k*k)*t+.33*w*k,.07*t];
      m.beam(p(0,0),p(1,0),.012,.004,holly,4,false);
      for(let j=0;j<4;j++)for(const d of [-1,1]){
        const t=j*.19;
        m.tri(p(t,0),p(t+.23,0),p(t+.39,d*.059*(1-t)),(j+k)%2?holly:'#577369');
      }
    }
    for(let i=0;i<3;i++)m.ell(.046*(i-1),-.05+.044*cos(3*i),.069,.035,.037,.035,ruby,6,3);
  };
  window.garland=(g,a,b,bend,n)=>{
    const [x,y,z]=a;
    const point=k=>[x+k*(b[0]-x),y+k*(b[1]-y)-bend*4*k*(1-k),z+k*(b[2]-z)];
    const fir=g.mat('pine');
    for(let j=0;j<n;j++){
      const u=point(j/n),v=point((j+1)/n);
      fir.beam(u,v,.037,.036,holly,5,false);
      for(const d of [-1,1]){
        const p=point((j+.69)/n);
        fir.tri(u,[p[0]+d*.078,p[1]-.048+.024*sin(j),p[2]],v,j%2?'#5c796d':'#48645d');
      }
      if(j%4===1)g.ell(...v,.044,.051,.044,'#e9c691',6,3);
    }
  };
  function snowman(g) {
    const white='#eaf0f3',ink='#373743';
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
    g.beam([0,1.522,.33],[.048,1.551,.61],.066,.005,'#cf7640');
  }
  window.holidayParcel=(g,type=0)=>{
    const cloth=['#a44645','#49837c','#486184','#824557'][type],ribbon=['#e0b87d','#ebe3c8','#c69857','#efe5dc'][type];
    g.box(0,.334,0,.94,.668,.79,cloth);
    g.box(0,.662,0,1.023,.17,.86,cloth);
    for(const [w,d] of [[.16,.873],[1.03,.13]])g.box(0,.39,0,w,.74,d,ribbon);
    for(const s of [-1,1])g.ell(.14*s,.83,0,.17,.092,.103,ribbon,8,5);
    g.ell(0,.838,0,.084,.089,.105,'#d7aa67');
    g.glow(0,.96,.07,'#ffcf88',.56);
  };
  window.winterFestival=(g,small,env)=>{
    let seed=9513;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const man=g.local(3.72,.015,29.36,.5,.97);
    snowman(man);env.block(man.x,man.z,.47);env.walls.at(-1).h=2.14;
    // One length of greenery at either end of the bridge, with the
    // intervening stretch left open to the lake.
    for(const s of [-1,1])for(const z of [2,-28]){
      const x=3.376*s;
      garland(g,[x,1.07,z],[x,1.07,z-6],.36,14);
    }
    // Drift banks are sunk halfway into the terrain and stay clear of the path.
    for(let i=0;i<126;i++){
      const z=3+rand()*43,x=(i%2?1:-1)*(3.25+rand()*9);
      if(env.road(x,z)||env.lake(x,z)||hypot(x+7.55,z-18.6)<3.9)continue;
      const r=rand()*.62+.21;
      small.mat('snow').ell(x,-.105,z,r,.11+r*.23,r*(1+rand()),i%2?'#e6edf5':'#dae6f3',12,6);
    }
  };
})();
