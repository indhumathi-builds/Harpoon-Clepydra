/* Harpoon Clepsydra — Procedural Web Audio synthesizer */
(function (root) {
  const HC = (root.HC = root.HC || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    _playTone(freq, endFreq, duration, type, volume, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    launch() {
      this._playTone(280, 95, 0.14, 'triangle', 0.14);
      this._playTone(620, 220, 0.08, 'sine', 0.06);
    }

    catchItem(isHeavy) {
      if (isHeavy) {
        this._playTone(170, 120, 0.12, 'square', 0.07);
      } else {
        this._playTone(480, 680, 0.09, 'sine', 0.08);
      }
    }

    collect(isCombo) {
      const base = isCombo ? 580 : 440;
      this._playTone(base, base * 1.25, 0.14, 'sine', 0.1);
      this._playTone(base * 1.5, base * 1.5, 0.18, 'triangle', 0.06, 0.05);
    }

    collectFreeze() {
      this._playTone(523, 784, 0.18, 'sine', 0.1);
      this._playTone(659, 1046, 0.24, 'sine', 0.09, 0.07);
      this._playTone(784, 1318, 0.3, 'triangle', 0.08, 0.14);
    }

    mineHit() {
      this._playTone(140, 42, 0.34, 'sawtooth', 0.16);
      this._playTone(95, 36, 0.28, 'square', 0.09, 0.02);
    }

    cycleUp() {
      this._playTone(392, 392, 0.16, 'triangle', 0.1, 0);
      this._playTone(494, 494, 0.16, 'triangle', 0.1, 0.1);
      this._playTone(587, 587, 0.24, 'triangle', 0.12, 0.2);
    }

    tick() {
      this._playTone(880, 740, 0.045, 'sine', 0.04);
    }
  }

  HC.SoundEngine = SoundEngine;
})(window);
