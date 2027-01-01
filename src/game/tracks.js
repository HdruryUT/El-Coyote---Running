// The two soundtracks, synthesized with the Web Audio API (no audio files). Each track is built
// on a given AudioContext and output node, so the same code runs live or in an offline render.
//
// Both are traditional cowboy songs (public domain), arranged like an old gunfighter-ballad
// record: close men's harmonies up front, upright bass, brushes and a soft nylon guitar behind.
//
//   day   — "Red River Valley": an easy two-beat; harmonica, then the harmonies, then both.
//   night — "Streets of Laredo": a slow waltz; the harmonies, a coyote far off, then a whistle.
//
// Plucked strings are Karplus–Strong: a burst of noise circulating in a short, slightly damped
// delay line, rendered into a buffer (a few takes per note) and cached. Each instrument also
// rings through a model of its body, and the timing and touch are loosened.
//
// createTrack(name, ctx, out) → { ready, stepDur, loopSteps, level, play(step, time) }
// play() is called once per 16th note, slightly ahead of time, by the scheduler in audio.js.

export const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Reverb impulse: a few early reflections off nearby walls, then a diffuse tail that gets darker
// as it dies away (air and soft surfaces soak up the highs first), decorrelated left and right.
function makeIR(ctx, seconds, { darken = 1 } = {}) {
  const sr = ctx.sampleRate, len = Math.floor(sr * seconds);
  const ir = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let k = 0; k < 9; k++) {
      const at = Math.floor(sr * (0.006 + Math.random() * 0.045));
      d[at] += (Math.random() < 0.5 ? -1 : 1) * (0.7 - k * 0.06);
    }
    let lp = 0;
    const start = Math.floor(sr * 0.012);
    for (let i = start; i < len; i++) {
      const u = i / len;
      const a = Math.min(0.96, 0.15 + u * darken * 1.1); // one-pole lowpass closing over time
      lp = a * lp + (1 - a) * (Math.random() * 2 - 1);
      const fadeIn = Math.min(1, (i - start) / (sr * 0.02));
      d[i] += lp * Math.exp((-6.9 * i) / len) * fadeIn * 1.6;
    }
  }
  return ir;
}

// Noise, reverbs and the pluck cache, made once per context.
const shared = new WeakMap();
function resources(ctx) {
  let r = shared.get(ctx);
  if (r) return r;
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  r = { noise, ir: makeIR(ctx, 3.2), room: makeIR(ctx, 1.1, { darken: 0.8 }), plucks: new Map() };
  shared.set(ctx, r);
  return r;
}

// An instrument's wooden body as an impulse response: the direct sound plus a
// set of resonant modes ringing briefly — [frequency Hz, decay s, level]. Plucked or bowed
// strings run through it, which is most of what makes them sound like a real instrument.
function bodyIR(ctx, modes, { direct = 1, seconds = 0.25 } = {}) {
  const sr = ctx.sampleRate, len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    d[0] = direct;
    for (const [f, decay, level] of modes) {
      const ph = Math.random() * Math.PI * 2, fr = f * (1 + (ch ? 0.012 : -0.012));
      const w = (2 * Math.PI * fr) / sr;
      for (let i = 1; i < len; i++) d[i] += level * 0.02 * Math.sin(w * i + ph) * Math.exp(-i / (decay * sr));
    }
  }
  return buf;
}

// A signal path for one instrument: body → tone shaping → stereo place → the mix and a reverb
// send. Returns the node to play into.
function instrument(ctx, out, reverb, { modes, direct, hp = 60, lp = 9000, pan = 0, send = 0.2, gain = 1 }) {
  const input = ctx.createGain();
  input.gain.value = gain;
  const body = ctx.createConvolver();
  body.normalize = false; // keep the direct sound at its own level; the modes only colour it
  body.buffer = bodyIR(ctx, modes, { direct });
  const hpf = ctx.createBiquadFilter();
  hpf.type = "highpass";
  hpf.frequency.value = hp;
  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.value = lp;
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  input.connect(body).connect(hpf).connect(lpf).connect(panner);
  panner.connect(out);
  const s = ctx.createGain();
  s.gain.value = send;
  panner.connect(s).connect(reverb);
  return input;
}

