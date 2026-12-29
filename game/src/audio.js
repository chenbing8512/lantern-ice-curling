// Tiny WebAudio synth: stone rumble, granite clack, broom swish, crowd cheer.
// Everything is generated — no audio files, no network.
window.LIC = window.LIC || {};
LIC.Audio = (function () {
  let ctx = null, master = null, muted = false, rumble = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, type) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime, len = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = filterFreq || 900; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (muted) this.stopRumble(); return muted; },
    isMuted() { return muted; },
    release() { tone(180, 0.18, 'triangle', 0.12, 90); noise(0.25, 0.08, 500, 'lowpass'); },
    clack(hard) { noise(0.09, hard ? 0.5 : 0.28, 2400, 'highpass'); tone(hard ? 620 : 480, 0.08, 'square', 0.06, 220); },
    sweep() { noise(0.16, 0.10, 1600, 'bandpass'); },
    button() { tone(660, 0.07, 'triangle', 0.10); },
    score() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 110)); },
    cheer() { noise(1.1, 0.22, 1100, 'bandpass'); [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.13), i * 140)); },
    startRumble() {
      if (muted || rumble || !ensure()) return;
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.2; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
      const g = ctx.createGain(); g.gain.value = 0.0;
      g.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.25);
      src.connect(f); f.connect(g); g.connect(master); src.start();
      rumble = { src, g };
    },
    stopRumble() {
      if (!rumble || !ctx) { rumble = null; return; }
      const r = rumble; rumble = null;
      r.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      setTimeout(() => { try { r.src.stop(); } catch (e) { /* already stopped */ } }, 380);
    }
  };
})();
