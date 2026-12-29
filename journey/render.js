// Shared, double-sided triangle format. Clears to transparent so the same
// moving sky can sit behind either renderer. World units are metres.
window.adventureRenderer = function adventureRenderer(canvas, force2d) {
  'use strict';
  const near=.08;
  const gl=!force2d && canvas.getContext('webgl2', {
    alpha:true, depth:true, stencil:false,
    antialias:false
  });
  if (!gl) return software();

  function shaderProgram(vertex,fragment) {
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  // A single directional atlas covers the entire valley. Its projection is
  // shared by the light camera, the receiving surfaces and the snow bake.
  const lightProjection=`
    vec3 sunSpace(vec3 p) {
      return vec3((p.xz+vec2(-1.132,2.602)*p.y)/149.,.5-p.y/90.);
    }`;
  const depthPass=shaderProgram(`#version 300 es
    layout(location=0) in vec3 position;
    ${lightProjection}
    void main(){gl_Position=vec4(sunSpace(position),1.);}`,
    `#version 300 es
    precision mediump float;
    void main(){}`);
  const moving=shaderProgram(`#version 300 es
    layout(location=0) in vec3 position;
    uniform vec3 center;
    void main(){
      vec3 p=position-center;
      gl_Position=vec4((p.xz+vec2(-1.132,2.602)*p.y)/10.,-p.y/32.,1.);
    }`,`#version 300 es
    precision mediump float;
    void main(){}`);
  // Mirrored frustum, rendered at reduced resolution. The camera can see
  // objects above its usual field of view, including the vaulted ceiling.
  // Gently compress the distant shore in close lakeside portraits. Apply
  // the same depth-dependent projection to the scene and its mirror.
  const basinProjection=`
    uniform float basin;
    vec2 basinLens(float d){
      float nearShore=smoothstep(5.,21.,d)*(1.-smoothstep(37.,84.,d));
      float f=basin*nearShore;
      return vec2(1.-.61*f,(.633+.002*d)*f);
    }`;
  const mirror=shaderProgram(`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 tint;
    layout(location=2) in vec4 surface;
    uniform mat3 view;
    uniform vec4 projection;
    uniform vec3 eye;
    uniform float level;
    ${basinProjection}
    out vec3 light;
    out float height;
    void main(){
      vec3 v=position-eye;
      height=position.y-level;
      v.y-=2.*height;
      if(level>0.)height-=.126;
      vec3 p=view*v;
      if(basin>0.){
        vec2 k=basinLens(p.z);
        p.y=p.y*k.x+k.y;
      }
      gl_Position=vec4(p.xy*projection.xy,p.z*projection.z+projection.w,p.z);
      float key=abs(dot(surface.xyz/127.,vec3(.43,.72,-.54)));
      vec3 base=surface.w==16.?vec3(1.,.81,.74):tint/255.;
      light=base*(surface.w==13.?1.:.74+.24*key);
      if(surface.w==15.)light=mix(light,vec3(.74,.80,.87),.38);
      light=mix(light,vec3(.74,.80,.84),.5*smoothstep(9.,103.,p.z));
    }`,`#version 300 es
    precision highp float;
    in vec3 light;
    in float height;
    out vec4 result;
    void main(){
      if(height<.015)discard;
      result=vec4(light,1.);
    }`);
  const program=shaderProgram(`#version 300 es
    precision highp float;
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 tint;
    layout(location=2) in vec4 surface;
    uniform vec3 eye;
    uniform mat3 view;
    uniform vec4 projection;
    out vec3 color;
    out vec3 pos;
    out vec3 normal;
    ${basinProjection}
    flat out int material;
    void main(){
      vec3 p=view*(position-eye);
      if(basin>0.){
        vec2 k=basinLens(p.z);
        p.y=p.y*k.x+k.y;
      }
      gl_Position=vec4(p.xy*projection.xy,p.z*projection.z+projection.w,p.z);
      color=tint/255.;pos=position;normal=surface.xyz/127.;
      material=int(surface.w);
    }`,`#version 300 es
    precision highp float;
    precision highp sampler2DShadow;
    in vec3 color;
    in vec3 pos;
    in vec3 normal;
    flat in int material;
    uniform vec3 eye;
    uniform float time;
    uniform bool actors;
    uniform vec3 crown;
    uniform vec4 firSight;
    uniform sampler2DShadow atlas;
    uniform sampler2D grain;
    uniform float basin;
    uniform sampler2D facePaint;
    out vec4 result;
    ${lightProjection}
    // The diffuse sun and the blue sky are the only two outdoor sources.
    // Taps in two circles soften the penumbra at the edges of the drifts.
    float visibility(vec3 n,float facing){
      vec3 p=sunSpace(pos+n*.062)*.5+.5;
      if(max(abs(p.x-.5),abs(p.y-.5))>.491)return 1.;
      p.z-=.00024+.00023*(1.-facing);
      vec2 stepSize=1./vec2(textureSize(atlas,0));
      vec2 v=vec2(.8,.39);
      float a=2.*texture(atlas,p);
      for(int i=0;i<8;i++){
        a+=texture(atlas,p+vec3(v*stepSize*(i<4?.86:1.81),0.));
        v=mat2(-.61,.7924,-.7924,-.61)*v;
      }
      return a*.1;
    }
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noiseAt(vec2 p){return texture(grain,p/256.).r;}
    vec3 hue(vec3 c,float sat){
      return mix(vec3(dot(c,vec3(.254,.65,.096))),c,sat);
    }
    // Watercolour broken into three sizes of strokes on the mountainsides.
    vec3 mountains(vec3 c,vec3 n,float d,float facing){
      float a=atan(pos.x,-pos.z);
      vec2 st=vec2(a*244.+.36*pos.y+1.87*sin(.19*pos.y+28.*a),pos.y+1.9*cos(a*39.));
      float scarp=noiseAt(st*vec2(.27,.084));
      float seams=noiseAt(st*vec2(.81,.35));
      float scree=noiseAt(st*vec2(1.4,2.86));
      float s=.51*scarp+.25*seams+.24*scree;
      float tip=smoothstep(21.,72.,pos.y);
      float k=smoothstep(.71,.845,.395*abs(n.y)+.74*s+.21*tip+.17*c.b);
      vec3 slate=vec3(.41,.54,.66)+.17*(s-.45)+.16*(c-.58);
      vec3 snow=mix(vec3(.715,.793,.884),vec3(.992,.893,.832),smoothstep(.06,.41,facing+.25*(scarp-.52)));
      vec3 ink=mix(slate,snow+.062*(s-.55),k);
      float mist=.27+.34*smoothstep(148.,371.,d)+.22*(1.-smoothstep(4.,44.,pos.y));
      return mix(ink,mix(vec3(.818,.866,.906),vec3(.985,.845,.784),.41*smoothstep(175.,350.,d)),mist);
    }
    vec3 snowPaint(vec3 n,vec3 c,float d,float sun,int mat){
      vec2 st=pos.xz+pos.y*vec2(.46,.3);
      float body=noiseAt(st*vec2(.44,.62));
      float drift=noiseAt(st*vec2(1.64,3.18)+body*.38);
      float powder=noiseAt(st*vec2(16.9,21.3));
      float fleck=noiseAt(st*vec2(75.,87.));
      float air=.83+.17*clamp(n.y,0.,1.);
      float brush=.027*(body-.49)+.023*(drift-.5)+.025*(powder-.5)+.029*(fleck-.5);
      float warm=clamp(sun+.06*(body-.6),0.,1.);
      vec3 cloud=mix(vec3(.478,.584,.739),vec3(.686,.755,.868),body*.67);
      vec3 colour=mix(cloud*air,vec3(1.051,.919,.812),warm*.956);
      vec3 density=mix(vec3(.914,.925,.94),c,.787);
      if(mat==10)density=mix(density,vec3(.659,.654,.66),.33);
      vec3 r=colour*density*1.052;
      // A break in the thinning cloud places the mooring in a pool of
      // cool open shade, with occasional warm swathes of sun on the bank.
      float shelter=(1.-smoothstep(7.,25.,length((pos.xz-vec2(34.,-1.))*vec2(.86,1.33))));
      float reach=pos.x*.22+pos.z*.16+.52*body;
      float ridgeShadow=.5+.33*cos(reach+.37*sin(pos.z*.74))+.17*sin(pos.x*1.25+.82*pos.z);
      float overcast=shelter*(.43+.5*smoothstep(.26,.51,ridgeShadow));
      r=mix(r,density*(vec3(.58,.699,.858)+.067*body),overcast);
      r=mix(r,r*vec3(1.005,.983,.979),smoothstep(37.,54.,d));
      float band=.176*min(1.,max(0.,1.-.189*abs(pos.y)))*smoothstep(.68,.78,drift*.56+body*.44);
      r+=vec3(.081,.061,.043)*band;
      r+=brush*(1.-smoothstep(8.,52.,d));
      return r;
    }
    vec3 frozen(vec3 c,vec3 v,float d,float lit){
      vec2 xy=pos.xz;
      float wash=noiseAt(xy*vec2(.19,.57));
      float broad=noiseAt(xy*vec2(.45,2.36)+wash*1.2);
      float ice=noiseAt(xy*vec2(.77,14.)+broad*.62);
      float grain=noiseAt(xy*vec2(3.6,61.)+ice);
      float near=1.-smoothstep(4.,42.,d);
      float edge=smoothstep(.235,.65,c.r);
      vec3 soft=mix(vec3(.153,.33,.454),vec3(.566,.724,.786),.47*wash+.43*edge+.18*lit);
      vec3 r=mix(soft,vec3(.613,.745,.862),.78*(1.-near));
      float streak=smoothstep(.69,.835,.58*ice+.3*broad+.12*grain);
      r+=(.02*(ice-.5)+.045*(broad-.5)+.06*(grain-.5)+.106*streak)*near;
      r+=vec3(.111,.085,.054)*edge;
      // Slivers of windblown snow sinking into translucent turquoise ice.
      float deposit=smoothstep(.627,.771,.53*wash+.285*broad+.185*ice);
      float polished=.071*(ice-.45)+.09*(broad-.5);
      r+=polished+vec3(.24,.173,.123)*deposit;
      r*=mix(vec3(.728,.842,.971),vec3(1.),lit*.83+.136);
      if(basin>0.){
        // Wind has swept the loose snow into narrow, broken rafts.
        vec2 s=vec2(dot(xy,vec2(.857,.515)),dot(xy,vec2(.515,-.857)));
        float cloud=noiseAt(s*vec2(.77,.92));
        float sheet=noiseAt(s*vec2(.92,5.1)+cloud*.84);
        float stripe=noiseAt(s*vec2(4.89,15.44)+sheet*.74);
        float snow=smoothstep(.636,.797,.426*sheet+.409*stripe+.165*cloud);
        vec3 pool=vec3(.443,.489,.686)+.107*(cloud-.48)+.11*(sheet-.52);
        pool+=vec3(.302,.275,.204)*snow+.034*(stripe-.5);
        float side=dot(normalize(v.xz),vec2(.641,.768));
        float gleam=1./(1.+86.*side*side);
        float band=smoothstep(13.6,16.05,d)*(1.-smoothstep(16.8,18.47,d));
        float sun=noiseAt(s*vec2(8.21,10.2)+cloud*.77);
        float flare=smoothstep(.394,.738,.55*sun+.24*stripe+.21*sheet);
        pool+=vec3(.526,.303,.15)*gleam*(.166+.834*band)*(.337+1.33*flare);
        r=mix(r,pool,.92*basin);
      }
      return r;
    }
    void main(){
      int m=material;
      vec3 v=eye-pos;
      // Only obstructing branches, ornaments and gifts recede. Keep the
      // foot of the tree, the far boughs, the scene and the traveler intact.
      if(firSight.w>0.&&pos.y>.138){
        float along=dot(-v,firSight.xyz);
        float width=.77+.117*max(0.,along);
        if(along<firSight.w+.19){
          float side=dot(v,v)-along*along;
          float erase=1.-smoothstep(width*width,(width+.48)*(width+.48),side);
          erase*=1.-smoothstep(firSight.w,firSight.w+.19,along);
          if(erase>hash(gl_FragCoord.xy))discard;
        }
      }
      float d=length(v);v/=max(d,.001);
      vec3 n=normal*inversesqrt(max(dot(normal,normal),1.e-6));
      if(dot(n,v)<0.)n=-n;
      float edge=1.-clamp(dot(n,v),0.,1.);
      float rim=edge*edge*edge;
      vec3 c=color;
      const vec3 sunDir=vec3(.3864,.2484,-.8882);
      float nl=dot(n,sunDir);
      float vis=m==15?1.:visibility(n,max(0.,nl));
      float diffuse=smoothstep(-.105,.205,nl);
      float flake=diffuse*(.68+.32*max(nl,0.))*vis;
      float top=clamp(n.y*.5+.5,0.,1.);
      float gray=dot(c,vec3(.25,.64,.11));
      if(m==16){
        vec3 skin=texture(facePaint,clamp(color.xy,.001,.999)).rgb;
        // Soft warm key on the animated face. Use the skin chart for
        // the jaw turn, keeping the eyes, mouth and fine inks independent.
        float painted=step(.92,color.x)+step(.69,color.y);
        float temple=abs(color.x-.447);
        float chin=smoothstep(.599,.695,color.y+.16*temple);
        float turn=smoothstep(.267,.392,temple);
        float wrap=smoothstep(-.48,.58,dot(n,vec3(-.5,.57,-.645)));
        vec3 tint=mix(vec3(.872,.856,.898),vec3(.953,.941,.938),.33+.65*wrap);
        tint*=mix(vec3(1.),vec3(.913,.836,.865),min(.8,chin*.61+.31*turn));
        float flank=smoothstep(.58,.89,edge)*smoothstep(-.14,.5,nl)*smoothstep(.12,.28,temple);
        vec3 eyeInk=mix(skin,vec3(dot(skin,vec3(.24,.52,.24))),.128);
        c=mix(skin*tint+vec3(.089,.064,.034)*flank,eyeInk*vec3(.904,.903,.923),min(1.,painted));
        c+=.005;
        // UV-gated contour on the tapered cheek and the curved pinna.
        // Do not outline the painted sclera, eyelashes or lip geometry.
        float jawInk=smoothstep(.76,.96,edge)*smoothstep(.32,.53,color.y);
        float earInk=smoothstep(.58,.94,edge)*(1.-smoothstep(.104,.137,color.x));
        float rimInk=max(jawInk,earInk*.79)*(1.-min(1.,painted));
        c=mix(c,vec3(.255,.161,.19),.83*rimInk);
      }else if(m==19||m==20){
        // Soft grain on the quarters, a clear finish over the separate
        // toe cap. The long reflection moves with the foot and camera.
        vec3 reflected=reflect(-v,n);
        float facing=smoothstep(-.49,.79,nl)*(.53+.47*vis);
        float polish=m==20?1.:0.;
        float horizon=reflected.y+.065*reflected.x;
        float snow=1.-smoothstep(-.83,.22,horizon);
        float sky=smoothstep(-.16,.64,horizon);
        float softbox=smoothstep(.08,.42,horizon)*(1.-smoothstep(.52,.89,horizon));
        float window=dot(reflected,vec3(.637,.70,-.321));
        float catchlight=smoothstep(.883,.997,window);
        vec3 fill=mix(vec3(.62,.66,.84),vec3(.98,.964,.938),facing);
        c=color*fill*(.82+.17*top);
        float reflectedLight=.067*sky+.069*snow+.069*softbox+.144*catchlight;
        float grazing=.24+.76*edge*edge;
        c+=vec3(.845,.906,.99)*reflectedLight*(.23+.77*polish)*(.68+grazing);
        float line=smoothstep(.37,.46,horizon)*(1.-smoothstep(.47,.565,horizon));
        c+=vec3(.146,.128,.125)*line*polish*(.20+.8*catchlight);
        // A narrow, broken strip of warm sky. Avoid a painted circular
        // highlight fixed in the middle of both shoes.
        float glint=dot(reflected,normalize(vec3(-.54,.81,.19)));
        float arc=reflected.y+.115*reflected.z;
        float strip=smoothstep(.77,.825,arc)*(1.-smoothstep(.862,.909,arc));
        c+=vec3(.42,.387,.34)*strip*smoothstep(.804,.994,glint)*polish;
        c+=vec3(.12,.122,.14)*smoothstep(.91,.996,glint)*polish;
        c+=vec3(.093,.075,.048)*rim*facing;
      }else if(m==18){
        // Brushed double-face melton. Both coordinates are attached to
        // the pattern pieces, so the granular fibre never swims over a fold.
        vec2 code=(color.gb-color.rr)*255.;
        float hide=1.-step(-42.,code.x);
        float pile=(1.-step(-21.,code.x))-hide;
        float ivory=1.-step(-5.,code.x)-pile-hide;
        vec2 offset=vec2(3.,10.)+ivory*vec2(-18.,-42.)+hide*vec2(-61.,-97.)+pile*vec2(-30.,-66.);
        vec2 uv=(code-offset)/.375;
        float shade=color.r-(ivory*88.+hide*54.+pile*109.)/255.;
        vec2 nap=uv*vec2(271.,198.);
        float footprint=max(length(dFdx(nap)),length(dFdy(nap)));
        float fibres=noiseAt(nap)*.47+noiseAt(nap.yx*2.22)*.29+noiseAt(nap*.41)*.24;
        float napLight=1.-smoothstep(.41,1.96,footprint);
        float p=(fibres-.5)*(.021+.106*napLight);
        vec2 grainDir=mat2(.83,.55,-.55,.83)*nap;
        float fleck=noiseAt(grainDir*vec2(.52,1.79))-.5;
        p+=fleck*.052*(1.-smoothstep(.6,2.43,footprint));
        // Broad fill from the snow, a clean turn under each fold and one
        // small warm edge. Steer the cutoff by the sewn-in shade value:
        // even on the lit side valleys remain legible as the camera moves.
        float fold=clamp((shade-.41)*3.5,-.37,.21);
        float key=nl*.62+n.y*.33+.31*dot(n,vec3(.79,.45,-.36));
        float sun=smoothstep(-.42,.63,key+.18*fold)*(.65+.35*vis);
        float cut=smoothstep(-.105,.059,key+.83*fold+.17*(vis-1.));
        float slope=smoothstep(.25,.84,n.y);
        vec3 dye=mix(vec3(.784,.794,.833),vec3(1.156,1.11,1.062),sun*.57+.262*cut+.113*top+.054*slope);
        vec3 base=mix(vec3(shade,shade+.009,shade+.016),vec3(.877,.807,.724)*pow(max(.01,shade/.411),.83),ivory);
        if(hide>.5){
          base=vec3(.647,.389,.249)*pow(max(.02,shade/.411),.97);
          base+=vec3(.061,.043,.032)*pow(max(0.,dot(reflect(-v,n),vec3(-.31,.82,-.473))),11.);
        }else if(pile>.5){
          base=vec3(.900,.814,.680)*pow(max(.02,shade/.411),.89);
          p+=(noiseAt(nap*.20)-.5)*.093+(noiseAt(nap*.47)-.5)*.053;
        }
        // Brushed wool: a soft band on grazing shoulders, cooler reflected
        // snow on the underside. Keep the facing plane matte even at sunset.
        float velvet=pow(clamp(edge,0.,1.),2.7)*smoothstep(-.35,.66,key+.22*fold);
        float valley=1.-smoothstep(-.34,-.045,fold);
        c=(base+p*(.5+.26*sun))*dye;
        c+=vec3(.061,.058,.055)*velvet;
        c+=vec3(.004,.012,.026)*max(0.,-n.y)*(.86-.55*sun);
        c*=1.-vec3(.065,.046,.022)*valley;
        c*=1.-.094*smoothstep(.59,.97,edge);
        float glow=smoothstep(.145,.68,nl+.35*n.y)*(.43+.57*vis);
        c+=vec3(.133,.092,.069)*glow*(.69*rim+.31*smoothstep(.42,.9,edge)+.25*slope);
      }else if(m==17&&color.r-color.g>.027&&color.r-color.g<.055){
        // Ivory worsted serge. The press line has a narrow light ridge
        // with a cooler, broader falloff on its inner face.
        vec2 uv=((color.gb-color.rr)*255.+vec2(10.,27.))/.375;
        float side=cos(uv.x*6.2831853),front=-sin(uv.x*6.2831853);
        vec2 grain=uv*vec2(139.,287.);
        float aa=max(length(dFdx(grain)),length(dFdy(grain)));
        float nap=(noiseAt(grain*vec2(1.4,.37))-.5)*.041+(noiseAt(grain*.37)-.5)*.023;
        float sun=smoothstep(-.52,.72,nl+.19*top)*(.78+.22*vis);
        float gain=color.r*255./225.;
        float flare=smoothstep(.15,.38,uv.y)*(1.-smoothstep(.913,.941,uv.y));
        float press=(exp(-abs(side)*51.)-.82*exp(-abs(side-.1)*14.))*max(front,0.)*flare;
        float sock=smoothstep(.927,.944,uv.y)*(1.-smoothstep(.47,.74,gain));
        vec3 shade=mix(vec3(.92,.868,.856),vec3(1.102,1.032,.947),sun);
        vec3 wool=mix(vec3(.992,.948,.88),vec3(.47,.414,.396),sock);
        c=(wool*gain+nap*(1.-smoothstep(.27,2.25,aa))+.087*press)*shade;
        c*=1.-.118*smoothstep(.56,.97,edge);
        c+=vec3(.055,.045,.032)*rim*(.38+.62*sun);
      }else if(m==17&&abs(color.g-color.r)>.018){
        // The two twills use fixed dye offsets. Their fractional parts
        // carry a continuous pattern through knee bend and ankle roll.
        float jeans=step(color.r,color.g);
        vec2 dye=mix(vec2(-24.,-46.),vec2(17.,36.),jeans);
        vec2 uv=((color.gb-color.rr)*255.-dye)/.375;
        vec2 yarn=uv*vec2(123.,342.);
        float footprint=max(length(dFdx(yarn)),length(dFdy(yarn)));
        float detail=1.-smoothstep(.52,2.7,footprint);
        float angle=uv.x*6.2831853;
        vec2 around=vec2(cos(angle),sin(angle));
        float front=max(0.,-around.y);
        float leg=uv.y*2.17-.06;
        float sock=smoothstep(.908,.928,uv.y);
        vec2 twill=mat2(.82,-.572,.572,.82)*yarn;
        float warp=noiseAt(twill*vec2(1.8,.44))-.5;
        float weft=noiseAt(yarn*1.43)-.5;
        float grain=noiseAt(yarn*.41)-.5;
        float pills=warp*.066+weft*.046+grain*.028;
        float fabric=pills*(.18+.82*detail)*(1.-.76*sock);
        fabric+=.014*cos(6.2831853*twill.x)*(1.-smoothstep(.31,.68,footprint));
        float wash=noiseAt(uv*vec2(11.6,24.4));
        float knee=1.-smoothstep(.028,.224,abs(leg-.962+.036*around.x));
        float wear=jeans*front*front*(.14+.86*knee)*(.62+.60*wash);
        float fold=color.r*255./mix(163.,48.,jeans);
        float sun=smoothstep(-.53,.69,nl+.17*top)*(.49+.51*vis);
        float shade=smoothstep(-.16,.12,nl+.32*(fold-.84)+.17*(vis-1.));
        vec3 light=mix(vec3(.77,.815,.926),vec3(1.159,1.099,1.017),.64*sun+.19*shade+.15*top);
        vec3 base=mix(vec3(.626,.516,.395),vec3(.163,.23,.303),jeans)*fold;
        base+=vec3(.105,.109,.105)*wear;
        base=mix(base,mix(vec3(.278,.214,.198),vec3(.122,.149,.197),jeans)*fold,sock);
        c=(base+fabric*(.78+.22*sun))*light;
        c*=1.-.143*smoothstep(.49,.96,edge);
        c+=vec3(.095,.067,.046)*rim*(.39+.61*sun);
      }else if(m==17){
        // Heathered charcoal. The yarn coordinates, in the two fractional
        // channel differences, follow the knee through flexion and rotation.
        vec2 uv=(color.gb-color.rr)*(255./.375);
        vec2 yarn=uv*vec2(131.,398.);
        float footprint=max(length(dFdx(yarn)),length(dFdy(yarn)));
        float twill=(1.-smoothstep(.28,.78,footprint));
        float weave=cos(6.2831853*yarn.x)*(.7+.3*sin(6.2831853*yarn.y));
        // Periodic circumferential coordinate keeps the heather continuous.
        float theta=uv.x*6.2831853;
        vec2 local=vec2(cos(theta),sin(theta));
        vec2 nap=uv*vec2(101.,314.);
        float lint=noiseAt(nap)*.47+noiseAt(nap.yx*1.63)*.32+noiseAt(nap*.38)*.21;
        lint=mix(.5,lint,smoothstep(0.,.043,min(uv.x,1.-uv.x)));
        float wrap=smoothstep(-.56,.78,nl+.13*top)*(.55+.45*vis);
        float cool=smoothstep(.18,.83,edge);
        vec3 wool=mix(vec3(.875,.893,.933),vec3(1.056,1.012,.986),wrap);
        // Two yarns with slightly different dyes. Fade the individual
        // stitches before the camera resolves them as vertical streaks.
        float melange=noiseAt(nap*.53)*.54+noiseAt(nap.yx*.282)*.46-.5;
        float fibre=(lint-.5)*.078*(1.-smoothstep(.8,3.8,footprint))+.012*weave*twill;
        fibre+=melange*.023*(1.-smoothstep(1.7,5.4,footprint));
        float hem=smoothstep(.236,.367,uv.y+.011*local.y);
        float toe=smoothstep(.852,.989,uv.y);
        float value=(.84+.16*hem-.018*toe)*(.962-.089*cool+.074*top);
        float knee=1.-smoothstep(.013,.065,abs(uv.y-.482));
        float stretch=knee*max(0.,-local.y)*.012;
        c=vec3(color.r*.758+fibre+stretch)*wool*value*vec3(.985,.998,1.039);
        c+=vec3(.052,.042,.035)*rim*vis*smoothstep(-.4,.59,nl);
      }else if(m==15){
        c=mountains(c,n,d,nl);
      }else if(m==11){
        c=frozen(c,v,d,flake);
      }else if(m==10&&abs(pos.x)<36.&&pos.z< -43.&&pos.z> -99.&&pos.y>.24){
        float h=smoothstep(1.,23.,pos.y);
        float east=smoothstep(.064,.76,n.x-n.z*.4+.1*top);
        float warmth=(.61*vis+.39)*east*(.52+.48*h);
        float shaft=smoothstep(-3.,3.8,pos.y-16.9+pos.x*.33+sin(pos.x*.91)*1.2);
        vec3 shade=mix(vec3(.471,.556,.692),vec3(.791,.819,.891),h*.46+top*.41);
        vec3 wall=mix(shade,vec3(1.19,.953,.746),warmth);
        wall+=vec3(.184,.094,.019)*shaft*(.41+.59*east);
        vec2 surface=pos.xz+vec2(.442,.78)*pos.y;
        float dust=.54*noiseAt(surface*.51)+.46*noiseAt(surface*vec2(4.,12.));
        float ash=.076*(dust-.48);
        c=hue(color,1.07)*(wall+ash);
        c+=rim*vec3(.063,.039,.029)*east;
      }else if(m==9||m==10){
        c=snowPaint(n,c,d,flake,m);
      }else if(m==13){
        // Cool glass looks pearly in daylight. Keep a trace of amber in the windows.
        c=gray>.64&&c.r<c.b?mix(vec3(.71,.805,.848),c,.24):
          mix(vec3(.947,.783,.581),hue(c,.66),.46);
        c*=.96+.042*top;
      }else if(m==14){
        c=c*vec3(.977,.967,.957)+.012;
        // The drawn planes form the line art. Model the large masses with
        // one uninterrupted wash, independent of the tiny facet normals.
        if(actors){
          vec3 a=pos-crown;
          float height=a.y;
          float root=1.-smoothstep(.126,.226,length(a));
          float sunset=smoothstep(-.075,.089,dot(a,vec3(.428,.714,-.843)));
          float enameled=smoothstep(.175,.39,c.r);
          float high=smoothstep(-.029,.137,height);
          float offside=smoothstep(.055,.141,dot(a,vec3(.74,.79,-.44)));
          float softRim=smoothstep(.087,.149,length(a-v*dot(a,v)))*root;
          float sunline=softRim*sunset*(.55+.45*high);
          vec3 skyFill=vec3(.008,.011,.031)*(1.-sunset)*(.3+.7*high);
          float band=1.-smoothstep(.005,.026,abs(height-.056-.12*a.x+.019*sin(a.z*17.)));
          float dark=1.-smoothstep(.42,.59,c.r);
          c+=dark*(skyFill*.73+vec3(.023,.019,.019)*offside*enameled);
          c+=dark*vec3(.017,.011,.016)*band*enameled*root*(.36+.64*sunset);
          c+=dark*vec3(.154,.085,.049)*sunline*(.61+.39*enameled);
          // A thin wash at the crown and at backlit hair tips, preserving
          // the dark pen underneath each opening in the silhouette.
          float amber=smoothstep(.052,.144,height)*smoothstep(.086,.14,length(a-v*dot(a,v)));
          c+=dark*vec3(.066,.034,.017)*amber*(.28+.72*enameled);
          c+=dark*vec3(.013,.013,.011)*sunset*root*high;
          // Diffuse sky and warm transmission through the outer layers.
          // Keep very dark ink cooler than the face of a wisp.
          float dye=smoothstep(.123,.263,c.r)*(1.-smoothstep(.37,.6,c.r));
          c+=dye*vec3(.032,.029,-.006);
          c+=dye*skyFill*vec3(.4,.09,-.24);
          // Break the broad, flat planes of the wool with fibres under
          // the dye. Use coordinates local to the moving figure.
          float wool=max(smoothstep(.109,.195,color.r-color.g)*(1.-smoothstep(.31,.46,color.g)),
                         smoothstep(.628,.728,color.g));
          if(wool>.03&&height<-.054&&d<3.){
            vec2 card=vec2(.87*a.x+.55*a.z,a.y-.23*a.z)*vec2(791.,892.);
            float lint=noiseAt(card)*.43+noiseAt(card.yx*1.84)*.36+noiseAt(card*.297)*.21;
            c+=vec3(.054,.046,.044)*(lint-.5)*min(1.,wool)*(1.-smoothstep(1.6,3.,d));
          }
        }
        if(!actors&&abs(pos.x)<37.&&pos.z< -44.){
          float high=smoothstep(6.,21.,pos.y+.18*pos.x);
          float edgeWarm=smoothstep(.2,.86,n.x+.22*top-.31*n.z);
          float key=high*(.49+.51*edgeWarm)+.24*edgeWarm;
          if(c.b>c.r-.08)c*=mix(vec3(.707,.788,.916),vec3(1.161,.977,.866),key);
          c+=vec3(.099,.049,.012)*key;
          c+=.036*(noiseAt(pos.xz*.62+pos.y*vec2(.21,.82))-.5);
        }
      }else{
        vec3 paper=actors?vec3(.819,.847,.932):vec3(.631,.702,.844);
        float fill=clamp(.75+.285*top,0.,1.);
        float band=smoothstep(-.086,.034,nl+.034*(top-.6));
        float key=(.64*band+.36*max(nl,0.))*vis;
        vec3 sun=vec3(1.145,.973,.792);
        vec3 shade=mix(paper*fill,sun,key);
        if(m==2)shade=mix(vec3(.942,.85,.848),vec3(1.04,.979,.912),diffuse*.74+top*.26);
        if(m==4)shade=mix(paper*(.84+.16*top),sun,key*.78+.19*top);
        if(m==3||m==1){
          shade=mix(paper*(.885+.115*top),sun,.86*key+.115*top);
        }
        if(m==5){
          c=mix(hue(c,.81),vec3(.787,.619,.394),.17);
        }
        if(m==8){
          c=mix(hue(c,.70),vec3(.106,.231,.252),.245);
          c+=vec3(.046,.058,.058);
        }
        if(m==6||m==7){
          c=mix(hue(c,.71),vec3(.57,.769,.822),m==6?.13:.33);
          shade=mix(paper,sun,key*.67+.19*top);
          c+=vec3(.038,.049,.056)*rim;
        }
        if(!actors&&m!=8)c=hue(c,.867);
        if(actors&&m==4)c=hue(c,.752);
        if(actors&&m==1&&c.r>c.b*1.74&&c.g<c.r*.51){
          c=hue(c,.90)*vec3(.965,.984,1.035);
        }
        c=c*shade+vec3(.021,.027,.039)*(1.-gray);
        float back=pow(max(0.,dot(-v,sunDir)),2.);
        float rimLight=vis*(.16+.84*back)*smoothstep(-.54,.39,nl);
        if(actors){
          float strand=smoothstep(.843,.993,edge)*smoothstep(-.19,.82,n.x-n.z*.25);
          c+=vec3(.331,.179,.066)*rim*rimLight;
          c+=vec3(.162,.094,.042)*strand;
          if(m==1||m==3||m==4)c*=vec3(.962,.969,1.023);
          if(m==3){
            float h=1.-smoothstep(.045,.15,abs(n.y-.366));
            c+=vec3(.046,.032,.032)*h*(.45+.55*top);
          }
          // Soft blue shadow planes on the ivory wool. In the cinematic
          // close-up hold the local colour rather than blowing out the sunlit side.
          if(m==1&&color.r>.66&&color.g>.56&&color.b>.52&&length(pos-crown)<1.08){
            float fold=smoothstep(-.17,.035,nl-.19*n.y+.012);
            vec3 cloud=mix(vec3(.715,.673,.742),vec3(.959,.864,.811),fold*.87+.08*top);
            c=mix(c,color*cloud,.87);
          }
        }else {
          c+=vec3(.058,.047,.032)*rim*rimLight;
          if(d<24.){
            vec2 uv=pos.xz+pos.y*vec2(.56,.63);
            c+=.023*(noiseAt(uv*vec2(8.,13.))-.5)+.016*(noiseAt(uv*58.)-.5);
          }
        }
      }
      if(m!=15){
        if(!actors&&pos.y>-.31){
          float softness=1.-smoothstep(0.,21.,pos.y);
          float bounce=.041*softness*(1.-flake);
          c+=vec3(.1,.34,.72)*bounce;
          if(m==12){
            float glare=pow(max(0.,dot(-v,sunDir)),2.);
            c+=vec3(.115,.059,.023)*glare*rim;
          }
        }
        float air=1.-exp(-.00416*max(0.,d-10.));
        float floorFog=(1.-smoothstep(.1,12.,pos.y))*smoothstep(17.,79.,d);
        float golden=pow(max(0.,dot(-v,sunDir)),6.);
        vec3 haze=mix(vec3(.624,.738,.907),vec3(.995,.746,.628),golden*.72);
        c=mix(c,haze,min(.93,air+.131*floorFog));
        if(basin>0.&&m!=11&&d>14.){
          float fog=smoothstep(14.,32.,d)*(1.-smoothstep(66.,122.,d));
          float shelf=1.-smoothstep(.38,4.6,pos.y);
          vec3 veil=mix(vec3(.633,.661,.813),vec3(.812,.732,.848),shelf*.59);
          c=mix(c,veil,basin*fog*(.43+.11*shelf));
        }
      }
      // Preserve the exact ice boundary in the opaque colour attachment.
      // The bank and the snow clumps can be within centimetres of the lake.
      // Keep the broad ground-contact shadow on the snow. Applying it
      // a second time to the shoe and ankle creates a false dark cuff.
      bool footwear=actors&&(m==17||m==19||m==20);
      result=vec4(c,footwear?251./255.:(basin>0.&&m==11?254./255.:1.));
    }`);
  gl.useProgram(program);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  const eye=gl.getUniformLocation(program,'eye');
  const crown=gl.getUniformLocation(program,'crown');
  const view=gl.getUniformLocation(program,'view');
  const projection=gl.getUniformLocation(program,'projection');
  const firSight=gl.getUniformLocation(program,'firSight');
  const clock=gl.getUniformLocation(program,'time'),actors=gl.getUniformLocation(program,'actors');
  const rotation=new Float32Array(9);
  const far=620;
  const buffers=new WeakMap();
  function allocate() {
    const vao=gl.createVertexArray(),vbo=gl.createBuffer(),normals=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    gl.bindBuffer(gl.ARRAY_BUFFER,normals);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2,4,gl.BYTE,false,4,0);
    return {vao,vbo,normals};
  }
  const stream=allocate();
  function drop(chunk) {
    const entry=buffers.get(chunk);
    if (!entry) return;
    gl.deleteVertexArray(entry.vao);
    gl.deleteBuffer(entry.vbo);
    gl.deleteBuffer(entry.normals);
    buffers.delete(chunk);
  }
  function submit(chunk){
    if(!chunk.data.length)return;
    const existing=chunk.dynamic?null:buffers.get(chunk);
    if(existing)gl.bindVertexArray(existing.vao);
    else{
      const entry=chunk.dynamic?stream:allocate();
      if(!chunk.dynamic)buffers.set(chunk,entry);
      gl.bindVertexArray(entry.vao);
      const usage=chunk.dynamic?gl.STREAM_DRAW:gl.STATIC_DRAW;
      gl.bindBuffer(gl.ARRAY_BUFFER,entry.vbo);
      gl.bufferData(gl.ARRAY_BUFFER,chunk.data,usage);
      gl.bindBuffer(gl.ARRAY_BUFFER,entry.normals);
      gl.bufferData(gl.ARRAY_BUFFER,chunk.surface,usage);
    }
    gl.drawArrays(gl.TRIANGLES,0,chunk.data.length/6);
  }
  const small=window.matchMedia?.('(pointer: coarse)').matches;
  const size=Math.min(small?2048:3072,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const movingFbo=gl.createFramebuffer(),side=small?384:768;
  let faceSheet,faceVersion=-1;
  function prepare(chunks){
    gl.useProgram(program);
    const target=gl.TEXTURE_2D,texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,texture);
    gl.uniform1i(gl.getUniformLocation(program,'atlas'),0);
    gl.texStorage2D(target,1,gl.DEPTH_COMPONENT24,size,size);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(target,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(target,gl.createTexture());
    gl.uniform1i(gl.getUniformLocation(program,'grain'),1);
    let seed=127;
    const grain=new Uint8Array(256*256);
    for(let i=0;i<grain.length;i++)grain[i]=(seed=Math.imul(seed,1664525)+1013904223)>>>24;
    gl.texImage2D(target,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,grain);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(target);
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,target,texture,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow atlas unavailable');
    gl.useProgram(depthPass);gl.viewport(0,0,size,size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for(const chunk of chunks)submit(chunk);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fbo);
    gl.bindFramebuffer(gl.FRAMEBUFFER,movingFbo);
    gl.activeTexture(gl.TEXTURE5);
    const close=gl.createTexture();
    gl.bindTexture(target,close);
    gl.texStorage2D(target,1,gl.DEPTH_COMPONENT24,side,side);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(target,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,target,close,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Actor shadows unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE6);
    faceSheet=gl.createTexture();gl.bindTexture(target,faceSheet);
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'facePaint'),6);
    const expression=snowPortrait();
    gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,expression);faceVersion=expression.serial;
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(target);
    gl.activeTexture(gl.TEXTURE2);
  }
  // Keep the scenery in a colour/depth pair. An idle camera can reuse both
  // while the traveler, creatures, lanterns, snow and sleigh continue moving.
  const screen=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const threshold=shaderProgram(screen,`#version 300 es
    precision highp float;
    uniform sampler2D scene;
    in vec2 uv;
    out vec4 result;
    vec3 sampleLight(vec2 offset){
      vec3 rgb=texture(scene,uv+offset).rgb;
      float high=smoothstep(.83,1.,max(rgb.r,max(rgb.g,rgb.b)));
      float warm=smoothstep(.1,.6,rgb.r-rgb.b);
      float cold=smoothstep(.27,.55,rgb.b-rgb.r);
      return rgb*rgb*high*(.095+.83*warm+.17*cold);
    }
    void main(){
      vec2 d=1./vec2(textureSize(scene,0));
      vec3 s=sampleLight(d)+sampleLight(-d)+sampleLight(vec2(d.x,-d.y))+sampleLight(vec2(-d.x,d.y));
      result=vec4(s*.25,1.);
    }`);
  const grade=shaderProgram(screen,`#version 300 es
    precision highp float;
    precision highp sampler2D;
    uniform sampler2D scene;
    uniform sampler2D depth;
    uniform sampler2D glow;
    uniform sampler2D land;
    uniform sampler2D landDepth;
    in vec2 uv;
    uniform highp sampler2DShadow silhouettes;
    uniform mat3 orientation;
    uniform vec3 fromCenter;
    uniform vec3 slope;
    uniform vec3 eye;
    uniform vec3 lens;
    uniform vec4 spell;
    uniform float macro;
    uniform bool resolveLater;
    uniform float softFocus;
    uniform sampler2D reflection;
    uniform sampler2D paintedSky;
    uniform bool hasSky;
    ${basinProjection}
    vec3 viewRay(float d){
      vec3 local=vec3(uv*2.-1.,1.)*slope;
      if(basin>0.&&d>5.&&d<84.){
        vec2 lens=basinLens(d);
        local.y=(local.y-lens.y/d)/lens.x;
      }
      return local;
    }
    vec3 skyAt(vec3 ray){
      vec2 q=vec2(atan(ray.x,-ray.z)*.159154943,1.-asin(clamp(-ray.y,0.,1.))/.82);
      return texture(paintedSky,q).rgb;
    }
    // Frost traps tiny parallel air streaks. The reflection is scattered farther
    // across the grain in the vertical direction than along the horizon.
    vec3 frostGlass(vec3 c,vec3 ray,float d,vec2 pixel){
      vec3 pos=eye+ray*d;
      bool lake=lens.x<0.;
      if(lake){
        if(basin<=0.&&abs(pos.y-lens.x)>.016)return c;
      }else{
        if(pos.z> -46.95||pos.z< -86.||abs(pos.x)>30.45||pos.y<.045||pos.y>.229)return c;
        if(abs(pos.x)<3.11&&length(pos.xz+vec2(0.,65.8))>4.12&&pos.z> -81.)return c;
      }
      float ripple=sin(7.*pos.z+1.7*sin(pos.x*.78)+.45*lens.y)+.51*sin(18.*pos.z-pos.x*.5-.25*lens.y)+.31*sin(57.*pos.z+sin(1.4*pos.x));
      float sheen=1.-abs(normalize(ray).y);
      vec2 at=uv+vec2(.22,ripple)*(lake?.00284:.00053);
      vec2 r=pixel*(lake?vec2(.82,2.32):vec2(1.,1.));
      vec4 shine=.34*texture(reflection,at)+.223*(texture(reflection,at+r)+texture(reflection,at-r));
      r*=2.37;
      shine+=.107*(texture(reflection,at+r)+texture(reflection,at-r));
      vec3 mist=mix(vec3(.657,.815,.899),vec3(.989,.873,.75),pow(sheen,5.));
      if(lake&&hasSky)mist=skyAt(normalize(ray));
      vec3 ghost=shine.rgb+(1.-shine.a)*mist;
      float strength=lake?.201+.472*sheen:.055+.075*sheen;
      if(!lake&&pos.y>.16)strength*=.42;
      vec3 silver=ghost*vec3(.845,.901,.933)+vec3(.101,.076,.052);
      vec3 result=mix(c,silver,strength*lens.z*(1.-smoothstep(26.,49.,d)));
      if(lake){
        if(basin>=1.)return mix(c,silver,.16);
        float spark=smoothstep(1.,1.61,ripple+.43*sin(147.*pos.z+.71*pos.x));
        float strip=atan(ray.x,-ray.z)-.411;
        float width=.046+.085*(1.-sheen);
        float column=1./(1.+pow(abs(strip/width),2.));
        float glitter=column*(.165+.546*spark)*smoothstep(.59,.83,sheen);
        result+=vec3(.996,.658,.371)*glitter*(1.-result*.735);
        result*=vec3(.949,.955,.995);
        result+=vec3(.041,.037,.029)*spark;
        // Broken peach reflections stretch across the brushed ice.
        float facing=dot(normalize(ray.xz),vec2(.504,-.864));
        float drift=dot(pos.xz,vec2(.53,-.848));
        float flecks=.5+.25*sin(10.1*drift+1.32*ripple)+.15*sin(22.6*drift-.52*pos.x+1.46*ripple)
          +.1*sin(57.*drift+1.13*pos.x);
        float glint=smoothstep(.66,.948,flecks)*smoothstep(.838,.993,facing);
        result=mix(result,vec3(.58,.624,.789),macro*.21);
        result+=macro*vec3(.189,.115,.063)*glint*(1.-.54*result);
        if(basin>0.)result=mix(result,mix(c,silver,.16),basin);
      }
      return result;
    }
    // Reconstruct the world position from the final depth after moving
    // actors have been composited over the cached opaque scenery.
    float shadowAt(vec3 rel){
      vec2 plane=rel.xz+vec2(-1.132,2.602)*rel.y;
      float fade=1.-smoothstep(8.,9.9,max(abs(plane.x),abs(plane.y)));
      vec3 st=vec3(.5+plane/20.,.5-(rel.y+.046)/64.);
      vec3 p=vec3(.00122,.0006,0.);
      vec3 q=vec3(-.0006,.00122,0.);
      float shadow=.25*(texture(silhouettes,st-p)+texture(silhouettes,st+p)+texture(silhouettes,st+q)+texture(silhouettes,st-q));
      return fade*(1.-shadow)*(1.-.71*smoothstep(.18,1.34,rel.y));
    }
    // Closest approach of a viewing ray to a moonbeam through a bay.
    // Clamp the integral to the opaque depth, including moving silhouettes.
    float beam(vec3 ray,float stop,vec3 start,vec3 axis,float width){
      vec3 r=start-eye;
      float k=dot(axis,ray);
      float distanceAlong=clamp((dot(r,ray)-k*dot(r,axis))/max(.001,1.-k*k),0.,stop);
      vec3 hit=ray*distanceAlong-r;
      float h=dot(hit,axis);
      float crossWidth=width*(.78+.046*h);
      vec3 side=hit-axis*h;
      float q=dot(side,side)/max(.0001,crossWidth*crossWidth);
      float rayLength=min(distanceAlong,stop);
      float scatter=(1.-smoothstep(.0,1.,q))+.24*(1.-smoothstep(.08,2.85,q));
      return scatter*smoothstep(0.,1.7,rayLength)*smoothstep(-.4,1.,h)*(1.-smoothstep(5.,13.8,h));
    }
    vec3 shafts(vec3 ray,float d){
      const vec3 dir=vec3(-.68205,-.71983,.12997);
      float light=0.;
      for(int i=0;i<4;i++){
        vec3 opening=vec3(6.82,7.65,-56.17-6.95*float(i));
        light+=beam(ray,d,opening,dir,1.26);
        light+=.64*beam(ray,d,opening+vec3(.0,.0,.99),dir,.22);
        light+=.37*beam(ray,d,opening+vec3(.0,.0,-.51),dir,.15);
      }
      float altar=beam(ray,d,vec3(.0,7.91,-82.92),vec3(.0,-.68045,.73279),2.25);
      return vec3(.075,.141,.208)*light+vec3(.061,.216,.297)*altar;
    }
    vec3 winterLight(vec3 rgb,vec3 ray,float depth){
      vec3 pos=eye+ray*depth;
      vec3 look=normalize(ray);
      float haze=pow(max(0.,dot(look,vec3(.3864,.2484,-.8882))),19.);
      rgb+=vec3(.186,.097,.041)*haze*smoothstep(6.,75.,depth)*(1.-rgb*.79);
      // Layer of fine mist just above the ice. A fragment in front of
      // the far bank receives much less haze than its distant silhouette.
      float air=smoothstep(13.,57.,depth)*(1.-smoothstep(.42,5.83,pos.y));
      float wavelet=.49+.33*sin(pos.x*.17+pos.z*.054+lens.y*.091)+.18*sin(pos.z*.213-pos.x*.093);
      float onWater=(1.-smoothstep(43.,55.,abs(pos.z+18.)))*smoothstep(-.366,.074,pos.y);
      rgb=mix(rgb,mix(vec3(.721,.779,.861),vec3(1.,.877,.775),haze),air*onWater*(.085+.249*wavelet));
      if(pos.z<0.&&pos.z> -38.&&abs(pos.x)<57.&&abs(pos.y+.39)<.042){
        float above=smoothstep(7.,32.,depth);
        rgb=mix(rgb,vec3(.939,.902,.927),.148*above*(.59+.41*wavelet));
      }
      if(spell.w>0.){
        vec3 r=pos-spell.xyz;
        float a=spell.w;
        float radius=length(r.xz);
        float crest=radius-a*(5.1-.88*a)+.094*sin(pos.z+.37*pos.x);
        float wave=1./(1.+crest*crest*6.);
        float fade=(1.-smoothstep(.21,1.95,a))*(1.-smoothstep(.08,.94,abs(r.y)));
        vec3 hue=mix(vec3(.979,.844,.65),vec3(.73,.86,.97),smoothstep(-.46,.28,crest));
        rgb=mix(rgb,hue,.55*wave*fade);
      }
      return rgb;
    }
    out vec4 result;
    float luma(vec4 c){return dot(c.rgb,vec3(.299,.587,.114));}
    float z(vec2 p){return .08/max(1.000129-texture(depth,p).r,.00011);}
    // Reconstruct camera-space horizons on either side of a surface.
    // Select the shallower derivative across depth breaks: silhouettes
    // should cast occlusion on the ground, not on the sky behind them.
    vec3 rayDelta(vec2 offset,float d,vec3 axis){
      float hit=z(uv+offset);
      return (hit-d)*axis+vec3(2.*slope.xy*offset*hit,0.);
    }
    float horizon(vec3 delta,vec3 N,float bias,float radius2){
      float len2=dot(delta,delta)+.000001;
      float falloff=max(0.,1.-len2/radius2);
      return max(0.,(dot(delta,N)-bias)*inversesqrt(len2)-.085)*falloff*falloff;
    }
    float occlusion(float d,vec2 pixel){
      vec3 base=vec3((uv*2.-1.)*slope.xy,1.);
      vec3 left=rayDelta(vec2(-pixel.x,0.),d,base);
      vec3 right=rayDelta(vec2(pixel.x,0.),d,base);
      vec3 up=rayDelta(vec2(0.,pixel.y),d,base);
      vec3 down=rayDelta(vec2(0.,-pixel.y),d,base);
      vec3 a=abs(left.z)<abs(right.z)?-left:right;
      vec3 b=abs(down.z)<abs(up.z)?-down:up;
      vec3 N=normalize(cross(b,a));
      float bias=.003+.00065*d;
      vec2 r=pixel*clamp(.225/(2.*pixel.y*slope.y*d),3.,41.);
      vec2 axis=vec2(.672,.741);
      float occ=0.;
      for(int i=0;i<4;i++){
        vec2 mid=r*axis,detail=mid*.277;
        vec2 wide=mid*2.48;
        occ+=horizon(rayDelta(detail,d,base),N,bias*.43,.126);
        occ+=horizon(rayDelta(-mid,d,base),N,bias,.885);
        occ+=horizon(rayDelta(wide,d,base),N,bias*2.53,2.12)*.64;
        axis=mat2(-.60876,.79335,-.79335,-.60876)*axis;
      }
      return clamp(.119*occ,0.,.63)*(1.-smoothstep(21.,46.,d));
    }
    uniform vec3 deerFoot;
    uniform vec3 spriteFoot;
    uniform vec3 allyFoot;
    uniform vec3 soles[4];
    // Narrow shadow beneath each shoe. Interpolate the actual contact
    // height along the foot so the shadow releases as its heel lifts.
    float underShoe(vec3 at,vec3 heel,vec3 toe){
      vec2 span=toe.xz-heel.xz;
      float t=clamp(dot(at.xz-heel.xz,span)/max(.00001,dot(span,span)),0.,1.);
      vec3 delta=at-mix(heel,toe,t);
      float width=mix(.033,.048,t);
      float h=1.-smoothstep(.012,.063,abs(delta.y));
      float r=dot(delta.xz,delta.xz)/(width*width);
      return h*(.53*(1.-smoothstep(.53,1.72,r))+.47*exp(-.46*r));
    }
    float footprint(vec3 delta,float size){
      float r=dot(delta.xz,delta.xz)/size;
      float y=abs(delta.y);
      float floorWeight=1.-smoothstep(.067,.248,y);
      return floorWeight*(.53*max(0.,1.-r*2.3)+.47/(1.+r*2.4));
    }
    void main(){
      vec2 pixel=1./vec2(textureSize(scene,0));
      vec4 c=texture(scene,uv);
      bool ice=c.a>.99&&c.a<.999;
      bool footwear=abs(c.a-251./255.)<.0019;
      if(footwear)c.a=1.;
      vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
      if(!resolveLater){
        vec4 a=texture(scene,uv-x),b=texture(scene,uv+x);
        vec4 u=texture(scene,uv+y),v=texture(scene,uv-y);
        float lo=min(min(luma(a),luma(b)),min(luma(u),luma(v)));
        float hi=max(max(luma(a),luma(b)),max(luma(u),luma(v)));
        float span=max(hi,luma(c))-min(lo,luma(c));
        vec2 axis=vec2(luma(v)-luma(u),luma(b)-luma(a));
        axis=axis/max(max(abs(axis.x),abs(axis.y)),.08)*pixel*.71;
        vec4 along=(texture(scene,uv-axis)+texture(scene,uv+axis))*.5;
        vec4 aa=mix(along,(u+v+a+b)*.25,.245);
        c=mix(c,aa,.63*smoothstep(.085,.38,span));
      }
      float d=z(uv);
      // Only the landscape is filtered into a mip chain. Sampling its
      // original layer through the gaps in the curls keeps fine strands
      // from bleeding into the mountains, even against a bright snowbank.
      float focus=length(fromCenter+vec3(0.,-1.33,0.));
      float filteredLand=0.;
      if((macro>.01||softFocus>.01)&&d>1.72){
        // Ease the far bank out of focus. Reuse the scenery-only mip chain
        // so the figure, the fox and the snow beneath their feet stay sharp.
        float farBank=softFocus*smoothstep(focus+.92,focus+9.7,d);
        float coc=max(macro*smoothstep(1.72,6.8,d),.86*farBank);
        float back=texture(landDepth,uv).r;
        float onSet=1.-step(.000001,abs(back-texture(depth,uv).r));
        filteredLand=softFocus*onSet;
        if(onSet>.5&&coc>.005){
          float radius=coc*.00255*(1.-.216*basin*(1.-smoothstep(10.,14.,d)));
          float level=max(.0,log2(max(.9,1.84*radius/pixel.y)));
          vec2 aperture=vec2(.9749,.2225)*radius;
          vec4 wash=textureLod(land,uv,level)*1.62;
          for(int j=0;j<7;++j){
            wash+=textureLod(land,uv+aperture*vec2(pixel.x/pixel.y,1.),level);
            aperture=mat2(.62349,.78183,-.78183,.62349)*aperture;
          }
          c=mix(c,wash/8.62,min(1.,coc*2.));
        }
      }
      // The lens is focused at the traveler's head. A second, narrow
      // ring of taps softens fine subpixel filigree far behind the figure.
      float blur=(1.-smoothstep(2.95,6.4,focus))*(1.-macro)*(1.-filteredLand);
      if(blur>.04&&d>focus+.86){
        vec2 rad=pixel*blur*smoothstep(focus+.86,focus+10.,d)*2.14;
        vec2 tap=vec2(.9848,.17365);
        vec4 blurred=c*1.63;
        for(int i=0;i<7;i++){
          blurred+=texture(scene,uv+rad*tap);
          tap=mat2(.62349,.78183,-.78183,.62349)*tap;
        }
        c=mix(c,blurred/8.63,min(1.,blur*1.55));
      }
      vec3 sight=viewRay(d);
      if(basin>0.&&ice)c.a=1.;
      if(lens.z>0.&&d<49.&&c.a>.75&&(basin<=0.||lens.x>0.||ice)){
        c.rgb=frostGlass(c.rgb,sight*orientation,d,pixel);
      }
      if(d<43.&&c.a>.48){
        vec3 rel=(sight*d)*orientation+fromCenter;
        float cover=footprint(rel,.451);
        if(dot(rel,rel)<25.){
          cover+=.85*footprint(rel-deerFoot,.519);
          cover+=.56*footprint(rel-spriteFoot,.38);
          cover+=.92*footprint(rel-allyFoot,.37);
        }
        if(footwear)cover=0.;
        else if(dot(rel,rel)<1.64&&soles[0].y<8.){
          float shade=max(underShoe(rel,soles[0],soles[1]),underShoe(rel,soles[2],soles[3]));
          c.rgb*=1.-vec3(.52,.48,.407)*shade;
        }
        float shadow=shadowAt(rel);
        // The compressed ice is planar in the scene. A horizon estimate
        // on the lens projection alone would shade its triangle borders.
        float ao=ice&&basin>=1.?0.:occlusion(d,pixel)*(ice?1.-basin:1.);
        // The close shot has its own painted shadow under the jaw. Keep
        // the large outdoor occlusion kernel off these small contours.
        float portrait=macro*smoothstep(1.32,1.55,rel.y)*(1.-smoothstep(.35,.66,length(rel.xz)));
        if(portrait>.1&&c.r>.51&&c.r-c.b>.066){
          // A short contact shadow follows the actual moving fringe.
          // Reject distant water, the cheek's own slope and high collars.
          vec2 k=.5/(slope.xy*d);
          vec4 occ=d-vec4(z(uv+k*vec2(-.003,.004)),z(uv+k*vec2(-.006,.008)),
                          z(uv+k*vec2(.002,.006)),z(uv+k*vec2(-.004,.013)));
          vec4 hit=smoothstep(vec4(.014),vec4(.032),occ)*(1.-smoothstep(vec4(.072),vec4(.121),occ));
          float mask=dot(hit,vec4(.36,.26,.19,.19))*smoothstep(1.596,1.683,rel.y);
          c.rgb*=1.-vec3(.124,.165,.133)*mask*portrait;
        }
        ao*=1.-.83*portrait;
        shadow*=1.-.78*portrait;
        c.rgb*=1.-vec3(.326,.232,.111)*shadow;
        c.rgb*=1.-vec3(.51,.445,.359)*clamp(cover,0.,1.);
        c.rgb*=1.-vec3(.615,.53,.416)*ao;
        if(dot(rel,rel)<8.&&d<focus+2.){
          // Scale the pen to the viewport so super-sampling doesn't
          // erase the contour. Keep a finer line at hair and ribbon overlaps.
          float pen=clamp(.00113/pixel.y,.96,2.65);
          vec2 dx=x*pen,dy=y*pen;
          float edge=max(max(z(uv+dx),z(uv-dx)),max(z(uv+dy),z(uv-dy)))-d;
          float gap=mix(.031+.018*d,.008+.009*d,macro);
          float line=.34*smoothstep(gap*.48,gap,edge)+.66*smoothstep(gap,gap*2.8,edge);
          float stroke=line*(1.-smoothstep(2.,8.,dot(rel.xz,rel.xz)))*smoothstep(.05,.33,rel.y);
          vec3 ink=vec3(.112,.086,.118)+.178*c.rgb;
          c.rgb=mix(c.rgb,ink,(.454+.281*macro)*stroke);
        }
      }
      if(lens.x>0.&&lens.z>.01&&abs(eye.x)<15.){
        vec3 ray=(vec3(uv*2.-1.,1.)*slope)*orientation;
        vec3 tint=shafts(normalize(ray),d*length(ray));
        c.rgb+=.45*tint*(1.-c.rgb*.69)*lens.z*(1.-smoothstep(8.,15.,abs(eye.x)));
      }
      if(c.a>.68&&d<619.){
        c.rgb=mix(c.rgb,winterLight(c.rgb,sight*orientation,d),smoothstep(.68,.96,c.a));
      }
      vec3 over=textureLod(glow,uv,1.7).rgb*.078+textureLod(glow,uv,3.7).rgb*.165;
      c.rgb+=over*(1.-c.rgb*.91);
      float lum=dot(c.rgb,vec3(.254,.65,.096));
      c.rgb=mix(vec3(lum),c.rgb,1.09);
      c.rgb=c.rgb*(1.067-.061*c.rgb)-.025*c.a;
      vec3 shade=mix(vec3(.003,.012,.031),vec3(.031,.005,-.018),smoothstep(.458,.946,lum));
      c.rgb+=shade*c.a;
      float ink=1.-smoothstep(.14,.751,lum);
      c.rgb=max(vec3(0.),c.rgb*(1.-.034*ink));
      vec2 centered=(uv-.5)*vec2(1.35,1.);
      float edgeDark=smoothstep(.252,.72,dot(centered,centered));
      c.rgb*=1.-vec3(.051,.039,.026)*edgeDark;
      // One low-amplitude layer of photographic grain, spatially stable.
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
      c.rgb+=c.a*grain*(.012+.021*macro);
      result=vec4(c.rgb,max(c.a,max(c.r,max(c.g,c.b))));
    }`);
  // The portrait lens and depth outline both change edge contrast. Resolve
  // coverage after those passes, while the RGB and alpha are premultiplied.
  const resolve=shaderProgram(screen,`#version 300 es
    precision highp float;
    uniform highp sampler2D paper;
    in vec2 uv;
    out vec4 result;
    float value(vec4 c){return dot(c.rgb,vec3(.299,.587,.114))+.78*(1.-c.a);}
    float readAt(vec2 p){return value(textureLod(paper,p,0.));}
    void main(){
      vec2 stepPx=1./vec2(textureSize(paper,0));
      vec2 x=vec2(stepPx.x,0.),y=vec2(0.,stepPx.y);
      vec4 c=textureLod(paper,uv,0.);
      float m=value(c),n=readAt(uv+y),s=readAt(uv-y),e=readAt(uv+x),w=readAt(uv-x);
      float hi=max(m,max(max(e,w),max(n,s))),lo=min(m,min(min(e,w),min(n,s)));
      float span=hi-lo;
      if(span<max(.042,hi*.083)){result=c;return;}
      float ne=readAt(uv+x+y),nw=readAt(uv-x+y),se=readAt(uv+x-y),sw=readAt(uv-x-y);
      float h=2.*abs(n+s-2.*m)+abs(nw+sw-2.*w)+abs(ne+se-2.*e);
      float v=2.*abs(w+e-2.*m)+abs(nw+ne-2.*n)+abs(sw+se-2.*s);
      bool horizontal=h>=v;
      vec2 along=horizontal?x:y,across=horizontal?y:x;
      float a=horizontal?n:e,b=horizontal?s:w;
      if(abs(a-m)<abs(b-m)){across=-across;a=b;}
      // Find the two ends of the nearest step in the silhouette. Offset
      // only the inside corner; preserve both sides of long straight lines.
      float middle=.5*(a+m),limit=.24*abs(a-m);
      vec2 start=uv+.5*across;
      float left=readAt(start-along)-middle,right=readAt(start+along)-middle;
      float l=1.,r=1.;
      for(int j=1;j<=3;j++){
        float reach=1.+float(j*j+j)*.5;
        if(abs(left)<limit){l=reach;left=readAt(start-along*l)-middle;}
        if(abs(right)<limit){r=reach;right=readAt(start+along*r)-middle;}
      }
      float nearEnd=l<r?left:right;
      float bend=(nearEnd*(m-middle)<0.)?.5-min(l,r)/(l+r):0.;
      float avg=(2.*(n+s+w+e)+ne+nw+se+sw)/12.;
      float fine=smoothstep(.02,.96,abs(avg-m)/span);
      float offset=max(bend,.63*fine*fine);
      result=textureLod(paper,uv+offset*across,0.);
    }`);
  const targets=[];
  let lastCam,lastSample=-1,scenery,frame,light,reflection,finished;
  function makeTarget(width,height,withDepth,pyramid=false){
    const target=gl.TEXTURE_2D;
    const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    function attach(depth){
      const tex=gl.createTexture();
      gl.bindTexture(target,tex);
      const levels=depth||!pyramid?1:1+Math.floor(Math.log2(Math.max(width,height)));
      gl.texStorage2D(target,levels,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,depth?gl.NEAREST:levels===1?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,depth?gl.NEAREST:gl.LINEAR);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,target,tex,0);
      return tex;
    }
    const color=attach(false),depth=withDepth?attach(true):null;
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Could not allocate scene buffers');
    const obj={width,height,color,depth,fbo};targets.push(obj);return obj;
  }
  function fit(w,h,aa){
    if(frame&&frame.width===w&&frame.height===h&&!!finished===aa)return;
    while(targets.length){
      const target=targets.pop();gl.deleteTexture(target.color);
      if(target.depth)gl.deleteTexture(target.depth);
      gl.deleteFramebuffer(target.fbo);
    }
    gl.activeTexture(gl.TEXTURE2);
    reflection=makeTarget(Math.max(1,w>>1),Math.max(1,h>>1),true);
    scenery=makeTarget(w,h,true,true);frame=makeTarget(w,h,true);
    light=makeTarget(Math.max(1,w>>2),Math.max(1,h>>2),false,true);
    finished=aa?makeTarget(w,h,false):null;
    lastCam=null;
  }
  const basinScene=gl.getUniformLocation(program,'basin');
  const basinMirror=gl.getUniformLocation(mirror,'basin');
  const basinFinish=gl.getUniformLocation(grade,'basin');
  let basin=0;
  let activeCam;
  let skyTexture;
  function finish(){
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,light.fbo);
    gl.viewport(0,0,light.width,light.height);
    gl.useProgram(threshold);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,frame.color);
    gl.uniform1i(gl.getUniformLocation(threshold,'scene'),2);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,finished?finished.fbo:null);
    gl.viewport(0,0,frame.width,frame.height);
    gl.useProgram(grade);
    gl.uniform1i(gl.getUniformLocation(grade,'resolveLater'),finished?1:0);
    if(!skyTexture){
      skyTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D,skyTexture);
      const ok=window.alpineDome&&window.alpineDome.width<=gl.getParameter(gl.MAX_TEXTURE_SIZE);
      gl.uniform1i(gl.getUniformLocation(grade,'hasSky'),ok?1:0);
      gl.uniform1i(gl.getUniformLocation(grade,'paintedSky'),8);
      if(ok)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,window.alpineDome);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,frame.depth);
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,light.color);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(grade,'scene'),2);
    gl.uniform1i(gl.getUniformLocation(grade,'depth'),3);
    gl.uniform1i(gl.getUniformLocation(grade,'glow'),4);
    gl.uniform1i(gl.getUniformLocation(grade,'silhouettes'),5);
    const cam=activeCam,p=cam.focus;
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,scenery.color);
    const focus=Math.hypot(cam.x-p.x,cam.y-p.y-1.33,cam.z-p.z);
    const ease=u=>(u=Math.max(0,Math.min(1,u)),u*u*(3-2*u));
    const outdoor=Math.abs(cam.x)>15?1:ease((cam.z+53)/10);
    const softFocus=cam.light?0:outdoor*ease((focus-1.71)/1.05)*ease((5.26-focus)/1.63);
    gl.uniform1f(gl.getUniformLocation(grade,'softFocus'),softFocus);
    if((cam.macro>.01||softFocus>.01)&&!scenery.filtered){
      gl.generateMipmap(gl.TEXTURE_2D);
      scenery.filtered=true;
    }
    gl.uniform1i(gl.getUniformLocation(grade,'land'),9);
    gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,scenery.depth);
    gl.uniform1i(gl.getUniformLocation(grade,'landDepth'),10);
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,reflection.color);
    gl.uniform1i(gl.getUniformLocation(grade,'reflection'),7);
    gl.uniform3f(gl.getUniformLocation(grade,'eye'),cam.x,cam.y,cam.z);
    const cast=cam.spell;
    gl.uniform4f(gl.getUniformLocation(grade,'spell'),cast?.x||0,cast?.y||0,cast?.z||0,cast?.age||0);
    gl.uniform1f(gl.getUniformLocation(grade,'macro'),cam.macro||0);
    gl.uniform1f(basinFinish,basin);
    gl.uniform3f(gl.getUniformLocation(grade,'lens'),cam.mirrorLevel||0,cam.calm?0:cam.time||0,cam.mirrorWeight||0);
    gl.uniform3f(gl.getUniformLocation(grade,'fromCenter'),cam.x-p.x,cam.y-p.y,cam.z-p.z);
    for(let i=0;i<4;i++){
      const sole=cam.soles?.[i];
      gl.uniform3f(gl.getUniformLocation(grade,'soles['+i+']'),
        sole?sole[0]-p.x:16,sole?sole[1]-p.y:16,sole?sole[2]-p.z:16);
    }
    for(let i=0;i<3;i++){
      const member=p.party?.[i],f=member?.view>.18?member:null,u=i===0?'deerFoot':i===1?'spriteFoot':'allyFoot';
      gl.uniform3f(gl.getUniformLocation(grade,u),f?f.x-p.x:16,f?f.y-p.y:16,f?f.z-p.z:16);
    }
    gl.uniform3f(gl.getUniformLocation(grade,'slope'),frame.width*.5/cam.focal,frame.height*.5/cam.focal,1);
    gl.uniformMatrix3fv(gl.getUniformLocation(grade,'orientation'),false,rotation);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(finished){
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.useProgram(resolve);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,finished.color);
      gl.uniform1i(gl.getUniformLocation(resolve,'paper'),2);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.enable(gl.DEPTH_TEST);
  }
  function draw(cam,chunks) {
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    if(cam.expression&&faceSheet){
      const image=snowPortrait(cam.expression);
      if(image.serial!==faceVersion){
        gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,faceSheet);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.generateMipmap(gl.TEXTURE_2D);faceVersion=image.serial;
        gl.activeTexture(gl.TEXTURE2);
      }
    }
    gl.useProgram(program);gl.uniform1f(clock,cam.time||0);gl.uniform1i(actors,0);
    gl.viewport(0,0,w,h);
    fit(w,h,!cam.light);
    const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);
    const p=Math.sin(cam.pitch),q=Math.cos(cam.pitch);
    rotation[0]=c; rotation[1]=-s*p; rotation[2]=s*q;
    rotation[3]=0; rotation[4]=q;    rotation[5]=p;
    rotation[6]=s; rotation[7]=c*p;  rotation[8]=-c*q;
    const terrace=cam.macro?Math.hypot(cam.x-34,cam.z+6):10;
    const across=s*.515+c*.857;
    const weight=Math.max(0,Math.min(1,(across-.774)*5.35,(7.-terrace)*.29,1.8-5.*Math.abs(p)));
    const previousBasin=basin;
    basin=(cam.macro||0)*weight*weight*(3-2*weight);
    gl.uniform1f(basinScene,basin);
    gl.uniform3f(eye,cam.x,cam.y,cam.z);
    const origin=cam.crown;
    if(origin)gl.uniform3fv(crown,origin);else gl.uniform3f(crown,0,1000,0);
    gl.uniformMatrix3fv(view,false,rotation);
    gl.uniform4f(projection,2*cam.focal/w,2*cam.focal/h,
      (far+near)/(far-near),-2*near*far/(far-near));
    const changed=!lastCam||previousBasin!==basin|| ['x','y','z','pitch','yaw','focal'].some(k=>cam[k]!==lastCam[k]);
    const water=cam.z<5&&cam.z>-47&&Math.abs(cam.x)<62;
    if(changed||cam.time-lastSample>(water?.105:1.3)){
      gl.bindFramebuffer(gl.FRAMEBUFFER,scenery.fbo);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      for(const chunk of chunks)if(!chunk.dynamic&&!(cam.firSight&&chunk.fir))submit(chunk);
      if(cam.firSight){
        gl.uniform4fv(firSight,cam.firSight);
        for(const chunk of chunks)if(chunk.fir)submit(chunk);
        gl.uniform4f(firSight,0,0,0,0);
      }
      lastCam=cam;lastSample=cam.time;scenery.filtered=false;
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scenery.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frame.fbo);
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame.fbo);
    gl.uniform1i(actors,1);
    activeCam=cam;
    const focus=cam.focus;
    // Upload the current pose once and use the same stream for its shadow.
    for(const chunk of chunks)if(chunk.dynamic){
      submit(chunk);
      gl.bindFramebuffer(gl.FRAMEBUFFER,movingFbo);
      gl.useProgram(moving);
      gl.uniform3f(gl.getUniformLocation(moving,'center'),focus.x,focus.y,focus.z);
      gl.viewport(0,0,side,side);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES,0,chunk.data.length/6);
      if(cam.mirrorWeight){
        gl.bindFramebuffer(gl.FRAMEBUFFER,reflection.fbo);
        gl.viewport(0,0,reflection.width,reflection.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.useProgram(mirror);
        gl.uniform1f(basinMirror,basin);
        gl.uniformMatrix3fv(gl.getUniformLocation(mirror,'view'),false,rotation);
        gl.uniform3f(gl.getUniformLocation(mirror,'eye'),cam.x,cam.y,cam.z);
        gl.uniform1f(gl.getUniformLocation(mirror,'level'),cam.mirrorLevel);
        gl.uniform4f(gl.getUniformLocation(mirror,'projection'),2*cam.focal/w,2*cam.focal/h,
          (far+near)/(far-near),-2*near*far/(far-near));
        gl.drawArrays(gl.TRIANGLES,0,chunk.data.length/6);
        for(const part of cam.mirrorParts)submit(part);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame.fbo);gl.viewport(0,0,w,h);
    }
    gl.bindVertexArray(null);
  }
  // A second, additive pass tests light sprites against the actual scene depth.
  // It never reads the framebuffer back to JavaScript.
  const bloom=gl.createProgram();
  function stage(kind,source){
    const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(bloom,shader);gl.deleteShader(shader);
  }
  stage(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec4 spot;
    layout(location=1) in vec4 rgb;
    out vec4 light;
    void main(){gl_Position=vec4(spot.xyz,1.);gl_PointSize=spot.w;light=rgb;}`);
  stage(gl.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    in vec4 light;
    out vec4 result;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      float r=length(q);
      vec2 star=abs(q)*vec2(1.35,1.);
      float beam=max(0.,1.-min(star.x,star.y)*(17.+r*58.))*max(0.,1.-length(star)*1.32);
      float strength=pow(max(0.,1.-r),3.)*.82+.44*max(0.,1.-r*7.);
      vec3 rgb=light.rgb*strength+mix(vec3(1.,.96,.79),light.rgb,.22)*beam*light.a;
      result=vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
    }`);
  gl.linkProgram(bloom);
  if(!gl.getProgramParameter(bloom,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(bloom));
  const bulbs=gl.createVertexArray(),vbo=gl.createBuffer(),points=new Float32Array(2048*8);
  const hues=new Map(),limit=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  gl.bindVertexArray(bulbs);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,16*i);
  }
  gl.bindVertexArray(null);
  let used=0;
  function dot(x,y,d,r,hue,alpha,star,bias){
    if(used>=points.length)return;
    if(!hues.has(hue))hues.set(hue,parseInt(hue.slice(1),16));
    const c=hues.get(hue),depth=Math.max(near,d-bias);
    points[used++]=x*2-1;points[used++]=1-y*2;
    points[used++]=(far+near-2*near*far/depth)/(far-near);
    points[used++]=Math.min(limit,2*r*gl.drawingBufferHeight);
    points[used++]=(c>>16)*alpha/255;points[used++]=(c>>8&255)*alpha/255;
    points[used++]=(c&255)*alpha/255;points[used++]=star;
  }
  function flush(){
    if(!used)return finish();
    gl.useProgram(bloom);gl.bindVertexArray(bulbs);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,points.subarray(0,used),gl.STREAM_DRAW);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
    gl.drawArrays(gl.POINTS,0,used/8);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);used=0;
    finish();
  }
  return {gpu:true,prepare,draw,drop,dot,flush};

  function software() {
    const ctx=canvas.getContext('2d',{alpha:true});
    if (!ctx) throw new Error('Canvas 2D unavailable');
    const {min,max,ceil,abs}=Math;
    const fog=new Float32Array(179*179+1);
    for (let i=101;i<fog.length;i++)
      fog[i]=1-Math.exp(-.0048*(Math.sqrt(i)-10));
    let w,h,frame,pixels,depth,background,zBuffer;
    let cx,cy,f,c,s,p,q,ex,ey,ez;
    // Reuse static color and depth while only the traveler and spirits move.
    const fixed=[];
    let valid=false;
    function resize() {
      w=canvas.width; h=canvas.height;
      cx=(w-1)*.5; cy=(h-1)*.5;
      frame=ctx.createImageData(w,h);
      pixels=new Uint32Array(frame.data.buffer);
      depth=new Float32Array(w*h);
      background=new Uint32Array(w*h);
      zBuffer=new Float32Array(w*h);
      lake=null;
      valid=false;
    }
    // Half-open spans, always walking shared edges top to bottom. This keeps
    // arbitrary adjacent triangles watertight without an extra coverage mask.
    let facePixels,paintVersion=-1;
    function updatePaint(img){
      if(img.serial===paintVersion&&facePixels)return;
      facePixels=img.getContext('2d').getImageData(0,0,1024,1024).data;
      paintVersion=img.serial;
    }
    function portraitSample(u,v,l){
      if(!facePixels)updatePaint(snowPortrait());
      const j=(max(0,min(1023,u*4.01176|0))+max(0,min(1023,v*4.01176|0))*1024)*4;
      const k=.73+.005*(l&63);
      return 0xff000000|min(255,(k+.07)*facePixels[j])|(min(255,k*facePixels[j+1])<<8)|(min(255,(k+.035)*facePixels[j+2])<<16);
    }
    function raster(x0,y0,d0,x1,y1,d1,x2,y2,d2,color,c1=color,c2=color,paint=false) {
      let tmp;
      if (y0>y1) {
        tmp=x1; x1=x0; x0=tmp;
        tmp=y1; y1=y0; y0=tmp;
        tmp=d1; d1=d0; d0=tmp;
        tmp=c1; c1=color; color=tmp;
      }
      if (y0>y2) {
        tmp=x2; x2=x0; x0=tmp;
        tmp=y2; y2=y0; y0=tmp;
        tmp=d2; d2=d0; d0=tmp;
        tmp=c2; c2=color; color=tmp;
      }
      if (y1>y2) {
        tmp=x2; x2=x1; x1=tmp;
        tmp=y2; y2=y1; y1=tmp;
        tmp=d2; d2=d1; d1=tmp;
        tmp=c2; c2=c1; c1=tmp;
      }
      const top=max(0,ceil(y0)),bottom=min(h,ceil(y2));
      if (top>=bottom || min(x0,x1,x2)>w-1 || max(x0,x1,x2)<=0) return;
      const dy1=y1-y0,dy2=y2-y0,dx1=x1-x0,dx2=x2-x0;
      const area=dx1*dy2-dx2*dy1;
      if (area===0) return;
      // Reciprocal depth is affine on a projected triangle.
      const invX=((d1-d0)*dy2-(d2-d0)*dy1)/area;
      const invY=((d2-d0)*dx1-(d1-d0)*dx2)/area;
      // Interpolate vertex lighting across the face as well as inverse depth.
      const r0=color&255,g0=color>>8&255,b0=color>>16&255;
      // Spare alpha values carry the material until the opaque pass ends.
      const tag=color>>>24,shadow=tag===253;
      const opaque=(tag===254||(!valid&&tag===252)?tag:255)<<24;
      const r1=(c1&255)-r0,g1=(c1>>8&255)-g0,b1=(c1>>16&255)-b0;
      const r2=(c2&255)-r0,g2=(c2>>8&255)-g0,b2=(c2>>16&255)-b0;
      const rx=(r1*dy2-r2*dy1)/area,gx=(g1*dy2-g2*dy1)/area,bx=(b1*dy2-b2*dy1)/area;
      const ry=(r2*dx1-r1*dx2)/area,gy=(g2*dx1-g1*dx2)/area,by=(b2*dx1-b1*dx2)/area;
      const cut=min(bottom,max(top,ceil(y1)));
      const long=dx2/dy2;
      const upper=dy1===0?0:dx1/dy1;
      const lower=y1===y2?0:(x2-x1)/(y2-y1);
      for (let y=top;y<bottom;y++) {
        const a=x0+(y-y0)*long;
        const b=y<cut?x0+(y-y0)*upper:x1+(y-y1)*lower;
        const l=max(0,ceil(min(a,b))),r=min(w,ceil(max(a,b)));
        let d=d0+(l-x0)*invX+(y-y0)*invY;
        const end=y*w+r;
        for (let k=y*w+l;k<end;k++,d+=invX) {
          if (d>depth[k]) {
            const u=k-y*w-x0,v=y-y0;
            if(shadow){
              if(depth[k]===zBuffer[k])pixels[k]=mix(background[k],0xff421c0b,(r0+u*rx+v*ry)|0);
              continue;
            }
            depth[k]=d;
            pixels[k]=paint?portraitSample(r0+u*rx+v*ry,g0+u*gx+v*gy,b0+u*bx+v*by+.5):opaque|(r0+u*rx+v*ry+.5)|((g0+u*gx+v*gy+.5)<<8)|((b0+u*bx+v*by+.5)<<16);
          }
        }
      }
    }
    // Only triangles straddling the near plane enter this branch. Compute
    // intersections in a canonical order so neighboring faces agree exactly.
    const ax=new Float64Array(3),ay=new Float64Array(3),az=new Float64Array(3);
    const bx=new Float64Array(4),by=new Float64Array(4),bd=new Float64Array(4);
    function clipped(x0,y0,z0,x1,y1,z1,x2,y2,z2,color) {
      ax[0]=x0; ax[1]=x1; ax[2]=x2;
      ay[0]=y0; ay[1]=y1; ay[2]=y2;
      az[0]=z0; az[1]=z1; az[2]=z2;
      let n=0;
      for (let i=0,j=2;i<3;j=i++) {
        const front=az[i]>=near;
        if (front!==(az[j]>=near)) {
          const a=front?j:i,b=front?i:j,t=(near-az[a])/(az[b]-az[a]);
          bd[n]=1/near;
          bx[n]=cx+(ax[a]+(ax[b]-ax[a])*t)*bd[n];
          by[n]=cy+(ay[a]+(ay[b]-ay[a])*t)*bd[n];
          ++n;
        }
        if (front) {
          bd[n]=1/az[i];
          bx[n]=cx+ax[i]*bd[n]; by[n]=cy+ay[i]*bd[n];
          ++n;
        }
      }
      for (let i=2;i<n;i++)
        raster(bx[0],by[0],bd[0],bx[i-1],by[i-1],bd[i-1],bx[i],by[i],bd[i],color);
    }
    // Same materials and sun direction as the WebGL scene. The snow already
    // contains baked contact shadows, so keep the colour wash at the vertices.
    const saturate=x=>min(1,max(0,x));
    function light(t,s,i,j,x,y,z,fog,actor){
      const m=s[j+3];
      let r=t[i+3],g=t[i+4],b=t[i+5];
      if(m===16){
        const side=(s[j]*x+s[j+1]*y+s[j+2]*z)>0?-1:1;
        const fill=side*(-.58*s[j]+.68*s[j+1]-.445*s[j+2])/127;
        return (r+.5)|((g+.5)<<8)|((b+max(7,min(52,33+fill*26)))<<16);
      }
      const sign=(s[j]*x+s[j+1]*y+s[j+2]*z)>0?-1/127:1/127;
      const nx=s[j]*sign,ny=s[j+1]*sign,nz=s[j+2]*sign;
      const sun=saturate(.31+2.24*(.3864*nx+.2484*ny-.8882*nz));
      const warm=.63*sun+.21*max(0,ny);
      const X=t[i],Y=t[i+1],Z=t[i+2];
      // Undo the baked fade of trails.shadow on the ice, village road,
      // bridge and raised palace rug. Composite it over the actual floor.
      if(actor&&m===14&&fixed.length&&ny>.8&&(abs(Y+.347)<.0001||abs(Y-.043)<.0001||
        abs(Y-.125)<.0001||abs(Y-.143)<.0001||abs(Y-.183)<.0001)){
        const rug=Y>.12&&Z< -47&&g<59;
        const fade=Y<0?(119-g)/68:rug?(168-r)/124:(206-g)/159;
        return 0xfd000000|saturate(fade)*235;
      }
      if(m===15){fog*=.42;r=81+.62*r;g=76+.62*g;b=66+.62*b;}
      else if(m===13){r=145+r*.38;g=114+g*.38;b=72+b*.38;}
      else if(m===11&&!actor){
        const edge=saturate((r-40)/83),mist=saturate(fog*6);
        return 0xfe000000|(56+71*edge+64*mist)|((102+57*edge+53*mist)<<8)|((143+48*edge+43*mist)<<16);
      }
      else if(!actor&&(m===10||m===14)&&Z< -43&&Z> -99&&abs(X)<37&&Y>.24){
        // The sun reaches the eastern buttresses before the lower arcade.
        const ridge=saturate((Y+.26*X-11)*.133);
        const key=saturate(.22+.94*nx-.38*nz+.25*ny);
        const lit=.62*key+ridge*(.29+.63*key);
        r=r*(.595+.39*lit)+26*ridge*key;g=g*(.664+.208*lit)+8*ridge*key;b=b*(.824+.03*lit);
      }
      else if(!actor&&(m===9||m===10)){
        const bank=saturate(1.35-.0021*(X-34)**2-.0064*(Z+1)**2);
        const beam=warm*(.73-.56*bank);
        r*=.56+.41*beam;g*=.655+.269*beam;b*=.818+.057*beam;
      }
      else if(m===17){
        const dye=r*.681*(.887+.176*warm+.016*ny);
        r=dye*(.993+.035*warm);g=dye;b=dye*(1.036-.049*warm);
      }
      else if(m===19||m===20){
        const reflected=ny*ny*(m===20?26:7);
        r=r*(.67+.31*warm)+reflected;g=g*(.71+.26*warm)+reflected;b=b*(.80+.21*warm)+1.15*reflected;
      }
      else if(m!==14){
        const l=(actor?.760:.637)+.048*ny;
        r=r*(l+.315*warm)+5;g=g*(l+.054+.202*warm)+6;b=b*(l+.16+.013*warm)+8;
      }
      fog=min(.92,fog*(1+.68*saturate(1-Y*.13)));
      const f=1-fog;
      const alpha=!actor&&m===9?0xfc000000:0xff000000;
      return alpha|min(255,r*f+162*fog+.5)|(min(255,g*f+190*fog+.5)<<8)|(min(255,b*f+233*fog+.5)<<16);
    }
    // During a walk the distant trees and towers still show practically
    // the same faces. Reuse their vertex colours between nearby preview
    // frames. A settled view always gets a fresh lighting evaluation.
    const colours=new WeakMap();
    function batch(chunk,cut,draft=false) {
      const t=chunk.data,n=chunk.surface,actor=!!chunk.dynamic;
      let cache;
      if(!actor){
        let entry=colours.get(chunk);
        if(!entry){
          entry={data:new Uint32Array(t.length/6)};
          colours.set(chunk,entry);
        }
        const range=max(1.7,.072*chunk.depth);
        if(!draft||!(abs(entry.x-ex)+abs(entry.y-ey)+abs(entry.z-ez)<range)){
          entry.x=ex;entry.y=ey;entry.z=ez;entry.data.fill(0);
        }
        cache=entry.data;
      }
      for (let i=0;i<t.length;i+=18) {
        const x0=t[i]-ex,y0=t[i+1]-ey,z0=t[i+2]-ez;
        const x1=t[i+6]-ex,y1=t[i+7]-ey,z1=t[i+8]-ez;
        const x2=t[i+12]-ex,y2=t[i+13]-ey,z2=t[i+14]-ez;
        const b0=s*x0-c*z0,b1=s*x1-c*z1,b2=s*x2-c*z2;
        const d0=q*b0+p*y0,d1=q*b1+p*y1,d2=q*b2+p*y2;
        if (max(d0,d1,d2)<near) continue;
        if(cut&&cut((x0+x1+x2)/3+ex,(y0+y1+y2)/3+ey,(z0+z1+z2)/3+ez))continue;
        const u0=f*(c*x0+s*z0),u1=f*(c*x1+s*z1),u2=f*(c*x2+s*z2);
        const v0=f*(p*b0-q*y0),v1=f*(p*b1-q*y1),v2=f*(p*b2-q*y2);
        if (u0 < -cx*d0 && u1 < -cx*d1 && u2 < -cx*d2 ||
            u0 > (cx+1)*d0 && u1 > (cx+1)*d1 && u2 > (cx+1)*d2 ||
            v0 < -cy*d0 && v1 < -cy*d1 && v2 < -cy*d2 ||
            v0 > (cy+1)*d0 && v1 > (cy+1)*d1 && v2 > (cy+1)*d2) continue;
        const a0=1/d0,a1=1/d1,a2=1/d2;
        const cross=min(d0,d1,d2)<near;
        if(!cross){
          // If a triangle misses every pixel centre, avoid all material work.
          const row=ceil(cy+v0*a0);
          if(row===ceil(cy+v1*a1)&&row===ceil(cy+v2*a2))continue;
          const col=ceil(cx+u0*a0);
          if(col===ceil(cx+u1*a1)&&col===ceil(cx+u2*a2))continue;
          if(draft){
            const vx=u1*a1-u0*a0,vy=v1*a1-v0*a0,wx=u2*a2-u0*a0,wy=v2*a2-v0*a0;
            if(abs(vx*wy-vy*wx)<.38)continue;
          }
        }
        const index=i/6;
        if(!cross&&cache&&cache[index]){
          raster(cx+u0*a0,cy+v0*a0,a0,cx+u1*a1,cy+v1*a1,a1,cx+u2*a2,cy+v2*a2,a2,
            cache[index],cache[index+1],cache[index+2]);
          continue;
        }
        const a=x0+x1+x2,b=y0+y1+y2,e=z0+z1+z2;
        const dist2=(a*a+b*b+e*e)/9;
        const mist=dist2>=32041 ? fog[32041] : fog[dist2|0],j=i/6*4;
        const color=light(t,n,i,j,x0,y0,z0,mist,actor);
        if(cross){
          clipped(u0,v0,d0,u1,v1,d1,u2,v2,d2,color);
        } else {
          const first=light(t,n,i+6,j+4,x1,y1,z1,mist,actor);
          const second=light(t,n,i+12,j+8,x2,y2,z2,mist,actor);
          if(cache){cache[index]=color;cache[index+1]=first;cache[index+2]=second;}
          raster(cx+u0*a0,cy+v0*a0,a0,cx+u1*a1,cy+v1*a1,a1,cx+u2*a2,cy+v2*a2,a2,color,first,second,n[j+3]===16);
        }
      }
    }
    // A third-size reflection image uses the scene we just rasterized.
    // Reflect a point at world height Y by subtracting 2*(Y+.39) from it.
    // In camera coordinates this changes depth as well as screen height:
    // d' = d - 2*sin(pitch)*(Y+.39). Use reciprocal depth throughout.
    let lake,dome,reflecting=false;
    const waves=new Float32Array(1024);
    for(let i=0;i<1024;i++)waves[i]=Math.sin(i*Math.PI/512);
    const wave=a=>waves[(a*(512/Math.PI))&1023];
    const pack=(r,g,b)=>0xff000000|min(255,r+.5)|(min(255,g+.5)<<8)|(min(255,b+.5)<<16);
    // Restrict the fine brushwork to the full-resolution cached image.
    function snowGrain(){
      for(let y=0;y<h;y++){
        const forward=q+p*(y-cy)/f;
        for(let x=0,k=y*w;x<w;x++,k++){
          const col=pixels[k];
          if((col>>>24)!==252)continue;
          const d=1/depth[k],u=(x-cx)/f;
          const X=ex+d*(s*forward+c*u),Z=ez+d*(s*u-c*forward);
          const fleck=(Math.imul(k^(k>>>5),0x27d4eb2d)>>>27)-15;
          const brush=wave(.9*X+.42*Z)+.61*wave(Z*4.7+1.48*X);
          const tint=saturate(1-d/49)*(brush*3.1+fleck*.31+wave(Z*17-X*4.1)*1.4);
          pixels[k]=pack(max(0,(col&255)+tint),max(0,(col>>8&255)+tint),max(0,(col>>16&255)+.71*tint));
        }
      }
    }
    function mix(a,b,t){
      const rb=0xff00ff,g=0xff00;
      return 0xff000000|((((a&rb)*(256-t)+(b&rb)*t)>>>8)&rb)|
        ((((a&g)*(256-t)+(b&g)*t)>>>8)&g);
    }
    function reflectionBuffer(){
      const W=ceil(w/3),H=ceil(h/3);
      if(!dome&&window.alpineDome){
        // Do not disturb the state or animation of the visible sky canvas.
        const cv=document.createElement('canvas');
        cv.width=2048;cv.height=267;
        const dc=cv.getContext('2d');
        dc.drawImage(window.alpineDome,0,0,cv.width,cv.height);
        dome=new Uint32Array(dc.getImageData(0,0,cv.width,cv.height).data.buffer);
      }
      return {W,H,colour:new Uint32Array(W*H),z:new Float32Array(W*H),
        shade:new Uint8Array(W*H),mask:new Uint8Array(w*h)};
    }
    function reflectLake(draft){
      reflecting=false;
      // The first and last water pixels also bound the work in a close-up.
      let first=0,last=w*h-1;
      while(first<=last && (pixels[first]>>>24)!==254)first++;
      if(first>last)return;
      while((pixels[last]>>>24)!==254)last--;
      const height=ey+.39;
      const gain=saturate((26-ey)/6)*saturate(height*4);
      if(!gain){
        for(let k=first;k<=last;k++)if((pixels[k]>>>24)===254)pixels[k]|=0xff000000;
        return;
      }
      reflecting=true;
      if(!lake)lake=reflectionBuffer();
      const {W,H,colour,z,mask}=lake;
      mask.fill(0);z.fill(0);
      const lo=max(0,(first/w/3|0)-3),hi=min(H,(last/w/3|0)+4);
      const step=draft?3:2;
      for(let y=0;y<hi*3&&y<h;y+=step){
        const vertical=p+q*(cy-y)/f;
        for(let x=0,k=y*w;x<w;x+=step,k+=step){
          const d=depth[k];
          if(d<.009)continue;
          const r=vertical+height*d;
          if(r<.016*d)continue;
          const scale=1-2*p*r;
          if(scale<.05)continue;
          const v=(cy+(y-cy+2*q*f*r)/scale)/3;
          if(v<lo||v>=hi)continue;
          const u=(cx+(x-cx)/scale)/3;
          if(u<0||u>=W)continue;
          const j=(v|0)*W+(u|0);
          if(d>z[j]*scale){z[j]=d/scale;colour[j]=pixels[k];}
        }
      }
      // Fill gaps outside the view with the reflected ray on the mountain
      // panorama, including the sky that was above the top of the frame.
      for(let j=lo;j<hi;j++){
        const a=(cy-j*3-1)/f,up=-p-a*q,forward=q-p*a;
        for(let i=0,k=j*W;i<W;i++,k++){
          if(z[k])continue;
          if(!dome){colour[k]=0xffdfcec2;continue;}
          const dx=(i*3+1-cx)/f;
          const az=yaw+Math.atan2(dx,forward);
          const el=Math.atan2(up,Math.sqrt(forward*forward+dx*dx));
          const u=Math.floor(az*(2048/(2*Math.PI)))&2047;
          const v=min(266,max(0,266-el*325|0));
          colour[k]=dome[v*2048+u];
        }
      }
      for(let y=first/w|0;y<=last/w;y++){
        const a=(y-cy)/f,down=q*a-p,forward=q+p*a;
        const reach=height/max(.001,down);
        const amount=gain*(.665-.448*saturate(down))*saturate((52-reach)/23);
        const shimmer=gain*saturate(1.2-down*1.6);
        const x0=ex+reach*(s*forward-c*cx/f),z0=ez-reach*(c*forward+s*cx/f);
        const vx=c*reach/f,vz=s*reach/f;
        for(let x=0,k=y*w;x<w;x++,k++){
          const ice=pixels[k];
          if((ice>>>24)!==254)continue;
          const X=x0+x*vx,Z=z0+x*vz;
          const ripple=wave(7*Z+1.65*wave(.73*X))+.54*wave(23*Z-.54*X);
          const v=min(H-1,max(0,(y-1)*.333333+ripple*h*.00112));
          const j=(v|0)*W,i=min(W-1,max(0,(x-1)*.333333));
          const k0=j+(i|0),k1=min(j+W-1,k0+1),next=j+W<W*H?W:0;
          const t=(i-(i|0))*256|0;
          const ghost=mix(mix(colour[k0],colour[k1],t),mix(colour[k0+next],colour[k1+next],t),(v-(v|0))*256|0);
          const ray=(x-cx)/f;
          const gap=forward*(s*.917-c*.4)+ray*(c*.917+s*.4);
          const spark=saturate((ripple+.38*wave(141*Z+.64*X)-1.13)*1.85);
          const sun=(forward*(c*.917+s*.4)>0?shimmer:0)*(15+86*spark)/(1+gap*gap*228);
          const grain=4*ripple+9*spark+4*wave(Z*2.5+X*.73);
          const red=(ice&255)*(1-amount)+amount*(21+.843*(ghost&255));
          const green=(ice>>8&255)*(1-amount)+amount*(15+.898*(ghost>>8&255));
          const blue=(ice>>16&255)*(1-amount)+amount*(13+.928*(ghost>>16&255));
          pixels[k]=pack(red+grain+sun,green+grain+.69*sun,blue+grain+.39*sun);
          mask[k]=amount*188|0;
        }
      }
    }
    // Only changed samples can belong to the live party. Keep their ghosts
    // off the snow, and let the cached ice show through the contact shadows.
    function reflectActors(){
      const {W,H,colour,z,shade,mask}=lake,height=ey+.39;
      // The fixed scene has already been composited. Reuse its small target
      // for the party, and cast a second silhouette away from the sun.
      z.fill(0);shade.fill(0);
      const side=1.132*c-2.602*s,along=1.132*s+2.602*c;
      for(let y=0;y<h;y++){
        const vertical=p+q*(cy-y)/f;
        for(let x=0,k=y*w;x<w;x+=2,k+=2){
          const d=depth[k];
          if(d<=zBuffer[k])continue;
          const r=vertical+height*d;
          if(r<.014*d)continue;
          const cast=1-(q*along+p)*r;
          if(cast>.08&&r<3.5*d){
            const tx=(cx+(x-cx-f*side*r)/cast)/3,ty=(cy+(y-cy+f*(q-p*along)*r)/cast)/3;
            if(tx>=0&&tx<W&&ty>=0&&ty<H)shade[(ty|0)*W+(tx|0)]=1;
          }
          const scale=1-2*p*r;
          if(scale<.05)continue;
          const v=(cy+(y-cy+2*q*f*r)/scale)/3,u=(cx+(x-cx)/scale)/3;
          if(u<0||u>=W||v<0||v>=H)continue;
          const j=(v|0)*W+(u|0);
          if(d>z[j]*scale){z[j]=d/scale;colour[j]=pixels[k];}
        }
      }
      for(let j=0;j<z.length;j++){
        if(!z[j]&&!shade[j])continue;
        const weight=shade[j]*4+(shade[j-1]||0)+(shade[j+1]||0)+(shade[j-W]||0)+(shade[j+W]||0);
        const x0=3*(j%W),y0=3*(j/W|0);
        for(let y=y0;y<min(h,y0+3);y++)for(let x=x0;x<min(w,x0+3);x++){
          const k=y*w+x;
          if(!mask[k]||depth[k]!==zBuffer[k])continue;
          if(z[j])pixels[k]=mix(pixels[k],colour[j],mask[k]);
          if(weight)pixels[k]=mix(pixels[k],0xff5c3117,weight*11);
        }
      }
    }
    let yaw,pitch;
    function draw(cam,chunks) {
      if(cam.expression)updatePaint(snowPortrait(cam.expression));
      if (canvas.width!==w||canvas.height!==h) resize();
      let same=valid&&ex===cam.x&&ey===cam.y&&ez===cam.z&&yaw===cam.yaw&&pitch===cam.pitch&&f===cam.focal;
      let count=0;
      for (let i=0;i<chunks.length;i++) {
        const chunk=chunks[i];
        if (chunk.dynamic) continue;
        if (chunk!==fixed[count]) same=false;
        fixed[count++]=chunk;
      }
      if (fixed.length!==count) same=false;
      fixed.length=count;
      if (same) {
        pixels.set(background); depth.set(zBuffer);
      } else {
        ex=cam.x; ey=cam.y; ez=cam.z;
        yaw=cam.yaw; pitch=cam.pitch; f=cam.focal;
        c=Math.cos(yaw); s=Math.sin(yaw);
        p=Math.sin(pitch); q=Math.cos(pitch);
        pixels.fill(0); depth.fill(0);
        for (let i=0;i<count;i++)batch(fixed[i],fixed[i].fir&&cam.behindFirCut,valid);
        if (count) {
          if(!valid)snowGrain();
          reflectLake(valid);
          background.set(pixels); zBuffer.set(depth);
        }
        valid=count>0;
      }
      for (let i=0;i<chunks.length;i++) if (chunks[i].dynamic) batch(chunks[i]);
      if (count&&reflecting)reflectActors();
      ctx.putImageData(frame,0,0);
    }
    function occluded(x,y,d,r){
      return depth[(x*w|0)+(y*h|0)*w]*(d-.14-.4*r)>1;
    }
    return {gpu:false,draw,occluded,drop(){valid=false;fixed.length=0;}};
  }
};