// A little human looseness: timing (± seconds) and loudness (± fraction).
const loose = (t, amt = 0.006) => t + (Math.random() - 0.5) * 2 * amt;
const vary = (g, amt = 0.15) => g * (1 + (Math.random() - 0.5) * 2 * amt);

function env(gainNode, t, peak, attack, release) {
  gainNode.gain.setValueAtTime(0.0001, t);
  gainNode.gain.exponentialRampToValueAtTime(peak, t + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
}

function noiseHit(ctx, dest, t, { type, freq, q = 1, peak, release }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = resources(ctx).noise;
  s.loop = true;
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  env(g, t, peak, 0.002, release);
  s.connect(f).connect(g);
  for (const d of [].concat(dest)) g.connect(d);
  s.start(t, Math.random() * 0.5);
  s.stop(t + release + 0.05);
}

// ---- Karplus–Strong strings ------------------------------------------------

// bright: how sharp the pick's attack is · damp: how fast the highs die (0.5 = classic KS) ·
// decay: overall sustain · pick: where along the string it's plucked (near the bridge = nasal).
const STRINGS = {
  nylon: { bright: 0.22, damp: 0.5, decay: 0.993, dur: 1.6, pick: 0.3 },  // soft, thumb-picked
  bass: { bright: 0.3, damp: 0.5, decay: 0.9945, dur: 1.5, pick: 0.22 },  // upright bass
};
const VARIANTS = 3; // a few takes of each note, so repeats never sound copy-pasted

function pluckBuffer(ctx, midi, kind) {
  const cache = resources(ctx).plucks;
  const id = `${kind}:${midi}:${Math.floor(Math.random() * VARIANTS)}`;
  if (cache.has(id)) return cache.get(id);
  const { bright, damp, decay, dur, pick } = STRINGS[kind];
  const sr = ctx.sampleRate;
  const N = Math.max(2, Math.round(sr / midiHz(midi)));
  // Excitation: a burst of noise, smoothed for darker strings, then comb-filtered for where the
  // pick strikes (that position's harmonics cancel — the nasal snap near the bridge).
  const noise = new Float32Array(N);
  let prev = 0;
  for (let i = 0; i < N; i++) {
    prev = prev * (1 - bright) + (Math.random() * 2 - 1) * bright;
    noise[i] = prev;
  }
  const P = Math.max(1, Math.round(pick * N));
  const ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = noise[i] - noise[(i - P + N) % N];
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < len; i++) {
    const k = i % N;
    const v = ring[k];
    d[i] = v;
    ring[k] = decay * ((1 - damp) * v + damp * ring[(k + 1) % N]);
    peak = Math.max(peak, Math.abs(v));
  }
  for (let i = 0; i < len; i++) d[i] /= peak || 1;
  // The loop filter adds `damp` samples of delay; retune so the note lands in pitch.
  const entry = { buf, rate: (midiHz(midi) * (N + damp)) / sr };
  cache.set(id, entry);
  return entry;
}

function pluck(ctx, dest, t, midi, kind, { gain = 0.3, dur = null, cents = 0 } = {}) {
  const { buf, rate } = pluckBuffer(ctx, midi, kind);
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf;
  s.playbackRate.value = rate * Math.pow(2, cents / 1200);
  g.gain.setValueAtTime(gain, t);
  const end = dur != null ? Math.min(dur, buf.duration) : buf.duration;
  if (dur != null) {
    g.gain.setValueAtTime(gain, t + end);
    g.gain.linearRampToValueAtTime(0.0001, t + end + 0.06); // fretting hand lets go
  }
  s.connect(g);
  for (const d of [].concat(dest)) g.connect(d);
  s.start(t);
  s.stop(t + end + 0.08);
}

