(function (global) {
  const GintamaAudio = {
    ctx: null,
    muted: false,

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    tone(freq, endFreq, duration, type = "sine", gainVal = 0.14, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
      }
      gain.gain.setValueAtTime(gainVal, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.01);
    },

    jump(isDouble = false) {
      if (isDouble) {
        this.tone(420, 820, 0.14, "triangle", 0.16);
      } else {
        this.tone(280, 560, 0.12, "triangle", 0.15);
      }
    },

    slide() {
      this.tone(260, 110, 0.12, "sawtooth", 0.08);
    },

    slash() {
      this.tone(760, 180, 0.11, "sawtooth", 0.13);
      this.tone(1100, 320, 0.08, "triangle", 0.08, 0.02);
    },

    defuse() {
      this.tone(520, 1040, 0.10, "square", 0.11);
      this.tone(780, 1420, 0.14, "triangle", 0.12, 0.06);
    },

    pickupMilk() {
      this.tone(523, 659, 0.09, "sine", 0.14);
      this.tone(659, 784, 0.12, "sine", 0.14, 0.08);
      this.tone(784, 1046, 0.16, "triangle", 0.12, 0.16);
    },

    pickupCoin() {
      this.tone(880, 1320, 0.09, "sine", 0.11);
    },

    sugarRush() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.05, 0.12, "triangle", 0.14, i * 0.055);
      });
    },

    hit() {
      this.tone(200, 65, 0.22, "sawtooth", 0.18);
      this.tone(130, 55, 0.25, "square", 0.12, 0.03);
    },

    rentAlarm() {
      this.tone(680, 880, 0.11, "square", 0.09);
      this.tone(680, 880, 0.11, "square", 0.09, 0.16);
    },

    gameOver() {
      this.tone(440, 392, 0.18, "sawtooth", 0.12);
      this.tone(392, 330, 0.18, "sawtooth", 0.12, 0.18);
      this.tone(330, 196, 0.38, "sawtooth", 0.14, 0.36);
    }
  };

  global.GintamaAudio = GintamaAudio;
})(window);
