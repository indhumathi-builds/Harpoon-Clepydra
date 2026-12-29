/* Harpoon Clepsydra — Procedural Web Audio synthesizer */
(function (root) {
  const HC = (root.HC = root.HC || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicTimer = null;
      this.musicStep = 0;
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
      this.startMusic();
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    startMusic() {
      if (this.musicTimer || !this.ctx) return;
      // Gentle fantasy sky-dock arpeggio (D Dorian)
      const melody = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63];
      const bass = [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 164.81, 164.81];
      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const i = this.musicStep % melody.length;
        this._playTone(melody[i], melody[i], 0.9, 'sine', 0.022);
        if (i % 2 === 0) {
          this._playTone(bass[i], bass[i], 1.6, 'triangle', 0.02);
        }
        this.musicStep += 1;
      }, 680);
    }

    jump() {
      this._playTone(220, 420, 0.14, 'sine', 0.08);
    }

    waterSiphon() {
      this._playTone(360, 620, 0.18, 'sine', 0.09, 0);
      this._playTone(540, 880, 0.22, 'sine', 0.08, 0.06);
      this._playTone(720, 1080, 0.24, 'triangle', 0.06, 0.12);
    }

    gateOpen() {
      this._playTone(220, 293.66, 0.32, 'triangle', 0.1, 0);
      this._playTone(329.63, 440, 0.36, 'sine', 0.09, 0.08);
      this._playTone(587.33, 659.25, 0.42, 'sine', 0.07, 0.16);
    }

    mechanism() {
      this._playTone(180, 140, 0.09, 'square', 0.06, 0);
      this._playTone(260, 200, 0.11, 'triangle', 0.08, 0.07);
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