// ---- Voices ----------------------------------------------------------------

// Whistle: a near-sine tone with a breathy edge, gliding from the previous note, with vibrato
// that grows on held notes.
function whistler(ctx, dest, { gain = 0.12 } = {}) {
  let lastHz = null;
  return (t, midi, len) => {
    const f0 = midiHz(midi);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    const from = lastHz && Math.abs(Math.log2(lastHz / f0)) < 1 ? lastHz : f0 * 0.97;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.06);
    lastHz = f0;
    // vibrato
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 5.6;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f0 * 0.012, t + Math.min(len, 0.6));
    lfo.connect(depth).connect(o.frequency);
    o.connect(g);
    // breath
    const b = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), bg = ctx.createGain();
    b.buffer = resources(ctx).noise;
    b.loop = true;
    bf.type = "bandpass";
    bf.frequency.value = f0 * 1.5;
    bf.Q.value = 3;
    bg.gain.value = 0.25;
    b.connect(bf).connect(bg).connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.05);
    g.gain.setValueAtTime(gain, t + Math.max(0.06, len - 0.06));
    g.gain.linearRampToValueAtTime(0.0001, t + len + 0.05);
    for (const d of [].concat(dest)) g.connect(d);
    const end = t + len + 0.1;
    for (const x of [o, lfo, b]) { x.start(t); x.stop(end); }
  };
}

// A coyote: one long rising-then-falling howl, or a run of short yips.
function coyote(ctx, dest, t, { gain = 0.1, yips = 0 } = {}) {
  const calls = yips ? Array.from({ length: yips }, (_, i) => ({ at: i * 0.17, dur: 0.13, lo: 620 + i * 30, hi: 980 + i * 40 })) : [{ at: 0, dur: 2.8, lo: 360, hi: 860 }];
  for (const c of calls) {
    const s = t + c.at;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = "sine";
    o2.type = "triangle";
    for (const x of [o, o2]) {
      x.frequency.setValueAtTime(c.lo, s);
      if (yips) {
        x.frequency.exponentialRampToValueAtTime(c.hi, s + c.dur * 0.5);
        x.frequency.exponentialRampToValueAtTime(c.lo * 1.1, s + c.dur);
      } else {
        x.frequency.exponentialRampToValueAtTime(c.hi, s + 0.7);
        x.frequency.setValueAtTime(c.hi, s + 1.6);
        x.frequency.exponentialRampToValueAtTime(c.hi * 0.92, s + 1.9);
        x.frequency.exponentialRampToValueAtTime(c.lo * 1.2, s + c.dur);
      }
    }
    o2.detune.value = 1200;
    const o2g = ctx.createGain();
    o2g.gain.value = 0.18;
    // a wavering vibrato on the held part
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 6.5;
    depth.gain.value = yips ? 0 : 14;
    lfo.connect(depth);
    depth.connect(o.frequency);
    depth.connect(o2.frequency);
    f.type = "lowpass";
    f.frequency.value = 2600;
    o.connect(f);
    o2.connect(o2g).connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.linearRampToValueAtTime(gain, s + (yips ? 0.02 : 0.35));
    g.gain.setValueAtTime(gain, s + c.dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, s + c.dur);
    for (const d of [].concat(dest)) g.connect(d);
    for (const x of [o, o2, lfo]) { x.start(s); x.stop(s + c.dur + 0.05); }
  }
}

