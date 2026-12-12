// Browser equivalent of the native synthesizer. Audio starts only after a user gesture.
export class GameAudio {
  constructor() { this.context = null; this.muted = true; this.nextNote = 0; this.note = 0; }
  async unlock() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') await this.context.resume();
    } catch { /* Devices without audio can still play. */ }
  }
  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.setValueAtTime(muted ? 0 : .7, this.context.currentTime);
    if (!muted) void this.unlock();
  }
  output() {
    if (!this.master) {
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : .7;
      this.master.connect(this.context.destination);
    }
    return this.master;
  }
  tone(start, end, duration, volume = .15, noise = false, when = 0) {
    const c = this.context;
    if (!c || c.state !== 'running' || this.muted) return;
    const t = Math.max(c.currentTime, when), gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    gain.connect(this.output());
    let source;
    if (noise) {
      const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      source = c.createBufferSource(); source.buffer = buffer;
      const filter = c.createBiquadFilter(); filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, t); filter.frequency.exponentialRampToValueAtTime(80, t + duration);
      source.connect(filter); filter.connect(gain);
    } else {
      source = c.createOscillator(); source.type = 'triangle';
      source.frequency.setValueAtTime(start, t);
      source.frequency.exponentialRampToValueAtTime(end, t + duration);
      source.connect(gain);
    }
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(t); source.stop(t + duration + .02);
  }
  events(events) {
    const effects = [[400, 160, .1], [90, 35, .34, .3, true], [600, 1300, .24],
      [440, 80, .5], [300, 850, .16], [440, 1760, .85], [440, 1760, .85]];
    for (const event of events) if (effects[event]) this.tone(...effects[event]);
  }
  tick(active) {
    if (!active || this.muted || !this.context || this.context.state !== 'running') { this.nextNote = 0; return; }
    const now = this.context.currentTime;
    if (this.nextNote < now) this.nextNote = now;
    const notes = [220, 277.18, 329.63, 440, 329.63, 277.18, 246.94, 329.63];
    while (this.nextNote < now + .07) {
      const f = notes[this.note++ % notes.length];
      this.tone(f, f, .21, .032, false, this.nextNote); this.nextNote += .25;
    }
  }
}
