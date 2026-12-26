import {
  Ch1PercussionVoice,
  Ch2PercussionVoice,
  Ch3Instrument,
  midiNoteToFreq,
} from './types';

// Cache Karplus-Strong plucked buffers per (sampleRate, instrument, midiNote)
const pluckedBufferCache = new Map<string, AudioBuffer>();
// Cache white noise buffers per sampleRate
const noiseBufferCache = new Map<number, AudioBuffer>();
// Cache short studio room impulse response per sampleRate
const reverbIrCache = new Map<number, AudioBuffer>();
// Cache soft-clip distortion curve for gritty 90s Belgian New Beat / EBM synths
let cachedDriveCurve: Float32Array<ArrayBuffer> | null = null;

function getSoftDriveCurve(): Float32Array<ArrayBuffer> {
  if (cachedDriveCurve) return cachedDriveCurve;
  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * 3.1) / Math.tanh(3.1);
  }
  cachedDriveCurve = curve;
  return curve;
}

// Cache high-gain asymmetric tube overdrive curve for Warrior Within Nu-Metal electric guitars
let cachedMetalAmpCurve: Float32Array<ArrayBuffer> | null = null;

function getMetalAmpCurve(): Float32Array<ArrayBuffer> {
  if (cachedMetalAmpCurve) return cachedMetalAmpCurve;
  const samples = 512;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Asymmetric high-gain tube clipping (even + odd harmonics like a Mesa/Marshall stack)
    const driven = x >= 0 ? Math.tanh(x * 7.5) : Math.tanh(x * 5.8) * 0.94;
    curve[i] = driven;
  }
  cachedMetalAmpCurve = curve;
  return curve;
}

function getWhiteNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const cached = noiseBufferCache.get(sr);
  if (cached) return cached;

  const length = Math.floor(sr * 1.0);
  const buffer = ctx.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  // Deterministic PRNG for consistent offline WAV rendering
  let seed = 0x12345678;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  noiseBufferCache.set(sr, buffer);
  return buffer;
}

export function getRoomReverbIR(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const cached = reverbIrCache.get(sr);
  if (cached) return cached;

  const duration = 0.42; // Tight warm wooden Anatolian studio room
  const length = Math.floor(sr * duration);
  const buffer = ctx.createBuffer(2, length, sr);

  let seedL = 0x517cc1b7;
  let seedR = 0x9e3779b9;
  const chL = buffer.getChannelData(0);
  const chR = buffer.getChannelData(1);

  let lpL = 0;
  let lpR = 0;
  const lpAlpha = 0.35;

  for (let i = 0; i < length; i++) {
    const t = i / length;
    const env = Math.pow(1 - t, 2.8);
    seedL = (seedL * 1664525 + 1013904223) >>> 0;
    seedR = (seedR * 1664525 + 1013904223) >>> 0;
    const rawL = ((seedL / 0xffffffff) * 2 - 1) * env;
    const rawR = ((seedR / 0xffffffff) * 2 - 1) * env;
    lpL = lpL + lpAlpha * (rawL - lpL);
    lpR = lpR + lpAlpha * (rawR - lpR);
    chL[i] = lpL * 0.65;
    chR[i] = lpR * 0.65;
  }

  reverbIrCache.set(sr, buffer);
  return buffer;
}

/**
 * Synthesizes an authentic plucked string buffer via Karplus-Strong physical modeling.
 * - Bağlama: double-course steel strings (±2.4 cents chorus) + crisp tezene (plectrum) transient.
 * - Ud: warm single/mellow fretless wooden string with darker low-pass damping.
 */
function getPluckedStringBuffer(
  ctx: BaseAudioContext,
  instrument: 'baglama' | 'ud',
  midiNote: number
): AudioBuffer {
  const sr = ctx.sampleRate;
  const key = `${sr}_${instrument}_${midiNote}`;
  const cached = pluckedBufferCache.get(key);
  if (cached) return cached;

  const isBaglama = instrument === 'baglama';
  const durationSec = isBaglama ? 1.35 : 1.55;
  const length = Math.floor(sr * durationSec);
  const buffer = ctx.createBuffer(1, length, sr);
  const out = buffer.getChannelData(0);

  const baseFreq = midiNoteToFreq(midiNote);

  const renderSingleCourse = (
    freq: number,
    seedInit: number,
    brightness: number,
    decay: number,
    gain: number
  ) => {
    const delayLen = Math.max(8, Math.round(sr / freq));
    const ring = new Float32Array(delayLen);

    // Excite the string with shaped plectrum noise + gentle harmonic body pulse
    let seed = seedInit >>> 0;
    let prevNoise = 0;
    for (let i = 0; i < delayLen; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      // Shape pick brightness
      const shaped = brightness * white + (1 - brightness) * prevNoise;
      prevNoise = shaped;
      // Add subtle fundamental pulse to strengthen pitch stability
      const pulse = Math.sin((2 * Math.PI * i) / delayLen) * (isBaglama ? 0.25 : 0.42);
      ring[i] = (shaped * 0.78 + pulse) * gain;
    }

    // Karplus-Strong averaging filter loop
    let ptr = 0;
    let lpState = 0;
    const dampCoeff = isBaglama ? 0.56 : 0.32; // Higher = brighter metallic shimmer
    const bodyWeight = isBaglama ? 0.14 : 0.24;

    for (let i = 0; i < length; i++) {
      const curr = ring[ptr];
      const next = ring[(ptr + 1) % delayLen];

      // Weighted two-point lowpass + one-pole warmth filter
      const avg = dampCoeff * curr + (1 - dampCoeff) * next;
      lpState = lpState + (1 - bodyWeight) * (avg - lpState);
      ring[ptr] = lpState * decay;

      out[i] += curr;
      ptr = (ptr + 1) % delayLen;
    }
  };

  if (isBaglama) {
    // Double steel course detuned slightly for unmistakable Turkish Bağlama shimmer
    const detuneRatio = Math.pow(2, 2.4 / 1200);
    renderSingleCourse(baseFreq * detuneRatio, 0x3a4f9121 + midiNote * 131, 0.72, 0.9935, 0.52);
    renderSingleCourse(baseFreq / detuneRatio, 0x7c11e2b3 + midiNote * 257, 0.68, 0.9928, 0.48);

    // Subtle crisp tezene (plectrum) transient in first 5ms
    const clickLen = Math.min(length, Math.floor(sr * 0.005));
    let cSeed = 0x89abcdef + midiNote;
    for (let i = 0; i < clickLen; i++) {
      cSeed = (cSeed * 1664525 + 1013904223) >>> 0;
      const w = (cSeed / 0xffffffff) * 2 - 1;
      const env = 1 - i / clickLen;
      out[i] += w * env * 0.24;
    }
  } else {
    // Warm wooden fretless Ud
    const detuneRatio = Math.pow(2, 1.3 / 1200);
    renderSingleCourse(baseFreq, 0x2468ace1 + midiNote * 97, 0.36, 0.9915, 0.64);
    renderSingleCourse(baseFreq * detuneRatio, 0x13579bdf + midiNote * 193, 0.3, 0.9905, 0.36);
  }

  // Normalize peak to 0.92 with gentle fade-in (1.5ms) to prevent clicks
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const a = Math.abs(out[i]);
    if (a > peak) peak = a;
  }
  const norm = peak > 0.0001 ? 0.92 / peak : 1;
  const fadeInSamples = Math.floor(sr * 0.0015);
  for (let i = 0; i < length; i++) {
    const fadeIn = i < fadeInSamples ? i / fadeInSamples : 1;
    out[i] *= norm * fadeIn;
  }

  pluckedBufferCache.set(key, buffer);
  return buffer;
}

/**
 * CHANNEL 1: Darbuka Düm, Darbuka Tek, Parmak Zili (Strictly 3 voices)
 */
