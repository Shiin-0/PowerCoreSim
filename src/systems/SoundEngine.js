export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.humOsc1 = null;
    this.humOsc2 = null;
    this.humFilter = null;
    this.humGain = null;
    this.chargeOsc = null;
    this.chargeGain = null;
    this.noiseBuffer = null;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    this.humFilter = this.ctx.createBiquadFilter();
    this.humFilter.type = 'lowpass';
    this.humFilter.frequency.value = 140;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.09;

    this.humOsc1 = this.ctx.createOscillator();
    this.humOsc1.type = 'sine';
    this.humOsc1.frequency.value = 55;

    this.humOsc2 = this.ctx.createOscillator();
    this.humOsc2.type = 'triangle';
    this.humOsc2.frequency.value = 110.4;

    this.humOsc1.connect(this.humFilter);
    this.humOsc2.connect(this.humFilter);
    this.humFilter.connect(this.humGain);
    this.humGain.connect(this.masterGain);
    this.humOsc1.start();
    this.humOsc2.start();

    this.chargeOsc = this.ctx.createOscillator();
    this.chargeOsc.type = 'sawtooth';
    this.chargeOsc.frequency.value = 160;

    const chargeFilter = this.ctx.createBiquadFilter();
    chargeFilter.type = 'bandpass';
    chargeFilter.frequency.value = 700;
    chargeFilter.Q.value = 2.0;

    this.chargeGain = this.ctx.createGain();
    this.chargeGain.gain.value = 0;

    this.chargeOsc.connect(chargeFilter);
    chargeFilter.connect(this.chargeGain);
    this.chargeGain.connect(this.masterGain);
    this.chargeOsc.start();

    const bufferSize = this.ctx.sampleRate * 0.4;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.65 : 0, now, 0.08);
    return this.enabled;
  }

  setVisibilityMuted(hidden) {
    if (!this.ctx || !this.enabled) return;
    this.masterGain.gain.setTargetAtTime(hidden ? 0 : 0.65, this.ctx.currentTime, 0.08);
  }

  updateHum(baseFreq, energyLevel) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const freq = baseFreq * (1 + energyLevel * 0.42);
    this.humOsc1.frequency.setTargetAtTime(freq, now, 0.1);
    this.humOsc2.frequency.setTargetAtTime(freq * 2.005, now, 0.1);
    this.humFilter.frequency.setTargetAtTime(130 + energyLevel * 320, now, 0.1);
    this.humGain.gain.setTargetAtTime(0.08 + energyLevel * 0.08, now, 0.1);
  }

  updateCharge(level, active) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.chargeOsc.frequency.setTargetAtTime(160 + level * 620, now, 0.04);
    this.chargeGain.gain.setTargetAtTime(active ? 0.02 + level * 0.08 : 0, now, 0.05);
  }

  playServo(expanding) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(expanding ? 140 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(expanding ? 340 : 120, now + 0.28);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 2.5;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nFilter = this.ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(expanding ? 900 : 1600, now);
    nFilter.frequency.exponentialRampToValueAtTime(expanding ? 1800 : 700, now + 0.22);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.06, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.25);
  }

  playShockwave(heavy = false) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 150 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 24 : 32, now + (heavy ? 0.75 : 0.42));

    gain.gain.setValueAtTime(heavy ? 0.42 : 0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.85 : 0.48));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.9 : 0.5));
  }

  dispose() {
    if (!this.ctx) return;
    this.humOsc1?.stop();
    this.humOsc2?.stop();
    this.chargeOsc?.stop();
    this.ctx.close();
    this.ctx = null;
    this.enabled = false;
  }
}