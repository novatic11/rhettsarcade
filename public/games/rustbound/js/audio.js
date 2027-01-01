// The original score and effects, generated in the browser.
export class ColonyAudio {
  constructor() {
    this.context = null;
    this.musicEnabled = true;
    this.effectsEnabled = true;
    this.nextStep = 0;
    this.nextTime = 0;
    this.tense = false;
  }
  start() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!this.context) {
      this.context = new AudioContextClass();
      const limiter = this.context.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.ratio.value = 5;
      limiter.connect(this.context.destination);
      this.musicBus = this.context.createGain();
      this.effectsBus = this.context.createGain();
      this.musicBus.gain.value = this.musicEnabled ? .32 : 0;
      this.effectsBus.gain.value = this.effectsEnabled ? .4 : 0;
      const filter = this.context.createBiquadFilter();
      this.musicFilter = filter;
      filter.type = 'lowpass'; filter.frequency.value = 2200;
      this.musicBus.connect(filter); filter.connect(limiter);
      this.effectsBus.connect(limiter);
      // A soft echo adds space to the little melody.
      const delay = this.context.createDelay(2);
      delay.delayTime.value = .42;
      const feedback = this.context.createGain(); feedback.gain.value = .24;
      const wet = this.context.createGain(); wet.gain.value = .22;
      filter.connect(delay); delay.connect(feedback); feedback.connect(delay);
      delay.connect(wet); wet.connect(limiter);
      this.nextTime = this.context.currentTime + .1;
      this.timer = setInterval(() => this.schedule(), 120);
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    this.schedule();
  }
  tone(frequency, time, duration, volume, type = 'sine', bus = this.musicBus, attack = .02, endFrequency = frequency) {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), time + duration);
    const peakTime = time + Math.min(attack, duration * .3);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, peakTime);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(envelope); envelope.connect(bus);
    oscillator.start(time); oscillator.stop(time + duration + .03);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }
  musicStep(step, time) {
    if (this.tense) {
      const frequency = midi => 440 * Math.pow(2, (midi - 69) / 12);
      // An original cinematic cue: a cycling pulse, bright mallets,
      // broad string-like chords and a melody that grows in layers.
      const chords = [[50, 57, 62, 65, 69, 76], [46, 53, 58, 62, 65, 72], [53, 60, 65, 69, 72, 79], [43, 50, 55, 58, 62, 69]];
      const chord = chords[Math.floor(step / 16) % chords.length];
      const build = Math.min(1, step / 48);
      const beat = 60 / 108 / 2;
      const pattern = [0, 2, 1, 3, 2, 4, 3, 1];
      for (let half = 0; half < 2; half++) {
        const index = pattern[(step * 2 + half) % pattern.length];
        const pitch = frequency(chord[index] + 12);
        const onset = time + half * beat / 2;
        this.tone(pitch, onset, .65, .027 + build * .019, 'sine', this.musicBus, .007);
        this.tone(pitch * 2, onset, .3, .006, 'sine', this.musicBus, .005);
      }
      const bass = chord[0] - 12 + (step % 4 === 3 ? 7 : 0);
      this.tone(frequency(bass), time, .48, .09, 'triangle', this.musicBus, .025);
      if (step % 2 === 0) this.tone(62, time, .2, .065 + build * .025, 'sine', this.musicBus, .005, 27);
      if (step % 16 === 0) {
        chord.slice(1, 5).forEach(note => {
          this.tone(frequency(note), time, 5.1, .025 + build * .017, 'triangle', this.musicBus, .8);
          this.tone(frequency(note) * 1.003, time + .025, 4.9, .014, 'sine', this.musicBus, 1);
        });
      }
      if (step >= 16 && step % 4 === 0) {
        const phrase = [74, 81, 79, 76, 77, 72, 76, 74, 81, 84, 79, 77, 76, 72, 69, 74];
        const note = phrase[Math.floor(step / 4) % phrase.length];
        this.tone(frequency(note), time, 1.35, .045 + build * .025, 'triangle', this.musicBus, .16);
        this.tone(frequency(note) * .998, time, 1.6, .026, 'sine', this.musicBus, .2);
      }
      return;
    }
    const chords = [[50, 57, 62, 65], [53, 60, 64, 69], [48, 55, 62, 64], [43, 55, 62, 69]];
    const chord = chords[Math.floor((step % 64) / 16)];
    const frequency = midi => 440 * Math.pow(2, (midi - 69) / 12);
    if (step % 16 === 0) {
      chord.forEach(note => this.tone(frequency(note), time, 7.4, .035, 'sine', this.musicBus, 1.6));
      this.tone(frequency(chord[0] - 12), time, 6.5, .045, 'sine', this.musicBus, 1.2);
    }
    if (step % 4 === 0) {
      const melody = [74, null, 69, 72, 65, 69, null, 72, 74, 72, 69, null, 67, 69, 62, null];
      const note = melody[Math.floor((step % 64) / 4)];
      if (note !== null) {
        this.tone(frequency(note), time, 2.4, .075, 'sine');
        this.tone(frequency(note) * 2, time, 1.2, .008, 'sine');
      }
    }
    if (step % 2 === 0) this.tone(frequency(chord[1 + (Math.floor(step / 2) % 3)]), time, 1.5, .022, 'triangle');
  }
  schedule() {
    if (!this.context || this.context.state !== 'running' || !this.musicEnabled) return;
    if (this.nextTime < this.context.currentTime) this.nextTime = this.context.currentTime + .08;
    while (this.nextTime < this.context.currentTime + .75) {
      this.musicStep(this.nextStep++, this.nextTime);
      this.nextTime += 60 / (this.tense ? 108 : 72) / 2;
    }
  }
  setTension(tense) {
    if (this.tense === tense) return;
    this.tense = tense;
    if (!this.context) return;
    const oldBus = this.musicBus, time = this.context.currentTime;
    oldBus.gain.cancelScheduledValues(time);
    oldBus.gain.setTargetAtTime(0, time, .12);
    this.musicBus = this.context.createGain();
    this.musicBus.gain.setValueAtTime(0, time);
    this.musicBus.gain.setTargetAtTime(this.musicEnabled ? .32 : 0, time, .15);
    this.musicBus.connect(this.musicFilter);
    setTimeout(() => oldBus.disconnect(), 1200);
    this.nextStep = 0; this.nextTime = time + .05;
    this.schedule();
  }
  play(event) {
    this.start();
    if (!this.context || !this.effectsEnabled) return;
    const t = this.context.currentTime + .01;
    const note = (frequency, offset, duration, volume, type = 'sine', end = frequency) => this.tone(frequency, t + offset, duration, volume, type, this.effectsBus, .008, end);
    if (event === 'place') { note(180, 0, .16, .22, 'triangle', 65); note(520, .07, .18, .09); note(780, .13, .2, .06); }
    if (event === 'connect') { note(440, 0, .08, .1, 'triangle', 720); note(880, .07, .22, .13); note(1320, .13, .28, .06); }
    if (event === 'select') note(480, 0, .08, .07, 'triangle', 650);
    if (event === 'move') note(160, 0, .14, .12, 'triangle', 90);
    if (event === 'cancel') note(380, 0, .12, .07, 'sine', 250);
    if (event === 'error') { note(150, 0, .12, .1, 'triangle'); note(110, .12, .12, .08, 'triangle'); }
    if (event === 'launch') {
      note(55, 0, 3.5, .18, 'triangle', 105);
      note(82, .2, 3.3, .1, 'sine', 135);
      note(440, 2.7, .6, .09); note(660, 2.95, .7, .08); note(880, 3.2, .9, .06);
    }
    if (event === 'fuel') { note(523, 0, .35, .08); note(659, .13, .4, .08); note(784, .26, .6, .08); }
    if (event === 'export') { note(784, 0, .14, .09); note(1047, .09, .2, .09); note(1568, .19, .35, .06); }
    if (event === 'impact') {
      note(100, 0, 1.3, .6, 'sawtooth', 25); note(55, 0, 2.2, .45, 'triangle', 20);
      const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / this.context.sampleRate * 3);
      const source = this.context.createBufferSource(); source.buffer = buffer;
      const filter = this.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1200;
      source.connect(filter); filter.connect(this.effectsBus); source.start(t);
      source.onended = () => { source.disconnect(); filter.disconnect(); };
    }
    if (event === 'ascent') {
      // Filtered noise gives the engines a broad, rising roar.
      const buffer = this.context.createBuffer(1, this.context.sampleRate * 14, this.context.sampleRate);
      const samples = buffer.getChannelData(0);
      let rumble = 0;
      for (let i = 0; i < samples.length; i++) { rumble = (rumble + (Math.random() * 2 - 1) * .08) / 1.08; samples[i] = rumble * 3.5; }
      const source = this.context.createBufferSource(); source.buffer = buffer;
      const filter = this.context.createBiquadFilter(); filter.type = 'lowpass';
      filter.frequency.setValueAtTime(180, t); filter.frequency.exponentialRampToValueAtTime(1500, t + 3); filter.frequency.exponentialRampToValueAtTime(700, t + 12);
      const envelope = this.context.createGain();
      envelope.gain.setValueAtTime(.001, t); envelope.gain.exponentialRampToValueAtTime(.8, t + 1.5);
      envelope.gain.setValueAtTime(.8, t + 10); envelope.gain.exponentialRampToValueAtTime(.001, t + 14);
      source.connect(filter); filter.connect(envelope); envelope.connect(this.effectsBus); source.start(t);
      source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
      note(48, 0, 13, .2, 'triangle', 115); note(72, .1, 12, .13, 'sine', 165);
      [261.63, 329.63, 392, 523.25].forEach((pitch, i) => note(pitch, 8 + i * .45, 4, .065, 'sine'));
    }
  }
  toggle(kind) {
    const key = kind === 'music' ? 'musicEnabled' : 'effectsEnabled';
    this[key] = !this[key];
    this.start();
    if (this.context) {
      const gain = (kind === 'music' ? this.musicBus : this.effectsBus).gain;
      gain.cancelScheduledValues(this.context.currentTime);
      gain.setTargetAtTime(this[key] ? (kind === 'music' ? .32 : .4) : 0, this.context.currentTime, .06);
    }
    const button = document.getElementById(`toggle-${kind}`);
    button.setAttribute('aria-pressed', this[key]);
    button.setAttribute('aria-label', `${kind === 'music' ? 'Background music' : 'Sound effects'} ${this[key] ? 'on' : 'off'}`);
  }
}
export const audio = new ColonyAudio();