export function triggerCh1Voice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  voice: Ch1PercussionVoice,
  time: number,
  velocity: number
): void {
  const vel = Math.max(0.05, Math.min(1.0, velocity));

  if (voice === 'dum') {
    // Deep, punchy copper-shell Darbuka DÜM
    const osc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, time);
    osc.frequency.exponentialRampToValueAtTime(86, time + 0.042);
    osc.frequency.exponentialRampToValueAtTime(76, time + 0.28);

    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(0.95 * vel, time + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.34);

    osc.connect(bodyGain);
    bodyGain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.36);

    // Warm resonant shell overtone (~2.05x fundamental)
    const overtone = ctx.createOscillator();
    const ovGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(340, time);
    overtone.frequency.exponentialRampToValueAtTime(168, time + 0.055);
    ovGain.gain.setValueAtTime(0.0001, time);
    ovGain.gain.linearRampToValueAtTime(0.24 * vel, time + 0.003);
    ovGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    overtone.connect(ovGain);
    ovGain.connect(dest);
    overtone.start(time);
    overtone.stop(time + 0.16);

    // Crisp finger-on-skin attack transient
    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720, time);
    bp.Q.setValueAtTime(2.2, time);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32 * vel, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.028);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(time);
    noise.stop(time + 0.035);
    return;
  }

  if (voice === 'tek') {
    // Bright, crisp Darbuka rim TEK
    const partials = [
      { fStart: 620, fEnd: 465, gain: 0.42, decay: 0.075 },
      { fStart: 1080, fEnd: 825, gain: 0.28, decay: 0.06 },
      { fStart: 1620, fEnd: 1290, gain: 0.18, decay: 0.048 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(p.fStart, time);
      osc.frequency.exponentialRampToValueAtTime(p.fEnd, time + 0.022);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(p.gain * vel, time + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + p.decay);

      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + p.decay + 0.02);
    }

    // Sharp rim snap noise burst
    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3600, time);
    bp.Q.setValueAtTime(1.5, time);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.55 * vel, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.048);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(time);
    noise.stop(time + 0.06);
    return;
  }

  if (voice === 'zil') {
    // Bright brass Anatolian Parmak Zili (Finger Cymbals)
    const zilBus = ctx.createGain();
    zilBus.gain.setValueAtTime(0.0001, time);
    zilBus.gain.linearRampToValueAtTime(0.46 * vel, time + 0.002);
    zilBus.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    zilBus.connect(dest);

    const metallicFreqs = [3420, 4785, 6110, 7420, 8860, 10440];
    const metallicGains = [0.32, 0.28, 0.24, 0.18, 0.14, 0.1];

    metallicFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(metallicGains[i], time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.22 - i * 0.015);
      osc.connect(g);
      g.connect(zilBus);
      osc.start(time);
      osc.stop(time + 0.26);
    });

    const strike = ctx.createBufferSource();
    strike.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, time);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.32 * vel, time);
    sGain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

    strike.connect(hp);
    hp.connect(sGain);
    sGain.connect(dest);
    strike.start(time);
    strike.stop(time + 0.032);
    return;
  }

  if (voice === 'kick') {
    // Punchy French-house / Justice electro kick
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(162, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + 0.048);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.26);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(1.0 * vel, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.3);

    // Punchy beater click
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(320, time);
    click.frequency.exponentialRampToValueAtTime(95, time + 0.018);
    cg.gain.setValueAtTime(0.38 * vel, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.024);
    click.connect(cg);
    cg.connect(dest);
    click.start(time);
    click.stop(time + 0.03);
    return;
  }

  if (voice === 'snare') {
    // Snappy compressed electro-disco snare
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(225, time);
    body.frequency.exponentialRampToValueAtTime(132, time + 0.055);
    bg.gain.setValueAtTime(0.0001, time);
    bg.gain.linearRampToValueAtTime(0.58 * vel, time + 0.002);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    body.connect(bg);
    bg.connect(dest);
    body.start(time);
    body.stop(time + 0.15);

    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1550, time);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(9200, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.68 * vel, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.17);

    noise.connect(hp);
    hp.connect(lp);
    lp.connect(ng);
    ng.connect(dest);
    noise.start(time);
    noise.stop(time + 0.19);
    return;
  }

  if (voice === 'hihat') {
    // Crisp 909-style metallic disco hi-hat
    const hatBus = ctx.createGain();
    hatBus.gain.setValueAtTime(0.0001, time);
    hatBus.gain.linearRampToValueAtTime(0.42 * vel, time + 0.002);
    hatBus.gain.exponentialRampToValueAtTime(0.001, time + 0.095);
    hatBus.connect(dest);

    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7400, time);
    noise.connect(hp);
    hp.connect(hatBus);
    noise.start(time);
    noise.stop(time + 0.11);

    const hatPartials = [5280, 6810, 8450, 10220];
    hatPartials.forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.07, time);
      o.connect(og);
      og.connect(hatBus);
      o.start(time);
      o.stop(time + 0.1);
    });
    return;
  }

  if (voice === 'raveKick') {
    // Hard-hitting 90s 909 Goa/Acid Techno kick with aggressive punch
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, time);
    osc.frequency.exponentialRampToValueAtTime(54, time + 0.036);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.24);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(1.0 * vel, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.26);

    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.28);

    // Aggressive 909 transient knock
    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'sawtooth';
    punch.frequency.setValueAtTime(440, time);
    punch.frequency.exponentialRampToValueAtTime(110, time + 0.02);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, time);
    pg.gain.setValueAtTime(0.36 * vel, time);
    pg.gain.exponentialRampToValueAtTime(0.001, time + 0.026);
    punch.connect(lp);
    lp.connect(pg);
    pg.connect(dest);
    punch.start(time);
    punch.stop(time + 0.032);
    return;
  }

  if (voice === 'raveSnare') {
    // Tight, aggressive 90s industrial rave snare
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(265, time);
    body.frequency.exponentialRampToValueAtTime(142, time + 0.042);
    bg.gain.setValueAtTime(0.0001, time);
    bg.gain.linearRampToValueAtTime(0.62 * vel, time + 0.002);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    body.connect(bg);
    bg.connect(dest);
    body.start(time);
    body.stop(time + 0.14);

    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, time);
    bp.Q.setValueAtTime(0.8, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.76 * vel, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    noise.start(time);
    noise.stop(time + 0.18);
    return;
  }

  if (voice === 'openHat') {
    // Sizzling 909 techno open/semi-open hi-hat
    const hatBus = ctx.createGain();
    const decay = vel > 0.72 ? 0.145 : 0.068;
    hatBus.gain.setValueAtTime(0.0001, time);
    hatBus.gain.linearRampToValueAtTime(0.46 * vel, time + 0.002);
    hatBus.gain.exponentialRampToValueAtTime(0.001, time + decay);
    hatBus.connect(dest);

    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, time);
    noise.connect(hp);
    hp.connect(hatBus);
    noise.start(time);
    noise.stop(time + decay + 0.02);

    const partials = [4920, 6540, 8110, 9870, 11420];
    partials.forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.075, time);
      o.connect(og);
      og.connect(hatBus);
      o.start(time);
      o.stop(time + decay + 0.01);
    });
    return;
  }

  if (voice === 'ebmKick') {
    // Hard-hitting 132 BPM 90s Belgian EBM / Euro-Techno Arena Kick
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(192, time);
    body.frequency.exponentialRampToValueAtTime(56, time + 0.042);
    body.frequency.exponentialRampToValueAtTime(42, time + 0.24);

    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(1.0 * vel, time + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.55 * vel, time + 0.09);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.26);

    body.connect(bodyGain);
    bodyGain.connect(dest);
    body.start(time);
    body.stop(time + 0.28);

    // Punchy low-mid chest harmonic
    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(240, time);
    punch.frequency.exponentialRampToValueAtTime(84, time + 0.032);
    punchGain.gain.setValueAtTime(0.38 * vel, time);
    punchGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    punch.connect(punchGain);
    punchGain.connect(dest);
    punch.start(time);
    punch.stop(time + 0.055);

    // Crisp 90s beater click
    const click = ctx.createBufferSource();
    click.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, time);
    bp.Q.setValueAtTime(1.8, time);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.42 * vel, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.014);
    click.connect(bp);
    bp.connect(cg);
    cg.connect(dest);
    click.start(time);
    click.stop(time + 0.02);
    return;
  }

  if (voice === 'ebmSnare') {
    // Classic 90s Gated Rave / Arcade Fighter Snare-Clap
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(235, time);
    body.frequency.exponentialRampToValueAtTime(126, time + 0.055);

    bg.gain.setValueAtTime(0.0001, time);
    bg.gain.linearRampToValueAtTime(0.66 * vel, time + 0.003);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    body.connect(bg);
    bg.connect(dest);
    body.start(time);
    body.stop(time + 0.145);

    // Big gated noise tail (holds strong then cuts tightly like a 90s hardware gate)
    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2150, time);
    bp.Q.setValueAtTime(0.65, time);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, time);
    ng.gain.linearRampToValueAtTime(0.76 * vel, time + 0.003);
    ng.gain.setValueAtTime(0.56 * vel, time + 0.095);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.165);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    noise.start(time);
    noise.stop(time + 0.185);
    return;
  }

  if (voice === 'ebmHat') {
    // Razor-sharp 90s Euro-Techno offbeat open/closed hi-hat
    const ebmHatBus = ctx.createGain();
    const isOpen = vel >= 0.82;
    const decay = isOpen ? 0.165 : 0.058;
    ebmHatBus.gain.setValueAtTime(0.0001, time);
    ebmHatBus.gain.linearRampToValueAtTime((isOpen ? 0.48 : 0.36) * vel, time + 0.002);
    ebmHatBus.gain.exponentialRampToValueAtTime(0.001, time + decay);
    ebmHatBus.connect(dest);

    const hatNoise = ctx.createBufferSource();
    hatNoise.buffer = getWhiteNoiseBuffer(ctx);
    const hatHp = ctx.createBiquadFilter();
    hatHp.type = 'highpass';
    hatHp.frequency.setValueAtTime(7600, time);
    hatNoise.connect(hatHp);
    hatHp.connect(ebmHatBus);
    hatNoise.start(time);
    hatNoise.stop(time + decay + 0.02);

    const ebmPartials = [5310, 7180, 8840, 10620];
    ebmPartials.forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.065, time);
      o.connect(og);
      og.connect(ebmHatBus);
      o.start(time);
      o.stop(time + decay + 0.01);
    });
    return;
  }

  if (voice === 'metalKick') {
    // Tight, clicky 2004 Nu-Metal double-bass kick drum (Warrior Within combat punch)
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(168, time);
    sub.frequency.exponentialRampToValueAtTime(56, time + 0.036);
    sub.frequency.exponentialRampToValueAtTime(44, time + 0.18);

    sg.gain.setValueAtTime(0.0001, time);
    sg.gain.linearRampToValueAtTime(0.98 * vel, time + 0.0025);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(time);
    sub.stop(time + 0.21);

    // Sharp plastic-beater metal double-kick click (4.2 kHz cut through distorted guitars)
    const click = ctx.createBufferSource();
    click.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4150, time);
    bp.Q.setValueAtTime(2.0, time);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.58 * vel, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.013);
    click.connect(bp);
    bp.connect(cg);
    cg.connect(dest);
    click.start(time);
    click.stop(time + 0.02);
    return;
  }

  if (voice === 'metalSnare') {
    // High-tension cracking nu-metal acoustic snare drum (ringy steel shell + crisp wires)
    const shell = ctx.createOscillator();
    const sg = ctx.createGain();
    shell.type = 'triangle';
    shell.frequency.setValueAtTime(255, time);
    shell.frequency.exponentialRampToValueAtTime(158, time + 0.048);

    sg.gain.setValueAtTime(0.0001, time);
    sg.gain.linearRampToValueAtTime(0.74 * vel, time + 0.002);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    shell.connect(sg);
    sg.connect(dest);
    shell.start(time);
    shell.stop(time + 0.165);

    // Metallic rimshot crack overtone
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(418, time);
    rg.gain.setValueAtTime(0.24 * vel, time);
    rg.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    ring.connect(rg);
    rg.connect(dest);
    ring.start(time);
    ring.stop(time + 0.125);

    // Punchy compressed snare wire burst
    const wires = ctx.createBufferSource();
    wires.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, time);
    const drive = ctx.createWaveShaper();
    drive.curve = getSoftDriveCurve();
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, time);
    wg.gain.linearRampToValueAtTime(0.68 * vel, time + 0.002);
    wg.gain.exponentialRampToValueAtTime(0.001, time + 0.185);
    wires.connect(hp);
    hp.connect(drive);
    drive.connect(wg);
    wg.connect(dest);
    wires.start(time);
    wires.stop(time + 0.21);
    return;
  }

  if (voice === 'metalCrash') {
    // Aggressive metal half-open hi-hat / trashy china-crash cymbal
    const isCrash = vel >= 0.9;
    const decay = isCrash ? 0.62 : 0.13;
    const cymBus = ctx.createGain();
    cymBus.gain.setValueAtTime(0.0001, time);
    cymBus.gain.linearRampToValueAtTime((isCrash ? 0.44 : 0.34) * vel, time + 0.003);
    cymBus.gain.exponentialRampToValueAtTime(0.001, time + decay);
    cymBus.connect(dest);

    const cymNoise = ctx.createBufferSource();
    cymNoise.buffer = getWhiteNoiseBuffer(ctx);
    const cymHp = ctx.createBiquadFilter();
    cymHp.type = 'highpass';
    cymHp.frequency.setValueAtTime(isCrash ? 4400 : 6500, time);
    cymNoise.connect(cymHp);
    cymHp.connect(cymBus);
    cymNoise.start(time);
    cymNoise.stop(time + decay + 0.03);

    const cymPartials = isCrash ? [2940, 4120, 5680, 7450, 9620] : [5120, 6890, 8740];
    cymPartials.forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(isCrash ? 0.055 : 0.05, time);
      o.connect(og);
      og.connect(cymBus);
      o.start(time);
      o.stop(time + decay + 0.02);
    });
    return;
  }

  if (voice === 'woodblock') {
    // Warm orchestral rosewood woodblock (clear easy downbeat cue for classical lessons)
    const freqs = [740, 1485];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 1.03, time);
      osc.frequency.exponentialRampToValueAtTime(f, time + 0.015);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime((idx === 0 ? 0.62 : 0.24) * vel, time + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + (idx === 0 ? 0.075 : 0.045));
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + 0.09);
    });

    const knock = ctx.createBufferSource();
    knock.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, time);
    bp.Q.setValueAtTime(4.5, time);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.32 * vel, time);
    kg.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
    knock.connect(bp);
    bp.connect(kg);
    kg.connect(dest);
    knock.start(time);
    knock.stop(time + 0.025);
    return;
  }

  if (voice === 'softShaker') {
    // Gentle classical chamber shaker for easy 3/4 waltz pulse (Beats 2 & 3)
    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(5400, time);
    bp.Q.setValueAtTime(2.0, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.28 * vel, time + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.095);
    noise.connect(bp);
    bp.connect(g);
    g.connect(dest);
    noise.start(time);
    noise.stop(time + 0.11);
    return;
  }

  if (voice === 'triangleBell') {
    // Sparkling orchestral triangle chime
    const triBus = ctx.createGain();
    triBus.gain.setValueAtTime(0.0001, time);
    triBus.gain.linearRampToValueAtTime(0.36 * vel, time + 0.003);
    triBus.gain.exponentialRampToValueAtTime(0.001, time + 0.62);
    triBus.connect(dest);

    const triPartials = [3520, 5286, 7415, 9624];
    triPartials.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.34 / (idx + 1), time);
      o.connect(og);
      og.connect(triBus);
      o.start(time);
      o.stop(time + 0.66);
    });
    return;
  }

  if (voice === 'rockKick') {
    // Warm vintage 70s/80s Anatolian rock acoustic bass drum
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(136, time);
    body.frequency.exponentialRampToValueAtTime(54, time + 0.048);
    body.frequency.exponentialRampToValueAtTime(45, time + 0.24);

    bg.gain.setValueAtTime(0.0001, time);
    bg.gain.linearRampToValueAtTime(0.92 * vel, time + 0.004);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.26);
    body.connect(bg);
    bg.connect(dest);
    body.start(time);
    body.stop(time + 0.28);

    // Warm felt beater thump
    const beater = ctx.createBufferSource();
    beater.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, time);
    bp.Q.setValueAtTime(1.4, time);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.32 * vel, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.024);
    beater.connect(bp);
    bp.connect(cg);
    cg.connect(dest);
    beater.start(time);
    beater.stop(time + 0.032);
    return;
  }

  if (voice === 'sideStick') {
    // Vintage cross-stick rim click (standard) / warm acoustic snare crack (accent vel >= 0.88)
    const isSnareAccent = vel >= 0.88;
    if (isSnareAccent) {
      const shell = ctx.createOscillator();
      const sg = ctx.createGain();
      shell.type = 'triangle';
      shell.frequency.setValueAtTime(215, time);
      shell.frequency.exponentialRampToValueAtTime(135, time + 0.055);
      sg.gain.setValueAtTime(0.0001, time);
      sg.gain.linearRampToValueAtTime(0.62 * vel, time + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
      shell.connect(sg);
      sg.connect(dest);
      shell.start(time);
      shell.stop(time + 0.18);

      const wires = ctx.createBufferSource();
      wires.buffer = getWhiteNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1450, time);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.0001, time);
      wg.gain.linearRampToValueAtTime(0.52 * vel, time + 0.003);
      wg.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      wires.connect(hp);
      hp.connect(wg);
      wg.connect(dest);
      wires.start(time);
      wires.stop(time + 0.2);
      return;
    }

    // Hollow maple cross-stick rim click (iconic Dönence verse groove)
    const stickFreqs = [920, 1840, 3120];
    stickFreqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f * 1.04, time);
      o.frequency.exponentialRampToValueAtTime(f, time + 0.012);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime((0.46 / (idx + 1)) * vel, time + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.001, time + (idx === 0 ? 0.052 : 0.03));
      o.connect(g);
      g.connect(dest);
      o.start(time);
      o.stop(time + 0.065);
    });

    const snap = ctx.createBufferSource();
    snap.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, time);
    bp.Q.setValueAtTime(3.2, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.38 * vel, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
    snap.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    snap.start(time);
    snap.stop(time + 0.025);
    return;
  }

  if (voice === 'rideCymbal') {
    // Shimmering vintage bronze ride / crisp pedal hi-hat
    const isAccentRide = vel >= 0.78;
    const rideDecay = isAccentRide ? 0.38 : 0.14;
    const rideBus = ctx.createGain();
    rideBus.gain.setValueAtTime(0.0001, time);
    rideBus.gain.linearRampToValueAtTime((isAccentRide ? 0.34 : 0.25) * vel, time + 0.0025);
    rideBus.gain.exponentialRampToValueAtTime(0.001, time + rideDecay);
    rideBus.connect(dest);

    const wash = ctx.createBufferSource();
    wash.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, time);
    wash.connect(hp);
    hp.connect(rideBus);
    wash.start(time);
    wash.stop(time + rideDecay + 0.03);

    const ridePartials = [3820, 5640, 7490, 9580];
    ridePartials.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(idx === 0 ? 0.12 : 0.04, time);
      o.connect(og);
      og.connect(rideBus);
      o.start(time);
      o.stop(time + rideDecay + 0.02);
    });
    return;
  }

  if (voice === 'darbukaSlap') {
    // Sharp Turkish Darbuka "KA / Slap" (left-hand muted rim snap)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, time);
    osc.frequency.exponentialRampToValueAtTime(280, time + 0.026);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.54 * vel, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.062);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.075);

    const slap = ctx.createBufferSource();
    slap.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2450, time);
    bp.Q.setValueAtTime(2.6, time);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.68 * vel, time);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.042);
    slap.connect(bp);
    bp.connect(sg);
    sg.connect(dest);
    slap.start(time);
    slap.stop(time + 0.055);
    return;
  }

  if (voice === 'electroClap') {
    // Tight punchy 808/909 French-electro handclap for Pad 4
    const offsets = [0, 0.009, 0.019];
    offsets.forEach((off, idx) => {
      const n = ctx.createBufferSource();
      n.buffer = getWhiteNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750, time + off);
      bp.Q.setValueAtTime(1.3, time + off);
      const g = ctx.createGain();
      const isLast = idx === offsets.length - 1;
      g.gain.setValueAtTime(0.0001, time + off);
      g.gain.linearRampToValueAtTime((isLast ? 0.62 : 0.45) * vel, time + off + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + off + (isLast ? 0.14 : 0.022));
      n.connect(bp);
      bp.connect(g);
      g.connect(dest);
      n.start(time + off);
      n.stop(time + off + (isLast ? 0.16 : 0.03));
    });
    return;
  }

  if (voice === 'closedHat909') {
    // Tight 909 closed hi-hat tick (pairs with openHat for 4-pad techno)
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.42 * vel, time + 0.0015);
    bus.gain.exponentialRampToValueAtTime(0.001, time + 0.048);
    bus.connect(dest);

    const n = ctx.createBufferSource();
    n.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(8400, time);
    n.connect(hp);
    hp.connect(bus);
    n.start(time);
    n.stop(time + 0.06);

    [6120, 7890, 9940].forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.06, time);
      o.connect(og);
      og.connect(bus);
      o.start(time);
      o.stop(time + 0.055);
    });
    return;
  }

  if (voice === 'ebmClap') {
    // Industrial EBM metallic clap-rim accent for Pad 4
    const offsets = [0, 0.011, 0.023];
    offsets.forEach((off, idx) => {
      const n = ctx.createBufferSource();
      n.buffer = getWhiteNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, time + off);
      bp.Q.setValueAtTime(1.0, time + off);
      const g = ctx.createGain();
      const isLast = idx === offsets.length - 1;
      g.gain.setValueAtTime(0.0001, time + off);
      g.gain.linearRampToValueAtTime((isLast ? 0.66 : 0.48) * vel, time + off + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + off + (isLast ? 0.16 : 0.024));
      n.connect(bp);
      bp.connect(g);
      g.connect(dest);
      n.start(time + off);
      n.stop(time + off + (isLast ? 0.18 : 0.032));
    });
    return;
  }

  if (voice === 'metalHat') {
    // Tight rock/metal driving closed-to-half-open hi-hat (separate from metalCrash)
    const decay = vel >= 0.85 ? 0.14 : 0.065;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.38 * vel, time + 0.002);
    bus.gain.exponentialRampToValueAtTime(0.001, time + decay);
    bus.connect(dest);

    const n = ctx.createBufferSource();
    n.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7100, time);
    n.connect(hp);
    hp.connect(bus);
    n.start(time);
    n.stop(time + decay + 0.02);

    [5240, 6980, 9120].forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.055, time);
      o.connect(og);
      og.connect(bus);
      o.start(time);
      o.stop(time + decay + 0.015);
    });
    return;
  }

  if (voice === 'softRim') {
    // Gentle classical orchestral maple rim / clave accent for Pad 2/4
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, time);
    osc.frequency.exponentialRampToValueAtTime(1040, time + 0.014);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.46 * vel, time + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.065);

    const click = ctx.createBufferSource();
    click.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800, time);
    bp.Q.setValueAtTime(4.0, time);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.24 * vel, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.016);
    click.connect(bp);
    bp.connect(cg);
    cg.connect(dest);
    click.start(time);
    click.stop(time + 0.022);
    return;
  }

  // voice === 'rockSnare': Full warm vintage Anatolian rock acoustic snare drum
  const shell = ctx.createOscillator();
  const sg = ctx.createGain();
  shell.type = 'triangle';
  shell.frequency.setValueAtTime(218, time);
  shell.frequency.exponentialRampToValueAtTime(132, time + 0.052);
  sg.gain.setValueAtTime(0.0001, time);
  sg.gain.linearRampToValueAtTime(0.68 * vel, time + 0.0025);
  sg.gain.exponentialRampToValueAtTime(0.001, time + 0.165);
  shell.connect(sg);
  sg.connect(dest);
  shell.start(time);
  shell.stop(time + 0.185);

  const wires = ctx.createBufferSource();
  wires.buffer = getWhiteNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(1450, time);
  const wg = ctx.createGain();
  wg.gain.setValueAtTime(0.0001, time);
  wg.gain.linearRampToValueAtTime(0.62 * vel, time + 0.0025);
  wg.gain.exponentialRampToValueAtTime(0.001, time + 0.185);
  wires.connect(hp);
  hp.connect(wg);
  wg.connect(dest);
  wires.start(time);
  wires.stop(time + 0.21);
}