// A man humming "ooh": a buzzy source through the vocal tract's resonances, scooping gently into
// each note, with vibrato that blooms late and a little air on top.
function hum(ctx, dest, t, midi, len, gain) {
  const f0 = midiHz(midi) * (1 + (Math.random() - 0.5) * 0.003);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f0 * 0.975, t);
  o.frequency.exponentialRampToValueAtTime(f0, t + 0.09);
  const vib = ctx.createOscillator(), vd = ctx.createGain();
  vib.frequency.value = 4.8 + Math.random() * 0.7;
  vd.gain.setValueAtTime(0, t);
  vd.gain.linearRampToValueAtTime(f0 * 0.007, t + Math.max(0.5, Math.min(len, 0.9)));
  vib.connect(vd).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.09);
  g.gain.setValueAtTime(gain, t + Math.max(0.1, len - 0.08));
  g.gain.linearRampToValueAtTime(0.0001, t + len + 0.1);
  for (const [f, q, lvl] of [[330, 2.5, 1], [760, 6, 0.45], [2400, 7, 0.06]]) {
    const bp = ctx.createBiquadFilter(), lg = ctx.createGain();
    bp.type = "bandpass";
    bp.frequency.value = f * (1 + (Math.random() - 0.5) * 0.05);
    bp.Q.value = q;
    lg.gain.value = lvl * 2.2;
    o.connect(bp).connect(lg).connect(g);
  }
  const air = ctx.createBufferSource(), af = ctx.createBiquadFilter(), ag = ctx.createGain();
  air.buffer = resources(ctx).noise;
  air.loop = true;
  af.type = "bandpass";
  af.frequency.value = 1500;
  af.Q.value = 0.6;
  ag.gain.value = 0.05;
  air.connect(af).connect(ag).connect(g);
  g.connect(dest);
  const end = t + len + 0.15;
  for (const x of [o, vib]) { x.start(t); x.stop(end); }
  air.start(t, Math.random() * 0.5);
  air.stop(end);
}

// Harmonica: a reed (a buzz that's hollow in the low end) bent up into the note, with cupped
// hands opening and closing over it — so its tone wavers along with its loudness.
function harmonica(ctx, dest, t, midi, len, gain) {
  const f0 = midiHz(midi), g = ctx.createGain(), tone = ctx.createBiquadFilter(), wah = ctx.createGain();
  tone.type = "lowpass";
  tone.Q.value = 1.2;
  tone.frequency.setValueAtTime(1100, t);
  tone.frequency.linearRampToValueAtTime(2300, t + 0.12);
  const hands = ctx.createOscillator(), toTone = ctx.createGain(), toLevel = ctx.createGain();
  hands.frequency.value = 5.2;
  toTone.gain.setValueAtTime(0, t);
  toTone.gain.linearRampToValueAtTime(450, t + Math.max(0.35, Math.min(len, 0.7)));
  toLevel.gain.setValueAtTime(0, t);
  toLevel.gain.linearRampToValueAtTime(0.18, t + Math.max(0.35, Math.min(len, 0.7)));
  hands.connect(toTone).connect(tone.frequency);
  hands.connect(toLevel).connect(wah.gain);
  // One pitch for both waves: even slightly apart, they would cancel the note itself as they beat.
  const reeds = [["sawtooth", 0.5], ["square", 0.28]].map(([type, level]) => {
    const o = ctx.createOscillator(), l = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0 * 0.965, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.08);
    l.gain.value = level;
    o.connect(l).connect(tone);
    return o;
  });
  tone.connect(wah).connect(g);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.045);
  g.gain.setValueAtTime(gain, t + Math.max(0.05, len - 0.05));
  g.gain.linearRampToValueAtTime(0.0001, t + len + 0.06);
  g.connect(dest);
  for (const x of [...reeds, hands]) { x.start(t); x.stop(t + len + 0.1); }
}

// ---- The band --------------------------------------------------------------

export function createTrack(name, ctx, out) {
  return name === "night" ? streetsOfLaredo(ctx, out) : redRiverValley(ctx, out);
}

