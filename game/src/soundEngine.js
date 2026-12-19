// Small WebAudio synth: engine hum, wind, ring chime, warning horn, splash and
// click. The context is created lazily on the first user gesture; failures are
// swallowed so the game still runs with audio unavailable.

export function createSoundEngine() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let engineFilter = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 72;
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 320;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start();
      started = true;
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function setEngine(throttle, speed, rough = 0) {
    if (!started || !ctx) return;
    try {
      const now = ctx.currentTime;
      const freq = 48 + Math.max(0, Math.min(1, throttle)) * 92 + Math.max(0, speed - 50) * 0.18 + rough * 14;
      engineOsc.frequency.setTargetAtTime(freq, now, 0.08);
      engineFilter.frequency.setTargetAtTime(260 + throttle * 520 + rough * 90, now, 0.1);
      engineGain.gain.setTargetAtTime(0.035 + Math.max(0, Math.min(1, throttle)) * 0.055, now, 0.12);
    } catch {
      // ignore audio parameter errors
    }
  }

  function blip(freq, dur, type = 'sine', vol = 0.12) {
    if (!started || !ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.value = vol;
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(master);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {
      // ignore
    }
  }

  function noise(dur = 0.25, vol = 0.12) {
    if (!started || !ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(master);
      src.start();
    } catch {
      // ignore
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master && ctx) {
      try {
        master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.03);
      } catch {
        master.gain.value = muted ? 0 : 0.55;
      }
    }
    return muted;
  }

  return {
    ensure,
    setEngine,
    ring() {
      blip(880, 0.12, 'triangle', 0.1);
      setTimeout(() => blip(1320, 0.16, 'triangle', 0.08), 70);
    },
    gate() {
      blip(660, 0.08, 'square', 0.05);
    },
    warn() {
      blip(220, 0.22, 'sawtooth', 0.08);
      setTimeout(() => blip(180, 0.28, 'sawtooth', 0.07), 160);
    },
    splash() {
      noise(0.35, 0.16);
    },
    click() {
      blip(520, 0.05, 'square', 0.05);
    },
    setMuted,
    toggleMute() {
      return setMuted(!muted);
    },
    get muted() {
      return muted;
    },
    stop() {
      if (engineGain && ctx) {
        try {
          engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        } catch {
          // ignore
        }
      }
    },
  };
}
