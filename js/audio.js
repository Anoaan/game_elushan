// Procedural Web Audio API sound effects & cheerful kids arcade background music.
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.isBattleMusic = false;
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

  setSfxEnabled(val) {
    this.sfxEnabled = val;
  }

  setMusicEnabled(val) {
    this.musicEnabled = val;
    if (!val) {
      this.stopMusic();
    } else {
      this.startMusic(this.isBattleMusic);
    }
  }

  tone(freq, endFreq, dur, type = 'sine', gainVal = 0.16, delay = 0) {
    if (!this.sfxEnabled || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noiseBurst(dur = 0.08, gainVal = 0.1, filterFreq = 1200, delay = 0) {
    if (!this.sfxEnabled || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  play(name) {
    this.unlock();
    if (!this.sfxEnabled || !this.ctx) return;

    switch (name) {
      case 'click':
        this.tone(540, 740, 0.07, 'triangle', 0.13);
        break;
      case 'select':
        this.tone(440, 660, 0.09, 'sine', 0.14);
        this.tone(660, 880, 0.12, 'triangle', 0.12, 0.05);
        break;
      case 'countdown':
        this.tone(523.25, 523.25, 0.16, 'triangle', 0.16);
        break;
      case 'fight':
        this.tone(523.25, 523.25, 0.1, 'triangle', 0.18, 0);
        this.tone(659.25, 659.25, 0.1, 'triangle', 0.18, 0.08);
        this.tone(783.99, 1046.5, 0.28, 'triangle', 0.2, 0.16);
        break;
      case 'jump':
        this.tone(240, 560, 0.14, 'sine', 0.14);
        break;
      case 'land':
        this.tone(140, 72, 0.08, 'sine', 0.1);
        break;
      case 'swing':
        this.noiseBurst(0.09, 0.08, 1600);
        this.tone(320, 170, 0.08, 'triangle', 0.08);
        break;
      case 'hit':
        this.tone(260, 95, 0.11, 'square', 0.11);
        this.tone(480, 180, 0.09, 'triangle', 0.14);
        this.noiseBurst(0.08, 0.14, 900);
        break;
      case 'heavyHit':
        this.tone(180, 55, 0.18, 'sawtooth', 0.13);
        this.tone(560, 160, 0.14, 'triangle', 0.16);
        this.noiseBurst(0.14, 0.18, 700);
        break;
      case 'superStart':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(f, f * 1.06, 0.16, 'triangle', 0.15, i * 0.045);
        });
        break;
      case 'superBoom':
        this.tone(210, 42, 0.34, 'sawtooth', 0.18);
        this.noiseBurst(0.32, 0.22, 620);
        this.tone(660, 990, 0.22, 'sine', 0.14, 0.05);
        break;
      case 'powerup':
        [587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
          this.tone(f, f, 0.12, 'sine', 0.14, i * 0.055);
        });
        break;
      case 'ko':
        this.tone(320, 60, 0.42, 'sawtooth', 0.18);
        this.noiseBurst(0.35, 0.22, 500);
        this.tone(783.99, 523.25, 0.18, 'triangle', 0.16, 0.18);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
          const delays = [0, 0.11, 0.22, 0.33, 0.48, 0.6];
          const durs = [0.12, 0.12, 0.12, 0.18, 0.12, 0.42];
          this.tone(f, f, durs[i], 'triangle', 0.17, delays[i]);
        });
        break;
      case 'encourage':
        [392, 440, 523.25, 659.25].forEach((f, i) => {
          this.tone(f, f, 0.18, 'sine', 0.14, i * 0.11);
        });
        break;
      case 'sticker':
        [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
          this.tone(f, f, 0.2, 'sine', 0.13, i * 0.06);
        });
        break;
    }
  }

  startMusic(battle = false) {
    this.isBattleMusic = battle;
    this.stopMusic();
    if (!this.musicEnabled) return;

    const menuMelody = [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 0, 440, 0, 523.25, 587.33, 659.25, 0, 523.25, 0];
    const battleMelody = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 0];
    const bassLine = [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 174.61, 0, 130.81, 0, 196.0, 0, 130.81, 0];
    const melody = battle ? battleMelody : menuMelody;
    const stepMs = battle ? 215 : 290;

    this.bgmTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % melody.length;
      const note = melody[idx];
      const bass = bassLine[idx];
      const t = this.ctx.currentTime;

      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = battle ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(note, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(battle ? 0.042 : 0.032, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (stepMs / 1000) * 0.85);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + stepMs / 1000);
      }
      if (bass > 0) {
        const b = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        b.type = 'sine';
        b.frequency.setValueAtTime(bass, t);
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.linearRampToValueAtTime(battle ? 0.045 : 0.025, t + 0.015);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + (stepMs / 1000) * 1.4);
        b.connect(bg);
        bg.connect(this.ctx.destination);
        b.start(t);
        b.stop(t + (stepMs / 1000) * 1.5);
      }
      this.bgmStep++;
    }, stepMs);
  }

  stopMusic() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

window.soundEngine = new SoundEngine();