// Chords: the bass's two notes, the guitar's voicing, and the pitch classes singers harmonize on.
const CHORDS = {
  G: { root: 43, fifth: 38, notes: [55, 59, 62, 67], tones: [7, 11, 2] },
  C: { root: 36, fifth: 43, notes: [55, 60, 64, 67], tones: [0, 4, 7] },
  D: { root: 38, fifth: 45, notes: [54, 57, 62, 66], tones: [2, 6, 9] },
  A: { root: 45, fifth: 40, notes: [52, 57, 61, 64], tones: [9, 1, 4] },
  D7: { root: 38, fifth: 45, notes: [54, 57, 60, 66], tones: [2, 6, 9, 0] },
};

// The nearest chord note at least a minor third above: how the tenor finds his part.
const tenorFor = (midi, chord) => {
  let n = midi + 3;
  while (!chord.tones.includes(n % 12)) n++;
  return n;
};

// A tune as [beats from the verse's first downbeat, MIDI note, beats held] → scheduled by step.
function layOut(sections, beatsPerBar, tune, totalSteps) {
  const at = new Map();
  let bar = 0;
  for (const { part, bars } of sections) {
    if (part) {
      for (const [beat, midi, beats] of tune) {
        const step = (bar * beatsPerBar + beat) * 4;
        const k = (step + totalSteps) % totalSteps;
        at.set(k, { part, midi, beats, bar: Math.max(0, Math.floor(beat / beatsPerBar)) });
      }
    }
    bar += bars;
  }
  return at;
}

function band(ctx, out, { reverb, wet }) {
  const room = ctx.createConvolver();
  room.buffer = resources(ctx)[reverb];
  const w = ctx.createGain();
  w.gain.value = wet;
  room.connect(w).connect(out);

  const bass = instrument(ctx, out, room, {
    modes: [[64, 0.04, 0.8], [118, 0.03, 0.6], [205, 0.025, 0.4], [340, 0.02, 0.25]], hp: 35, lp: 800, send: 0.08, gain: 0.62,
  });
  const guitar = instrument(ctx, out, room, {
    modes: [[102, 0.035, 1], [205, 0.03, 0.6], [290, 0.025, 0.4], [420, 0.02, 0.3]], hp: 110, lp: 2600, pan: -0.35, send: 0.25, gain: 0.5,
  });
  // A channel with a place in the stereo picture and its own share of the room.
  const channel = (pan, send) => {
    const g = ctx.createStereoPanner(), s = ctx.createGain();
    g.pan.value = pan;
    s.gain.value = send;
    g.connect(out);
    g.connect(s).connect(room);
    return g;
  };
  const lead = channel(0, 0.5), tenor = channel(0.3, 0.55), low = channel(-0.3, 0.5);
  const harp = channel(0.12, 0.6), drums = channel(0.2, 0.3);

  return {
    room,
    bass: (t, midi, len, gain = 0.6) => pluck(ctx, bass, loose(t, 0.004), midi, "bass", { gain: vary(gain, 0.08), dur: len }),
    // A brushed chord: thumb across the strings, quick and quiet.
    chord(t, notes, len, gain) {
      notes.forEach((n, i) => pluck(ctx, guitar, loose(t, 0.003) + i * 0.011, n, "nylon", { gain: vary(gain, 0.12), dur: len }));
    },
    pick: (t, midi, len, gain) => pluck(ctx, guitar, loose(t, 0.005), midi, "nylon", { gain: vary(gain, 0.1), dur: len }),
    // Brushes on a snare: a soft pat, or a longer stir.
    brush: (t, gain, long = false) => noiseHit(ctx, drums, loose(t, 0.003), { type: "bandpass", freq: long ? 2600 : 3400, q: 0.6, peak: gain, release: long ? 0.22 : 0.07 }),
    // Three men singing: the tune, a tenor above it, and a bass holding the chord's root.
    trio(t, midi, len, chord, gain) {
      hum(ctx, lead, t, midi, len, gain);
      hum(ctx, tenor, t + 0.012, tenorFor(midi, chord), len, gain * 0.6);
    },
    bassVoice: (t, chord, len, gain) => hum(ctx, low, t, chord.root < 43 ? chord.root + 12 : chord.root, len, gain),
    harmonica(t, midi, len, chord, gain) {
      harmonica(ctx, harp, t, midi, len, gain);
      if (len > 0.8) { // long notes get a second reed underneath
        let n = midi - 3;
        while (!chord.tones.includes(n % 12)) n--;
        harmonica(ctx, harp, t + 0.03, n, len - 0.03, gain * 0.35);
      }
    },
    whistle: whistler(ctx, [harp], { gain: 0.085 }),
  };
}

