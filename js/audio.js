// Punchy, loud, master-compressed Web Audio API arcade fighting SFX & upbeat groove BGM.
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.sfxBus = null;
    this.bgmBus = null;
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
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.comp.knee.setValueAtTime(18, this.ctx.currentTime);
        this.comp.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.comp.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.comp.release.setValueAtTime(0.16, this.ctx.currentTime);

        this.master = this.ctx.createGain();
        this.master.gain.setValueAtTime(0.95, this.ctx.currentTime);

        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.setValueAtTime(1.0, this.ctx.currentTime);

        this.bgmBus = this.ctx.createGain();
        this.bgmBus.gain.setValueAtTime(0.55, this.ctx.currentTime);

        this.sfxBus.connect(this.comp);
        this.bgmBus.connect(this.comp);
        this.comp.connect(this.master);
        this.master.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMasterVolume(val) {
    const v = Math.max(0, Math.min(1, Number(val)));
    this.masterVol = v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    }
  }

  setSfxEnabled(val) {
    this.sfxEnabled = val;
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(val ? 1.0 : 0.0001, this.ctx.currentTime, 0.02);
    }
  }

  setMusicEnabled(val) {
    this.musicEnabled = val;
    if (!val) {
      this.stopMusic();
    } else {
      this.startMusic(this.isBattleMusic);
    }
  }

  tone(freq, endFreq, dur, type = 'sine', gainVal = 0.34, delay = 0, bus = null) {
    if (!this.sfxEnabled || !this.ctx) return;
    const dest = bus || this.sfxBus || this.ctx.destination;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noiseBurst(dur = 0.11, gainVal = 0.32, filterFreq = 1200, filterType = 'bandpass', delay = 0) {
    if (!this.sfxEnabled || !this.ctx) return;
    const dest = this.sfxBus || this.ctx.destination;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(128, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(1.1, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(t);
  }

  play(name) {
    this.unlock();
    if (!this.sfxEnabled || !this.ctx) return;

    switch (name) {
      case 'click':
        this.tone(560, 820, 0.075, 'triangle', 0.28);
        break;
      case 'select':
        this.tone(440, 660, 0.09, 'triangle', 0.30);
        this.tone(660, 990, 0.13, 'square', 0.18, 0.055);
        break;
      case 'countdown':
        this.tone(440, 440, 0.14, 'square', 0.22);
        this.tone(880, 880, 0.16, 'triangle', 0.30);
        break;
      case 'fight':
        this.tone(160, 68, 0.45, 'sawtooth', 0.40);
        this.noiseBurst(0.28, 0.32, 950, 'bandpass');
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, f * 1.02, 0.32, 'triangle', 0.28, i * 0.045);
        });
        break;
      case 'jump':
        this.tone(220, 640, 0.16, 'triangle', 0.28);
        this.noiseBurst(0.07, 0.14, 1900, 'highpass');
        break;
      case 'land':
        this.tone(145, 52, 0.12, 'sine', 0.34);
        this.noiseBurst(0.06, 0.18, 420, 'lowpass');
        break;
      case 'swing':
        this.noiseBurst(0.11, 0.28, 1750, 'bandpass');
        this.tone(360, 140, 0.09, 'triangle', 0.24);
        break;
      case 'hit':
      case 'hit1':
        this.tone(180, 48, 0.13, 'sine', 0.56);
        this.tone(320, 110, 0.09, 'square', 0.28);
        this.noiseBurst(0.09, 0.40, 1300, 'bandpass');
        break;
      case 'hit2':
        this.tone(215, 52, 0.15, 'sine', 0.62);
        this.tone(420, 130, 0.11, 'sawtooth', 0.28);
        this.noiseBurst(0.11, 0.46, 1550, 'bandpass');
        break;
      case 'hit3':
      case 'heavyHit':
        this.tone(240, 40, 0.24, 'sawtooth', 0.46);
        this.tone(145, 36, 0.28, 'sine', 0.72);
        this.tone(680, 180, 0.16, 'square', 0.26);
        this.noiseBurst(0.18, 0.58, 1150, 'bandpass');
        break;
      case 'skill1':
        this.noiseBurst(0.19, 0.44, 1500, 'bandpass');
        this.tone(260, 740, 0.14, 'sawtooth', 0.28);
        this.tone(160, 62, 0.20, 'triangle', 0.40, 0.06);
        break;
      case 'skill2':
        this.noiseBurst(0.24, 0.48, 1200, 'bandpass');
        this.tone(190, 960, 0.26, 'sawtooth', 0.34);
        this.tone(320, 1280, 0.24, 'triangle', 0.34, 0.05);
        this.tone(140, 45, 0.28, 'sine', 0.55, 0.08);
        break;
      case 'superStart':
        this.tone(120, 44, 0.38, 'sine', 0.55);
        [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(f, f * 1.05, 0.22, 'sawtooth', 0.22, i * 0.04);
          this.tone(f * 0.5, f * 0.5, 0.22, 'triangle', 0.24, i * 0.04);
        });
        this.noiseBurst(0.25, 0.36, 2000, 'highpass', 0.06);
        break;
      case 'superBoom':
        this.tone(160, 32, 0.52, 'sine', 0.85);
        this.tone(230, 38, 0.46, 'sawtooth', 0.48);
        this.noiseBurst(0.42, 0.68, 720, 'lowpass');
        this.noiseBurst(0.22, 0.44, 2200, 'bandpass', 0.02);
        this.tone(740, 1220, 0.26, 'triangle', 0.24, 0.08);
        break;
      case 'powerup':
        [587.33, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
          this.tone(f, f, 0.14, 'triangle', 0.30, i * 0.05);
        });
        break;
      case 'ko':
        this.tone(190, 30, 0.65, 'sine', 0.88);
        this.tone(310, 46, 0.55, 'sawtooth', 0.46);
        this.noiseBurst(0.48, 0.65, 650, 'lowpass');
        this.tone(523.25, 523.25, 0.18, 'triangle', 0.30, 0.28);
        this.tone(659.25, 659.25, 0.18, 'triangle', 0.30, 0.42);
        this.tone(783.99, 783.99, 0.42, 'triangle', 0.34, 0.56);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
          const delays = [0, 0.11, 0.22, 0.33, 0.48, 0.60];
          const durs = [0.14, 0.14, 0.14, 0.22, 0.14, 0.50];
          this.tone(f, f, durs[i], 'triangle', 0.32, delays[i]);
          this.tone(f * 0.5, f * 0.5, durs[i], 'square', 0.12, delays[i]);
        });
        break;
      case 'encourage':
        [392, 440, 523.25, 659.25].forEach((f, i) => {
          this.tone(f, f, 0.20, 'triangle', 0.28, i * 0.11);
        });
        break;
      case 'sticker':
        [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
          this.tone(f, f, 0.22, 'triangle', 0.28, i * 0.06);
        });
        break;
    }
  }

  startMusic(battle = false) {
    this.isBattleMusic = battle;
    this.stopMusic();
    if (!this.musicEnabled) return;

    const menuMelody = [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 0, 440, 0, 523.25, 587.33, 659.25, 0, 523.25, 0];
    const battleMelody = [523.25, 659.25, 783.99, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 0];
    const bassLine = [130.81, 0, 130.81, 196.0, 146.83, 0, 146.83, 196.0, 174.61, 0, 174.61, 130.81, 196.0, 196.0, 130.81, 0];
    const melody = battle ? battleMelody : menuMelody;
    const stepMs = battle ? 190 : 280;

    this.bgmTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const dest = this.bgmBus || this.ctx.destination;
      const idx = this.bgmStep % melody.length;
      const note = melody[idx];
      const bass = bassLine[idx];
      const t = this.ctx.currentTime;

      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = battle ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(note, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(battle ? 0.085 : 0.075, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (stepMs / 1000) * 0.85);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + stepMs / 1000);
      }

      if (bass > 0) {
        const b = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        b.type = 'triangle';
        b.frequency.setValueAtTime(bass, t);
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.linearRampToValueAtTime(battle ? 0.14 : 0.07, t + 0.01);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + (stepMs / 1000) * 1.25);
        b.connect(bg);
        bg.connect(dest);
        b.start(t);
        b.stop(t + (stepMs / 1000) * 1.3);
      }

      if (battle && idx % 4 === 0) {
        const k = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        k.type = 'sine';
        k.frequency.setValueAtTime(140, t);
        k.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        kg.gain.setValueAtTime(0.22, t);
        kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        k.connect(kg);
        kg.connect(dest);
        k.start(t);
        k.stop(t + 0.13);
      } else if (battle && idx % 2 === 1) {
        const len = Math.floor(this.ctx.sampleRate * 0.04);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5500, t);
        const hg = this.ctx.createGain();
        hg.gain.setValueAtTime(0.07, t);
        hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        src.connect(hp);
        hp.connect(hg);
        hg.connect(dest);
        src.start(t);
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
