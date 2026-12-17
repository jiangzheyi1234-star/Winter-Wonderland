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
    uniform sampler2DShadow atlas;
    uniform sampler2D grain;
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
      float d=length(v);v/=max(d,.001);
      vec3 n=normal*inversesqrt(max(dot(normal,normal),1.e-6));
      if(dot(n,v)<0.)n=-n;
      float edge=1.-clamp(dot(n,v),0.,1.);
      float rim=edge*edge*edge;
      vec3 c=color;
      if(m==11)c=water(c,v,edge);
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
        if(actors)c*=1.-.152*smoothstep(.78,.99,edge);
        // Preserve detail in silver hair, snow and the white stone bridge.
        vec3 excess=max(c-vec3(.815),vec3(0.));
        c-=excess-excess/(1.+excess*4.9);
        if(!actors&&m==0&&abs(pos.x)<4.&&pos.z<3.&&pos.z> -39.)c*=vec3(.795,.826,.915);
      }
      float mist=.88*pow(clamp((d-10.)/175.,0.,1.),1.44);
      vec3 haze=mix(vec3(.424,.511,.807),vec3(.309,.54,.794),smoothstep(2.,42.,pos.y));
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
      if(d<43.&&c.a>.48){
        c.rgb*=1.-vec3(.294,.237,.125)*shadowAt(d);
        vec2 rad=pixel*clamp(74./d,2.,13.);
        vec2 st=rad*vec2(.884,.469),ts=rad*vec2(-.469,.884);
        float ao=contact(d,st)+contact(d,-st)+contact(d,ts)+contact(d,-ts);
        ao+=contact(d,3.*x)+contact(d,-3.*x)+contact(d,3.*y)+contact(d,-3.*y);
        c.rgb*=1.-vec3(.046,.042,.032)*ao;
      }
      vec3 light=textureLod(glow,uv,.9).rgb*.37+textureLod(glow,uv,2.4).rgb*.52+textureLod(glow,uv,3.5).rgb*.49;
      c.rgb=c.rgb*(1.+.035*c.rgb)-.011*c.a;
      c.rgb+=light*(1.-c.rgb*.58);
      result=vec4(c.rgb,max(c.a,max(c.r,max(c.g,c.b))));
    }`);
  const targets=[];
  let lastCam,lastSample=-1,scenery,frame,light;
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
      for(const chunk of chunks)if(!chunk.dynamic)submit(chunk);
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
      float beam=max(0.,1.-min(abs(q.x)*1.57,abs(q.y))*52.)*max(0.,1.-r*1.68);
      float strength=pow(max(0.,1.-r),3.)*.82+.44*max(0.,1.-r*7.);
      vec3 rgb=light.rgb*strength+vec3(1.,.92,.67)*beam*light.a;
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
    function raster(x0,y0,d0,x1,y1,d1,x2,y2,d2,color,c1=color,c2=color) {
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
            pixels[k]=0xff000000|(r0+u*rx+v*ry+.5)|((g0+u*gx+v*gy+.5)<<8)|((b0+u*bx+v*by+.5)<<16);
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
        if(ground||m===3||m===4){r*=.91;g*=.929;b*=.947;}
      }
      const f=1-fog;
      return 0xff000000|min(255,r*f+104*fog+.5)|(min(255,g*f+142*fog+.5)<<8)|(min(255,b*f+211*fog+.5)<<16);
    }
    function batch(chunk) {
      const t=chunk.data,n=chunk.surface,actor=!!chunk.dynamic;
      for (let i=0;i<t.length;i+=18) {
        const x0=t[i]-ex,y0=t[i+1]-ey,z0=t[i+2]-ez;
        const x1=t[i+6]-ex,y1=t[i+7]-ey,z1=t[i+8]-ez;
        const x2=t[i+12]-ex,y2=t[i+13]-ey,z2=t[i+14]-ez;
        const b0=s*x0-c*z0,b1=s*x1-c*z1,b2=s*x2-c*z2;
        const d0=q*b0+p*y0,d1=q*b1+p*y1,d2=q*b2+p*y2;
        if (max(d0,d1,d2)<near) continue;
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
            light(t,n,i+12,j+8,x2,y2,z2,mist,actor));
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
        for (let i=0;i<count;i++) batch(fixed[i]);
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
