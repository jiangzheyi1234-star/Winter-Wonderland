// Original waltz in D, six eighth-note slots per bar. No audio until start().
(() => {
  'use strict';
  const score = [
    // Bass, harp voicing, music box (rests are zero)
    [38, [57, 62, 66], [78, 0, 81, 83, 81]],
    [37, [57, 61, 64], [76, 0, 0, 74, 73]],
    [35, [57, 62, 66], [74, 0, 78, 81, 78]],
    [31, [55, 59, 62], [71, 0, 0, 0, 0, 74]],
    [40, [55, 59, 62], [76, 0, 79, 78, 76]],
    [42, [54, 57, 62], [69, 0, 0, 0, 66, 69]],
    [43, [55, 59, 62], [71, 0, 74, 0, 78]],
    [33, [55, 61, 64], [76, 0, 0, 0, 0, 76]],
    [38, [57, 62, 66], [78, 0, 81, 83, 86]],
    [37, [57, 61, 66], [85, 0, 81, 0, 76]],
    [35, [57, 62, 66], [78, 0, 81, 78, 74]],
    [31, [55, 59, 62], [71, 0, 0, 74, 76, 78]],
    [40, [55, 59, 62], [79, 0, 0, 78, 76]],
    [33, [57, 61, 64], [73, 0, 76, 0, 71, 73]],
    [38, [54, 57, 64], [74, 0, 0, 0, 69]],
    [33, [55, 61, 64], [69, 0, 0, 0, 73, 76]]
  ];
  let room = 0, active;

  function voice(s, note, at, gain, length, kind = 'harp') {
    const osc = s.ctx.createOscillator(), amp = s.ctx.createGain();
    const pad = kind === 'bow';
    if (s[kind]) osc.setPeriodicWave(s[kind]);
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    if (pad) osc.detune.value = note % 2 ? -4 : 4;
    const env = amp.gain;
    env.setValueAtTime(0, at);
    env.linearRampToValueAtTime(gain, at + (pad ? 0.55 : 0.012));
    if (pad) env.linearRampToValueAtTime(gain * 0.8, at + length - 0.85);
    env.exponentialRampToValueAtTime(0.00001, at + length);
    osc.connect(amp).connect(s.master);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }

  function bell(s, note, at, volume) {
    voice(s, note, at, volume, 2.45, 'sine');
    voice(s, note + 19.16, at, volume * 0.12, 0.78, 'sine');
  }

  function schedule(s) {
    if (active !== s || document.hidden) return;
    const wait = s.next - s.ctx.currentTime;
    if (wait > 0.24) {
      s.timer = setTimeout(() => schedule(s), (wait - 0.22) * 1000);
      return;
    }
    const t = Math.max(s.next, s.ctx.currentTime + 0.035);
    const step = 30 / [77, 89, 69][room];
    const [bass, chord, melody] = score[s.bar];
    voice(s, bass, t, 0.115, 2.35);
    chord.forEach((n, i) => {
      voice(s, n - 12, t + i * 0.03, room === 1 ? 0.047 : 0.027, 6 * step + 0.65, 'bow');
      voice(s, n, t + (room === 1 ? 2 : i + 1) * step + i * 0.02, 0.055, 1.67);
      if (room === 1) voice(s, n, t + 4 * step + i * 0.025, 0.04, 1.41);
    });
    melody.forEach((n, i) => {
      if (!n || (room === 2 && i % 2)) return;
      const at = t + i * step + (i % 2 ? 0.024 : 0);
      bell(s, n, at, (i === 0 ? 0.095 : 0.075) * (n > 81 ? 0.75 : 1));
      if (room === 2) bell(s, n + 12, at + step, 0.02);
    });
    s.bar = (s.bar + 1) % score.length;
    s.next = t + step * 6;
    s.timer = setTimeout(() => schedule(s), (s.next - s.ctx.currentTime - 0.22) * 1000);
  }

  function stop() {
    const s = active;
    if (!s) return;
    active = null;
    clearTimeout(s.timer);
    s.master.gain.setTargetAtTime(0, s.ctx.currentTime, 0.024);
    setTimeout(() => s.ctx.close().catch(() => {}), 160);
  }

  async function start() {
    if (active) return active.ready;
    const s = { next: 0, bar: 0, last: -1 };
    try {
      s.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = s.ctx;
      s.master = ctx.createGain();
      active = s;
      s.master.gain.value = 0.7;
      s.master.connect(ctx.destination);
      const wave = harmonics => ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
      s.harp = wave([0, 1, 0.38, 0.13, 0.04]);
      s.bow = wave([0, 1, 0.45, 0.29, 0.15, 0.1, 0.06]);
      // A quiet, filtered reflection of the hall.
      const echo = ctx.createDelay(), wall = ctx.createBiquadFilter(), send = ctx.createGain();
      wall.frequency.value = 2600;
      send.gain.value = 0.2;
      echo.delayTime.value = 0.32;
      s.master.connect(echo).connect(wall).connect(send).connect(s.master);
      s.ready = ctx.resume().then(() => {
        if (active !== s) return false;
        if (!s.timer) schedule(s);
        return true;
      });
      return await s.ready;
    } catch {
      if (active === s) stop();
      return false;
    }
  }

  document.addEventListener('visibilitychange', () => {
    const s = active;
    if (!s) return;
    clearTimeout(s.timer);
    s.timer = null;
    if (document.hidden) s.ctx.suspend().catch(() => {});
    else s.ctx.resume().then(() => { if (!s.timer) schedule(s); }).catch(() => {});
  });

  window.winterMusic = {
    start, stop,
    scene(index) { if ([0, 1, 2].includes(index)) room = index; },
    chime(index = 0) {
      const s = active;
      if (!s || document.hidden || s.ctx.state !== 'running') return;
      const t = s.ctx.currentTime;
      if (t - s.last < 0.28) return;
      s.last = t;
      const notes = [74, 78, 81, 83, 86, 90];
      const offset = Number.isFinite(index) ? Math.abs(Math.floor(index)) % 4 : 0;
      for (let i = 0; i < 3; i++) bell(s, notes[offset + i], t + 0.01 + i * 0.088, 0.044 - 0.008 * i);
    }
  };
})();
