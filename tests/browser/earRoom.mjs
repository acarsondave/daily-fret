// A room for the ear training drill: a microphone that hears a singer, a guitar and the app's own speaker.
//
// It replaces getUserMedia before the app loads. Everything the app plays also reaches the microphone, as from a phone lying on a table,
// so a drill that mistook its own sound for an answer would show it here.

/** Runs in the page. `echo` is how loud the app's own sound is at the microphone; `refuse` turns the microphone down. */
export function roomScript({ echo, refuse }) {
  const connect = AudioNode.prototype.connect;
  let mic = null;
  const speakers = new Map();
  window.__room = { heard: 0, played: [] };
  const open = () => {
    if (mic) return mic;
    const ctx = new AudioContext(), out = ctx.createMediaStreamDestination(), bus = ctx.createGain();
    bus.isRoom = true;
    connect.call(bus, out);
    const hiss = ctx.createBufferSource();
    hiss.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    hiss.buffer.getChannelData(0).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * 0.0008; });
    hiss.loop = true;
    connect.call(hiss, bus);
    hiss.start();
    mic = { ctx, out, bus };
    for (const stream of speakers.values()) wire(stream);
    return mic;
  };
  const wire = (stream) => {
    const gain = mic.ctx.createGain();
    gain.gain.value = echo;
    connect.call(connect.call(mic.ctx.createMediaStreamSource(stream), gain), mic.bus);
  };
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to === this.context.destination && !(mic && this.context === mic.ctx)) {
      if (!speakers.has(this.context)) {
        const tap = this.context.createMediaStreamDestination();
        tap.isTap = true;
        speakers.set(this.context, tap.stream);
        this.context.__tap = tap;
        if (mic) wire(tap.stream);
      }
      connect.call(this, this.context.__tap);
    }
    return connect.call(this, to, ...rest);
  };
  // Every guitar note the app itself starts.
  window.__plays = [];
  const begin = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...when) {
    if (!(mic && this.context === mic.ctx) && this.buffer?.duration > 1) window.__plays.push(this.context.currentTime);
    return begin.apply(this, when);
  };
  navigator.mediaDevices ??= {};
  Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
    configurable: true,
    value: async () => {
      if (window.__refuse ?? refuse) throw new DOMException('Permission denied', 'NotAllowedError');
      const m = open();
      await m.ctx.resume();
      return m.out.stream.clone();
    },
  });
  /** Sounds for the length of the samples. */
  window.__sound = (samples, rate) => new Promise((done) => {
    const m = open(), src = m.ctx.createBufferSource();
    src.buffer = m.ctx.createBuffer(1, samples.length, rate);
    src.buffer.getChannelData(0).set(samples);
    connect.call(src, m.bus);
    src.onended = done;
    src.start();
  });
  // The same singer every run.
  let seed = 7;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  window.__voice = (midi, sec) => {
    const rate = 44100, x = new Float32Array(Math.round(sec * rate)), every = Math.round(rate / 40); // It trembles by a few cents from one moment to the next, as a real voice does.
    let phase = 0, from = 0, to = 0;
    for (let i = 0; i < x.length; i++) {
      if (i % every === 0) { from = to; to = (random() * 2 - 1) * 28; }
      const cents = from + (to - from) * ((i % every) / every);
      phase += (2 * Math.PI * 440 * 2 ** ((midi - 69 + cents / 100) / 12)) / rate;
      const level = 0.12 * Math.min(1, i / rate / 0.1, (x.length - i) / rate / 0.05);
      for (let k = 1; k <= 5; k++) x[i] += (level / k) * Math.sin(k * phase);
    }
    return window.__sound(x, rate);
  };
  window.__string = (midi, sec) => {
    const rate = 44100, x = new Float32Array(Math.round(sec * rate)), hz = 440 * 2 ** ((midi - 69) / 12);
    for (let i = 0; i < x.length; i++) {
      const t = i / rate;
      for (let k = 1; k <= 6; k++) x[i] += (0.2 / k) * Math.sin(2 * Math.PI * hz * k * t) * Math.exp(-t * (0.8 + 0.5 * k)) * Math.min(1, t / 0.004, (x.length - i) / rate / 0.02);
    }
    return window.__sound(x, rate);
  };
}