// ---- Day: "Red River Valley" -----------------------------------------------

function redRiverValley(ctx, out) {
  const BPM = 132, BEATS = 4, STEP = 60 / BPM / 4, BEAT = STEP * 4;
  const SECTIONS = [{ bars: 4 }, { part: "harmonica", bars: 16 }, { part: "trio", bars: 16 }, { part: "both", bars: 16 }];
  const VERSE = ["G", "G", "G", "G", "G", "G", "D7", "D7", "G", "G", "C", "C", "D7", "D7", "G", "G"].map((c) => CHORDS[c]);
  // In G, sung low; the harmonica plays it an octave up.
  const TUNE = [
    [-2, 50, 1], [-1, 55, 1], [0, 59, 2], [2, 59, 1], [3, 57, 1], [4, 55, 2], [6, 57, 1], [7, 55, 1], [8, 52, 2], [10, 55, 3.5],
    [14, 50, 1], [15, 55, 1], [16, 59, 2], [18, 55, 1], [19, 59, 1], [20, 62, 2], [22, 60, 1], [23, 59, 1], [24, 57, 5.5],
    [30, 62, 1], [31, 60, 1], [32, 59, 2], [34, 59, 1], [35, 57, 1], [36, 55, 2], [38, 57, 1], [39, 59, 1], [40, 62, 2], [42, 60, 3.5],
    [46, 52, 1], [47, 52, 1], [48, 50, 2], [50, 54, 1], [51, 55, 1], [52, 57, 2], [54, 59, 1], [55, 57, 1], [56, 55, 5.5],
  ];
  const bars = SECTIONS.reduce((n, s) => n + s.bars, 0), loopSteps = bars * BEATS * 4;
  const tune = layOut(SECTIONS, BEATS, TUNE, loopSteps);
  const b = band(ctx, out, { reverb: "room", wet: 0.5 });

  return {
    ready: Promise.resolve(),
    stepDur: STEP,
    loopSteps,
    level: 1,
    play(i, t) {
      const bar = Math.floor(i / 16), s = i % 16;
      const at = bar < 4 ? 12 + bar : (bar - 4) % 16; // the intro borrows the verse's last line
      const ch = VERSE[at], next = VERSE[(at + 1) % 16];

      // Boom-chick: bass on one and three, guitar and brushes on two and four.
      if (s === 0) b.bass(t, ch.root, BEAT * 1.7);
      if (s === 8) b.bass(t, next !== ch && next.root > ch.root ? next.root - 1 : ch.fifth, BEAT * 1.5, 0.5);
      if (s === 4 || s === 12) {
        b.chord(t, ch.notes, BEAT * 0.55, 0.13);
        b.brush(t, 0.05);
      }
      if (s === 0 || s === 8) b.brush(t, 0.014, true);
      if (s === 6 || s === 14) b.brush(t + STEP * 0.66, 0.018); // the lope between the beats

      const n = tune.get(i);
      if (n) {
        const len = n.beats * BEAT * 0.96, c = VERSE[n.bar];
        if (n.part !== "trio") b.harmonica(loose(t, 0.008), n.midi + 12, len, c, n.part === "both" ? 0.06 : 0.1);
        if (n.part !== "harmonica") b.trio(loose(t, 0.008), n.midi, len, c, 0.15);
      }
      if (bar >= 20 && s === 0) b.bassVoice(t, ch, BEAT * 3.8, 0.07);
    },
  };
}

