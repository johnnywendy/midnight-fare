/**
 * Procedural Late-Night Tokyo Lo-Fi Jazz-Funk Web Audio synthesizer + SFX bank.
 * Zero external audio assets needed; tempo scales dynamically with the taxi's gear.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.grooveTimer = null;
    this.step = 0;
    this.tempoScale = 1.0;
    this.musicActive = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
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

  startGroove(tempoScale = 1.0) {
    this.tempoScale = tempoScale;
    this.musicActive = true;
    if (this.muted) return;
    this.unlock();
    this._scheduleGroove();
  }

  setTempo(tempoScale) {
    this.tempoScale = tempoScale;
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
    const bpm = 104 * this.tempoScale;
    const eighthMs = Math.round((60_000 / bpm) / 2);

    // Chill city-pop / jazz-noir progression: Dm9 -> G13 -> Cmaj9 -> A7#9
    const bassLine = [
      146.83, 0, 146.83, 174.61, 196.0, 0, 174.61, 164.81,
      130.81, 0, 130.81, 164.81, 220.0, 0, 196.0, 164.81,
    ];
    const chords = [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [246.94, 329.63, 392.0, 493.88], // G13-ish
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 277.18, 392.0, 523.25],  // A7alt
    ];

    this.grooveTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.step % 16;

      // Bass note
      const bassFreq = bassLine[idx];
      if (bassFreq > 0) {
        this._tone(bassFreq, 'triangle', now, 0.22, 0.065);
      }

      // Rhodes chord stab on beat 1 of each 4-step bar
      if (idx % 4 === 0) {
        const chord = chords[Math.floor(idx / 4) % chords.length];
        for (const f of chord) {
          this._tone(f, 'sine', now, 0.42, 0.022);
        }
      }

      // Soft hi-hat tick
      if (idx % 2 === 1) {
        this._noise(now, 0.03, 0.015, 5200);
      }
      // Subtle kick on 0 and 6
      if (idx === 0 || idx === 6 || idx === 8) {
        this._kick(now, 0.08);
      }
      // Snare brush on 4 and 12
      if (idx === 4 || idx === 12) {
        this._noise(now, 0.075, 0.028, 1800);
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
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _kick(startTime, volume = 0.12) {
    if (this.muted || !this.ctx) return;
    this._tone(130, 'sine', startTime, 0.11, volume, 42);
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

  // --- Gameplay & UI SFX ---
  playClick() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(620, 'triangle', t, 0.05, 0.09, 440);
  }

  playTap(pitch = 1) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(520 * pitch, 'triangle', t, 0.075, 0.12, 740 * pitch);
  }

  playJoin() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(440, 'triangle', t, 0.11, 0.1);
    this._tone(587.33, 'triangle', t + 0.08, 0.14, 0.11);
  }

  playHorn() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(370, 'sawtooth', t, 0.18, 0.06);
    this._tone(466, 'sawtooth', t, 0.18, 0.055);
  }

  playCountdown(finalBeat = false) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(finalBeat ? 880 : 523.25, 'square', t, finalBeat ? 0.18 : 0.08, 0.07);
  }

  playWin() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(523.25, 'triangle', t, 0.11, 0.13);
    this._tone(659.25, 'triangle', t + 0.07, 0.11, 0.13);
    this._tone(783.99, 'triangle', t + 0.14, 0.22, 0.14);
  }

  playFail() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._tone(240, 'sawtooth', t, 0.14, 0.08, 185);
    this._tone(175, 'sawtooth', t + 0.13, 0.24, 0.08, 125);
  }

  playSpeedUp() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      this._tone(f, 'sawtooth', t + i * 0.065, 0.12, 0.07);
    });
  }

  playBossAlert() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      this._tone(220, 'sawtooth', t + i * 0.18, 0.14, 0.09, 310);
    }
  }
}

export const soundEngine = new SoundEngine();
