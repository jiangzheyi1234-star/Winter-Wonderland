// Instanced voxel faces. Each immutable chunk owns one 48-byte-per-face buffer.
window.gpuView = function gpuView(canvas) {
  'use strict';
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const gl = canvas.getContext('webgl2', {
    alpha: true, depth: true, antialias: !coarse, stencil: false
  });
  if (!gl) return null;

  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in float row;
    layout(location=1) in vec4 originFace;
    layout(location=2) in vec4 rgbAO;
    layout(location=3) in vec4 aoTile;
    uniform vec3 eye;
    uniform mat3 view;
    uniform vec4 projection;
    out vec2 uv;
    flat out vec4 colorFog;
    flat out vec4 occlusion;
    flat out int tile;
    void main() {
      int face = int(originFace.w);
      int axis = face % 3;
      vec3 u = axis == 0 ? vec3(0,0,1) : vec3(1,0,0);
      vec3 v = axis == 1 ? vec3(0,0,1) : vec3(0,1,0);
      uv = vec2(float(gl_VertexID & 1), row);
      // Keep the outward normal counter-clockwise on every axis.
      if (face == 0 || face == 1 || face == 5) uv.x = 1.0 - uv.x;
      vec3 point = originFace.xyz + u*uv.x + v*uv.y;
      vec3 p = view * (point - eye);
      gl_Position = vec4(p.xy * projection.xy, p.z * projection.z + projection.w, p.z);
      float dist = length(originFace.xyz + (u+v)*0.5 - eye);
      float fog = 0.94 * pow(clamp((dist - 12.0) / 123.0, 0.0, 1.0), 1.6);
      colorFog = vec4(rgbAO.rgb, fog);
      occlusion = vec4(rgbAO.w, aoTile.xyz);
      tile = dist < 26.0 ? int(aoTile.w) : -1;
    }`;
  const fragment = `#version 300 es
    precision highp float;
    precision highp int;
    uniform highp sampler2D atlas;
    in vec2 uv;
    flat in vec4 colorFog;
    flat in vec4 occlusion;
    flat in int tile;
    out vec4 color;
    void main() {
      vec2 edges = mix(occlusion.xw, occlusion.yz, uv.x);
      float shade = mix(edges.x, edges.y, uv.y);
      if (tile >= 0 && tile < textureSize(atlas, 0).y) {
        ivec2 pixel = ivec2(clamp(uv*16.0, 0.0, 15.0));
        shade *= texelFetch(atlas, ivec2(pixel.x + 16*pixel.y, tile), 0).r;
      }
      vec3 rgb = mix(colorFog.rgb * shade, vec3(111,157,219), colorFog.a);
      color = vec4(rgb / 255.0, 1.0);
    }`;

  const program = gl.createProgram();
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('Voxel shader compile failed: ' + log);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, vertex);
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error('Voxel shader link failed: ' + gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const eye = gl.getUniformLocation(program, 'eye');
  const view = gl.getUniformLocation(program, 'view');
  const projection = gl.getUniformLocation(program, 'projection');
  const rotation = new Float32Array(9);
  const near = .045, far = 230;
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0,0,0,0);

  gl.uniform1i(gl.getUniformLocation(program, 'atlas'), 0);
  const atlas = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const white = new Float32Array(256).fill(1);
  let uploaded;

  // One shared divisor-zero attribute keeps the strip valid on WebGL drivers.
  const rows = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rows);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,1,1]), gl.STATIC_DRAW);
  const cache = new WeakMap();
  function upload(chunk) {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, rows);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, chunk.data, gl.STATIC_DRAW);
    for (let i = 1; i <= 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, (i-1)*16);
      gl.vertexAttribDivisor(i, 1);
    }
    const entry = {vao, buffer, count: chunk.data.length/12};
    cache.set(chunk, entry);
    return entry;
  }
  function drop(chunk) {
    const entry = cache.get(chunk);
    if (!entry) return;
    gl.deleteVertexArray(entry.vao);
    gl.deleteBuffer(entry.buffer);
    cache.delete(chunk);
  }

  function draw(cam, chunks, texture) {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const tiles = texture && texture.length ? texture : white;
    if (uploaded !== tiles) {
      // Each 16x16 tile occupies one complete row of the unfiltered float atlas.
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 256, tiles.length/256, 0, gl.RED, gl.FLOAT, tiles);
      uploaded = tiles;
    }
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
    const p = Math.sin(cam.pitch), q = Math.cos(cam.pitch);
    rotation[0] = c; rotation[1] = -s*p; rotation[2] = s*q;
    rotation[3] = 0; rotation[4] = q;    rotation[5] = p;
    rotation[6] = s; rotation[7] = c*p;  rotation[8] = -c*q;
    gl.uniform3f(eye, cam.x, cam.y, cam.z);
    gl.uniformMatrix3fv(view, false, rotation);
    gl.uniform4f(projection, 2*cam.focal/w, 2*cam.focal/h,
      (far+near)/(far-near), -2*far*near/(far-near));
    for (let i=0; i<chunks.length; i++) {
      const chunk = chunks[i];
      if (!chunk.data.length) continue;
      const entry = cache.get(chunk) || upload(chunk);
      gl.bindVertexArray(entry.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, entry.count);
    }
    gl.bindVertexArray(null);
  }
  return {draw, drop};
};
