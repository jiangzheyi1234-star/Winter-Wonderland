// Eight residents of the valley. Local -Z is the nose, Y=0 the soles.
// The journal, encounters and overworld all use these same articulated models.
(() => {
  'use strict';
  const {sin,cos,abs,max,sqrt,atan2,PI}=Math, sides=[-1,1], tau=2*PI;
  const near=[[6,3],[8,4],[10,6],[12,7],[14,8]];
  const far=[[4,2],[5,3],[6,3],[7,4],[8,4]];

  window.drawSpirit=function drawSpirit(g,id,t,move=0,detail=true){
    const quality=detail?near:far;
    const pulse=sin(t*2.65+id), step=sin(t*12), wave=cos(t*12);
    const rise=.011*pulse+.046*abs(step)*move;
    const dark='!292344', pale='#fff9eb', snow='#fffefe', light='!ffffff';
    const amber='!ffe383', mint='!8afff9', blush='!ff9c99';
    const blink=detail&&sin(t*1.63+id*3.7)>.996?.12:1;
    function ell(x,y,z,w,h,d,c,q=1,yaw=0){
      const [n,r]=quality[q];
      g.ell(x,y,z,w,h,d,c,n,r,yaw);
    }
    function beam(a,b,r,s,c,cap=true){
      g.beam(a,b,r,s,c,detail?7:5,cap);
    }
    // Folded leaf or flight feather, with a raised central vein.
    function leaf(a,b,w,top,bottom=top,depth=.027){
      const dx=b[0]-a[0], dy=b[1]-a[1], f=w/Math.hypot(dx,dy);
      const m=a.map((v,i)=>v*.5+b[i]*.5);
      const l=[m[0]-dy*f,m[1]+dx*f,m[2]],r=[m[0]+dy*f,m[1]-dx*f,m[2]];
      for(const s of sides){
        const p=[m[0],m[1],m[2]+depth*s];
        g.tri(a,l,p,bottom);g.tri(l,b,p,top);g.tri(b,r,p,top);g.tri(r,a,p,bottom);
      }
    }
    function star(x,y,z,r,c,points=4){
      const p=[x,y,z],n=points*2;
      let prev=[x,y+r,z];
      for(let i=1;i<=n;i++){
        const phi=PI*i/points,size=i%2?r*.39:r;
        const now=[x+sin(phi)*size,y+cos(phi)*size,z];
        g.tri(p,prev,now,c);prev=now;
      }
    }
    // Continuous swaying tail. Each ring is [x, y, z, half-width, half-height].
    function tail(path,colors){
      const n=detail?10:6;let prev;
      path.forEach(([x,y,z,w,h],j)=>{
        const ring=[],a=path[max(j-1,0)],b=path[j+1]||path[j];
        const bend=atan2(b[1]-a[1],b[2]-a[2]);
        for(let k=0;k<n;k++){
          const u=tau*k/n,dy=h*sin(u);
          ring.push([x+w*cos(u),y+dy*cos(bend),z-dy*sin(bend)]);
        }
        if(prev)for(let k=0;k<n;k++){
          const a=(k+1)%n;
          if(!w)g.tri(prev[k],prev[a],ring[k],colors[j-1]);
          else g.quad(prev[k],prev[a],ring[a],ring[k],colors[j-1]);
        }
        prev=ring;
      });
    }
    // The eyes are tangent to the cheek surface. White catchlights ride on the pupils.
    function eyes(y,z,rx,rz,eye=.053,color=dark,pink=blush){
      for(const s of sides){
        const a=.435,xx=s*rx*a,zz=z-rz*sqrt(1-a*a),ang=atan2(s*a*rz,.9*rx);
        ell(xx,y,zz,eye,eye*1.36*blink,.033,color,detail?2:1,ang);
        if(!detail){
          ell(xx-.005+s*.01,y+eye*.34,zz-.023,.015,.017,.009,light,0);
          continue;
        }
        if(blink<1)continue;
        ell(xx-.008+s*.012,y+eye*.53,zz-.023,eye*.35,eye*.36,.012,light,0);
        ell(xx+.009+s*.013,y-eye*.56,zz-.024,.009,.009,.008,'!b8fcff',0);
        if(pink)ell(s*rx*.62,y-.086,z-rz*.734,.056,.023,.017,pink,0,s*.66);
      }
    }
    function smile(y,z,c=dark){
      if(detail)for(const s of sides){
        beam([0,y,z],[s*.025,y-.014,z+.001],.006,.006,c,false);
        beam([s*.025,y-.014,z+.001],[s*.051,y-.001,z+.006],.006,.005,c,false);
      }
    }
    function paws(width,z,upper,shoe,r=.08,pairs=2,h=.23){
      for(const s of sides)for(let i=0;i<pairs;i++){
        const d=i? -s:s, zz=(i?z[1]:z[0])+wave*move*.076*d;
        const lift=move*.10*max(0,d*step),x=s*width;
        beam([x,h+rise,z[i]],[x,r+lift,zz],r*1.13,r*.86,upper,false);
        ell(x,r*.77+lift,zz-.022,r*1.08,r*.79,r*1.35,shoe,1);
      }
    }
    function bloom(x,y,z,r){
      for(let i=0;i<5;i++){
        const a=tau*i/5;
        ell(x+cos(a)*r*.62,y+sin(a)*r*.62,z,r*.46,r*.46,r*.27,'#fff4d9',0);
      }
      ell(x,y,z-r*.18,r*.42,r*.42,r*.35,'!ffd14d',0);
    }

    if(id===0){
      // Glacier fox. Blue lobes on the plume stay visible when following the traveler.
      const y=.606+rise,z=-.204, ice='#73e4ee', teal='#18aebf', white='#f4fcff';
      const wag=.18*sin(3*t)+move*.10*step;
      if(detail){
        g=g.mat('fur');
        const velvet=g.mat('fabric'),gold=g.mat('gold'),glass=g.mat('glass');
        // Short, curved tufts that split the silhouette around the cheeks,
        // ears and tail. The second section is a fine guard-hair point.
        function tuft(a,b,c,w,col){
          g.beam(a,b,w,w*.59,col,5,false);
          g.beam(b,c,w*.61,0,col,5,false);
        }
        // A thick tapering brush curves away from the neck. The tip lags
        // behind the first half of the tail during each step.
        const plume=u=>[
          -.334*u+.053*sin(u*tau)+wag*u*u*.76+.058*u*sin(2.7*t-u*2.4),
          .318+rise+.478*u*u+.053*pulse*u*u,
          .218+1.182*u-.402*u*u
        ];
        const shades=['#b9def0','#d2ebff','#effaff','#f7fdff','#f7fdff','#f7fdff','#eefaff',
          '#d5f6ff','#afedff','#89e8f9','#60d9f4','#38c8e8','#22b7d7','#18afcf',
          '#2bcce8','#68eef9','#9cffff','#ecffff'];
        // Fur carries a continuous blue wash from the roots to the tips.
        // Keep the fur material on each corner for the normal pass.
        function gradient(a,b,c,d,from,to){
          const rgb=hex=>{
            const v=parseInt(hex.slice(1),16);
            return [v>>16,(v>>8)&255,v&255];
          };
          const A=g.p(...a),B=g.p(...b),C=g.p(...c),D=g.p(...d);
          const l=rgb(from),h=rgb(to);
          g.sink.add(A,B,C,l,l,h,g.kind);
          if(c!==d)g.sink.add(A,C,D,l,h,h,g.kind);
        }
        function furPoint(u,phi,k=1){
          const [x,h,d]=plume(u),w=k*(.092*(1-u)+.187*max(0,sin(PI*u))**.92);
          const a=plume(u-.001),b=plume(u+.001);
          const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
          const f=Math.hypot(dx,dz),l=Math.hypot(f,dy);
          return [x+w*(dz*cos(phi)-dy*dx*sin(phi)/l)/f,h+w*f*sin(phi)/l,
            d-w*(dx*cos(phi)+dy*dz*sin(phi)/l)/f];
        }
        let section;
        for(let i=0;i<=18;i++){
          const row=Array.from({length:14},(_,j)=>furPoint(i/18,j*tau/14));
          if(section)for(let j=0;j<14;j++){
            const k=(j+1)%14;
            gradient(section[j],section[k],row[k],i===18?row[k]:row[j],
              shades[i-1],shades[Math.min(i,17)]);
          }
          section=row;
        }
        for(const s of sides)for(let j=0;j<6;j++){
          const u=.23+.10*j,phi=s===1?1.28+sin(j*2)*.41:PI+.37+sin(j*2)*.39;
          const index=Math.round(u*18),a=furPoint(u,phi,.91);
          const b=furPoint(u+.062,phi,.984),c=furPoint(u+.169,phi+.09,1.24);
          const l=furPoint(u+.044,phi-.26,.98),r=furPoint(u+.044,phi+.26,.98);
          g.tri(a,l,b,shades[index]);g.tri(a,r,b,shades[index]);
          g.tri(l,b,c,shades[index+1]);g.tri(r,b,c,shades[index+1]);
        }
        const [fx,fy,fz]=furPoint(.678,-.274,1.065);
        star(fx,fy,fz,.053,light);
        star(fx+.059,fy-.049,fz-.016,.021,light);
        g.glow(fx,fy,fz,'#65fffb',.126);
        paws(.139,[-.106,.278],'#cbe6f5',white);
        g.ell(0,.322+rise,.088,.26,.249,.356,white,14,8);
        g.ell(0,y,z,.366,.307,.327,white,22,13);
        for(const s of sides){
          const flick=.019*sin(t*3.14+s*.85)+.01*step*move*s;
          const shape=[[.077,.234,.106,.095],[.145,.229,.136,.133],[.221,.239,.124,.108],
            [.296,.253,.11,.086],[.36,.268,.091,.069],[.416,.282,.073,.051],
            [.475,.299,.052,.035],[.533,.321,.029,.018],[.575,.339,0,0]];
          const colors=[white,'#e0f9ff','#bcf4ff','#88e9f7','#56ddf6','#23bedb','#14accf','#50e4eb','#b0ffff'];
          let last;
          for(let i=0;i<shape.length;i++){
            const [h,x,w,d]=shape[i],u=i/8;
            const row=[];
            for(let j=0;j<12;j++){
              const a=j*tau/12;
              row.push([s*(x+sin(a)*w+flick*u),y+h,z+.027+.074*u*u-d*cos(a)]);
            }
            if(last)for(let j=0;j<12;j++){
              const k=(j+1)%12;
              const inner=(j===0||j===11||((j===1||j===10)&&i<5))&&i<7;
              const col=inner?(i<4?'#ffb9bc':'#eb93b3'):colors[i];
              if(inner)g.quad(last[j],last[k],row[k],row[j],col);
              else gradient(last[j],last[k],row[k],w?row[j]:row[k],colors[i-1],col);
            }
            last=row;
          }
          for(let j=0;j<3;j++){
            const h=y-.092-j*.039;
            const d=z+.039+j*.024;
            tuft([s*.248,h,d],[s*.341,h+.006,d+.029],
              [s*(.442-j*.025),h+.088-j*.055,d+.042],.091-j*.014,j===1?'#d8eefe':white);
          }
          tuft([s*.22,y+.204,z-.09],[s*.214,y+.261,z-.075],[s*.221,y+.341,z-.044],.047,snow);
          tuft([s*.16,y+.22,z+.11],[s*.179,y+.255,z+.106],[s*.229,y+.329,z+.142],.058,snow);
          const x=s*(.283+.653*flick);
          star(x,y+.366,z+.124,.042,'!fff8bd');
          star(x+s*.014,y+.425,z+.115,.014,light);
          g.glow(x,y+.387,z+.087,'#56f8ff',.132);
        }
        for(let i=0;i<3;i++){
          const x=(i-1)*.054;
          tuft([x,y+.235,z+.012],[x+.012,y+.3,z+.047],
            [x+.107,y+.331+.034*sin(i+1),z+.084],.062,'#e6f9ff');
        }
        g.ell(0,y-.094,z-.222,.201,.118,.127,snow,14,7);
        eyes(y+.007,z,.366,.327,.055,'!153856');
        ell(0,y-.072,z-.344,.035,.026,.023,dark,1);
        smile(y-.106,z-.351);
        star(0,y+.139,z-.299,.054,'!48cfdc');
        // Scarlet winter mantle over the shoulders, edged in gold.
        let prev;
        const widths=[[.27,.27,.455],[.311,.333,.47],[.318,.339,.431],
          [.317,.342,.413],[.302,.333,.377],[.294,.329,.357]];
        const colors=['#ac1831','#ee2742','#db0c31','!ffd774','#c90f38','#fff2df'];
        for(const [i,[w,d,h]] of widths.entries()){
          const ring=Array.from({length:20},(_,j)=>{
            const a=j*tau/20;
            return [w*sin(a),h+rise+.152*cos(a),-.072+d*cos(a)];
          });
          if(prev)for(let j=0;j<20;j++){
            const k=(j+1)%20;
            velvet.quad(prev[j],prev[k],ring[k],ring[j],colors[i]);
          }
          prev=ring;
        }
        for(let j=0;j<2;j++){
          let last;
          for(let i=0;i<=10;i++){
            const u=i*.1,angle=t*3.5-5*u+j,flutter=.023*sin(angle)*u;
            const x=.099+(.455-.074*j)*u+.06*sin(PI*u)+flutter;
            const h=.603+rise-(.147+j*.122)*u+.049*sin(PI*u*2)+flutter;
            const d=.211+.278*u+.084*sin(PI*u)+.035*move*sin(angle);
            const w=(.061-.012*j)*(.66+.34*sin(u*2.4));
            const row=[[x,h+w,d-.018],[x,h+w*.73,d],[x,h-w*.73,d+.03],[x,h-w,d+.027]];
            if(last)for(let k=0;k<3;k++){
              const paint=i===9?'!ffc15a':i===10?'#fef4e0':k===1?'#e81640':'#a40936';
              velvet.quad(last[k],row[k],row[k+1],last[k+1],paint);
            }
            last=row;
          }
        }
        velvet.ell(.129,.568+rise,.211,.098,.089,.07,'#ba092e',10,5);
        gold.ell(.137,.585+rise,.251,.084,.084,.035,'#ffa83d',10,5);
        glass.ell(.137,.589+rise,.27,.066,.066,.037,'#0d9eaf',10,5);
        star(.137,.593+rise,.308,.062,'!fffbc2',6);
        g.glow(.137,.593+rise,.308,'#ffbc57',.102);
        const sway=.026*sin(3.4*t)*move;
        gold.beam([0,y-.273,z-.134],[sway,y-.327,z-.207],.034,.03,'#ee8f25',8,false);
        gold.ell(sway,y-.343,z-.217,.075,.076,.07,'#ffb932',12,6);
        star(sway,y-.343,z-.289,.051,'!fff8bc',5);
        g.glow(sway,y-.343,z-.29,'#ffce43',.12);
        return;
      }
      tail([[0,.30+rise,.19,.088,.078],[.04,.31+rise,.47,.165,.16],
        [wag*.55,.425+rise,.68,.234,.223],[wag,.57+rise,.84,.206,.19],
        [wag+.045,.65+rise,.95,.137,.122],[wag+.116,.822+rise+.06*pulse,1.019,0,0]],
        ['#b4dff5',white,white,ice,teal]);
      paws(.139,[-.106,.278],'#cbe6f5',white);
      ell(0,.322+rise,.088,.26,.249,.356,white,2);
      ell(0,.429+rise,-.109,.293,.11,.251,'#16889c',2);
      ell(0,.415+rise,-.126,.283,.061,.258,'#f4ac35',1);
      ell(0,y,z,.366,.307,.327,white,4);
      for(const s of sides){
        const tip=[s*(.337+.014*pulse),y+.57,z+.068];
        const l=[s*.055,y+.178,z-.06],r=[s*.349,y+.062,z-.06];
        const a=[s*.175,y+.337,z-.01],b=[s*.359,y+.268,z-.01];
        const back=[s*.222,y+.142,z+.179];
        g.quad(l,a,b,r,ice);g.tri(a,tip,b,teal);
        g.tri(back,l,r,white);g.tri(back,r,b,white);g.tri(back,a,l,white);
        g.tri(back,b,tip,teal);g.tri(back,tip,a,ice);
        g.tri([s*.13,y+.184,z-.06],[s*.315,y+.12,z-.061],[s*.305,y+.425,z+.003],'#ff9eb4');
        beam([s*.234,y-.094,z],[s*.427,y-.016,z+.02],.11,0,white);
        beam([s*.224,y-.145,z+.042],[s*.368,y-.16,z+.069],.084,0,white);
      }
      ell(0,y-.094,z-.222,.201,.118,.127,snow,2);
      eyes(y+.007,z,.366,.327,.055,'!18476b');
      ell(0,y-.072,z-.344,.035,.026,.023,dark,1);
      smile(y-.106,z-.351);
      star(0,y+.139,z-.299,.054,'!48cfdc');
      beam([0,y-.268,z-.043],[0,y-.29,z-.188],.041,.032,'#d78230');
      ell(0,y-.287,z-.196,.072,.072,.062,'#eba025',1);
      star(0,y-.285,z-.26,.058,'!fff8bc',5);
      return;
    }

    if(id===1){
      // Flower rabbit. Soft peach ears sway independently as it hops.
      const bob=rise+.061*move*abs(step),y=.574+bob,z=-.092;
      const pink='#ff9da0',peach='#ffc5ab',rose='#ed637e';
      paws(.145,[.04],rose,pale,.099,1);
      ell(0,.304+bob,.07,.255,.252,.245,pink,3);
      ell(0,.28+bob,-.073,.183,.177,.14,pale,2);
      ell(0,.243+bob,.326,.143,.132,.137,pale,2);
      ell(0,y,z,.355,.304,.31,peach,4);
      for(const s of sides){
        const sway=.108+.025*sin(t*3+s);
        const ear=(a,w,u,v)=>[s*(.151+sway*a)+w*u,y+.185+.489*a,z+.043+w*.78*v];
        let last;
        const rings=detail?[[0,.057],[.29,.086],[.61,.112],[.8,.102],[.92,.075],[.98,.045],[1,0]]
          :[[0,.061],[.5,.114],[.83,.098],[1,0]];
        for(const [a,w] of rings){
          const ring=[],n=detail?10:6;
          for(let j=0;j<n;j++)ring.push(ear(a,w,sin(tau*j/n),-cos(tau*j/n)));
          if(last)for(let j=0;j<n;j++){
            const k=(j+1)%n,c=(j===0||k===0)&&a<.98?rose:pink;
            if(w)g.quad(last[j],last[k],ring[k],ring[j],c);
            else g.tri(last[j],last[k],ring[j],pink);
          }
          last=ring;
        }
        const hand=[s*.222,y-.32+s*wave*move*.064,-.109];
        beam([s*.192,y-.18,-.018],hand,.075,.055,pink,false);
        ell(...hand,.064,.064,.064,pale,1);
      }
      ell(0,y-.108,z-.189,.26,.137,.132,pale,2);
      eyes(y+.014,z,.355,.31,.059,'!572444','!f67885');
      ell(0,y-.057,z-.319,.03,.02,.018,'!ae5154',0);
      smile(y-.086,z-.326);
      bloom(-.216,y+.209,z-.16,.124);
      if(detail)bloom(.072,.245+bob,.432,.071);
      return;
    }

    if(id===2){
      // Forest cub with a sunburst mane, paired seed leaves and a bud tail.
      const y=.546+rise,z=-.159,sage='#68bf77',lime='#b6e867',fir='#28816c';
      paws(.149,[-.088,.258],fir,lime,.086);
      ell(0,.319+rise,.091,.296,.275,.349,sage,3);
      for(let j=0;j<10;j++){
        const u=tau*j/10,a=cos(u),b=sin(u);
        leaf([.21*a,y+.16*b,z],[.456*a,y+.39*b,z+.052],.122,j%2?sage:fir,fir,.084);
      }
      for(const s of sides){
        ell(.253*s,y+.181,z,.143,.149,.103,fir,1);
        ell(.264*s,y+.189,z-.045,.095,.101,.082,lime,1);
      }
      ell(0,y,z-.04,.356,.297,.311,lime,4);
      ell(0,y-.096,z-.243,.229,.123,.125,'#fff4c4',2);
      eyes(y+.017,z-.04,.356,.311,.053,'!27433f','!ffaf70');
      ell(0,y-.069,z-.375,.041,.027,.025,'!4c5943',0);
      smile(y-.102,z-.371);
      beam([0,y+.23,z],[.021,y+.411,z+.017],.044,.026,fir);
      for(const s of sides){
        leaf([.014,y+.391,z+.017],[s*.266,y+.538+s*.06*pulse,z-.021],.111,'#f1ff91',sage,.056);
        if(detail)beam([.014,y+.391,z-.016],[s*.203,y+.502+s*.05*pulse,z-.047],.01,.003,'#edf791');
      }
      const bud=[.15*sin(t*3),.536+rise,.495];
      beam([0,.26+rise,.3],bud,.065,.028,fir,false);
      ell(...bud,.096,.13,.09,'#ffcc54',1);
      if(detail)for(let i=0;i<3;i++)ell((i-1)*.103,y+.153-.03*abs(i-1),z-.304,.023,.04,.018,pale,0);
      return;
    }

    if(id===3){
      // Spring otter carrying a pearl from the glacial lake.
      const y=.638+rise,z=-.09,blue='#409bd7',azure='#235aa7',aqua='#84edff';
      paws(.137,[.036],azure,blue,.092,1);
      const wag=.13*sin(t*2.8);
      tail([[0,.271,.168,.102,.113],[.031,.161,.431,.136,.085],[wag,.115,.653,.125,.059],
        [wag+.045,.2+.037*pulse,.859,0,0]],[blue,azure,aqua]);
      ell(0,.371+rise,.016,.241,.314,.233,blue,3);
      ell(0,.363+rise,-.084,.19,.244,.162,pale,2);
      for(const s of sides){
        ell(s*.274,y+.157,z+.008,.113,.105,.076,azure,1);
        ell(s*.282,y+.16,z-.034,.074,.072,.055,aqua,1);
        beam([s*.196,y-.221,-.056],[s*.126,y-.318,-.24],.081,.055,blue);
        ell(s*.112,y-.323,-.24,.064,.067,.073,pale,1);
      }
      ell(0,y,z,.361,.298,.292,blue,4);
      ell(0,y-.077,z-.125,.317,.176,.181,pale,3);
      for(const s of sides)ell(.078*s,y-.076,z-.268,.11,.079,.067,snow,1);
      eyes(y+.022,z,.361,.292,.053,dark,'!ffaa93');
      ell(0,y-.052,z-.332,.048,.035,.033,'!313454',1);
      smile(y-.107,z-.332);
      if(detail)for(const s of sides)for(const d of sides){
        beam([s*.129,y-.09,z-.314],[s*.327,y-.078+d*.038,z-.299],.008,.003,pale,false);
      }
      const py=y-.33+.015*pulse;
      ell(0,py,-.254,.098,.104,.092,'#62f5ff',2);
      star(-.018,py+.018,-.35,.056,light);
      if(detail)g.glow(0,py,-.33,'#85faff',.17);
      for(let i=0;i<3;i++)ell((i-1)*.062,y+.276+.02*sin(t*2.9+i),z,.046,.068,.059,aqua,1);
      return;
    }

    if(id===4){
      // Lantern sparrow with folded, gradient flight feathers.
      const flap=sin((9+move*6)*t),y=.685+.083*sin(t*3.9)+.02*flap;
      const red='#fa4a39',flame='#ff782c',gold='#ffce40',wine='#b93247';
      for(const s of sides){
        const b=[s*.423,y-.048+.175*flap,-.002];
        beam([s*.153,y-.065,.02],b,.109,.073,red,false);
        for(let j=0;j<4;j++){
          const yy=y+.107+.318*flap;
          leaf([s*.192,y-.08,.017+j*.022],[s*(.739-.057*j),yy-.096*j,.032+j*.094],
            .069, j===0?red:j===3?wine:flame,j%2?gold:red,.049);
        }
        beam([s*.087,y-.24,-.04],[s*.116,y-.333,.02],.034,.033,'#a24c31');
        ell(s*.116,y-.353,.014,.059,.039,.08,'#ffc738',1);
        beam([s*.035,y-.137,.206],[s*.148,y-.203,.58],.089,0,wine);
        leaf([s*.004,y+.238,-.147],[s*.105,y+.408+s*.019*pulse,-.025],.059,flame,red);
      }
      beam([0,y-.185,.224],[0,y-.286,.684],.086,0,gold);
      ell(0,y-.103,.044,.266,.229,.259,flame,3);
      ell(0,y-.13,-.086,.218,.205,.197,'#ffdb82',2);
      ell(0,y+.083,-.08,.302,.268,.273,red,4);
      for(const s of sides){
        ell(s*.095,y+.056,-.219,.169,.163,.133,pale,2);
        if(detail)beam([s*.196,y+.06,-.115],[s*.391,y+.096,-.056],.061,0,gold);
      }
      eyes(y+.095,-.087,.302,.29,.049,'!53243b','!ffac4f');
      beam([0,y+.009,-.331],[0,y-.025,-.454],.069,0,gold);
      star(0,y+.259,-.29,.054,amber);
      return;
    }

    if(id===5){
      // Moon moth. Shifting wing folds and a pair of drifting lantern antennae.
      const y=.681+.079*sin(t*3.7),f=sin((5.5+move*4)*t);
      const plum='#673ea2', lilac='#b58de9', rose='#fca7df', milk='#ffeaff';
      for(const s of sides){
        const a=[s*.096,y-.037,.069], b=[s*.407,y+.43,.113+f*.155];
        const u=[s*.669,y+.453,.186+f*.255],v=[s*.66,y+.241,.196+f*.25];
        const d=[s*.493,y+.009,.133+f*.179],p=[s*.419,y+.211,.066+f*.146];
        g.tri(a,b,p,lilac);g.tri(b,u,p,rose);g.tri(u,v,p,plum);
        g.tri(v,d,p,'#9465ca');g.tri(d,a,p,'#d9beff');
        const c=[s*.23,y-.371,.064+f*.094],h=[s*.469,y-.333,.129+f*.164];
        const m=[s*.577,y-.134,.163+f*.218],q=[s*.375,y-.176,.055+f*.158];
        g.tri(a,d,q,lilac);g.tri(d,m,q,rose);g.tri(m,h,q,plum);g.tri(h,c,q,'#8558c5');g.tri(c,a,q,'#d7affe');
        leaf(c,[s*.367,y-.537,.153+f*.112],.052,rose,plum);
        star(p[0],p[1],p[2]-.051,.082,amber);
        star(p[0],p[1],p[2]+.058,.082,amber);
        ell(...q,.049,.049,.051,mint,1);
        beam([s*.096,y+.174,-.102],[s*.251,y+.377+.014*pulse,-.079],.016,.01,plum,false);
        const tip=[s*.251,y+.377+.014*pulse,-.079];
        ell(...tip,.045,.045,.045,amber,1);
        if(detail)g.glow(...tip,'#ffe19f',.136);
        ell(s*.058,y-.281,-.035,.042,.062,.043,plum,1);
        ell(s*.139,y-.193,-.146,.048,.072,.041,milk,1);
      }
      ell(0,y-.143,.021,.148,.206,.146,plum,3);
      ell(0,y-.157,-.041,.112,.163,.094,rose,2);
      for(let j=-2;j<=2;j++)ell(j*.069,y-.079,-.147,.062,.078,.056,milk,1);
      ell(0,y+.056,-.051,.264,.225,.226,lilac,4);
      ell(0,y+.022,-.163,.209,.161,.132,milk,2);
      eyes(y+.055,-.066,.261,.243,.041,'!3e2c66','!f9adce');
      smile(y-.014,-.293);
      star(0,y+.191,-.244,.058,light);
      return;
    }

    if(id===6){
      // Snow fawn, a staggered trot and golden branches gilded at the tips.
      const y=.767+rise,z=-.191, tan='#f2b34f', coat='#fff6d8',toast='#be7044',gold='#ffc939';
      for(const s of sides)for(let j=0;j<2;j++){
        const a=s*(j?1:-1),x=.136*s,d=j?.265:-.119;
        const zz=d+move*.097*wave*a,h=.064+move*.127*max(0,a*step);
        beam([x,.47+rise,d],[x,h,zz],.078,.044,coat);
        ell(x,h,zz-.014,.059,.063,.081,toast,1);
      }
      ell(0,.449+rise,.077,.224,.208,.342,tan,3);
      beam([0,.396+rise,-.152],[0,y,-.201],.171,.134,coat);
      beam([0,.515+rise,.314],[.028*pulse,.655+rise,.522],.093,0,coat);
      for(const s of sides){
        const root=[s*.156,y+.139,z];
        const fork=[s*.237,y+.395,z+.012],tip=[s*.191,y+.512,z+.016];
        beam(root,fork,.038,.025,gold);
        beam(fork,tip,.025,.013,gold);
        beam([s*.214,y+.327,z],[s*.342,y+.463,z-.028],.023,.011,gold);
        ell(...tip,.031,.038,.03,amber,0);
        if(detail)g.glow(...tip,'#ffe5a2',.097);
        leaf([s*.171,y+.07,z],[s*.502,y+.233,z+.038],.103,toast,tan,.066);
        leaf([s*.219,y+.098,z-.052],[s*.45,y+.21,z-.017],.062,coat,'#ffa58d');
        if(detail)for(let j=0;j<3;j++)ell(s*(.202-j*.013),.511+rise+.02*(j%2),.07+j*.087,.026,.03,.029,snow,0);
      }
      ell(0,y,z,.307,.268,.286,coat,4);
      ell(0,y+.116,z+.02,.286,.179,.254,tan,3);
      ell(0,y-.087,z-.202,.164,.108,.13,snow,2);
      eyes(y+.017,z,.307,.286,.053,'!522b32','!f59778');
      ell(0,y-.073,z-.327,.039,.027,.023,dark,1);
      smile(y-.104,z-.333);
      star(0,y+.154,z-.244,.062,'!fff8aa');
      ell(0,y-.232,z-.044,.182,.05,.155,'#fa625f',1);
      beam([0,y-.248,z-.141],[0,y-.293,z-.186],.028,.022,toast);
      ell(0,y-.299,z-.188,.047,.054,.047,gold,1);
      return;
    }

    // Star wyrm. A forked silhouette, long luminous tail and beating webbed wings.
    const y=.679+rise,z=-.11,navy='#343572',indigo='#5755aa',cyan='#79efff',violet='#a477ef';
    const beat=sin(t*(3.46+move*4))*.124;
    const wag=.167*sin(t*2.6);
    paws(.165,[.049],navy,indigo,.103,1);
    tail([[0,.262,.13,.164,.156],[.016,.223,.408,.136,.136],[wag,.284,.623,.098,.062],
      [wag+.066,.443+.051*pulse,.771,.032,.044],[wag+.078,.544+.051*pulse,.83,0,0]],
      [indigo,navy,violet,cyan]);
    star(wag+.075,.547+.051*pulse,.838,.098,mint,5);
    if(detail)g.glow(wag+.075,.547+.051*pulse,.838,'#52eeff',.21);
    for(const s of sides){
      const a=[s*.107,.423+rise,.158],b=[s*.47,.786+rise+beat,.18];
      const tip=[s*.72,.824+rise+beat*1.3,.236];
      const u=[s*.57,.548+rise+beat,.215],v=[s*.636,.391+rise+beat,.193];
      const q=[s*.425,.377+rise+beat,.254],r=[s*.399,.255+rise+beat,.258];
      g.tri(a,b,r,navy);g.tri(r,b,q,indigo);g.tri(q,b,v,violet);g.tri(v,b,u,indigo);
      g.tri(u,b,tip,violet);
      beam(a,b,.044,.031,navy,false);beam(b,tip,.037,0,cyan);
      if(detail){
        beam(b,q,.017,.012,navy,false);
        star(s*.453,.492+rise+beat,.175,.052,mint);
        star(s*.453,.492+rise+beat,.273,.052,mint);
      }
      const horn=[s*.308,y+.434,z+.122];
      beam([s*.204,y+.122,z],horn,.085,0,cyan);
      leaf([s*.255,y+.018,z],[s*.481,y+.212,z+.082],.101,indigo,navy,.044);
      beam([s*.14,y-.192,-.031],[s*.275,y-.354+.061*step*s,-.122],.077,.055,indigo);
      ell(s*.275,y-.354+.061*step*s,-.122,.062,.062,.062,cyan,1);
    }
    ell(0,.374+rise,.029,.254,.269,.249,indigo,3);
    ell(0,.346+rise,-.071,.192,.22,.177,cyan,2);
    ell(0,y,z,.357,.31,.312,indigo,4);
    ell(0,y-.106,z-.199,.181,.101,.154,'#a9ccff',2);
    eyes(y+.013,z,.357,.311,.061,'!161940','!ae8aff');
    if(detail)for(const s of sides)ell(s*.044,y-.088,z-.345,.016,.01,.012,navy,0);
    smile(y-.134,z-.343);
    star(0,y+.126,z-.292,.071,mint);
    for(let j=0;j<3;j++){
      const yy=y+.285-j*.073,d=z+.013+j*.139;
      beam([0,yy-.097,d],[0,yy+.117-j*.028,d+.078],.079,0,j%2?violet:cyan);
    }
  };
})();
