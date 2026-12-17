// A pair of translucent wings pivot about the thorax. Paint the iridescent
// membranes, scales and bloom just once per colour, then project each wing.
(() => {
  'use strict';
  const tones = [
    ['#3477ff', '#21eaff', '#b7ffff'],
    ['#7453ff', '#be9aff', '#ffdafa'],
    ['#ff774d', '#ffbd51', '#fff3ae']
  ];
  const cache = [];
  function makeSprite([deep, mid, light]) {
    function layer(w, h, x, y) {
      const el = document.createElement('canvas');
      el.width = w * 3;
      el.height = h * 3;
      const c = el.getContext('2d');
      c.setTransform(3, 0, 0, 3, x * 3, y * 3);
      c.lineJoin = c.lineCap = 'round';
      return c;
    }
    const w = layer(76, 104, 12, 52);
    const b = layer(56, 64, 28, 32);
    function line(c, d, col, width) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke(new Path2D(d));
    }
    function dot(c, x, y, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fill();
    }
    const radial = w.createRadialGradient(9, -3, 0, 16, -5, 45);
    radial.addColorStop(0, '#ffffff');
    radial.addColorStop(.23, light + 'e6');
    radial.addColorStop(.5, mid + 'bb');
    radial.addColorStop(.79, deep + '90');
    radial.addColorStop(1, mid + 'e8');
    const lower = new Path2D('M0 -1 Q14 -9 35 1 Q41 10 32 14 Q27 17 25 26 L26 34 Q20 31 18 25 Q5 26 0 5Z');
    const upper = new Path2D('M0 2 C7 -18 31 -36 49 -35 Q45 -29 46 -25 Q44 -14 39 -11 Q42 -4 33 0 C25 5 17 0 1 5Z');
    w.fillStyle = radial;
    w.lineWidth = 1.6;
    w.strokeStyle = light;
    for (const shape of [lower, upper]) {
      w.shadowColor = mid;
      w.shadowBlur = 18;
      w.fill(shape);
      w.shadowBlur = 6;
      w.stroke(shape);
      w.shadowBlur = 0;
    }
    line(w, 'M1 1 Q13 -17 45 -32 M2 1 Q21 -10 43 -19 M17 -7 Q31 -7 37 -10 M1 4 Q26 4 34 10 M3 5 Q15 12 21 24 M13 11 L27 16', '#ffffffbf', 1.1);
    line(w, 'M10 -12 Q24 -27 47 -34 M35 0 Q26 4 16 2 M4 14 Q11 25 18 24', '#fff', 1.8);
    for (const [x, y, r] of [[39,-24,2.2],[36,-17,1.4],[31,-5,1.8],[26,8,2.1],[19,17,1.4],[25,31,1]]) {
      dot(w, x, y, r * 1.75, mid + 'ca');
      dot(w, x, y, r, '#fff');
    }
    const aura = b.createRadialGradient(0, 0, 0, 0, 0, 27);
    aura.addColorStop(0, '#ffffffdd');
    aura.addColorStop(.32, light + '72');
    aura.addColorStop(1, mid + '00');
    dot(b, 0, 0, 27, aura);
    line(b, 'M0 -4 Q-3 -17 -12 -17 M0 -4 Q3 -17 12 -17', light, 1.2);
    b.shadowColor = mid;
    b.shadowBlur = 8;
    for (const sign of [-1, 1]) dot(b, sign * 12, -17, 1.5, '#fff');
    line(b, 'M0 -5 L0 12', deep, 4.5);
    line(b, 'M0 -5 L0 12', '#fff', 2.7);
    dot(b, 0, -6, 2.8, '#fff');
    return { wing: w.canvas, body: b.canvas };
  }

  window.frostWings = function (ctx, x, y, size, t, tilt = 0, tone = 0) {
    if (!(size > 0)) return;
    const { wing, body } = cache[tone] ??= makeSprite(tones[tone] || tones[0]);
    const phase = t * 18.2 + .85 * Math.sin(3.4 * t);
    // The folded wing rises towards the viewer and exposes a narrower edge.
    const fold = .5 - .5 * Math.cos(phase + .19 * Math.sin(phase));
    const angle = 1.28 * fold, lift = Math.sin(angle);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(size / 100, size / 100);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.transform(side * Math.cos(angle), -.29 * lift, 0, 1 - .065 * lift, 0, 0);
      ctx.drawImage(wing, -12, -52, 76, 104);
      ctx.restore();
    }
    ctx.drawImage(body, -28, -32, 56, 64);
    ctx.restore();
  };
})();
