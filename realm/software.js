// CPU fallback for machines without WebGL. Every voxel face is a convex plane,
// so screen-space inverse depth is linear. Intersect only the winning pixels'
// view rays with that plane for perspective-correct texture and vertex shading.
window.softView = function softView(canvas) {
  'use strict';
  const ctx = canvas.getContext('2d', {alpha: true});
  const near = .045;
  const fog = new Float32Array(135 * 135 + 1);
  for (let i = 145; i < fog.length; i++)
    fog[i] = .94 * ((Math.sqrt(i) - 12) / 123) ** 1.6;

  let width, height, frame, pixels, depth, left, right;
  function resize() {
    width = canvas.width;
    height = canvas.height;
    frame = ctx.createImageData(width, height);
    pixels = new Uint32Array(frame.data.buffer);
    depth = new Float32Array(width * height);
    left = new Int32Array(height);
    right = new Int32Array(height);
  }

  // The projection of a quad clipped by the near plane has at most 5 vertices.
  const sx = new Float64Array(5), sy = new Float64Array(5);
  const qx = new Float64Array(4), qy = new Float64Array(4), qz = new Float64Array(4);
  const ax = new Float64Array(3), ay = new Float64Array(3), az = new Float64Array(3);
  const dx = new Float64Array(3), dy = new Float64Array(3);

  function clip(cx, cy) {
    let n = 0;
    for (let i = 0, j = 3; i < 4; j = i++) {
      if ((qz[i] >= near) !== (qz[j] >= near)) {
        const t = (near - qz[j]) / (qz[i] - qz[j]);
        sx[n] = cx + (qx[j] + t * (qx[i] - qx[j])) / near;
        sy[n++] = cy + (qy[j] + t * (qy[i] - qy[j])) / near;
      }
      if (qz[i] >= near) {
        sx[n] = cx + qx[i] / qz[i];
        sy[n++] = cy + qy[i] / qz[i];
      }
    }
    return n;
  }

  // Snap shared endpoints to the same subpixel grid, then walk each edge
  // top to bottom, including top/left samples and excluding bottom/right.
  function edge(n, ascendingLeft) {
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const forward = sy[j] < sy[i];
      const a = forward ? j : i, b = forward ? i : j;
      const y0 = sy[a], y1 = sy[b];
      const from = Math.max(0, Math.ceil(y0)), to = Math.min(height, Math.ceil(y1));
      if (from >= to) continue;
      const x0 = sx[a], slope = (sx[b] - x0) / (y1 - y0);
      const ends = forward === ascendingLeft ? left : right;
      for (let y = from; y < to; y++) ends[y] = Math.ceil(x0 + (y - y0) * slope);
    }
  }

  function draw(cam, chunks, texture) {
    if (canvas.width !== width || canvas.height !== height) resize();
    pixels.fill(0);
    depth.fill(0);
    const cx = (width - 1) * .5, cy = (height - 1) * .5;
    const f = cam.focal;
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
    const p = Math.sin(cam.pitch), q = Math.cos(cam.pitch);
    ax[0] = f*c;    ax[1] = 0;    ax[2] = f*s;
    ay[0] = f*s*p;  ay[1] = -f*q; ay[2] = -f*c*p;
    az[0] = s*q;    az[1] = p;    az[2] = -c*q;
    for (let a = 0; a < 3; a++) {
      dx[a] = ax[a] / (f*f);
      dy[a] = ay[a] / (f*f);
    }
    for (let ci = 0; ci < chunks.length; ci++) {
      const data = chunks[ci].data;
      for (let i = 0; i < data.length; i += 12) {
        const face = data[i + 3] | 0;
        const a = face >= 3 ? face - 3 : face;
        const plane = data[i + a] - (a === 0 ? cam.x : a === 1 ? cam.y : cam.z);
        if (face >= 3 ? plane <= .000001 : plane >= -.000001) continue;
        const x = data[i] - cam.x, y = data[i + 1] - cam.y, z = data[i + 2] - cam.z;
        const u = a === 0 ? 2 : 0, v = a === 1 ? 2 : 1;
        const z0 = x*az[0] + y*az[1] + z*az[2];
        const z1 = z0 + az[u], z3 = z0 + az[v], z2 = z1 + az[v];
        if (Math.max(z0,z1,z2,z3) < near) continue;
        const x0 = x*ax[0] + z*ax[2], y0 = x*ay[0] + y*ay[1] + z*ay[2];
        let n = 4;
        if (Math.min(z0,z1,z2,z3) >= near) {
          const iw = 1/z0, iu = 1/z1, ib = 1/z2, iv = 1/z3;
          sx[0] = cx + x0*iw;
          sx[1] = cx + (x0 + ax[u])*iu;
          sx[2] = cx + (x0 + ax[u] + ax[v])*ib;
          sx[3] = cx + (x0 + ax[v])*iv;
          sy[0] = cy + y0*iw;
          sy[1] = cy + (y0 + ay[u])*iu;
          sy[2] = cy + (y0 + ay[u] + ay[v])*ib;
          sy[3] = cy + (y0 + ay[v])*iv;
        } else {
          qx[0] = x0; qx[1] = x0 + ax[u]; qx[2] = qx[1] + ax[v]; qx[3] = x0 + ax[v];
          qy[0] = y0; qy[1] = y0 + ay[u]; qy[2] = qy[1] + ay[v]; qy[3] = y0 + ay[v];
          qz[0] = z0; qz[1] = z1; qz[2] = z2; qz[3] = z3;
          n = clip(cx,cy);
        }
        let top = height, bottom = 0, minX = width, maxX = 0;
        for (let j = 0; j < n; j++) {
          const xx = sx[j] = Math.round(sx[j]*4096)/4096;
          const yy = sy[j] = Math.round(sy[j]*4096)/4096;
          top = Math.min(top, yy); bottom = Math.max(bottom, yy);
          minX = Math.min(minX, xx); maxX = Math.max(maxX, xx);
        }
        const first = Math.max(0, Math.ceil(top)), end = Math.min(height, Math.ceil(bottom));
        if (first >= end || Math.max(0, Math.ceil(minX)) >= Math.min(width, Math.ceil(maxX))) continue;
        edge(n, face === 2 || face === 3 || face === 4);

        const du = u === 2 ? z : x, dv = v === 2 ? z : y;
        const d2 = plane*plane + (du+.5)*(du+.5) + (dv+.5)*(dv+.5);
        const mist = d2 >= 18225 ? .94 : fog[d2|0], lit = 1 - mist;
        const r = data[i+4]*lit, g = data[i+5]*lit, b = data[i+6]*lit;
        const fr = mist*111+.5, fg = mist*157+.5, fb = mist*219+.5;
        const base = data[i+7], au = data[i+8] - base, av = data[i+10] - base;
        const auv = data[i+9] - base - au - av;
        const tile = (data[i+11]|0)*256;
        const sample = texture && d2 < 26*26 && tile >= 0 && tile < texture.length;
        const iz = 1/plane;
        const ix = dx[a]*iz, iy = dy[a]*iz, origin = az[a]*iz;
        const ux = dx[u], uy = dy[u], uz = az[u];
        const vx = dx[v], vy = dy[v], vz = az[v];

        for (let row = first; row < end; row++) {
          const start = Math.max(0, left[row]), stop = Math.min(width, right[row]);
          if (start >= stop) continue;
          let inv = origin + (row-cy)*iy + (start-cx)*ix;
          const rayU = uz + (row-cy)*uy, rayV = vz + (row-cy)*vy;
          let offset = row*width + start;
          for (let col = start; col < stop; col++, offset++, inv += ix) {
            if (inv <= depth[offset]) continue;
            depth[offset] = inv;
            const w = 1/inv;
            const tu = (rayU + (col-cx)*ux)*w - du, tv = (rayV + (col-cx)*vx)*w - dv;
            let shade = base + tu*au + tv*(av + tu*auv);
            if (sample) {
              const tx = Math.min(15, Math.max(0, (tu*16)|0));
              const ty = Math.min(15, Math.max(0, (tv*16)|0));
              shade *= texture[tile + 16*ty + tx];
            }
            pixels[offset] = 0xff000000 | Math.min(255, r*shade + fr)
              | (Math.min(255, g*shade + fg)<<8) | (Math.min(255, b*shade + fb)<<16);
          }
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  return {draw};
};
