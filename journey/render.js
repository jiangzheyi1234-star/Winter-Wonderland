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
    vec3 moonSpace(vec3 p) {
      return vec3((p.xz+vec2(-.59,.83)*p.y)/149.,.5-p.y/90.);
    }`;
  const depthPass=shaderProgram(`#version 300 es
    layout(location=0) in vec3 position;
    ${lightProjection}
    void main(){gl_Position=vec4(moonSpace(position),1.);}`,
    `#version 300 es
    precision mediump float;
    void main(){}`);
  const moving=shaderProgram(`#version 300 es
    layout(location=0) in vec3 position;
    uniform vec3 center;
    void main(){
      vec3 p=position-center;
      gl_Position=vec4((p.xz+vec2(-.59,.83)*p.y)/10.,-p.y/32.,1.);
    }`,`#version 300 es
    precision mediump float;
    void main(){}`);
  // Mirrored frustum, rendered at reduced resolution. The camera can see
  // objects above its usual field of view, including the vaulted ceiling.
  const mirror=shaderProgram(`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 tint;
    layout(location=2) in vec4 surface;
    uniform mat3 view;
    uniform vec4 projection;
    uniform vec3 eye;
    uniform float level;
    out vec3 light;
    out float height;
    void main(){
      vec3 v=position-eye;
      height=position.y-level;
      v.y-=2.*height;
      if(level>0.)height-=.126;
      vec3 p=view*v;
      gl_Position=vec4(p.xy*projection.xy,p.z*projection.z+projection.w,p.z);
      float key=abs(dot(surface.xyz/127.,vec3(.43,.72,-.54)));
      vec3 base=surface.w==16.?vec3(1.,.81,.74):tint/255.;
      light=base*(surface.w==13.?1.22:.54+.37*key);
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
    flat out int material;
    void main(){
      vec3 p=view*(position-eye);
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
    uniform vec4 firSight;
    uniform sampler2DShadow atlas;
    uniform sampler2D grain;
    uniform sampler2D facePaint;
    out vec4 result;
    ${lightProjection}
    float visibility(vec3 n,float facing){
      vec3 p=moonSpace(pos+n*.063)*.5+.5;
      p.z-=.00027+.00058*(1.-facing);
      vec2 halfPixel=vec2(.61)/vec2(textureSize(atlas,0));
      vec3 a=vec3(halfPixel,0.),b=vec3(halfPixel.x,-halfPixel.y,0.);
      return .25*(texture(atlas,p-a)+texture(atlas,p+a)+texture(atlas,p-b)+texture(atlas,p+b));
    }
    float lightAt(vec3 delta,vec3 n,float falloff){
      float w=dot(delta,delta);
      float l=dot(delta,n)*inversesqrt(.0001+w);
      float fade=max(0.,1.-falloff*w);
      return fade*fade*(.21+.79*max(0.,l));
    }
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    // Successive planes inside the ice displace the same veins by
    // different amounts. The inner pattern lags as the camera orbits.
    vec3 crystal(vec3 c,vec3 n,vec3 v,float d,float edge,float ice){
      vec3 p=pos-.48*refract(-v,n,.764);
      float x=p.x+.73*p.z;
      float u=x*.93-p.y*.39;
      float a=sin(u*1.87+.36*sin(p.y*2.+p.z)+.4*v.y);
      float b=cos(2.87*x+p.y*.82-.42*a);
      float l=.5+.24*a+.21*b;
      float foil=1.-smoothstep(.021,.095,abs(a*.76-b*.46+.16));
      float gleam=.5+.5*sin(p.y*.754-x*1.47+v.x+sin(p.z*.7));
      vec3 cool=mix(vec3(.244,.14,.63),vec3(.021,.69,.963),smoothstep(.14,.76,l));
      float column=smoothstep(.44,.99,.5+.5*cos(x*6.28-.42*p.y+.27*a));
      vec3 light=cool*(.063+.142*gleam+.062*column);
      light+=vec3(.27,.83,1.)*(foil*.128+edge*edge*.28);
      float bottom=1.-smoothstep(.16,3.,pos.y);
      light+=vec3(.015,.25,.33)*bottom*(.37+.63*l);
      float crest=smoothstep(5.,18.,pos.y);
      light+=vec3(.046,.27,.56)*crest*(.29+.35*gleam);
      return c*(1.-ice*.085)+light*ice*(1.-.58*smoothstep(28.,126.,d));
    }
    vec3 water(vec3 c,vec3 v,float edge){
      vec2 t=pos.xz;
      float h=sin(7.*t.y+1.4*time+2.*sin(t.x*.9))*.24+sin(13.*t.y-.72*time+4.*sin(t.x*.4))*.16;
      float glints=smoothstep(.21,.392,h);
      float beam=1.-smoothstep(.02,.22,abs(v.x+.20+h*.4));
      float reflection=(1.-smoothstep(.1,3.2,abs(abs(t.x)-4.1+h)))*(.5+.5*sin((t.y+1.)*.52));
      c=mix(c,vec3(.34,.69,.93),.55*edge)+vec3(.38,.47,.59)*beam*glints;
      c+=vec3(.73,.39,.14)*reflection*(.11+glints)*edge;
      return c;
    }
    void main(){
      int m=material;
      vec3 v=eye-pos;
      // Only obstructing branches, ornaments and gifts recede. Keep the
      // foot of the tree, the far boughs, the scene and the traveler intact.
      if(firSight.w>0.&&pos.y>.138){
        float along=dot(-v,firSight.xyz);
        float width=1.58+max(0.,firSight.w-along)*.81;
        if(along<firSight.w+.19){
          float side=dot(v,v)-along*along;
          float erase=1.-smoothstep(width*width,(width+.44)*(width+.44),side);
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
      if(m==16){
        float tile=floor(color.b*255./64.+.5);
        vec2 atlasUV=(color.xy+vec2(mod(tile,2.),floor(tile*.5)))*.5;
        vec3 albedo=texture(facePaint,atlasUV).rgb;
        // Warm softbox on the cheek, cool backscatter along the jaw.
        float key=dot(n,vec3(-.58,.68,-.445));
        float wrap=smoothstep(-.51,.47,key);
        c=albedo*mix(vec3(.854,.729,.78),vec3(1.01,.931,.936),wrap);
        c+=rim*vec3(.066,.136,.193)+vec3(.016,.01,.014);
      }else if(m==15){
        vec2 uv=vec2(pos.x+pos.z,pos.y-.7*abs(pos.x-pos.z));
        c+=.054*(texture(grain,uv*.026).r-.5);
      }else if(m==11)c=water(c,v,edge);
      else if(m<13){
        const vec3 moon=vec3(.412,.7,-.581);
        const vec3 key=vec3(-.61,.66,.439);
        vec3 reflected=reflect(-v,n);
        float lambert=max(dot(n,moon),0.);
        float lit=visibility(n,lambert);
        float fill=dot(n,key);
        float soft=.49*smoothstep(-.18,.17,fill)+.51*max(fill,0.);
        float rimLight=clamp(.47+n.y*.33+lambert*.8,0.,1.);
        float warm=lightAt(vec3(4.84,3.38,31.36)-pos,n,.020);
        warm+=lightAt(vec3(-4.76,3.38,32.2)-pos,n,.020);
        warm+=lightAt(vec3(9.,2.,29.)-pos,n,.022)*.86;
        warm+=lightAt(vec3(-7.55,3.3,18.6)-pos,n,.012)*1.24;
        warm+=lightAt(vec3(0.,4.,-49.)-pos,n,.006)*1.21;
        if(pos.z<4.&&pos.z> -40.){
          vec3 lamp=vec3(sign(pos.x)*3.55,2.88,2.-12.*round((2.-pos.z)/12.));
          warm+=lightAt(lamp-pos,n,.027);
        }
        bool palace=abs(pos.x)<31.&&pos.z< -46.&&pos.z> -90.;
        if(palace){
          vec3 inward=vec3(sign(pos.x)*5.47,3.68,-52.7+round((pos.z+52.7)/6.95)*6.95);
          warm+=.93*lightAt(inward-pos,n,.039);
          warm+=1.35*lightAt(vec3(0.,5.8,-65.8)-pos,n,.016);
        }
        bool path=(m==9||m==10)&&pos.y<.12;
        vec3 ambient=mix(vec3(.349,.34,.526),vec3(.552,.66,.83),n.y*.5+.5);
        if(actors)ambient+=vec3(.153,.127,.076);
        vec3 light=ambient+vec3(.29,.242,.146)*soft+
          vec3(.17,.194,.208)*lambert*lit;
        light*=mix(vec3(.754,.79,.909),vec3(1.),lit);
        if(m==9||m==3||m==4)light*=vec3(.87,.9,.926);
        if(m==2)light=vec3(.87,.78,.824)+soft*vec3(.24,.26,.216);
        if(path)light=mix(vec3(.64,.705,.841),vec3(.837,.883,.965),lit);
        c=c*light+vec3(.012,.02,.057)*(1.-soft);
        float snow=m==9||m==10?.54:1.;
        c+=(color*.7+.32)*vec3(.49,.235,.056)*warm*(path?.29:snow);
        float highlight=clamp(dot(reflected,key),0.,1.);
        float aurora=smoothstep(.24,.61,reflected.y);
        if(m==5||m==6){
          // Gold and glass pick up a dark horizon between sky and ground.
          vec3 sky=mix(vec3(.58,.29,.18),vec3(.99,.88,.65),aurora);
          float line=smoothstep(.125,.16,reflected.y)-smoothstep(.18,.28,reflected.y);
          if(m==5)c=c*(sky+.36)+vec3(.18,.081,.006)*line;
          else c+=vec3(.08,.158,.214)*(aurora+.39*line);
          c+=vec3(1.,.89,.66)*pow(highlight,33.)*.9+vec3(.7,.91,1.)*pow(max(0.,dot(reflected,moon)),54.);
          c+=vec3(.58,.72,.92)*rim*.52;
        }else if(m==3){
          // The specular ribbon runs across the hair, with a broken second band.
          float band=n.y-.15*dot(n,v);
          c+=vec3(.137,.164,.191)*(1.-smoothstep(.019,.125,abs(band-.197)))*(.43+.57*soft);
          c+=vec3(.109,.145,.22)*(1.-smoothstep(.008,.048,abs(band-.36)))*soft;
          c+=vec3(.212,.29,.43)*rim*rimLight;
        }else if(m==7){
          float iceLight=.23*aurora+.52*rim+.21*pow(highlight,7.);
          c+=vec3(.315,.627,.831)*iceLight;
          c+=vec3(.39,.71,.97)*pow(max(0.,dot(reflected,moon)),52.)*lit;
        }else if(m==8){
          c*=vec3(.88,1.02,.973);
          c+=vec3(.093,.233,.19)*rim*rimLight*lit;
        }else{
          c+=vec3(.21,.358,.475)*rim*rimLight*(actors?.94:.51);
          if(m==1||m==4)c+=vec3(.123,.047,.041)*pow(highlight,10.)+vec3(.153,.052,.05)*rim;
        }
        if(!actors&&d<80.&&(m==7||m==9||m==10||m==12||m==0)){
          vec2 uv=pos.xz+pos.y*vec2(.57,.93);
          if(m==12)uv=vec2(pos.x+pos.z,pos.y*8.);
          float fine=texture(grain,uv*.387).r-.5;
          float brush=texture(grain,uv*.018).r-.5;
          float large=texture(grain,uv*.0042).r-.5;
          float frosted=(fine*.075+brush*.083+large*.097);
          c+=frosted*(.19+c)*(1.-smoothstep(23.,80.,d))*(m==12?1.62:.66);
          if(m==7)c+=vec3(.064,.14,.18)*smoothstep(.17,.48,large+brush*.5);
          if(m==9&&d<24.&&n.y>.37){
            vec2 p=pos.xz*13.;
            float seed=hash(floor(p));
            float flash=max(0.,sin(seed*74.+time*1.55));
            float point=1.-smoothstep(.025,.26,length(fract(p)-.5));
            c+=vec3(.56,.75,.84)*point*pow(flash,12.)*step(.82,seed)*(1.-smoothstep(7.,24.,d));
          }
        }
        if(palace&&!actors){
          if((m==7||m==0||m==6||m==10)&&pos.y>.23&&color.b>color.r+.028){
            c=crystal(c,n,v,d,edge,m==7?1.:.64);
          }
          if(pos.y<.23&&abs(pos.x)<12.){
            // Bands of warm and turquoise light from the side lancets.
            vec2 p=pos.xz;
            float bay=.5+.5*cos((p.y+.42*p.x+1.)*1.01);
            float mullion=1.-smoothstep(.13,.36,abs(sin((p.y+.42*p.x)*3.04)));
            float side=smoothstep(.48,4.55,abs(p.x));
            vec3 hue=mix(vec3(.019,.095,.158),vec3(.252,.135,.028),bay*bay);
            c+=hue*(.56+.44*bay)*(.42+.58*side)*(1.-.51*mullion);
          }
        }
        if(actors){
          // Cold skylight separates the travelling figure from dark pines.
          float halo=smoothstep(.39,.98,edge)*(.31+.69*lambert);
          c+=vec3(.14,.21,.29)*halo;
          if(m==1)c+=color*vec3(.22,.135,.1)*(.32+.68*soft);
        }
        if(actors)c*=1.-.152*smoothstep(.78,.99,edge);
        // Preserve detail in silver hair, snow and the white stone bridge.
        vec3 excess=max(c-vec3(.815),vec3(0.));
        c-=excess-excess/(1.+excess*4.9);
        if(!actors&&m==0&&abs(pos.x)<4.&&pos.z<3.&&pos.z> -39.)c*=vec3(.795,.826,.915);
      }
      float mist=.88*pow(clamp((d-10.)/175.,0.,1.),1.44);
      vec3 haze=mix(vec3(.424,.511,.807),vec3(.309,.54,.794),smoothstep(2.,42.,pos.y));
      if(m==15)mist*=.25;
      if(m==13)mist*=.37;
      c=mix(c,haze,mist);
      result=vec4(c,1.);
    }`);
  gl.useProgram(program);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  const eye=gl.getUniformLocation(program,'eye');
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
    gl.bindTexture(target,gl.createTexture());
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'facePaint'),6);
    gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,snowPortrait());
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
      return rgb*rgb*high*(.095+.83*warm+.21*cold);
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
    in vec2 uv;
    uniform highp sampler2DShadow silhouettes;
    uniform mat3 orientation;
    uniform vec3 fromCenter;
    uniform vec3 slope;
    uniform vec3 eye;
    uniform vec3 lens;
    uniform vec4 spell;
    uniform float macro;
    uniform sampler2D reflection;
    // Use the same angular folds as sky.js at the reflected elevation.
    // A single soft lobe is enough on brushed, rippled ice.
    vec3 reflectedCurtain(vec3 ray,float ripples){
      float a=atan(ray.x,-ray.z),t=lens.y*.37;
      float v=a+.021*sin(11.*a+.83*t)+.018*cos(6.*a-.65*t);
      float rim=.389+.084*sin(6.*v-.36+.52*sin(t*.63))-.042*cos(10.*v+.27*t)+.023*sin(3.*v+t*.55);
      float h=asin(clamp(-normalize(ray).y,0.,1.))+.008*ripples;
      float dh=(h-rim)*(h<rim?20.:6.5);
      float silk=.68+.17*sin(37.*v-1.21*t)+.12*cos(81.*v+t);
      float hue=.5+.5*cos(5.*v+1.18-.62*t);
      return mix(vec3(.61,.19,.84),vec3(.02,.82,.77),hue)*silk*exp(-dh*dh);
    }
    // The carpet stays matte. The inlaid medallion and the surrounding
    // polished tiles catch a soft image of the lights and passing figures.
    vec3 frostGlass(vec3 c,vec3 ray,float d,vec2 pixel){
      vec3 pos=eye+ray*d;
      bool lake=lens.x<0.;
      float dist=abs(pos.y-lens.x);
      if(lake){
        if(dist>.016)return c;
      }else{
        if(pos.z> -46.95||pos.z< -86.||abs(pos.x)>30.45||pos.y<.045||pos.y>.229)return c;
        if(abs(pos.x)<3.11&&length(pos.xz+vec2(0.,65.8))>4.12&&pos.z> -81.)return c;
      }
      float ripples=sin(5.*pos.z+2.*sin(pos.x*.57)+lens.y)+.58*sin(9.*pos.z-pos.x*.5-lens.y);
      vec2 offset=vec2(.21,ripples)*(lake?.0028:.00046);
      vec2 at=uv+offset;
      vec2 r=pixel*(lake?vec2(1.,2.2):vec2(1.,1.));
      vec4 shine=.5*texture(reflection,at)+.25*(texture(reflection,at+r)+texture(reflection,at-r));
      vec3 tint=lake?vec3(.17,.33,.69):vec3(.26,.44,.77);
      if(lake&&shine.a<.997)tint+=reflectedCurtain(ray,ripples);
      vec3 ghost=shine.rgb+(1.-shine.a)*tint;
      float floorAngle=1.-abs(normalize(ray).y);
      float strength=lake?.29+.28*floorAngle:.2+.24*floorAngle;
      if(!lake&&pos.y>.16)strength*=.52;
      float flare=smoothstep(.625,.91,max(ghost.r,ghost.g));
      vec3 mirrorLight=ghost*vec3(.93,.99,1.09)+flare*vec3(.23,.18,.142);
      return mix(c,mirrorLight,strength*lens.z*(1.-smoothstep(26.,49.,d)));
    }
    // Reconstruct the world position from the final depth after moving
    // actors have been composited over the cached opaque scenery.
    float shadowAt(float d){
      vec3 rel=(vec3(uv*2.-1.,1.)*slope*d)*orientation+fromCenter;
      vec2 plane=rel.xz+vec2(-.59,.83)*rel.y;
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
    // Recover snow, mist and the aurora from the same world-space ray.
    // The light stays on the ground while the camera circles the traveler.
    float pool(vec2 v,float radius){
      float falloff=1./(1.+dot(v,v)*radius);
      return falloff*falloff;
    }
    vec3 winterLight(vec3 rgb,vec3 ray,float depth){
      vec3 pos=eye+ray*depth;
      float t=lens.y;
      float light=smoothstep(.58,1.,max(rgb.r,rgb.g));
      float snowy=smoothstep(.04,.26,rgb.b-rgb.r+.14);
      float low=1.-smoothstep(.12,3.5,pos.y);
      float distanceFog=smoothstep(8.,148.,depth);
      float shimmer=sin(.27*pos.x-.18*pos.z+.27*t+1.68*sin(.32*pos.z+.17*t));
      float current=.5+.5*sin(.52*pos.x+.42*pos.z+.96*shimmer-.38*t);
      float outside=max(smoothstep(-56.,-48.,pos.z),1.-smoothstep(-108.,-93.,pos.z))+smoothstep(7.,11.,abs(pos.x));
      outside=min(1.,outside);
      // Keep the cream whites of the wool and the lights in the windows.
      float shade=(1.-light)*(.52+.48*snowy);
      rgb*=1.-shade*vec3(.186,.205,.089);
      rgb+=vec3(.052,.021,.089)*max(0.,1.-rgb.g*1.43);
      float nearGround=low*outside*snowy*(1.-smoothstep(.59,.87,rgb.g)*.45);
      if(nearGround>.002){
        vec2 p=pos.xz;
        float cold=.5+.5*shimmer;
        float lace=smoothstep(.63,1.,current);
        float ice=1.-smoothstep(.12,.55,abs(pos.y+.39));
        vec3 aurora=mix(vec3(.49,.085,.57),vec3(.024,.52,.60),cold);
        float splash=(.095+.37*lace)*(.6+.4*cold+.44*ice);
        vec3 local=vec3(0.);
        if(abs(p.x)<28.&&p.y>0.&&p.y<82.){
          float gold=pool(p-vec2(-4.76,32.2),.118)+pool(p-vec2(4.84,31.36),.105)
            +pool(p-vec2(-3.8,51.),.11)+pool(p-vec2(3.7,55.),.088)
            +pool(p-vec2(4.31,21.),.098)+pool(p-vec2(7.9,25.),.064)
            +pool(p-vec2(-11.,60.),.11)+pool(p-vec2(12.,61.),.11);
          float rose=pool(p-vec2(-7.55,18.6),.036)+pool(p-vec2(0.,60.),.041);
          local=vec3(.78,.328,.088)*gold+vec3(.76,.236,.25)*rose;
        }
        vec3 player=pos-eye+fromCenter;
        local+=pool(player.xz,.94)*(1.-smoothstep(.3,2.,abs(player.y)))*vec3(.058,.134,.182)*(.77+.23*shimmer)*(1.-smoothstep(.22,.96,pos.y));
        rgb=rgb*(1.-nearGround*vec3(.186,.202,.11))+
          nearGround*(aurora*splash+local)*(1.-.43*rgb);
      }
      // The lamps' warm bloom is distinct from the light cast by the spell.
      if(spell.w>0.){
        vec3 r=pos-spell.xyz;
        float a=spell.w;
        float radius=length(r.xz);
        float crest=radius-a*(5.1-.88*a)+.135*shimmer;
        float wave=1./(1.+crest*crest*5.);
        float fade=(1.-smoothstep(.21,1.95,a))*(1.-smoothstep(.08,.94,abs(r.y)));
        rgb+=mix(vec3(.62,.19,.97),vec3(.12,.95,1.),smoothstep(-.46,.28,crest))*
          (wave+.38*pool(r.xz,.16))*fade*(1.-.54*rgb);
      }
      float drift=smoothstep(6.,44.,depth)*(1.-smoothstep(.24,6.2,pos.y+.58*shimmer));
      float veil=distanceFog*.50+drift*(.24+.11*current);
      vec3 mist=mix(vec3(.45,.55,.945),vec3(.84,.61,.996),.52+.35*sin(.034*pos.x+.038*pos.z+t*.066));
      mist+=drift*vec3(.03,.14,.08);
      float foothills=1.-smoothstep(3.,41.,pos.y);
      mist+=vec3(.22,.084,.012)*foothills*distanceFog;
      rgb=mix(rgb,mist,veil*(1.-light*.63)*mix(.42,1.,outside));
      // Moonbeams spread from a common direction, disappearing at close range.
      vec3 sky=normalize(ray);
      float dx=sky.x-.235;
      float dy=.36-sky.y;
      float fan=dx*.59+dy*.24;
      float scatter=1./(1.+16.*dx*dx+5.*dy*dy+14.*max(0.,sky.z));
      float rays=.49+.22*sin(fan*57.+.16*t)+.12*sin(fan*111.-.12*t);
      rgb+=vec3(.596,.662,.997)*scatter*rays*smoothstep(4.,43.,depth)*.48*outside*(1.-.61*rgb);
      return rgb;
    }
    out vec4 result;
    float luma(vec4 c){return dot(c.rgb,vec3(.299,.587,.114));}
    float z(vec2 p){return .08/max(1.000129-texture(depth,p).r,.00011);}
    float contact(float d,vec2 stepUV){
      float gap=d-z(uv+stepUV);
      return smoothstep(.012,.095,gap)*(1.-smoothstep(.15,.86,gap));
    }
    void main(){
      vec2 pixel=1./vec2(textureSize(scene,0));
      vec4 c=texture(scene,uv);
      // Search across high-contrast edges, retaining filigree and curls.
      vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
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
      float d=z(uv);
      // A depth-weighted iris filter lets bright windows bloom behind
      // the portrait without borrowing colour from its silhouette.
      if(macro>.01&&d>1.72){
        float coc=macro*smoothstep(1.72,5.,d);
        vec4 outOfFocus=c*1.2;
        float weight=1.2;
        vec2 aperture=vec2(.113,.225);
        for(int j=0;j<17;++j){
          vec2 pin=uv+aperture*sqrt(float(j)+.75)*coc*vec2(pixel.x/pixel.y,1.)*.0084;
          vec4 sampleColor=texture(scene,pin);
          float gain=smoothstep(1.51,2.8,z(pin))*(.86+1.72*pow(max(0.,luma(sampleColor)),4.));
          outOfFocus+=sampleColor*gain;
          weight+=gain;
          aperture=mat2(-.73737,.67549,-.67549,-.73737)*aperture;
        }
        c=mix(c,outOfFocus/weight,min(1.,coc*2.));
      }
      if(lens.z>0.&&d<49.&&c.a>.75){
        vec3 ray=(vec3(uv*2.-1.,1.)*slope)*orientation;
        c.rgb=frostGlass(c.rgb,ray,d,pixel);
      }
      if(d<43.&&c.a>.48){
        c.rgb*=1.-vec3(.294,.237,.125)*shadowAt(d);
        vec3 rel=(vec3(uv*2.-1.,1.)*slope*d)*orientation+fromCenter;
        float contactShade=max(0.,1.-dot(rel.xz,rel.xz)*5.6-abs(rel.y)*7.);
        c.rgb*=1.-vec3(.36,.325,.24)*contactShade*contactShade;
        vec2 rad=pixel*clamp(74./d,2.,13.);
        vec2 st=rad*vec2(.884,.469),ts=rad*vec2(-.469,.884);
        float ao=contact(d,st)+contact(d,-st)+contact(d,ts)+contact(d,-ts);
        ao+=contact(d,3.*x)+contact(d,-3.*x)+contact(d,3.*y)+contact(d,-3.*y);
        c.rgb*=1.-vec3(.046,.042,.032)*ao;
      }
      if(lens.x>0.&&lens.z>.01&&abs(eye.x)<15.){
        vec3 ray=(vec3(uv*2.-1.,1.)*slope)*orientation;
        vec3 tint=shafts(normalize(ray),d*length(ray));
        c.rgb+=tint*(1.-c.rgb*.69)*lens.z*(1.-smoothstep(8.,15.,abs(eye.x)));
      }
      if(c.a>.68&&d<619.){
        vec3 ray=(vec3(uv*2.-1.,1.)*slope)*orientation;
        c.rgb=mix(c.rgb,winterLight(c.rgb,ray,d),smoothstep(.68,.96,c.a));
      }
      vec3 core=textureLod(glow,uv,.9).rgb*.26+textureLod(glow,uv,2.2).rgb*.54;
      vec3 haze=textureLod(glow,uv,3.36).rgb*.83+textureLod(glow,uv,4.32).rgb*.84;
      vec3 diffuse=haze*vec3(1.16,.87,.93)+haze.rbb*vec3(.02,.09,.15)+haze.ggr*vec3(.12,.08,.14);
      c.rgb=c.rgb*(1.+.035*c.rgb)-.009*c.a;
      c.rgb+=(core+diffuse)*(1.-c.rgb*.71);
      vec2 edges=uv*(1.-uv);
      c.rgb*=mix(vec3(.817,.793,.941),vec3(1.),smoothstep(0.,.80,16.*edges.x*edges.y));
      result=vec4(c.rgb,max(c.a,max(c.r,max(c.g,c.b))));
    }`);
  const targets=[];
  let lastCam,lastSample=-1,scenery,frame,light,reflection;
  function makeTarget(width,height,withDepth){
    const target=gl.TEXTURE_2D;
    const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    function attach(depth){
      const tex=gl.createTexture();
      gl.bindTexture(target,tex);
      const levels=withDepth?1:1+Math.floor(Math.log2(Math.max(width,height)));
      gl.texStorage2D(target,levels,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,depth?gl.NEAREST:withDepth?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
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
  function fit(w,h){
    if(frame&&frame.width===w&&frame.height===h)return;
    while(targets.length){
      const target=targets.pop();gl.deleteTexture(target.color);
      if(target.depth)gl.deleteTexture(target.depth);
      gl.deleteFramebuffer(target.fbo);
    }
    gl.activeTexture(gl.TEXTURE2);
    reflection=makeTarget(Math.max(1,w>>1),Math.max(1,h>>1),true);
    scenery=makeTarget(w,h,true);frame=makeTarget(w,h,true);
    light=makeTarget(Math.max(1,w>>2),Math.max(1,h>>2),false);
    lastCam=null;
  }
  let activeCam;
  function finish(){
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,light.fbo);
    gl.viewport(0,0,light.width,light.height);
    gl.useProgram(threshold);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,frame.color);
    gl.uniform1i(gl.getUniformLocation(threshold,'scene'),2);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,frame.width,frame.height);
    gl.useProgram(grade);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,frame.depth);
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,light.color);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(grade,'scene'),2);
    gl.uniform1i(gl.getUniformLocation(grade,'depth'),3);
    gl.uniform1i(gl.getUniformLocation(grade,'glow'),4);
    gl.uniform1i(gl.getUniformLocation(grade,'silhouettes'),5);
    const cam=activeCam,p=cam.focus;
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,reflection.color);
    gl.uniform1i(gl.getUniformLocation(grade,'reflection'),7);
    gl.uniform3f(gl.getUniformLocation(grade,'eye'),cam.x,cam.y,cam.z);
    const cast=cam.spell;
    gl.uniform4f(gl.getUniformLocation(grade,'spell'),cast?.x||0,cast?.y||0,cast?.z||0,cast?.age||0);
    gl.uniform1f(gl.getUniformLocation(grade,'macro'),cam.macro||0);
    gl.uniform3f(gl.getUniformLocation(grade,'lens'),cam.mirrorLevel||0,cam.calm?0:cam.time||0,cam.mirrorWeight||0);
    gl.uniform3f(gl.getUniformLocation(grade,'fromCenter'),cam.x-p.x,cam.y-p.y,cam.z-p.z);
    gl.uniform3f(gl.getUniformLocation(grade,'slope'),frame.width*.5/cam.focal,frame.height*.5/cam.focal,1);
    gl.uniformMatrix3fv(gl.getUniformLocation(grade,'orientation'),false,rotation);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
  }
  function draw(cam,chunks) {
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    gl.useProgram(program);gl.uniform1f(clock,cam.time||0);gl.uniform1i(actors,0);
    gl.viewport(0,0,w,h);
    fit(w,h);
    const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);
    const p=Math.sin(cam.pitch),q=Math.cos(cam.pitch);
    rotation[0]=c; rotation[1]=-s*p; rotation[2]=s*q;
    rotation[3]=0; rotation[4]=q;    rotation[5]=p;
    rotation[6]=s; rotation[7]=c*p;  rotation[8]=-c*q;
    gl.uniform3f(eye,cam.x,cam.y,cam.z);
    gl.uniformMatrix3fv(view,false,rotation);
    gl.uniform4f(projection,2*cam.focal/w,2*cam.focal/h,
      (far+near)/(far-near),-2*near*far/(far-near));
    const changed=!lastCam || ['x','y','z','pitch','yaw','focal'].some(k=>cam[k]!==lastCam[k]);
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
      lastCam=cam;lastSample=cam.time;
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
    const {min,max,ceil}=Math;
    const fog=new Float32Array(179*179+1);
    for (let i=362;i<fog.length;i++)
      fog[i]=.89*((Math.sqrt(i)-19)/172)**1.58;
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
      valid=false;
    }
    // Half-open spans, always walking shared edges top to bottom. This keeps
    // arbitrary adjacent triangles watertight without an extra coverage mask.
    let facePixels;
    function portraitSample(u,v,l){
      if(!facePixels)facePixels=snowPortrait().getContext('2d').getImageData(0,0,1024,1024).data;
      const tile=l>>6;
      const j=((u*2.0078|0)+512*(tile&1)+((v*2.0078|0)+512*(tile>>1))*1024)*4;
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
            depth[k]=d;
            const u=k-y*w-x0,v=y-y0;
            pixels[k]=paint?portraitSample(r0+u*rx+v*ry,g0+u*gx+v*gy,b0+u*bx+v*by+.5):0xff000000|(r0+u*rx+v*ry+.5)|((g0+u*gx+v*gy+.5)<<8)|((b0+u*bx+v*by+.5)<<16);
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
    // Same material IDs as the WebGL shader. Keep the fallback free of
    // per-pixel square roots and use a wrap light for eyes, skin and fur.
    function light(t,s,i,j,x,y,z,fog,actor){
      const m=s[j+3];
      let r=t[i+3],g=t[i+4],b=t[i+5];
      if(m===16){
        const side=(s[j]*x+s[j+1]*y+s[j+2]*z)>0?-1:1;
        const fill=side*(-.58*s[j]+.68*s[j+1]-.445*s[j+2])/127;
        return (r+.5)|((g+.5)<<8)|((b+max(7,min(52,33+fill*26)))<<16);
      }
      if(m===15)fog*=.25;
      if(m===13)fog*=.4;
      if(m<13&&m!==11){
        const facing=s[j]*x+s[j+1]*y+s[j+2]*z;
        const sign=facing>0?-1/127:1/127;
        const nx=s[j]*sign,ny=s[j+1]*sign,nz=s[j+2]*sign;
        const lit=max(0,-.57*nx+.68*ny+.46*nz);
        const moon=max(0,.41*nx+.7*ny-.58*nz);
        const ground=m===9||m===10;
        const k=(ground?.76:actor?.68:.61)+ny*.075+lit*(ground?.19:.31)+.13*moon;
        const l=m===2?.84+.18*lit:k;
        const rim=max(0,1-Math.abs(facing*sign)*1.65/(Math.sqrt(x*x+y*y+z*z)||1));
        const edge=rim*rim*(.16+.84*moon);
        let shine=0;
        if(m===3)shine=31*max(0,1-5*Math.abs(ny-.34));
        if(m>=5&&m<=7)shine=78*lit**16+51*edge;
        const back=actor?.98:.9;
        r=r*l*back+6*lit+shine+edge*33;
        g=g*(l+.03)*back+shine+edge*59;
        b=b*(l+.076)+13*(1-lit)+shine*.75+edge*67;
        if(!actor&&(m===7||m===6)&&b>r+9){
          const band=.5+.5*Math.cos(1.33*t[i]+.97*t[i+2]-.63*t[i+1]);
          r+=band*8;g+=band*38+edge*34+8;b+=band*38+edge*39+14;
        }
        if(ground||m===3||m===4){r*=.82;g*=.836;b*=.944;}
        if(ground){
          const lane=.5+.5*Math.sin(.36*t[i]+.41*t[i+2]);
          r+=17*(1-lane);g+=23*lane;b+=17;
        }
      }
      fog=min(.95,fog*1.16);
      const f=1-fog;
      return 0xff000000|min(255,r*f+148*fog+.5)|(min(255,g*f+151*fog+.5)<<8)|(min(255,b*f+235*fog+.5)<<16);
    }
    function batch(chunk,cut) {
      const t=chunk.data,n=chunk.surface,actor=!!chunk.dynamic;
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
        }
        const a=x0+x1+x2,b=y0+y1+y2,e=z0+z1+z2;
        const dist2=(a*a+b*b+e*e)/9;
        const mist=dist2>=32041 ? fog[32041] : fog[dist2|0],j=i/6*4;
        const color=light(t,n,i,j,x0,y0,z0,mist,actor);
        if(cross){
          clipped(u0,v0,d0,u1,v1,d1,u2,v2,d2,color);
        } else {
          raster(cx+u0*a0,cy+v0*a0,a0,cx+u1*a1,cy+v1*a1,a1,cx+u2*a2,cy+v2*a2,a2,color,
            light(t,n,i+6,j+4,x1,y1,z1,mist,actor),
            light(t,n,i+12,j+8,x2,y2,z2,mist,actor),n[j+3]===16);
        }
      }
    }
    let yaw,pitch;
    function draw(cam,chunks) {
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
        for (let i=0;i<count;i++)batch(fixed[i],fixed[i].fir&&cam.behindFirCut);
        if (count) {background.set(pixels); zBuffer.set(depth);}
        valid=count>0;
      }
      for (let i=0;i<chunks.length;i++) if (chunks[i].dynamic) batch(chunks[i]);
      ctx.putImageData(frame,0,0);
    }
    function occluded(x,y,d,r){
      return depth[(x*w|0)+(y*h|0)*w]*(d-.14-.4*r)>1;
    }
    return {gpu:false,draw,occluded,drop(){valid=false;fixed.length=0;}};
  }
};
