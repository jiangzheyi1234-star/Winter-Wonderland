// Eight residents of the valley. Local -Z is the nose, Y=0 the soles.
// The journal, encounters and overworld all use these same articulated models.
(() => {
  'use strict';
  const {sin,cos,abs,max,sqrt,atan2,PI}=Math, sides=[-1,1], tau=2*PI;
  const near=[[6,3],[8,4],[10,6],[12,7],[14,8]];
  const far=[[4,2],[5,3],[6,3],[7,4],[8,4]];

  // Keep stride continuity as a companion accelerates. No phase advances on
  // redraw, and a journal thumbnail never touches a live animal's state.
  const foxSteps=new WeakMap();
  function foxCycle(gait,stride,t){
    if(!Number.isFinite(gait?.distance))return {cycle:Number.isFinite(gait?.phase)?gait.phase/tau:t*1.56};
    const d=gait.distance;
    let state=foxSteps.get(gait);
    if(!state||d<state.distance||d-state.distance>.36){
      state={distance:d,stride,cycle:d/stride,pads:[]};
      foxSteps.set(gait,state);
    }
    const travel=d-state.distance;
    state.cycle+=2*travel/(stride+state.stride);
    state.stride=stride;state.distance=d;
    state.cycle-=Math.floor(state.cycle);
    return state;
  }

  window.drawSpirit=function drawSpirit(g,id,t,move=0,detail=true,gait){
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
      // A snow fox in its winter coat. The short fur on the face and legs
      // follows the underlying planes, with longer guard hairs on the ruff
      // and brush. The journal and field use the same silhouette.
      const fox=g.local(0,-.026,0).mat('fur'),wool=fox.mat('fabric');
      const cream=[255,247,228],oat=[240,219,194],white=[255,254,246];
      const gray=[205,202,202],chestnut=[138,89,64],umber=[69,51,48],ink=[47,39,42];
      const mix=(a,b,r)=>[a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r,a[2]+(b[2]-a[2])*r];
      const clamp=v=>Math.min(1,max(0,v));
      const ease=v=>v*v*(3-2*v);
      const speed=Number.isFinite(gait?.speed)?max(0,gait.speed):.84*move;
      const moving=gait?ease(clamp((speed-.025)/.49)):move;
      const trot=ease(clamp((speed-.56)/.97)),run=ease(clamp((speed-2.1)/1.87));
      const length=Math.min(1.28,.452+.127*speed+.072*max(0,speed-1.7));
      const {cycle,distance,pads}=foxCycle(gait,length,t);
      const contact=(.276-.025*trot+.047*run)/length;
      const beat=tau*(cycle-contact*.5+.082*run);
      const center=.006*pulse+moving*(.012-(.011+.01*trot+.014*run)*cos(2*beat));
      const pitch=moving*(-(.008+.046*run)*cos(beat)+.003*sin(2*beat));
      const bob=center+pitch,rump=center-pitch;
      const breathe=.011*sin(2.22*t)*(1-.55*moving);
      // Stitch two neighbouring sections, sharing position and colour at
      // their common edge. A collapsed end ring makes a single point.
      function loft(mesh,count,rows,vertex){
        let prev;
        for(let i=0;i<rows.length;i++){
          const row=[];
          for(let j=0;j<count;j++){
            const a=tau*j/count;
            const [x,y,z,c]=vertex(rows[i],cos(a),sin(a),i,a);
            row.push([mesh.p(x,y,z),c]);
          }
          if(prev)for(let j=0;j<count;j++){
            const k=(j+1)%count;
            const [a,A]=prev[j],[b,B]=prev[k],[c,C]=row[k],[d,D]=row[j];
            if(rows[i-1][3])mesh.sink.add(a,b,c,A,B,C,mesh.kind);
            if(rows[i][3])mesh.sink.add(a,c,d,A,C,D,mesh.kind);
          }
          prev=row;
        }
      }
      const across=([x,y,z,w,h,c],u,v)=>[x+w*u,y,z+h*v,c];
      const lock=(mesh,a,b,c,w,col)=>{
        mesh.beam(a,b,w,w*.58,col,5,false);
        mesh.beam(b,c,w*.59,0,col,5,false);
      };
      // Four staggered footfalls at a walk, diagonal pairs at a trot, then
      // a leading and a trailing foot in each pair as the fox bounds.
      for(const s of sides)for(let back=0;back<2;back++){
        const x=s*(back?.108:.115),z=back?.256:-.224;
        const hip=back?rump:bob;
        const u=(cycle+(s>0?.5-.336*run:0)+back*(.274+.212*trot+.014*run))%1;
        const v=clamp((u-contact)/(1-contact));
        // Travel is measured in metres. While planted, the local paw moves
        // backwards by exactly the distance covered by the body. At toe-off
        // a short follow-through rounds both ends of the return stroke.
        const recoil=v*(1-v)*(1-2*v)**5;
        const offset=u<contact?u-contact*.5:contact*(.5-ease(v))+(1-contact)*recoil;
        const swing=moving*length*offset/.69;
        let lift=moving*(.092+.032*trot+.051*run)*(16*v*v*(1-v)*(1-v))*(1.24-.48*v);
        const rest=z+(back?.057:-.01)+s*.019*(1-moving)+(back?1:-1)*moving*(.017+.019*run);
        let foot=rest+swing;
        // Changing the stride length or the lead foot during a planted
        // step must not pull the paw along. Hold its distance marker and
        // absorb the correction in the next swing, lifting off at full reach.
        if(pads){
          const id=(s>0?2:0)+back,d=distance/.69;
          const pad=pads[id]??={};
          if(!moving||v===0&&!pad.down){
            pad.anchor=foot-d;pad.shift=0;pad.lift=0;
          }
          pad.down=v===0||!moving;
          if(pad.down){
            const here=pad.anchor+d,delta=here-foot;
            const roll=ease(clamp((here-rest-.215)/.075));
            pad.shift=delta*moving*(1-roll);
            pad.lift=.041*roll+.17*moving*(1-moving)*clamp(abs(delta)*14);
          }
          foot+=(pad.shift||0)*(1-ease(v));
          lift+=(pad.lift||0)*(1-ease(v));
        }
        const bend=z+.58*(foot-rest)+(back?-.037-.22*lift:.055+.18*lift);
        const ankle=foot+(back?.039:.017)+(back?.14:-.32)*lift;
        const paw=x+s*(back?-.009:.014)*moving;
        const leg=[
          [x,.523+hip,z,.078,.093,cream],
          [x,.408+hip,z+.17*swing,back?.111:.092,back?.141:.101,cream],
          [x,.29+hip*.57+lift*.49,bend,back?.084:.063,back?.103:.067,white],
          [(x+paw)*.5,.247+hip*.35+lift*.53,.57*bend+.43*ankle,.061,back?.078:.055,cream],
          [paw,.21+hip*.14+lift*.55,ankle,.056,back?.065:.051,gray],
          [paw,.175+lift*.7,ankle,.047,.048,chestnut],
          [paw,.099+lift,foot+.01,.04,.044,umber],
          [paw,.071+lift,foot-.011,.047,.056,umber],
          [paw,.036+lift,foot-.026,.054,.077,umber],
          [paw,.007+lift,foot-.031,.046,.066,ink],
          [paw,lift,foot-.036,0,0,ink]
        ];
        // Rotate the fur sections with the shin so an extended hind leg
        // keeps its thickness even when the hock folds under the body.
        for(let k=1;k<=6;k++){
          const a=leg[k-1],b=leg[k+1];
          const angle=moving*(k===1||k===6?.45:.89)*atan2(b[2]-a[2],max(.03,a[1]-b[1]));
          leg[k].push(sin(angle),cos(angle));
        }
        loft(fox,detail?9:5,leg,([x,y,z,w,d,c,sy=0,sz=1],u,v)=>[x+w*u,y+d*v*sy,z+d*v*sz,c]);
        if(detail)fox.ell(paw,.033+lift,foot-.071,.052,.031,.053,'#4a3736',8,3);
      }
      // A long ribcage, a lifted waist, and a slightly rounder haunch.
      loft(fox,detail?16:8,[
        [0,.465,-.413,0,0],[0,.456,-.383,.108,.114],[0,.458,-.285,.19,.198],
        [0,.464,-.175,.213,.218+breathe],[0,.465,-.056,.195,.201+breathe],
        [0,.472,.056,.187,.168],[0,.477,.183,.199,.167],
        [0,.462,.287,.21,.19],[0,.451,.372,.172,.159],
        [0,.447,.434,.105,.115],[0,.429,.476,0,0]
      ],([x,y,z,w,d],u,v)=>[x+w*u,y+bob+(rump-bob)*ease(clamp((z+.28)/.56))+d*v,z,
        v>0?mix(cream,oat,v*v*.95):mix(cream,gray,-v*.49)]);
      // The chest and ruff continue up into the jaw.
      loft(fox,detail?14:7,[
        [0,.236+bob,-.29,0,0,gray],
        [0,.32+bob,-.311,.125,.103,white],
        [0,.424+bob,-.289,.18,.177,white],
        [0,.554+bob,-.283,.193,.198,cream],
        [0,.657+bob,-.314,.179,.177,oat],
        [0,.759+bob,-.345,.128,.146,cream],
        [0,.812+bob,-.361,0,0,cream]
      ],across);
      if(detail)for(const s of sides)for(let j=0;j<3;j++){
        const y=.53+bob-.039*j,z=-.311+.097*j;
        lock(fox,[s*.13,y+.021,z],[s*.184,y-.038,z+.05],
          [s*(.235-.006*j),y-.102,z+.118],.046,'#fff7ec');
      }

      // The tail bends in two directions. Its local cross section stays
      // perpendicular to the curve, even during a change of stride.
      const plume=u=>[
        (-.621+.297*moving+.158*run)*u*u+.132*u*u*sin(2.12*t-u*1.82)+moving*.071*u*sin(beat-u*2.85),
        .467+rump*(1-u)-(.173-.063*moving)*sin(PI*u)+.146*u*u+.061*u*u*sin(t*1.86-1.2)
          +moving*u*(.048+.034*cos(beat-3*u)-.042*run),
        .324+u*(1.28-(.64-.18*moving-.079*run)*u)
      ];
      const rows=[],rings=detail?16:8;
      for(let i=0;i<=rings;i++){
        const u=i/rings,p=plume(u),a=plume(u-.005),b=plume(u+.005);
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        const f=Math.hypot(dx,dz),m=Math.hypot(f,dy);
        const w=i===rings?0:.095*(1-u)+.147*max(0,sin(PI*u**1.27))**.79;
        rows.push([p,[dz/f,0,-dx/f],[-dx*dy/f/m,f/m,-dz*dy/f/m],w,u]);
      }
      function brush([p,n,v,w,u],a,b,i,angle=0,flare=1){
        const k=w*flare*(1+.024*sin(5*angle-u*8)+.021*sin(8*angle+u*2));
        const tip=ease(clamp((u-.53+.055*sin(5*angle))/.35));
        const tone=mix(mix([206,191,184],[244,220,194],clamp(.56+.6*b)),white,tip);
        return [p[0]+k*(n[0]*a+v[0]*b),p[1]+k*v[1]*b,p[2]+k*(n[2]*a+v[2]*b),tone];
      }
      loft(fox,detail?14:7,rows,brush);
      if(detail)for(let i=0;i<19;i++){
        const j=3+(i*7)%10,phi=i*2.4-.17;
        const point=(k,v,r)=>brush(rows[k],cos(v),sin(v),k,v,r).slice(0,3);
        const a=point(j,phi-.23,.955),b=point(j,phi+.23,.955);
        const crest=point(j+1,phi,1.052),tip=point(j+3,phi+.124,1.175);
        const c=j<9?'#f3e2cb':'#fff7e8';
        fox.tri(a,b,crest,c);fox.tri(a,crest,tip,c);fox.tri(b,tip,crest,c);
      }

      // One dark red cord, tied close to the right side of the ruff.
      const loop=[];
      for(let j=0;j<3;j++)loop.push([0,.521+bob+.018*j,-.28,.201,.202,
        j===1?[164,44,42]:[123,24,33]]);
      loft(wool,detail?18:10,loop,([x,y,z,w,d,c],u,v)=>[x+w*u,y+.057*v,z+d*v,c]);
      const knot=wool.local(.176,.572+bob,-.174,-.46);
      knot.ell(0,0,0,.044,.035,.034,'#97212b',8,4);
      if(detail)for(const s of sides){
        const bend=.015*sin(3*t+s)+moving*(.029+.012*sin(2*beat-.8));
        const end=s<0?.11:.168;
        const side=knot.local(0,0,0,.24*s);
        side.quad([0,-.008,-.012],[.014,.01,.018],[.055,-end*.36,.049+bend],
          [.053,-end*.43,.008+bend],'#b62a30');
        side.quad([.053,-end*.43,.008+bend],[.055,-end*.36,.049+bend],
          [.061,-end,.063+bend+s*.046],[.058,-end+.011,.014+bend+s*.046],'#8b222f');
      }
      // Turn towards the traveler in short glances. The ear tips swivel
      // independently, with a brief flick between the slower movements.
      const listen=ease(clamp((sin(.71*t-.57)-.27)*1.52))*(1-moving);
      const turn=.055*sin(t*1.9)+1.21*listen;
      const nod=bob*.72+breathe+.015*listen-.031*run;
      const head=fox.local(.061*listen,.714+nod,-.366-.049*run,turn);
      loft(head,detail?20:10,[
        [0,-.07,-.346,0,0,0],[0,-.074,-.328,.051,.039,.043],
        [0,-.077,-.299,.071,.055,.057],[0,-.068,-.25,.09,.064,.072],
        [0,-.041,-.215,.119,.093,.103],[0,-.014,-.174,.165,.128,.138],
        [0,.001,-.139,.19,.15,.157],[0,.005,-.078,.214,.174,.18],
        [0,.002,0,.228,.191,.188],[0,.001,.069,.217,.176,.177],
        [0,-.012,.127,.179,.151,.148],[0,-.018,.17,.11,.094,.106],
        [0,-.027,.195,0,0,0]
      ],([x,y,z,w,top,chin],u,v)=>[x+u*w*(1-.077*v),y+v*(v>0?top:chin),z,
        mix(white,[242,213,177],clamp(.89*v+.18)*clamp((z+.32)*6))]);
      loft(head,detail?12:6,[
        [0,-.087,-.342,0,0,ink],[0,-.062,-.342,.034,.019,ink],
        [0,-.047,-.338,.041,.023,ink],[0,-.032,-.332,.031,.021,umber],
        [0,-.027,-.329,0,0,[75,65,63]]
      ],across);
      for(const s of sides){
        const eye=head.local(s*.11,.002,-.208,s*.69);
        const open=detail?1-.917*ease(clamp((sin(1.63*t)-.967)*34)):1;
        eye.ell(0,0,0,.039,.037*open,.018,'#332529',detail?10:6,detail?5:3);
        if(detail&&(open>.36||gait?.keepEyeMesh)){
          // Shape keys need the same corners on every frame. Park the
          // omitted iris and glint inside the closed eye during export.
          const k=open>.36?1:.001;
          eye.ell(0,-.012*k,-.009*k,.027*k,.02*open*k,.013*k,'#a86634',9,5);
          eye.ell(-s*.003*k,.005*k,-.016*k,.021*k,.025*open*k,.01*k,'#221d24',9,5);
          eye.ell(-s*.01*k,.014*open*k,-.025*k,.008*k,.008*k,.004*k,'#fffbeb',7,4);
        }
        if(detail){
          eye.beam([s*.021,.008*open,-.004],[s*.061,.028*open,.014],.013,0,'#433033',6,false);
          eye.beam([-s*.023,.058,.022],[s*.044,.055,.032],.01,.001,'#dcc2a0',5,false);
          const mouth=[[0,-.082,-.347],[s*.024,-.096,-.342],[s*.048,-.102,-.33],
            [s*.068,-.098,-.3],[s*.087,-.091,-.252]];
          for(let j=1;j<mouth.length;j++)
            head.beam(mouth[j-1],mouth[j],.0038,j===4?.001:.0038,'#694a46',5,false);
          for(let j=0;j<3;j++){
            const y=-.025-j*.044;
            lock(head,[s*.157,y,-.058+j*.021],[s*.222,y+.001,.004+j*.018],
              [s*(.275-j*.014),y+.034-j*.024,.065+j*.021],.053-.005*j,'#fffbef');
          }
        }
        const tick=max(0,sin(t*2.17+1.7*s))**18;
        const flick=.008*sin(3*t+s)+.051*tick;
        loft(head,detail?12:7,[
          [.062,.137,.023,.096,.068,cream],
          [.118,.146,.018,.102,.076,cream],
          [.17,.16,.024,.093,.065,oat],
          [.222,.172,.034,.078,.054,oat],
          [.266,.187,.041,.061,.045,chestnut],
          [.315,.207,.052,.041,.032,umber],
          [.361,.228,.064,.02,.014,ink],
          [.39,.236,.076,0,0,ink]
        ],([y,x,z,w,d,c],u,v,i)=>{
          const k=i/7,inner=v<-.55&&i>0&&i<6;
          const color=inner?(i>4?[165,101,85]:[226,157,130]):c;
          return [s*(x+w*u+flick*k),y-.032*tick*k,z+d*v+(.034*moving+.056*run)*k+
            .022*s*k*listen+.22*w*u,color];
        });
        if(detail)for(let j=0;j<3;j++){
          const x=s*(.107+.032*j);
          lock(head,[x,.121,-.031],[x+.009*s,.156,-.048],
            [x+.033*s,.203-.022*abs(1-j),-.015],.024,'#fff8e7');
        }
      }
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