// ---- Night: "Streets of Laredo" --------------------------------------------

function streetsOfLaredo(ctx, out) {
  const BPM = 88, BEATS = 3, STEP = 60 / BPM / 4, BEAT = STEP * 4;
  const SECTIONS = [{ bars: 4 }, { part: "trio", bars: 16 }, { bars: 4 }, { part: "whistle", bars: 16 }];
  const VERSE = ["D", "A", "D", "A", "D", "D", "A", "A", "D", "A", "D", "A", "D", "G", "A", "D"].map((c) => CHORDS[c]);
  // In D, sung low; the whistle is two octaves up.
  const TUNE = [
    [-1, 57, 1], [0, 57, 1], [1, 55, 1], [2, 54, 1], [3, 55, 1], [4, 57, 1], [5, 55, 1], [6, 54, 1], [7, 52, 1], [8, 50, 1], [9, 49, 1], [10, 45, 1],
    [11, 45, 1], [12, 50, 1], [13, 50, 1], [14, 50, 1], [15, 54, 1], [16, 52, 1], [17, 50, 1], [18, 52, 4.5],
    [23, 57, 1], [24, 57, 1], [25, 55, 1], [26, 54, 1], [27, 55, 1], [28, 57, 1], [29, 55, 1], [30, 54, 1], [31, 52, 1], [32, 50, 1], [33, 49, 1], [34, 45, 1],
    [35, 45, 1], [36, 50, 1], [37, 50, 1], [38, 50, 1], [39, 55, 1], [40, 54, 1], [41, 50, 1], [42, 52, 1], [43, 50, 1], [44, 49, 1], [45, 50, 1.8],
  ];
  const bars = SECTIONS.reduce((n, s) => n + s.bars, 0), loopSteps = bars * BEATS * 4;
  const tune = layOut(SECTIONS, BEATS, TUNE, loopSteps);
  const b = band(ctx, out, { reverb: "ir", wet: 0.5 });
  const far = ctx.createGain(); // the coyote is mostly echo
  far.gain.value = 0.35;
  far.connect(out);

  return {
    ready: Promise.resolve(),
    stepDur: STEP,
    loopSteps,
    level: 1,
    play(i, t) {
      const bar = Math.floor(i / 12), s = i % 12;
      const resting = bar < 4 || (bar >= 20 && bar < 24);
      const at = resting ? 12 + (bar % 4) : (bar < 20 ? bar - 4 : bar - 24);
      const ch = VERSE[at];

      // Waltz: bass on one, then the guitar softly on two and three.
      if (s === 0) b.bass(t, at % 2 && ch === VERSE[at - 1] ? ch.fifth : ch.root, BEAT * 2.4, 0.55);
      if (s === 0) b.brush(t, 0.012, true);
      if (s === 4 || s === 8) {
        if (resting) b.pick(t, ch.notes[s === 4 ? 1 : 3], BEAT * 1.4, 0.24);
        else b.chord(t, ch.notes.slice(0, 3), BEAT * 0.8, 0.1);
        b.brush(t, 0.022);
      }

      const n = tune.get(i);
      if (n) {
        const len = n.beats * BEAT * 0.97, c = VERSE[n.bar];
        if (n.part === "trio") b.trio(loose(t, 0.01), n.midi, len, c, 0.15);
        else b.whistle(loose(t, 0.01), n.midi + 24, len);
      }
      // The singers hold the chord under the whistle; the bass voice is there throughout.
      if (!resting && s === 0) {
        b.bassVoice(t, ch, BEAT * 2.9, 0.07);
        if (bar >= 24) b.trio(t, ch.notes[0], BEAT * 2.9, ch, 0.045);
      }
      if (bar === 20 && s === 4) coyote(ctx, [far, b.room], t, { gain: 0.05 });
      if (bar === 22 && s === 4) coyote(ctx, [far, b.room], t, { gain: 0.03, yips: 4 });
    },
  };
}