/**
 * CHANNEL 2: Supporting Anatolian Percussion (Davul, Bendir, Tahta Kaşık)
 */
export function triggerCh2Voice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  voice: Ch2PercussionVoice,
  time: number,
  velocity: number
): void {
  const vel = Math.max(0.05, Math.min(1.0, velocity));

  if (voice === 'davul') {
    // Deep Anatolian Folk Bass Drum (Davul)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(106, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.075);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.38);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.85 * vel, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.42);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.44);

    // Mallet leather thump
    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, time);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.4 * vel, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(dest);
    noise.start(time);
    noise.stop(time + 0.065);
    return;
  }

  if (voice === 'bendir') {
    // Warm resonant Bendir frame drum with gentle internal snare shimmer
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(138, time);
    osc.frequency.exponentialRampToValueAtTime(102, time + 0.045);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.55 * vel, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.26);

    // Subtle bendir snare wire buzz
    const buzz = ctx.createBufferSource();
    buzz.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, time);
    bp.Q.setValueAtTime(2.6, time);
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.0001, time);
    bGain.gain.linearRampToValueAtTime(0.16 * vel, time + 0.008);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    buzz.connect(bp);
    bp.connect(bGain);
    bGain.connect(dest);
    buzz.start(time);
    buzz.stop(time + 0.16);
    return;
  }

  if (voice === 'kasik') {
    // Crisp Anatolian Tahta Kaşık (Wooden Spoons)
    const spoonFreqs = [1320, 2680];
    spoonFreqs.forEach((freq, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = getWhiteNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, time);
      bp.Q.setValueAtTime(idx === 0 ? 11 : 13, time);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime((idx === 0 ? 0.65 : 0.42) * vel, time + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.028);

      noise.connect(bp);
      bp.connect(g);
      g.connect(dest);
      noise.start(time);
      noise.stop(time + 0.036);
    });
    return;
  }

  if (voice === 'clap') {
    // Wide multi-burst French-house disco clap
    const bursts = [0, 0.011, 0.022];
    bursts.forEach((offset, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = getWhiteNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, time + offset);
      bp.Q.setValueAtTime(1.1, time + offset);

      const g = ctx.createGain();
      const isTail = idx === bursts.length - 1;
      g.gain.setValueAtTime(0.0001, time + offset);
      g.gain.linearRampToValueAtTime((isTail ? 0.56 : 0.44) * vel, time + offset + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + offset + (isTail ? 0.15 : 0.024));

      noise.connect(bp);
      bp.connect(g);
      g.connect(dest);
      noise.start(time + offset);
      noise.stop(time + offset + (isTail ? 0.17 : 0.03));
    });
    return;
  }

  if (voice === 'tom') {
    // Punchy analog electro tom
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(215, time);
    osc.frequency.exponentialRampToValueAtTime(92, time + 0.14);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.72 * vel, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.24);
    return;
  }

  if (voice === 'shaker') {
    // Driving 16th-note electro shaker
    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6200, time);
    bp.Q.setValueAtTime(2.2, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.28 * vel, time + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.068);
    noise.connect(bp);
    bp.connect(g);
    g.connect(dest);
    noise.start(time);
    noise.stop(time + 0.075);
    return;
  }

  if (voice === 'metalPerc') {
    // Dark 90s Mortal Kombat industrial metallic clang / crash
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.45 * vel, time + 0.003);
    bus.gain.exponentialRampToValueAtTime(0.001, time + 0.42);
    bus.connect(dest);

    const metalFreqs = [880, 1345, 2090, 3175, 4490];
    metalFreqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx % 2 === 0 ? 'square' : 'triangle';
      o.frequency.setValueAtTime(f, time);
      g.gain.setValueAtTime(0.24 / (idx + 1), time);
      o.connect(g);
      g.connect(bus);
      o.start(time);
      o.stop(time + 0.44);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, time);
    bp.Q.setValueAtTime(1.4, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32 * vel, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    noise.start(time);
    noise.stop(time + 0.3);
    return;
  }

  if (voice === 'raveRim') {
    // Snappy 909 techno rimshot / electronic woodblock
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1680, time);
    bp.Q.setValueAtTime(4.0, time);
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, time);
    osc.frequency.exponentialRampToValueAtTime(410, time + 0.018);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.55 * vel, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    osc.connect(bp);
    bp.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.055);
    return;
  }

  if (voice === 'ride909') {
    // Classic 909 techno ride cymbal shimmer
    const rideBus = ctx.createGain();
    rideBus.gain.setValueAtTime(0.0001, time);
    rideBus.gain.linearRampToValueAtTime(0.3 * vel, time + 0.002);
    rideBus.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    rideBus.connect(dest);

    const rideNoise = ctx.createBufferSource();
    rideNoise.buffer = getWhiteNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5800, time);
    rideNoise.connect(hp);
    hp.connect(rideBus);
    rideNoise.start(time);
    rideNoise.stop(time + 0.26);

    const ridePartials = [3840, 5420, 7120, 8950];
    ridePartials.forEach((f) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.09, time);
      o.connect(og);
      og.connect(rideBus);
      o.start(time);
      o.stop(time + 0.25);
    });
    return;
  }

  if (voice === 'orchHit') {
    // Iconic 90s Sampler Orchestra Hit stab in A Minor (brass + string stack + timpani thump)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, time);
    filter.frequency.setValueAtTime(6400, time);
    filter.frequency.exponentialRampToValueAtTime(980, time + 0.34);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.54 * vel, time + 0.005);
    bus.gain.exponentialRampToValueAtTime(0.24 * vel, time + 0.14);
    bus.gain.exponentialRampToValueAtTime(0.001, time + 0.42);

    filter.connect(bus);
    bus.connect(dest);

    // Rich A-Minor brass/string chord voices (A2, E3, A3, C4, E4, A4, C5)
    const orchChord = [110.0, 164.81, 220.0, 261.63, 329.63, 440.0, 523.25];
    orchChord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      osc.detune.setValueAtTime((idx % 2 === 0 ? -9 : 9) + idx * 1.5, time);
      og.gain.setValueAtTime(idx < 2 ? 0.22 : 0.16, time);
      osc.connect(og);
      og.connect(filter);
      osc.start(time);
      osc.stop(time + 0.45);
    });

    // Timpani impact thump
    const timp = ctx.createOscillator();
    const tg = ctx.createGain();
    timp.type = 'sine';
    timp.frequency.setValueAtTime(125, time);
    timp.frequency.exponentialRampToValueAtTime(55, time + 0.12);
    tg.gain.setValueAtTime(0.52 * vel, time);
    tg.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    timp.connect(tg);
    tg.connect(dest);
    timp.start(time);
    timp.stop(time + 0.26);

    // Crisp orchestral cymbal attack transient
    const crash = ctx.createBufferSource();
    crash.buffer = getWhiteNoiseBuffer(ctx);
    const chp = ctx.createBiquadFilter();
    chp.type = 'highpass';
    chp.frequency.setValueAtTime(4200, time);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.32 * vel, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    crash.connect(chp);
    chp.connect(cg);
    cg.connect(dest);
    crash.start(time);
    crash.stop(time + 0.21);
    return;
  }

  if (voice === 'gongCrash') {
    // Dramatic Arcade Fighter Arena Gong / Crash Cymbal
    const gongBus = ctx.createGain();
    gongBus.gain.setValueAtTime(0.0001, time);
    gongBus.gain.linearRampToValueAtTime(0.46 * vel, time + 0.008);
    gongBus.gain.exponentialRampToValueAtTime(0.001, time + 0.88);
    gongBus.connect(dest);

    const gongPartials = [148, 224, 319, 467, 712, 1185, 2410];
    gongPartials.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = idx < 3 ? 'triangle' : 'square';
      o.frequency.setValueAtTime(f, time);
      o.frequency.exponentialRampToValueAtTime(f * 0.985, time + 0.8);
      og.gain.setValueAtTime(0.2 / (idx * 0.45 + 1), time);
      o.connect(og);
      og.connect(gongBus);
      o.start(time);
      o.stop(time + 0.92);
    });

    const splash = ctx.createBufferSource();
    splash.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4400, time);
    bp.Q.setValueAtTime(0.7, time);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.42 * vel, time);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.68);
    splash.connect(bp);
    bp.connect(sg);
    sg.connect(dest);
    splash.start(time);
    splash.stop(time + 0.72);
    return;
  }

  if (voice === 'arcadePerc') {
    // Classic 90s Belgian rave metallic cowbell/agogo percussion
    const percBus = ctx.createGain();
    percBus.gain.setValueAtTime(0.0001, time);
    percBus.gain.linearRampToValueAtTime(0.36 * vel, time + 0.002);
    percBus.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

    const percBp = ctx.createBiquadFilter();
    percBp.type = 'bandpass';
    percBp.frequency.setValueAtTime(1120, time);
    percBp.Q.setValueAtTime(2.4, time);
    percBp.connect(percBus);
    percBus.connect(dest);

    [562, 845].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(f, time);
      o.connect(percBp);
      o.start(time);
      o.stop(time + 0.11);
    });
    return;
  }

  if (voice === 'tribalTom') {
    // Juno Reactor signature tuned tribal-industrial drum / resonant conga-tom
    const pitchScale = 0.88 + vel * 0.34;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(285 * pitchScale, time);
    osc.frequency.exponentialRampToValueAtTime(112 * pitchScale, time + 0.085);

    const bp = ctx.createBiquadFilter();
    bp.type = 'peaking';
    bp.frequency.setValueAtTime(420 * pitchScale, time);
    bp.Q.setValueAtTime(2.2, time);
    bp.gain.setValueAtTime(4.5, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.68 * vel, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.17);

    osc.connect(bp);
    bp.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.19);

    // Crisp hand-slap skin transient
    const slap = ctx.createBufferSource();
    slap.buffer = getWhiteNoiseBuffer(ctx);
    const slapBp = ctx.createBiquadFilter();
    slapBp.type = 'bandpass';
    slapBp.frequency.setValueAtTime(1750, time);
    slapBp.Q.setValueAtTime(2.0, time);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.32 * vel, time);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.025);
    slap.connect(slapBp);
    slapBp.connect(sg);
    sg.connect(dest);
    slap.start(time);
    slap.stop(time + 0.032);
    return;
  }

  if (voice === 'breakClap') {
    // Heavily compressed 90s industrial breakbeat clap-crunch
    const bursts = [0, 0.009, 0.019];
    bursts.forEach((offset, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = getWhiteNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1880, time + offset);
      bp.Q.setValueAtTime(0.95, time + offset);

      const drive = ctx.createWaveShaper();
      drive.curve = getSoftDriveCurve();

      const g = ctx.createGain();
      const isTail = idx === bursts.length - 1;
      g.gain.setValueAtTime(0.0001, time + offset);
      g.gain.linearRampToValueAtTime((isTail ? 0.56 : 0.42) * vel, time + offset + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, time + offset + (isTail ? 0.135 : 0.02));

      noise.connect(bp);
      bp.connect(drive);
      drive.connect(g);
      g.connect(dest);
      noise.start(time + offset);
      noise.stop(time + offset + (isTail ? 0.155 : 0.026));
    });
    return;
  }

  if (voice === 'darbukaMetal') {
    // Fast Persian Tombak / Darbuka combat percussion cutting under metal riffs
    const isSlap = vel >= 0.85;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isSlap ? 430 : 210, time);
    osc.frequency.exponentialRampToValueAtTime(isSlap ? 245 : 108, time + 0.055);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.62 * vel, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + (isSlap ? 0.095 : 0.145));
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.16);

    const rim = ctx.createBufferSource();
    rim.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isSlap ? 3200 : 1450, time);
    bp.Q.setValueAtTime(2.6, time);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime((isSlap ? 0.48 : 0.25) * vel, time);
    rg.gain.exponentialRampToValueAtTime(0.001, time + 0.042);
    rim.connect(bp);
    bp.connect(rg);
    rg.connect(dest);
    rim.start(time);
    rim.stop(time + 0.055);
    return;
  }

  if (voice === 'anvilClang') {
    // Mechanical Clocktower iron gear / sword-clash industrial clang
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.42 * vel, time + 0.002);
    bus.gain.exponentialRampToValueAtTime(0.001, time + 0.65);
    bus.connect(dest);

    const ironFreqs = [615, 1142, 1890, 2915, 4380];
    ironFreqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = idx % 2 === 0 ? 'square' : 'sawtooth';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.22 / (idx * 0.6 + 1), time);
      o.connect(og);
      og.connect(bus);
      o.start(time);
      o.stop(time + 0.68);
    });
    return;
  }

  if (voice === 'floorTom') {
    // Thunderous low rock/metal floor tom fill
    const tom = ctx.createOscillator();
    const tg = ctx.createGain();
    tom.type = 'sine';
    tom.frequency.setValueAtTime(142, time);
    tom.frequency.exponentialRampToValueAtTime(76, time + 0.09);
    tom.frequency.exponentialRampToValueAtTime(64, time + 0.28);
    tg.gain.setValueAtTime(0.0001, time);
    tg.gain.linearRampToValueAtTime(0.8 * vel, time + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.001, time + 0.31);
    tom.connect(tg);
    tg.connect(dest);
    tom.start(time);
    tom.stop(time + 0.33);

    const stick = ctx.createBufferSource();
    stick.buffer = getWhiteNoiseBuffer(ctx);
    const sbp = ctx.createBiquadFilter();
    sbp.type = 'bandpass';
    sbp.frequency.setValueAtTime(1250, time);
    const stg = ctx.createGain();
    stg.gain.setValueAtTime(0.32 * vel, time);
    stg.gain.exponentialRampToValueAtTime(0.001, time + 0.032);
    stick.connect(sbp);
    sbp.connect(stg);
    stg.connect(dest);
    stick.start(time);
    stick.stop(time + 0.04);
    return;
  }

  if (voice === 'softTimpani') {
    // Velvety concert timpani tuned to A2 (110 Hz) for classical harmonic support
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(110, time + 0.06);

    const overtone = ctx.createOscillator();
    const og = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(165, time);
    og.gain.setValueAtTime(0.14 * vel, time);
    og.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.55 * vel, time + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.65);

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(dest);
    osc.start(time);
    overtone.start(time);
    osc.stop(time + 0.68);
    overtone.stop(time + 0.28);
    return;
  }

  if (voice === 'pizzTick') {
    // Delicate wooden rim / chamber pulse tick
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, time);
    osc.frequency.exponentialRampToValueAtTime(620, time + 0.022);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.28 * vel, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.036);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.045);
    return;
  }

  if (voice === 'chimeBell') {
    // Crystalline orchestral celesta / glockenspiel sparkle on A6
    const bellBus = ctx.createGain();
    bellBus.gain.setValueAtTime(0.0001, time);
    bellBus.gain.linearRampToValueAtTime(0.26 * vel, time + 0.003);
    bellBus.gain.exponentialRampToValueAtTime(0.001, time + 0.72);
    bellBus.connect(dest);

    [1760, 3524, 5280].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, time);
      og.gain.setValueAtTime(0.42 / (idx * 1.4 + 1), time);
      o.connect(og);
      og.connect(bellBus);
      o.start(time);
      o.stop(time + 0.76);
    });
    return;
  }

  if (voice === 'bongoPerc') {
    // Warm Anatolian-rock wooden bongo hand-drum accent
    const isHigh = vel >= 0.7;
    const baseFreq = isHigh ? 360 : 255;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.38, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.032);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.5 * vel, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.16);

    const slap = ctx.createBufferSource();
    slap.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, time);
    bp.Q.setValueAtTime(2.5, time);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.24 * vel, time);
    sg.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
    slap.connect(bp);
    bp.connect(sg);
    sg.connect(dest);
    slap.start(time);
    slap.stop(time + 0.025);
    return;
  }

  if (voice === 'surdoPerc') {
    // Deep muted surdo / low conga pulse from the original Dönence groove
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(126, time);
    osc.frequency.exponentialRampToValueAtTime(84, time + 0.07);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.58 * vel, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.3);
    return;
  }

  // voice === 'rockCrash': Warm vintage 70s rock crash cymbal wash
  const crashBus = ctx.createGain();
  crashBus.gain.setValueAtTime(0.0001, time);
  crashBus.gain.linearRampToValueAtTime(0.36 * vel, time + 0.006);
  crashBus.gain.exponentialRampToValueAtTime(0.001, time + 0.92);
  crashBus.connect(dest);

  const cNoise = ctx.createBufferSource();
  cNoise.buffer = getWhiteNoiseBuffer(ctx);
  const cHp = ctx.createBiquadFilter();
  cHp.type = 'highpass';
  cHp.frequency.setValueAtTime(3600, time);
  cNoise.connect(cHp);
  cHp.connect(crashBus);
  cNoise.start(time);
  cNoise.stop(time + 0.96);

  [2480, 3710, 5240, 7120].forEach((f) => {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(f, time);
    og.gain.setValueAtTime(0.04, time);
    o.connect(og);
    og.connect(crashBus);
    o.start(time);
    o.stop(time + 0.95);
  });
}

