// Shared, double-sided triangle format. Clears to transparent so the same
// moving sky can sit behind either renderer. World units are metres.
window.adventureRenderer = function adventureRenderer(canvas, force2d) {
  'use strict';
  const near=.08;
  const gl=!force2d && canvas.getContext('webgl2', {
    alpha:true, depth:true, stencil:false,
    antialias:!window.matchMedia?.('(pointer: coarse)').matches
  });
  if (!gl) return software();

  const program=gl.createProgram();
  function compile(kind,src) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      const log=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('Adventure shader: '+log);
    }
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
    precision highp float;
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 tint;
    uniform vec3 eye;
    uniform mat3 view;
    uniform vec4 projection;
    out vec3 color;
    void main() {
      vec3 delta=position-eye;
      vec3 p=view*delta;
      gl_Position=vec4(p.xy*projection.xy,p.z*projection.z+projection.w,p.z);
      float mist=0.93*pow(clamp((length(delta)-25.0)/154.0,0.0,1.0),1.55);
      color=mix(tint,vec3(150.0,183.0,223.0),mist)/255.0;
    }`);
  compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 color;
    out vec4 result;
    void main() { result=vec4(color,1.0); }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    throw new Error('Adventure program: '+gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  const eye=gl.getUniformLocation(program,'eye');
  const view=gl.getUniformLocation(program,'view');
  const projection=gl.getUniformLocation(program,'projection');
  const rotation=new Float32Array(9);
  const far=620;
  const buffers=new WeakMap();
  function allocate() {
    const vao=gl.createVertexArray(),vbo=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    return {vao,vbo};
  }
  const stream=allocate();
  function drop(chunk) {
    const entry=buffers.get(chunk);
    if (!entry) return;
    gl.deleteVertexArray(entry.vao);
    gl.deleteBuffer(entry.vbo);
    buffers.delete(chunk);
  }
  function draw(cam,chunks) {
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);
    const p=Math.sin(cam.pitch),q=Math.cos(cam.pitch);
    rotation[0]=c; rotation[1]=-s*p; rotation[2]=s*q;
    rotation[3]=0; rotation[4]=q;    rotation[5]=p;
    rotation[6]=s; rotation[7]=c*p;  rotation[8]=-c*q;
    gl.uniform3f(eye,cam.x,cam.y,cam.z);
    gl.uniformMatrix3fv(view,false,rotation);
    gl.uniform4f(projection,2*cam.focal/w,2*cam.focal/h,
      (far+near)/(far-near),-2*near*far/(far-near));
    for (let i=0;i<chunks.length;i++) {
      const chunk=chunks[i],data=chunk.data;
      if (!data.length) continue;
      if (chunk.dynamic) {
        gl.bindVertexArray(stream.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,stream.vbo);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
      } else {
        let entry=buffers.get(chunk);
        if (!entry) {
          entry=allocate();
          gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
          buffers.set(chunk,entry);
        } else gl.bindVertexArray(entry.vao);
      }
      gl.drawArrays(gl.TRIANGLES,0,data.length/6);
    }
    gl.bindVertexArray(null);
  }
  return {gpu:true,draw,drop};

  function software() {
    const ctx=canvas.getContext('2d',{alpha:true});
    if (!ctx) throw new Error('Canvas 2D unavailable');
    const {min,max,ceil}=Math;
    const fog=new Float32Array(179*179+1);
    for (let i=626;i<fog.length;i++)
      fog[i]=.93*((Math.sqrt(i)-25)/154)**1.55;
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
    function raster(x0,y0,d0,x1,y1,d1,x2,y2,d2,color) {
      let tmp;
      if (y0>y1) {
        tmp=x1; x1=x0; x0=tmp;
        tmp=y1; y1=y0; y0=tmp;
        tmp=d1; d1=d0; d0=tmp;
      }
      if (y0>y2) {
        tmp=x2; x2=x0; x0=tmp;
        tmp=y2; y2=y0; y0=tmp;
        tmp=d2; d2=d0; d0=tmp;
      }
      if (y1>y2) {
        tmp=x2; x2=x1; x1=tmp;
        tmp=y2; y2=y1; y1=tmp;
        tmp=d2; d2=d1; d1=tmp;
      }
      const top=max(0,ceil(y0)),bottom=min(h,ceil(y2));
      if (top>=bottom || min(x0,x1,x2)>w-1 || max(x0,x1,x2)<=0) return;
      const dy1=y1-y0,dy2=y2-y0,dx1=x1-x0,dx2=x2-x0;
      const area=dx1*dy2-dx2*dy1;
      if (area===0) return;
      // Reciprocal depth is affine on a projected triangle.
      const invX=((d1-d0)*dy2-(d2-d0)*dy1)/area;
      const invY=((d2-d0)*dx1-(d1-d0)*dx2)/area;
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
          if (d>depth[k]) {depth[k]=d;pixels[k]=color;}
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
    function batch(t) {
      for (let i=0;i<t.length;i+=18) {
        const x0=t[i]-ex,y0=t[i+1]-ey,z0=t[i+2]-ez;
        const x1=t[i+6]-ex,y1=t[i+7]-ey,z1=t[i+8]-ez;
        const x2=t[i+12]-ex,y2=t[i+13]-ey,z2=t[i+14]-ez;
        const b0=s*x0-c*z0,b1=s*x1-c*z1,b2=s*x2-c*z2;
        const d0=q*b0+p*y0,d1=q*b1+p*y1,d2=q*b2+p*y2;
        if (max(d0,d1,d2)<near) continue;
        const u0=f*(c*x0+s*z0),u1=f*(c*x1+s*z1),u2=f*(c*x2+s*z2);
        const v0=f*(p*b0-q*y0),v1=f*(p*b1-q*y1),v2=f*(p*b2-q*y2);
        // Gouraud colors are averaged once per face on the software path.
        const a=x0+x1+x2,b=y0+y1+y2,e=z0+z1+z2;
        const dist2=(a*a+b*b+e*e)/9;
        const mist=dist2>=32041 ? .93 : fog[dist2|0], lit=(1-mist)/3;
        const red=(t[i+3]+t[i+9]+t[i+15])*lit+150*mist+.5;
        const green=(t[i+4]+t[i+10]+t[i+16])*lit+183*mist+.5;
        const blue=(t[i+5]+t[i+11]+t[i+17])*lit+223*mist+.5;
        const color=0xff000000|min(255,red)|(min(255,green)<<8)|(min(255,blue)<<16);
        if (min(d0,d1,d2)<near) {
          clipped(u0,v0,d0,u1,v1,d1,u2,v2,d2,color);
        } else {
          const a0=1/d0,a1=1/d1,a2=1/d2;
          raster(cx+u0*a0,cy+v0*a0,a0,cx+u1*a1,cy+v1*a1,a1,cx+u2*a2,cy+v2*a2,a2,color);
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
        for (let i=0;i<count;i++) batch(fixed[i].data);
        if (count) {background.set(pixels); zBuffer.set(depth);}
        valid=count>0;
      }
      for (let i=0;i<chunks.length;i++) if (chunks[i].dynamic) batch(chunks[i].data);
      ctx.putImageData(frame,0,0);
    }
    return {gpu:false,draw,drop(){valid=false;fixed.length=0;}};
  }
};
