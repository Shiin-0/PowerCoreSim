export class AudioAnalyzer {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.dataArray = null;
    this.spectrum = new Float32Array(32);

    this.mode = 'none'; // 'none' | 'file' | 'mic' | 'demo'
    this.isPlaying = false;
    this.label = 'Kapalı';

    this.audioEl = null;
    this.fileSource = null;
    this.objectUrl = null;
    this.micStream = null;
    this.micSource = null;
    this.demoTimer = null;
    this.demoStep = 0;

    this.bass = 0;
    this.mid = 0;
    this.treble = 0;
    this.energy = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  stop() {
    if (this.demoTimer) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    this.mode = 'none';
    this.isPlaying = false;
    this.label = 'Kapalı';
    this.bass = 0;
    this.mid = 0;
    this.treble = 0;
    this.energy = 0;
    this.spectrum.fill(0);
  }

  loadFile(file) {
    this.stop();
    this.ensureContext();

    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(file);

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.loop = true;
      this.fileSource = this.ctx.createMediaElementSource(this.audioEl);
      this.fileSource.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    } else {
      try { this.analyser.connect(this.ctx.destination); } catch (_) {}
    }

    this.audioEl.src = this.objectUrl;
    this.audioEl.play();
    this.mode = 'file';
    this.isPlaying = true;
    this.label = file.name.length > 22 ? file.name.slice(0, 19) + '...' : file.name;
    return this.label;
  }

  toggleFilePlay() {
    if (this.mode !== 'file' || !this.audioEl) return false;
    if (this.audioEl.paused) {
      this.ensureContext();
      this.audioEl.play();
      this.isPlaying = true;
    } else {
      this.audioEl.pause();
      this.isPlaying = false;
    }
    return this.isPlaying;
  }

  async startMic() {
    this.stop();
    this.ensureContext();
    try {
      this.analyser.disconnect(this.ctx.destination);
    } catch (_) {}

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.micStream = stream;
    this.micSource = this.ctx.createMediaStreamSource(stream);
    this.micSource.connect(this.analyser);
    this.mode = 'mic';
    this.isPlaying = true;
    this.label = 'Mikrofon (Canlı)';
    return this.label;
  }

  startDemoBeat() {
    this.stop();
    this.ensureContext();
    try { this.analyser.connect(this.ctx.destination); } catch (_) {}

    this.mode = 'demo';
    this.isPlaying = true;
    this.label = 'Demo Beat (128 BPM)';
    this.demoStep = 0;

    const triggerStep = () => {
      if (!this.ctx || this.mode !== 'demo') return;
      const now = this.ctx.currentTime;
      const step = this.demoStep % 16;

      // Kick on 0, 4, 8, 12
      if (step % 4 === 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
        gain.gain.setValueAtTime(0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(this.analyser);
        osc.start(now);
        osc.stop(now + 0.23);
      }

      // Synth bass on off-beats
      if (step % 2 === 1) {
        const notes = [55, 55, 65.4, 73.4, 55, 82.4, 65.4, 49];
        const freq = notes[Math.floor(step / 2) % notes.length];
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, now);
        filter.frequency.exponentialRampToValueAtTime(180, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.analyser);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      // Hi-hat on every 2 steps
      if (step % 2 === 0) {
        const bufSize = Math.floor(this.ctx.sampleRate * 0.04);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(step % 4 === 2 ? 0.14 : 0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        noise.connect(hp);
        hp.connect(gain);
        gain.connect(this.analyser);
        noise.start(now);
      }

      this.demoStep++;
    };

    triggerStep();
    this.demoTimer = setInterval(triggerStep, 117); // ~128 BPM 16th notes
    return this.label;
  }

  update() {
    if (!this.analyser || !this.isPlaying) {
      this.bass *= 0.88;
      this.mid *= 0.88;
      this.treble *= 0.88;
      this.energy *= 0.88;
      for (let i = 0; i < 32; i++) this.spectrum[i] *= 0.85;
      return;
    }

    this.analyser.getByteFrequencyData(this.dataArray);
    const len = this.dataArray.length; // 128

    let b = 0, m = 0, t = 0;
    for (let i = 0; i < 10; i++) b += this.dataArray[i];
    for (let i = 10; i < 48; i++) m += this.dataArray[i];
    for (let i = 48; i < len; i++) t += this.dataArray[i];

    this.bass = b / (10 * 255);
    this.mid = m / (38 * 255);
    this.treble = t / ((len - 48) * 255);
    this.energy = this.bass * 0.5 + this.mid * 0.35 + this.treble * 0.15;

    for (let i = 0; i < 32; i++) {
      const idx = Math.floor(i * 2.5);
      this.spectrum[i] = this.dataArray[idx] / 255;
    }
  }

  dispose() {
    this.stop();
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}
