'use strict';

// Soft wooden Montessori sound synthesizer using Web Audio API.
// Zero background oscillators or silent keep-alive audio. Suspends on hide.
const FracAudio = (() => {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function suspendQuietly() {
    try {
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } catch {}
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspendQuietly();
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', suspendQuietly);
  }

  // Short filtered wooden knock ("tok")
  function woodKnock(freq, duration, volume, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    try {
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const body = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 0.62), t + duration);

      body.type = 'sine';
      body.frequency.setValueAtTime(freq * 1.48, t);
      body.frequency.exponentialRampToValueAtTime(Math.max(110, freq * 0.9), t + duration * 0.6);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2600, freq * 3.2), t);
      filter.Q.setValueAtTime(2.2, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(filter);
      body.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);

      osc.start(t);
      body.start(t);
      osc.stop(t + duration + 0.02);
      body.stop(t + duration + 0.02);
    } catch {}
  }

  // Subtle magnet click transient
  function magnetTick(pitch = 680, volume = 0.06, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    try {
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.52, t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    } catch {}
  }

  // Warm marimba chime note
  function marimba(freq, duration, volume, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    try {
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const harm = c.createOscillator();
      const gain = c.createGain();
      const hGain = c.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harm.type = 'triangle';
      harm.frequency.setValueAtTime(freq * 4, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      hGain.gain.setValueAtTime(0.0001, t);
      hGain.gain.linearRampToValueAtTime(volume * 0.14, t + 0.004);
      hGain.gain.exponentialRampToValueAtTime(0.0001, t + duration * 0.25);

      osc.connect(gain);
      harm.connect(hGain);
      hGain.connect(gain);
      gain.connect(c.destination);

      osc.start(t);
      harm.start(t);
      osc.stop(t + duration + 0.02);
      harm.stop(t + duration + 0.02);
    } catch {}
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
      if (!enabled) suspendQuietly();
    },
    isEnabled() {
      return enabled;
    },
    // Magnet tile snap in
    playSnap(denom = 4) {
      const f = 260 + Math.min(12, Math.max(1, denom)) * 18;
      woodKnock(f, 0.09, 0.14, 0);
      magnetTick(f * 2.1, 0.05, 0.004);
    },
    // Tile removed softly
    playRemove() {
      woodKnock(210, 0.075, 0.09, 0);
    },
    // Denominator division dial click
    playSlice(denom = 4) {
      const f = 310 + Math.min(12, Math.max(1, denom)) * 22;
      magnetTick(f, 0.065, 0);
    },
    // Overlay dock magnetically onto tray A
    playDock() {
      woodKnock(280, 0.11, 0.13, 0);
      woodKnock(420, 0.09, 0.11, 0.055);
      magnetTick(920, 0.045, 0.06);
    },
    // Equivalent match / gentle success
    playMatch() {
      marimba(523.25, 0.34, 0.12, 0);     // C5
      marimba(659.25, 0.42, 0.11, 0.09);  // E5
      marimba(783.99, 0.48, 0.09, 0.18);  // G5
    },
    // Gentle non-punishing nudge (practice mismatch)
    playNudge() {
      woodKnock(240, 0.09, 0.07, 0);
      woodKnock(210, 0.11, 0.06, 0.08);
    },
    // Box pack (improper -> mixed)
    playPack() {
      woodKnock(196, 0.12, 0.15, 0);
      woodKnock(293.66, 0.12, 0.12, 0.08);
      marimba(392.0, 0.32, 0.09, 0.15);
    },
    // Soft unpack
    playUnpack() {
      woodKnock(290, 0.09, 0.11, 0);
      woodKnock(220, 0.09, 0.09, 0.065);
    }
  };
})();

if (typeof module !== 'undefined') module.exports = { FracAudio };
