// Starlight Survey — sound.js
// One job: every sound the game makes, synthesized live with WebAudio.
// No audio files, no network: oscillators and filtered noise only.

export function createSound() {
  const sound = {
    ctx: null,
    muted: false,
    thrustNodes: null,
  };

  function ensure() {
    if (!sound.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        sound.ctx = new AC();
      } catch {
        sound.ctx = null;
      }
    }
    if (sound.ctx && sound.ctx.state === 'suspended') sound.ctx.resume();
    return sound.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (sound.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      sound.muted = !sound.muted;
      if (sound.muted) this.stopThrust();
      return sound.muted;
    },
    get muted() { return sound.muted; },

    scanPing() {
      tone(880, 0.5, 'sine', 0.10, 1760);
      tone(1320, 0.35, 'sine', 0.05, 1980);
    },
    surveyTick() { tone(1200, 0.07, 'square', 0.04); },
    surveyDone() {
      tone(523, 0.14, 'triangle', 0.12);
      setTimeout(() => tone(659, 0.14, 'triangle', 0.12), 110);
      setTimeout(() => tone(784, 0.3, 'triangle', 0.14), 220);
    },
    dockClunk() {
      tone(180, 0.18, 'sine', 0.16, 90);
      setTimeout(() => tone(120, 0.2, 'sine', 0.1, 70), 120);
    },
    coin() {
      tone(988, 0.1, 'triangle', 0.1);
      setTimeout(() => tone(1319, 0.22, 'triangle', 0.1), 90);
    },
    crash() {
      tone(220, 0.3, 'sawtooth', 0.16, 55);
    },
    alarm() { tone(440, 0.16, 'square', 0.06, 330); },
    winFanfare() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.13), i * 150));
    },
    loseDrone() { tone(110, 1.4, 'sawtooth', 0.1, 55); },

    startThrust() {
      if (sound.muted || sound.thrustNodes) return;
      const ctx = ensure();
      if (!ctx) return;
      const src = ctx.createBufferSource();
      const len = ctx.sampleRate * 1;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      sound.thrustNodes = { src, gain };
    },
    stopThrust() {
      if (!sound.thrustNodes) return;
      try { sound.thrustNodes.src.stop(); } catch { /* already stopped */ }
      sound.thrustNodes = null;
    },
  };
}
