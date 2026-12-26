/**
 * Audio Engine 2.0: Late-Night Tokyo Lo-Fi Jazz-Funk synthesizer + WarioWare jingles + phone haptics.
 * Zero external audio assets; groove layers & tempo scale dynamically with taxi gear.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.grooveTimer = null;
    this.step = 0;
    this.tempoScale = 1.0;
    this.gear = 1;
    this.musicActive = false;
    this.userGestured = false;
  }

  unlock() {
    this.userGestured = true;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  haptic(pattern = 12) {
    if (this.muted || !this.userGestured) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Ignore unsupported browsers
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopGroove();
    } else if (this.musicActive) {
      this._scheduleGroove();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return !this.muted;
  }

  startGroove(tempoScale = 1.0, gear = 1) {
    this.tempoScale = tempoScale;
    this.gear = gear;
    this.musicActive = true;
    if (this.muted) return;
    this.unlock();
    this._scheduleGroove();
  }

  setTempo(tempoScale, gear = this.gear) {
    this.tempoScale = tempoScale;
    this.gear = gear;
    if (this.musicActive && !this.muted) {
      this._scheduleGroove();
    }
  }

  stopGroove() {
    if (this.grooveTimer) {
      clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }

  _scheduleGroove() {
    this.stopGroove();
    const bpm = 108 * this.tempoScale;
    const eighthMs = Math.round((60_000 / bpm) / 2);

    // Late-night Tokyo jazz-funk: Dm9 -> G13 -> Cmaj9 -> A7#9
    const bassLine = [
      146.83, 0, 146.83, 174.61, 196.0, 0, 174.61, 164.81,
      130.81, 0, 130.81, 164.81, 220.0, 0, 196.0, 164.81,
    ];
    const chords = [
      [293.66, 349.23, 440.0, 523.25],
      [246.94, 329.63, 392.0, 493.88],
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 277.18, 392.0, 523.25],
    ];
    // Cool sax-style melody riff layered in on Gear 3+ / Boss
    const saxRiff = [
      587.33, 0, 659.25, 698.46, 0, 659.25, 587.33, 523.25,
      493.88, 0, 523.25, 587.33, 659.25, 0, 523.25, 440.0,
    ];

    this.grooveTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.step % 16;

      // Walking funk bass
      const bassFreq = bassLine[idx];
      if (bassFreq > 0) {
        this._tone(bassFreq, 'triangle', now, 0.21, 0.07);
        if (this.gear >= 2 && idx % 4 === 2) {
          this._tone(bassFreq * 2, 'triangle', now, 0.1, 0.03);
        }
      }

      // Warm detuned Rhodes chord stab
      if (idx % 4 === 0 || (this.gear >= 2 && idx % 8 === 6)) {
        const chord = chords[Math.floor(idx / 4) % chords.length];
        for (const f of chord) {
          this._tone(f, 'sine', now, 0.36, 0.02);
        }
      }

      // Midnight Sax lead on Gear 3+ / Boss
      if (this.gear >= 3) {
        const saxFreq = saxRiff[idx];
        if (saxFreq > 0) {
          this._filteredTone(saxFreq, 'sawtooth', now, 0.19, 0.032, 1350);
        }
      }

      // Drums
      if (idx % 2 === 1) this._noise(now, 0.03, 0.016, 5400);
      if (idx === 0 || idx === 6 || idx === 8 || (this.gear >= 2 && idx === 14)) {
        this._kick(now, 0.085);
      }
      if (idx === 4 || idx === 12) {
        this._noise(now, 0.075, 0.03, 1900);
      }

      this.step += 1;
    }, eighthMs);
  }

  _tone(freq, type, startTime, duration, volume = 0.12, endFreq = null) {
    if (this.muted || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _filteredTone(freq, type, startTime, duration, volume = 0.06, cutoff = 1200) {
    if (this.muted || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _kick(startTime, volume = 0.12) {
    if (this.muted || !this.ctx) return;
    this._tone(138, 'sine', startTime, 0.11, volume, 42);
  }

  _noise(startTime, duration, volume = 0.05, filterFreq = 2500) {
    if (this.muted || !this.ctx) return;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime);
  }

  // --- Tactile UI & WarioWare SFX ---
  playClick() {
    this.unlock();
    this.haptic(8);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(640, 'triangle', t, 0.045, 0.085, 460);
  }

  playTap(pitch = 1) {
    this.unlock();
    this.haptic(10);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(520 * pitch, 'triangle', t, 0.075, 0.12, 760 * pitch);
  }

  playCoin(pitch = 1) {
    this.unlock();
    this.haptic(14);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(987.77 * pitch, 'sine', t, 0.08, 0.11);
    this._tone(1318.5 * pitch, 'sine', t + 0.06, 0.16, 0.11);
  }

  playSlash() {
    this.unlock();
    this.haptic(12);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.11, 0.07, 1600);
    this._tone(780, 'triangle', t, 0.09, 0.08, 220);
  }

  playJoin() {
    this.unlock();
    this.haptic([12, 20, 12]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(440, 'triangle', t, 0.1, 0.1);
    this._tone(587.33, 'triangle', t + 0.07, 0.14, 0.11);
  }

  playHorn() {
    this.unlock();
    this.haptic([18, 25, 18]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._filteredTone(370, 'sawtooth', t, 0.18, 0.075, 1400);
    this._filteredTone(466, 'sawtooth', t, 0.18, 0.07, 1400);
  }

  playBriefingJingle() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [392.0, 440.0, 523.25];
    notes.forEach((f, i) => {
      this._tone(f, 'triangle', t + i * 0.12, 0.09, 0.09);
    });
  }

  playCountdown(finalBeat = false) {
    this.unlock();
    if (finalBeat) this.haptic(18);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(finalBeat ? 880 : 523.25, 'triangle', t, finalBeat ? 0.16 : 0.08, 0.1);
    if (finalBeat) {
      this._tone(1174.66, 'sine', t, 0.18, 0.07);
    }
  }

  playWin() {
    this.unlock();
    this.haptic([18, 25, 36]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(523.25, 'triangle', t, 0.1, 0.13);
    this._tone(659.25, 'triangle', t + 0.065, 0.1, 0.13);
    this._tone(783.99, 'triangle', t + 0.13, 0.14, 0.14);
    this._tone(1046.5, 'sine', t + 0.19, 0.24, 0.12);
  }

  playFail() {
    this.unlock();
    this.haptic([45, 30, 65]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._filteredTone(260, 'sawtooth', t, 0.15, 0.09, 950);
    this._filteredTone(215, 'sawtooth', t + 0.14, 0.28, 0.095, 780);
    this._tone(160, 'triangle', t + 0.14, 0.28, 0.09, 118);
  }

  playFever() {
    this.unlock();
    this.haptic([15, 20, 15, 20, 35]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
      this._tone(f, 'sine', t + i * 0.055, 0.15, 0.09);
    });
  }

  playSpeedUp() {
    this.unlock();
    this.haptic([20, 20, 35]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
      this._filteredTone(f, 'sawtooth', t + i * 0.06, 0.13, 0.075, 1800);
    });
  }

  playBossAlert() {
    this.unlock();
    this.haptic([50, 40, 50, 40, 80]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      this._filteredTone(220, 'sawtooth', t + i * 0.17, 0.13, 0.1, 1300);
      this._tone(311.13, 'square', t + i * 0.17 + 0.06, 0.08, 0.055);
    }
  }

  playPodiumFanfare(victory = true) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const seq = victory
      ? [523.25, 659.25, 783.99, 987.77, 1046.5]
      : [349.23, 329.63, 293.66, 220.0];
    seq.forEach((f, i) => {
      this._tone(f, 'triangle', t + i * 0.1, 0.28, 0.12);
    });
  }

  // --- Audio 3.0 Tokyo Micro-Game Foley ---
  playScreech() {
    this.unlock();
    this.haptic([18, 12, 24]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._filteredTone(960, 'sawtooth', t, 0.22, 0.055, 2200);
    this._noise(t, 0.18, 0.045, 2800);
  }

  playShutter() {
    this.unlock();
    this.haptic(16);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.04, 0.09, 2600);
    this._tone(1100, 'triangle', t + 0.035, 0.045, 0.08, 620);
  }

  playBeepIC() {
    this.unlock();
    this.haptic([10, 18, 14]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(1760, 'sine', t, 0.065, 0.11);
    this._tone(2349.32, 'sine', t + 0.075, 0.09, 0.11);
  }

  playCrank() {
    this.unlock();
    this.haptic(9);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(340, 'square', t, 0.035, 0.06, 520);
  }

  playSizzle() {
    this.unlock();
    this.haptic(12);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.14, 0.055, 3600);
    this._tone(480, 'triangle', t, 0.08, 0.08, 720);
  }

  playYamanoteChime() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
      this._tone(f, 'sine', t + i * 0.08, 0.16, 0.085);
    });
  }

  playPerfectCab() {
    this.unlock();
    this.haptic([15, 20, 15, 20, 40]);
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      this._tone(f, 'triangle', t + i * 0.06, 0.22, 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
