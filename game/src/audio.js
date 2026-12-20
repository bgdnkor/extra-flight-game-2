export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineGain = null;

  function unlock() {
    if (muted) return;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!engineOsc && ctx) {
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 68;
      engineGain.gain.value = 0.0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
    }
  }

  function updatePropHum(speed, active) {
    if (!ctx || !engineOsc || !engineGain) return;
    const now = ctx.currentTime;
    const targetGain = muted || !active ? 0 : 0.032;
    const freq = 58 + (speed / 220) * 52;
    engineOsc.frequency.setTargetAtTime(freq, now, 0.08);
    engineGain.gain.setTargetAtTime(targetGain, now, 0.1);
  }

  function playTone(freq, endFreq, dur, type = 'triangle', vol = 0.08) {
    if (muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock,
    updatePropHum,
    get muted() {
      return muted;
    },
    setMuted(val) {
      muted = Boolean(val);
      if (muted && engineGain && ctx) {
        engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      }
    },
    toggleMute() {
      this.setMuted(!muted);
      return muted;
    },
    playWaterCannon() {
      playTone(460, 220, 0.09, 'sine', 0.055);
    },
    playRocketLaunch() {
      playTone(280, 740, 0.22, 'sawtooth', 0.07);
    },
    playDouseChime() {
      playTone(580, 920, 0.18, 'triangle', 0.08);
    },
    playExplosion(scale = 1) {
      playTone(130, 34, 0.28 * scale, 'sawtooth', 0.11);
    },
    playLockWarning() {
      playTone(880, 620, 0.14, 'square', 0.05);
    },
    playUiClick() {
      playTone(520, 640, 0.06, 'triangle', 0.05);
    },
  };
}