/**
 * CHANNEL 3: Melodic instruments (Anatolian Bağlama & Ud OR French-House Synth Lead & Octave Bass)
 */
export function triggerCh3Note(
  ctx: BaseAudioContext,
  dest: AudioNode,
  instrument: Ch3Instrument,
  midiNote: number,
  time: number,
  durationSec: number,
  velocity: number
): void {
  const vel = Math.max(0.05, Math.min(1.0, velocity));

  if (instrument === 'baglama' || instrument === 'ud') {
    const src = ctx.createBufferSource();
    src.buffer = getPluckedStringBuffer(ctx, instrument, midiNote);

    const isBaglama = instrument === 'baglama';

    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'peaking';
    bodyEq.frequency.setValueAtTime(isBaglama ? 1850 : 280, time);
    bodyEq.Q.setValueAtTime(1.4, time);
    bodyEq.gain.setValueAtTime(isBaglama ? 3.2 : 4.0, time);

    const hiCut = ctx.createBiquadFilter();
    hiCut.type = 'lowpass';
    hiCut.frequency.setValueAtTime(isBaglama ? 6800 : 2400, time);

    const env = ctx.createGain();
    const level = (isBaglama ? 0.62 : 0.56) * vel;
    const releaseTail = isBaglama ? 0.22 : 0.3;
    const releaseStart = time + Math.max(0.06, durationSec);

    env.gain.setValueAtTime(level, time);
    env.gain.setValueAtTime(level * 0.86, releaseStart);
    env.gain.exponentialRampToValueAtTime(0.0008, releaseStart + releaseTail);

    src.connect(bodyEq);
    bodyEq.connect(hiCut);
    hiCut.connect(env);
    env.connect(dest);

    src.start(time);
    src.stop(releaseStart + releaseTail + 0.03);
    return;
  }

  const freq = midiNoteToFreq(midiNote);
  const noteEnd = time + Math.max(0.08, durationSec);

  if (instrument === 'synthLead') {
    // Gritty Justice / French-house unison detuned dual-saw + bright square harmonic
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.2, time);
    filter.frequency.setValueAtTime(5200, time);
    filter.frequency.exponentialRampToValueAtTime(1650, time + Math.min(0.24, durationSec));

    const env = ctx.createGain();
    const peak = 0.24 * vel;
    const release = 0.16;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.008);
    env.gain.exponentialRampToValueAtTime(peak * 0.72, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-7, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(7, time);

    const osc3 = ctx.createOscillator();
    osc3.type = 'square';
    osc3.frequency.setValueAtTime(freq * 0.5, time); // Subtle octave body warmth
    const o3Gain = ctx.createGain();
    o3Gain.gain.setValueAtTime(0.28, time);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(o3Gain);
    o3Gain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    osc1.stop(noteEnd + release + 0.03);
    osc2.stop(noteEnd + release + 0.03);
    osc3.stop(noteEnd + release + 0.03);
    return;
  }

  if (instrument === 'synthBass') {
    // Thick, pumping French-house analog sawtooth + sub bass
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, time);
    filter.frequency.setValueAtTime(1950, time);
    filter.frequency.exponentialRampToValueAtTime(340, time + Math.min(0.18, durationSec));

    const env = ctx.createGain();
    const peak = 0.36 * vel;
    const release = 0.12;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.006);
    env.gain.setValueAtTime(peak * 0.8, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, time);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq * 0.5, time);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.55, time);

    saw.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    saw.start(time);
    sub.start(time);
    saw.stop(noteEnd + release + 0.03);
    sub.stop(noteEnd + release + 0.03);
    return;
  }

  if (instrument === 'raveLead') {
    // Aggressive 90s Mortal Kombat / Goa rave supersaw stab lead
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(4.8, time);
    filter.frequency.setValueAtTime(6600, time);
    filter.frequency.exponentialRampToValueAtTime(1850, time + Math.min(0.18, durationSec));

    const env = ctx.createGain();
    const peak = 0.22 * vel;
    const release = 0.14;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.004);
    env.gain.exponentialRampToValueAtTime(peak * 0.68, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    const detunes = [-12, 0, 12];
    detunes.forEach((cents) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(cents, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(noteEnd + release + 0.03);
    });

    // Metallic fifth-harmonic rave edge
    const edge = ctx.createOscillator();
    edge.type = 'square';
    edge.frequency.setValueAtTime(freq * 2, time);
    const eGain = ctx.createGain();
    eGain.gain.setValueAtTime(0.16, time);
    edge.connect(eGain);
    eGain.connect(filter);
    edge.start(time);
    edge.stop(noteEnd + release + 0.03);

    filter.connect(env);
    env.connect(dest);
    return;
  }

  if (instrument === 'acidBass') {
    // Authentic resonant Roland TB-303 Acid Techno Bass!
    const isAccent = vel >= 0.9;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(isAccent ? 10.5 : 7.0, time);
    filter.frequency.setValueAtTime(isAccent ? 3800 : 1850, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + Math.min(0.14, durationSec + 0.02));

    const env = ctx.createGain();
    const peak = (isAccent ? 0.4 : 0.3) * vel;
    const release = 0.065;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.003);
    env.gain.exponentialRampToValueAtTime(peak * 0.62, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, time);

    const subSq = ctx.createOscillator();
    subSq.type = 'square';
    subSq.frequency.setValueAtTime(freq, time);
    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.32, time);

    saw.connect(filter);
    subSq.connect(sqGain);
    sqGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    saw.start(time);
    subSq.start(time);
    saw.stop(noteEnd + release + 0.02);
    subSq.stop(noteEnd + release + 0.02);
    return;
  }

  if (instrument === 'arenaLead') {
    // Iconic 90s Mortal Kombat / Euro-Techno Staccato Arcade Synth-Brass Lead!
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.6, time);
    filter.frequency.setValueAtTime(7600, time);
    filter.frequency.exponentialRampToValueAtTime(2100, time + Math.min(0.11, durationSec));

    const env = ctx.createGain();
    const peak = 0.25 * vel;
    const release = 0.085;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.003);
    env.gain.exponentialRampToValueAtTime(peak * 0.76, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    // Punchy detuned sawtooth brass unison
    [-8, 8].forEach((cents) => {
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, time);
      saw.detune.setValueAtTime(cents, time);
      saw.connect(filter);
      saw.start(time);
      saw.stop(noteEnd + release + 0.02);
    });

    // Crisp 90s arcade FM/square bite + subtle lower octave body
    const sq = ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.setValueAtTime(freq, time);
    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.34, time);
    sq.connect(sqGain);
    sqGain.connect(filter);
    sq.start(time);
    sq.stop(noteEnd + release + 0.02);

    const sub = ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(freq * 0.5, time);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.24, time);
    sub.connect(subGain);
    subGain.connect(filter);
    sub.start(time);
    sub.stop(noteEnd + release + 0.02);

    filter.connect(env);
    env.connect(dest);
    return;
  }

  if (instrument === 'ebmBass') {
    // Punchy 90s Belgian EBM / Euro-Techno Octave Saw+Sub Bass
    const ebmFilter = ctx.createBiquadFilter();
    ebmFilter.type = 'lowpass';
    ebmFilter.Q.setValueAtTime(4.2, time);
    ebmFilter.frequency.setValueAtTime(2850, time);
    ebmFilter.frequency.exponentialRampToValueAtTime(320, time + Math.min(0.11, durationSec));

    const ebmEnv = ctx.createGain();
    const ebmPeak = 0.36 * vel;
    const ebmRelease = 0.065;
    ebmEnv.gain.setValueAtTime(0.0001, time);
    ebmEnv.gain.linearRampToValueAtTime(ebmPeak, time + 0.003);
    ebmEnv.gain.exponentialRampToValueAtTime(ebmPeak * 0.68, noteEnd);
    ebmEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + ebmRelease);

    [-5, 5].forEach((cents) => {
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, time);
      saw.detune.setValueAtTime(cents, time);
      saw.connect(ebmFilter);
      saw.start(time);
      saw.stop(noteEnd + ebmRelease + 0.02);
    });

    const ebmSub = ctx.createOscillator();
    ebmSub.type = 'square';
    ebmSub.frequency.setValueAtTime(freq * 0.5, time);
    const ebmSubGain = ctx.createGain();
    ebmSubGain.gain.setValueAtTime(0.45, time);
    ebmSub.connect(ebmSubGain);
    ebmSubGain.connect(ebmFilter);
    ebmSub.start(time);
    ebmSub.stop(noteEnd + ebmRelease + 0.02);

    ebmFilter.connect(ebmEnv);
    ebmEnv.connect(dest);
    return;
  }

  if (instrument === 'newBeatLead') {
    // Classic 1994 Belgian New Beat / Techno Syndrome-style gritty ROMpler rave lead stab!
    // Unison saw + crisp bright square + punchy 5th harmonic bite through resonant LP + subtle drive
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(5.2, time);
    filter.frequency.setValueAtTime(8400, time);
    filter.frequency.exponentialRampToValueAtTime(1950, time + Math.min(0.11, durationSec));

    const drive = ctx.createWaveShaper();
    drive.curve = getSoftDriveCurve();
    drive.oversample = '2x';

    const env = ctx.createGain();
    const peak = 0.24 * vel;
    const release = 0.068;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.0025);
    env.gain.exponentialRampToValueAtTime(peak * 0.72, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    // Wide unison sawtooth attack
    [-11, 0, 11].forEach((cents) => {
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, time);
      saw.detune.setValueAtTime(cents, time);
      saw.connect(filter);
      saw.start(time);
      saw.stop(noteEnd + release + 0.02);
    });

    // Punchy metallic square edge for that unmistakable 90s arcade synth cut
    const sq = ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.setValueAtTime(freq, time);
    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.36, time);
    sq.connect(sqGain);
    sqGain.connect(filter);
    sq.start(time);
    sq.stop(noteEnd + release + 0.02);

    // Slight upper-octave sheen so fast 16th-note staccato riffs slice right through the mix
    const oct = ctx.createOscillator();
    oct.type = 'triangle';
    oct.frequency.setValueAtTime(freq * 2, time);
    const octGain = ctx.createGain();
    octGain.gain.setValueAtTime(0.18, time);
    oct.connect(octGain);
    octGain.connect(filter);
    oct.start(time);
    oct.stop(noteEnd + release + 0.02);

    filter.connect(drive);
    drive.connect(env);
    env.connect(dest);
    return;
  }

  if (instrument === 'phrygianBass') {
    // Distorted gritty 1994 Belgian New Beat 16th-note bass!
    const isAccent = vel >= 0.9;
    const pFilter = ctx.createBiquadFilter();
    pFilter.type = 'lowpass';
    pFilter.Q.setValueAtTime(isAccent ? 6.8 : 4.6, time);
    pFilter.frequency.setValueAtTime(isAccent ? 3400 : 2100, time);
    pFilter.frequency.exponentialRampToValueAtTime(260, time + Math.min(0.105, durationSec));

    const pDrive = ctx.createWaveShaper();
    pDrive.curve = getSoftDriveCurve();
    pDrive.oversample = '2x';

    const pEnv = ctx.createGain();
    const pPeak = (isAccent ? 0.42 : 0.34) * vel;
    const pRelease = 0.05;
    pEnv.gain.setValueAtTime(0.0001, time);
    pEnv.gain.linearRampToValueAtTime(pPeak, time + 0.002);
    pEnv.gain.exponentialRampToValueAtTime(pPeak * 0.65, noteEnd);
    pEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + pRelease);

    const pSaw1 = ctx.createOscillator();
    pSaw1.type = 'sawtooth';
    pSaw1.frequency.setValueAtTime(freq, time);
    pSaw1.detune.setValueAtTime(-6, time);

    const pSaw2 = ctx.createOscillator();
    pSaw2.type = 'sawtooth';
    pSaw2.frequency.setValueAtTime(freq, time);
    pSaw2.detune.setValueAtTime(6, time);

    const pSub = ctx.createOscillator();
    pSub.type = 'square';
    pSub.frequency.setValueAtTime(freq * 0.5, time);
    const pSubGain = ctx.createGain();
    pSubGain.gain.setValueAtTime(0.5, time);

    pSaw1.connect(pFilter);
    pSaw2.connect(pFilter);
    pSub.connect(pSubGain);
    pSubGain.connect(pFilter);
    pFilter.connect(pDrive);
    pDrive.connect(pEnv);
    pEnv.connect(dest);

    pSaw1.start(time);
    pSaw2.start(time);
    pSub.start(time);
    pSaw1.stop(noteEnd + pRelease + 0.02);
    pSaw2.stop(noteEnd + pRelease + 0.02);
    pSub.stop(noteEnd + pRelease + 0.02);
    return;
  }

  if (instrument === 'goaLead') {
    // Piercing, cold, predatory 1995 Juno Reactor Goa/Industrial staccato sci-fi synth lead!
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(6.6 + vel * 2.4, time);
    const startCutoff = 3200 + vel * 5600;
    filter.frequency.setValueAtTime(startCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(1150, time + Math.min(0.14, durationSec));

    const drive = ctx.createWaveShaper();
    drive.curve = getSoftDriveCurve();
    drive.oversample = '2x';

    const env = ctx.createGain();
    const peak = 0.22 * vel;
    const release = 0.072;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.0025);
    env.gain.exponentialRampToValueAtTime(peak * 0.65, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    // Cold detuned Goa unison sawtooths
    [-14, 14].forEach((cents) => {
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, time);
      saw.detune.setValueAtTime(cents, time);
      saw.connect(filter);
      saw.start(time);
      saw.stop(noteEnd + release + 0.02);
    });

    // Metallic acid-trance high square bite (octave + fifth edge)
    const sq = ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.setValueAtTime(freq * 2, time);
    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.24, time);
    sq.connect(sqGain);
    sqGain.connect(filter);
    sq.start(time);
    sq.stop(noteEnd + release + 0.02);

    filter.connect(drive);
    drive.connect(env);
    env.connect(dest);
    return;
  }

  if (instrument === 'goaAcidBass') {
    // Snarling Juno Reactor "Control"-style TB-303 Acid/Industrial Bass!
    const normVel = Math.max(0, Math.min(1, (vel - 0.5) / 0.5));
    const acidFilter = ctx.createBiquadFilter();
    acidFilter.type = 'lowpass';
    acidFilter.Q.setValueAtTime(7.5 + normVel * 7.2, time);
    const startHz = 920 + normVel * 4500;
    const endHz = 210 + normVel * 260;
    acidFilter.frequency.setValueAtTime(startHz, time);
    acidFilter.frequency.exponentialRampToValueAtTime(
      endHz,
      time + Math.min(0.115, durationSec + 0.015)
    );

    const acidDrive = ctx.createWaveShaper();
    acidDrive.curve = getSoftDriveCurve();
    acidDrive.oversample = '2x';

    const acidEnv = ctx.createGain();
    const acidPeak = (0.31 + normVel * 0.14) * Math.max(0.65, vel);
    const acidRelease = 0.048;
    acidEnv.gain.setValueAtTime(0.0001, time);
    acidEnv.gain.linearRampToValueAtTime(acidPeak, time + 0.002);
    acidEnv.gain.exponentialRampToValueAtTime(acidPeak * 0.6, noteEnd);
    acidEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + acidRelease);

    const acidSaw = ctx.createOscillator();
    acidSaw.type = 'sawtooth';
    acidSaw.frequency.setValueAtTime(freq, time);

    const acidSq = ctx.createOscillator();
    acidSq.type = 'square';
    acidSq.frequency.setValueAtTime(freq, time);
    const acidSqGain = ctx.createGain();
    acidSqGain.gain.setValueAtTime(0.42, time);

    acidSaw.connect(acidFilter);
    acidSq.connect(acidSqGain);
    acidSqGain.connect(acidFilter);
    acidFilter.connect(acidDrive);
    acidDrive.connect(acidEnv);
    acidEnv.connect(dest);

    acidSaw.start(time);
    acidSq.start(time);
    acidSaw.stop(noteEnd + acidRelease + 0.02);
    acidSq.stop(noteEnd + acidRelease + 0.02);
    return;
  }

  if (instrument === 'persianGuitar') {
    // High-gain distorted Middle-Eastern Metal Lead Guitar (Warrior Within / Stuart Chatwood)
    // Pre-gain input mix -> asymmetric tube overdrive -> miked 4x12 guitar cabinet EQ!
    const preGain = ctx.createGain();
    preGain.gain.setValueAtTime(1.15, time);

    const amp = ctx.createWaveShaper();
    amp.curve = getMetalAmpCurve();
    amp.oversample = '4x';

    // Authentic 4x12 guitar cabinet speaker response (tight bottom, snarling 1.6kHz mid-bite, 4.3kHz rolloff)
    const cabHp = ctx.createBiquadFilter();
    cabHp.type = 'highpass';
    cabHp.frequency.setValueAtTime(140, time);

    const cabMid = ctx.createBiquadFilter();
    cabMid.type = 'peaking';
    cabMid.frequency.setValueAtTime(1580, time);
    cabMid.Q.setValueAtTime(1.5, time);
    cabMid.gain.setValueAtTime(4.8, time);

    const cabLp = ctx.createBiquadFilter();
    cabLp.type = 'lowpass';
    cabLp.frequency.setValueAtTime(4350, time);
    cabLp.Q.setValueAtTime(1.2, time);

    const env = ctx.createGain();
    const peak = 0.23 * vel;
    const release = 0.13;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.004);
    env.gain.exponentialRampToValueAtTime(peak * 0.78, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    // Double-tracked metal guitar string oscillators (slight ±6c pitch spread)
    [-6, 6].forEach((cents) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(cents, time);
      osc.connect(preGain);
      osc.start(time);
      osc.stop(noteEnd + release + 0.03);
    });

    // Guitar pick attack scrape transient (makes each riff note feel genuinely picked!)
    const pick = ctx.createBufferSource();
    pick.buffer = getWhiteNoiseBuffer(ctx);
    const pickBp = ctx.createBiquadFilter();
    pickBp.type = 'bandpass';
    pickBp.frequency.setValueAtTime(2800, time);
    pickBp.Q.setValueAtTime(1.6, time);
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(0.45 * vel, time);
    pickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.016);
    pick.connect(pickBp);
    pickBp.connect(pickGain);
    pickGain.connect(preGain);
    pick.start(time);
    pick.stop(time + 0.022);

    preGain.connect(amp);
    amp.connect(cabHp);
    cabHp.connect(cabMid);
    cabMid.connect(cabLp);
    cabLp.connect(env);
    env.connect(dest);
    return;
  }

  if (instrument === 'chugBass') {
    // Drop-F# Palm-Muted Nu-Metal Power-Chord Rhythm Guitar + Rock Bass!
    const isOpenPower = vel >= 0.88;
    const pre = ctx.createGain();
    pre.gain.setValueAtTime(isOpenPower ? 1.35 : 0.95, time);

    const amp = ctx.createWaveShaper();
    amp.curve = getMetalAmpCurve();
    amp.oversample = '4x';

    // Palm-muted chug filter closes tightly; open power chord roars wide through 4x12 cab!
    const chugFilter = ctx.createBiquadFilter();
    chugFilter.type = 'lowpass';
    chugFilter.Q.setValueAtTime(isOpenPower ? 1.6 : 2.8, time);
    chugFilter.frequency.setValueAtTime(isOpenPower ? 3600 : 1280, time);
    chugFilter.frequency.exponentialRampToValueAtTime(
      isOpenPower ? 2100 : 280,
      time + Math.min(isOpenPower ? 0.25 : 0.068, durationSec)
    );

    const cabBody = ctx.createBiquadFilter();
    cabBody.type = 'peaking';
    cabBody.frequency.setValueAtTime(185, time);
    cabBody.Q.setValueAtTime(1.4, time);
    cabBody.gain.setValueAtTime(3.8, time);

    const cEnv = ctx.createGain();
    const cPeak = (isOpenPower ? 0.34 : 0.28) * vel;
    const cRelease = isOpenPower ? 0.14 : 0.045;
    cEnv.gain.setValueAtTime(0.0001, time);
    cEnv.gain.linearRampToValueAtTime(cPeak, time + 0.003);
    cEnv.gain.exponentialRampToValueAtTime(cPeak * (isOpenPower ? 0.8 : 0.45), noteEnd);
    cEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + cRelease);

    const rootOsc = ctx.createOscillator();
    rootOsc.type = 'sawtooth';
    rootOsc.frequency.setValueAtTime(freq, time);
    rootOsc.connect(pre);
    rootOsc.start(time);
    rootOsc.stop(noteEnd + cRelease + 0.03);

    const fifthOsc = ctx.createOscillator();
    fifthOsc.type = 'sawtooth';
    fifthOsc.frequency.setValueAtTime(freq * 1.4983, time);
    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(isOpenPower ? 0.62 : 0.42, time);
    fifthOsc.connect(fifthGain);
    fifthGain.connect(pre);
    fifthOsc.start(time);
    fifthOsc.stop(noteEnd + cRelease + 0.03);

    const bassSub = ctx.createOscillator();
    bassSub.type = 'triangle';
    bassSub.frequency.setValueAtTime(freq, time);
    const bassSubGain = ctx.createGain();
    bassSubGain.gain.setValueAtTime(0.38 * vel, time);
    bassSub.connect(bassSubGain);
    bassSubGain.connect(cEnv);
    bassSub.start(time);
    bassSub.stop(noteEnd + cRelease + 0.03);

    pre.connect(amp);
    amp.connect(chugFilter);
    chugFilter.connect(cabBody);
    cabBody.connect(cEnv);
    cEnv.connect(dest);
    return;
  }

  if (instrument === 'grandPiano' || instrument === 'pianoBass') {
    // Warm singing Concert Grand Piano
    const isLeftHand = instrument === 'pianoBass';
    const boardFilter = ctx.createBiquadFilter();
    boardFilter.type = 'lowpass';
    boardFilter.Q.setValueAtTime(0.85, time);
    const brightStart = isLeftHand ? 1200 + vel * 1850 : 1850 + vel * 3400;
    const warmEnd = isLeftHand ? 520 : 860;
    boardFilter.frequency.setValueAtTime(brightStart, time);
    boardFilter.frequency.exponentialRampToValueAtTime(
      warmEnd,
      time + Math.max(0.35, durationSec * 0.9)
    );

    const pianoEnv = ctx.createGain();
    const peak = (isLeftHand ? 0.34 : 0.32) * vel;
    const release = isLeftHand ? 0.56 : 0.4;
    pianoEnv.gain.setValueAtTime(0.0001, time);
    pianoEnv.gain.linearRampToValueAtTime(peak, time + 0.005);
    pianoEnv.gain.exponentialRampToValueAtTime(peak * 0.52, noteEnd);
    pianoEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + release);

    const partials: { ratio: number; amp: number; detune: number; type: OscillatorType }[] = [
      { ratio: 1.0, amp: 0.54, detune: -1.5, type: 'triangle' },
      { ratio: 1.0, amp: 0.42, detune: 1.5, type: 'sine' },
      { ratio: 2.0008, amp: isLeftHand ? 0.3 : 0.26, detune: 0, type: 'sine' },
      { ratio: 3.003, amp: isLeftHand ? 0.14 : 0.13, detune: 0, type: 'sine' },
      { ratio: 4.009, amp: 0.075, detune: 0, type: 'sine' },
      { ratio: 5.016, amp: 0.035, detune: 0, type: 'sine' },
    ];

    for (const p of partials) {
      if (freq * p.ratio > 14000) continue;
      const osc = ctx.createOscillator();
      const pg = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.ratio, time);
      if (p.detune !== 0) osc.detune.setValueAtTime(p.detune, time);
      pg.gain.setValueAtTime(p.amp, time);
      if (p.ratio >= 3) {
        pg.gain.exponentialRampToValueAtTime(
          p.amp * 0.18,
          time + Math.min(0.45, durationSec + 0.15)
        );
      }
      osc.connect(pg);
      pg.connect(boardFilter);
      osc.start(time);
      osc.stop(noteEnd + release + 0.04);
    }

    const hammer = ctx.createBufferSource();
    hammer.buffer = getWhiteNoiseBuffer(ctx);
    const hLp = ctx.createBiquadFilter();
    hLp.type = 'lowpass';
    hLp.frequency.setValueAtTime(isLeftHand ? 760 : 1250, time);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.18 * vel, time);
    hg.gain.exponentialRampToValueAtTime(0.001, time + 0.015);
    hammer.connect(hLp);
    hLp.connect(hg);
    hg.connect(boardFilter);
    hammer.start(time);
    hammer.stop(time + 0.022);

    boardFilter.connect(pianoEnv);
    pianoEnv.connect(dest);
    return;
  }

  if (instrument === 'acousticGuitar') {
    // Crisp, resonant Steel-String Acoustic Guitar (Dönence iconic arpeggio)
    const gFilter = ctx.createBiquadFilter();
    gFilter.type = 'lowpass';
    gFilter.Q.setValueAtTime(1.1, time);
    gFilter.frequency.setValueAtTime(3400 + vel * 2600, time);
    gFilter.frequency.exponentialRampToValueAtTime(1050, time + Math.max(0.28, durationSec * 0.85));

    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'peaking';
    bodyEq.frequency.setValueAtTime(240, time);
    bodyEq.Q.setValueAtTime(1.4, time);
    bodyEq.gain.setValueAtTime(3.2, time);

    const gEnv = ctx.createGain();
    const gPeak = 0.28 * vel;
    const gRel = 0.34;
    gEnv.gain.setValueAtTime(0.0001, time);
    gEnv.gain.linearRampToValueAtTime(gPeak, time + 0.003);
    gEnv.gain.exponentialRampToValueAtTime(gPeak * 0.42, noteEnd);
    gEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + gRel);

    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, time);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.42, time);
    o1.connect(g1);
    g1.connect(gFilter);
    o1.start(time);
    o1.stop(noteEnd + gRel + 0.03);

    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(freq, time);
    o2.detune.setValueAtTime(2.5, time);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.55, time);
    o2.connect(g2);
    g2.connect(gFilter);
    o2.start(time);
    o2.stop(noteEnd + gRel + 0.03);

    const o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.setValueAtTime(freq * 2, time);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.22, time);
    o3.connect(g3);
    g3.connect(gFilter);
    o3.start(time);
    o3.stop(noteEnd + gRel + 0.03);

    // Steel pick transient
    const pick = ctx.createBufferSource();
    pick.buffer = getWhiteNoiseBuffer(ctx);
    const pBp = ctx.createBiquadFilter();
    pBp.type = 'bandpass';
    pBp.frequency.setValueAtTime(3600, time);
    pBp.Q.setValueAtTime(2.4, time);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.24 * vel, time);
    pg.gain.exponentialRampToValueAtTime(0.001, time + 0.014);
    pick.connect(pBp);
    pBp.connect(pg);
    pg.connect(gFilter);
    pick.start(time);
    pick.stop(time + 0.02);

    gFilter.connect(bodyEq);
    bodyEq.connect(gEnv);
    gEnv.connect(dest);
    return;
  }

  if (instrument === 'anatolianOrgan') {
    // 70s/80s Turkish Psychedelic Rock Drawbar Organ (Hammond/Farfisa with warm rotary vibrato)
    const organBus = ctx.createGain();
    const drive = ctx.createWaveShaper();
    drive.curve = getSoftDriveCurve();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, time);
    lp.Q.setValueAtTime(1.1, time);

    const env = ctx.createGain();
    const oPeak = 0.25 * vel;
    const oRel = 0.18;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(oPeak, time + 0.012);
    env.gain.setValueAtTime(oPeak * 0.92, noteEnd);
    env.gain.exponentialRampToValueAtTime(0.0008, noteEnd + oRel);

    // Subtle Leslie-style rotary vibrato LFO (~5.6 Hz)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.6, time);
    lfoGain.gain.setValueAtTime(freq * 0.0065, time);
    lfo.connect(lfoGain);
    lfo.start(time);
    lfo.stop(noteEnd + oRel + 0.03);

    // Classic psychedelic drawbar harmonic ratios (8', 4', 2-2/3', 2')
    const drawbars = [
      { ratio: 1.0, amp: 0.56, type: 'sine' as OscillatorType },
      { ratio: 2.0, amp: 0.34, type: 'sine' as OscillatorType },
      { ratio: 3.0, amp: 0.16, type: 'triangle' as OscillatorType },
      { ratio: 4.0, amp: 0.11, type: 'sine' as OscillatorType },
    ];
    for (const d of drawbars) {
      if (freq * d.ratio > 12000) continue;
      const o = ctx.createOscillator();
      const dg = ctx.createGain();
      o.type = d.type;
      o.frequency.setValueAtTime(freq * d.ratio, time);
      lfoGain.connect(o.frequency);
      dg.gain.setValueAtTime(d.amp, time);
      o.connect(dg);
      dg.connect(organBus);
      o.start(time);
      o.stop(noteEnd + oRel + 0.03);
    }

    organBus.connect(drive);
    drive.connect(lp);
    lp.connect(env);
    env.connect(dest);
    return;
  }

  // instrument === 'acousticBass': Deep, warm Anatolian Rock / Acoustic Bass Guitar
  const bFilter = ctx.createBiquadFilter();
  bFilter.type = 'lowpass';
  bFilter.Q.setValueAtTime(0.9, time);
  bFilter.frequency.setValueAtTime(620 + vel * 580, time);
  bFilter.frequency.exponentialRampToValueAtTime(280, time + Math.max(0.28, durationSec * 0.8));

  const bEnv = ctx.createGain();
  const bPeak = 0.44 * vel;
  const bRel = 0.24;
  bEnv.gain.setValueAtTime(0.0001, time);
  bEnv.gain.linearRampToValueAtTime(bPeak, time + 0.008);
  bEnv.gain.exponentialRampToValueAtTime(bPeak * 0.65, noteEnd);
  bEnv.gain.exponentialRampToValueAtTime(0.0008, noteEnd + bRel);

  const bFund = ctx.createOscillator();
  bFund.type = 'triangle';
  bFund.frequency.setValueAtTime(freq, time);
  const bfG = ctx.createGain();
  bfG.gain.setValueAtTime(0.76, time);
  bFund.connect(bfG);
  bfG.connect(bFilter);
  bFund.start(time);
  bFund.stop(noteEnd + bRel + 0.03);

  const bSub = ctx.createOscillator();
  bSub.type = 'sine';
  bSub.frequency.setValueAtTime(freq, time);
  const bsG = ctx.createGain();
  bsG.gain.setValueAtTime(0.42, time);
  bSub.connect(bsG);
  bsG.connect(bFilter);
  bSub.start(time);
  bSub.stop(noteEnd + bRel + 0.03);

  const bHarm = ctx.createOscillator();
  bHarm.type = 'sawtooth';
  bHarm.frequency.setValueAtTime(freq * 2, time);
  const bhG = ctx.createGain();
  bhG.gain.setValueAtTime(0.16, time);
  bHarm.connect(bhG);
  bhG.connect(bFilter);
  bHarm.start(time);
  bHarm.stop(noteEnd + bRel + 0.03);

  bFilter.connect(bEnv);
  bEnv.connect(dest);
}
