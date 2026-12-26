import { encodeAudioBufferToWav } from './fileExporter';
import {
  getRoomReverbIR,
  triggerCh1Voice,
  triggerCh2Voice,
  triggerCh3Note,
} from './synth';
import {
  Ch1PercussionVoice,
  CompositionData,
  getSecondsPerBeat,
  MelodicInstrument,
  MixerState,
  StemId,
} from './types';

interface StemAudioBus {
  input: GainNode;
  gain: GainNode;
  analyser: AnalyserNode;
  meterData: Float32Array<ArrayBuffer>;
}

const ALL_STEMS: StemId[] = ['ch1', 'ch2', 'ch3', 'ch4'];

/**
 * Manages live sample-accurate lookahead Web Audio playback across 4 independent buses:
 * - ch1: Öğretici Perküsyon (up to 4 selectable pads: Sol 1, Sol 2, Sağ 1, Sağ 2)
 * - ch2: Arka Fon Eşlik Perküsyonu (dynamic section-aware backing percussion)
 * - ch3: Sol El / Bas Kanalı
 * - ch4: Sağ El / Melodi Kanalı
 * Plus real-time 4-bus RMS metering, instant pad/key auditioning, and OfflineAudioContext WAV rendering.
 */
export class AnatolianStudioEngine {
  private ctx: AudioContext | null = null;
  private buses: Record<StemId, StemAudioBus> | null = null;

  private composition: CompositionData;
  private mixer: MixerState;
  private enabledCh1Voices: Set<Ch1PercussionVoice>;

  private isPlaying = false;
  private isLooping = true;
  private startCtxTime = 0;
  private pausedOffsetSec = 0;
  private lastScheduledSec = -0.001;
  private schedulerTimer: number | null = null;

  private onPlaybackStop?: () => void;

  constructor(
    composition: CompositionData,
    initialMixer: MixerState,
    onPlaybackStop?: () => void
  ) {
    this.composition = composition;
    this.mixer = initialMixer;
    this.enabledCh1Voices = new Set(composition.ch1VoiceMeta.map((m) => m.voice));
    this.onPlaybackStop = onPlaybackStop;
  }

  public loadComposition(
    nextComposition: CompositionData,
    enabledVoices?: Ch1PercussionVoice[]
  ): void {
    this.stop();
    this.composition = nextComposition;
    this.enabledCh1Voices = new Set(
      enabledVoices ?? nextComposition.ch1VoiceMeta.map((m) => m.voice)
    );
  }

  public setEnabledCh1Voices(voices: Ch1PercussionVoice[]): void {
    this.enabledCh1Voices = new Set(voices);
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      const master = this.ctx.createGain();
      master.gain.value = 0.9;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.006;
      comp.release.value = 0.14;

      master.connect(comp);
      comp.connect(this.ctx.destination);

      const reverbIr = getRoomReverbIR(this.ctx);

      const createBus = (wetAmount: number): StemAudioBus => {
        const ctx = this.ctx!;
        const input = ctx.createGain();
        const dry = ctx.createGain();
        dry.gain.value = 1.0;

        const convolver = ctx.createConvolver();
        convolver.buffer = reverbIr;
        const wet = ctx.createGain();
        wet.gain.value = wetAmount;

        const gain = ctx.createGain();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;

        input.connect(dry);
        input.connect(convolver);
        convolver.connect(wet);
        dry.connect(gain);
        wet.connect(gain);
        gain.connect(analyser);
        analyser.connect(master);

        return {
          input,
          gain,
          analyser,
          meterData: new Float32Array(new ArrayBuffer(analyser.fftSize * 4)),
        };
      };

      this.buses = {
        ch1: createBus(0.13),
        ch2: createBus(0.22),
        ch3: createBus(0.18),
        ch4: createBus(0.26),
      };

      this.applyMixerGains(true);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public updateMixer(nextMixer: MixerState): void {
    this.mixer = nextMixer;
    this.applyMixerGains(false);
  }

  public setLooping(loop: boolean): void {
    this.isLooping = loop;
  }

  private computeEffectiveGain(stem: StemId): number {
    const anySolo = ALL_STEMS.some((s) => this.mixer[s].soloed);
    const st = this.mixer[stem];
    if (st.muted) return 0;
    if (anySolo && !st.soloed) return 0;
    return st.volume;
  }

  private applyMixerGains(immediate: boolean): void {
    if (!this.ctx || !this.buses) return;
    const now = this.ctx.currentTime;
    ALL_STEMS.forEach((stem) => {
      const target = this.computeEffectiveGain(stem);
      const param = this.buses![stem].gain.gain;
      if (immediate) {
        param.setValueAtTime(target, now);
      } else {
        param.cancelScheduledValues(now);
        param.setTargetAtTime(target, now, 0.015);
      }
    });
  }

  public play(fromSec?: number): void {
    const ctx = this.ensureContext();
    if (typeof fromSec === 'number') {
      this.pausedOffsetSec = Math.max(0, Math.min(this.composition.durationSec - 0.05, fromSec));
    } else if (this.pausedOffsetSec >= this.composition.durationSec - 0.05) {
      this.pausedOffsetSec = 0;
    }

    this.isPlaying = true;
    this.startCtxTime = ctx.currentTime - this.pausedOffsetSec;
    this.lastScheduledSec = this.pausedOffsetSec - 0.001;

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
    }
    this.tickScheduler();
    this.schedulerTimer = window.setInterval(() => this.tickScheduler(), 25);
  }

  public pause(): void {
    if (!this.isPlaying) return;
    this.pausedOffsetSec = this.getCurrentTimeSec();
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public stop(): void {
    this.isPlaying = false;
    this.pausedOffsetSec = 0;
    this.lastScheduledSec = -0.001;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public seek(sec: number): void {
    const clamped = Math.max(0, Math.min(this.composition.durationSec, sec));
    if (this.isPlaying) {
      this.play(clamped);
    } else {
      this.pausedOffsetSec = clamped;
    }
  }

  public getCurrentTimeSec(): number {
    if (!this.isPlaying || !this.ctx) {
      return this.pausedOffsetSec;
    }
    const elapsed = this.ctx.currentTime - this.startCtxTime;
    if (elapsed >= this.composition.durationSec) {
      if (this.isLooping) {
        return elapsed % this.composition.durationSec;
      }
      return this.composition.durationSec;
    }
    return Math.max(0, elapsed);
  }

  public getStemLevels(): Record<StemId, number> {
    if (!this.buses || !this.isPlaying) {
      return { ch1: 0, ch2: 0, ch3: 0, ch4: 0 };
    }
    const readLevel = (stem: StemId) => {
      const bus = this.buses![stem];
      bus.analyser.getFloatTimeDomainData(bus.meterData);
      let sum = 0;
      for (let i = 0; i < bus.meterData.length; i++) {
        sum += bus.meterData[i] * bus.meterData[i];
      }
      const rms = Math.sqrt(sum / bus.meterData.length);
      return Math.min(1, rms * 3.4);
    };
    return {
      ch1: readLevel('ch1'),
      ch2: readLevel('ch2'),
      ch3: readLevel('ch3'),
      ch4: readLevel('ch4'),
    };
  }

  public auditionCh1(voice: Ch1PercussionVoice): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.005;
    triggerCh1Voice(ctx, this.buses!.ch1.input, voice, now, 0.95);
  }

  public auditionMelodic(
    stem: 'ch3' | 'ch4',
    instrument: MelodicInstrument,
    midiNote: number
  ): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.005;
    triggerCh3Note(ctx, this.buses![stem].input, instrument, midiNote, now, 0.45, 0.92);
  }

  private tickScheduler(): void {
    if (!this.isPlaying || !this.ctx || !this.buses) return;

    const nowCtx = this.ctx.currentTime;
    const currentSongSec = nowCtx - this.startCtxTime;
    const duration = this.composition.durationSec;
    const secPerBeat = getSecondsPerBeat(this.composition.bpm);

    if (currentSongSec >= duration) {
      if (this.isLooping) {
        this.startCtxTime += duration;
        this.lastScheduledSec = -0.001;
      } else {
        this.stop();
        this.onPlaybackStop?.();
        return;
      }
    }

    const lookaheadSec = 0.14;
    const windowStart = this.lastScheduledSec;
    const windowEnd = Math.min(duration, (nowCtx - this.startCtxTime) + lookaheadSec);

    if (windowEnd <= windowStart) return;

    for (const ev of this.composition.ch1Events) {
      if (!this.enabledCh1Voices.has(ev.voice)) continue;
      const evSec = ev.timeBeat * secPerBeat;
      if (evSec > windowStart && evSec <= windowEnd) {
        const when = this.startCtxTime + evSec;
        if (when >= nowCtx - 0.02) {
          triggerCh1Voice(
            this.ctx,
            this.buses.ch1.input,
            ev.voice,
            Math.max(nowCtx, when),
            ev.velocity
          );
        }
      }
    }

    for (const ev of this.composition.ch2Events) {
      const evSec = ev.timeBeat * secPerBeat;
      if (evSec > windowStart && evSec <= windowEnd) {
        const when = this.startCtxTime + evSec;
        if (when >= nowCtx - 0.02) {
          triggerCh2Voice(
            this.ctx,
            this.buses.ch2.input,
            ev.voice,
            Math.max(nowCtx, when),
            ev.velocity
          );
        }
      }
    }

    for (const ev of this.composition.ch3Events) {
      const evSec = ev.timeBeat * secPerBeat;
      if (evSec > windowStart && evSec <= windowEnd) {
        const when = this.startCtxTime + evSec;
        if (when >= nowCtx - 0.02) {
          triggerCh3Note(
            this.ctx,
            this.buses.ch3.input,
            ev.instrument,
            ev.midiNote,
            Math.max(nowCtx, when),
            ev.durationBeat * secPerBeat,
            ev.velocity
          );
        }
      }
    }

    for (const ev of this.composition.ch4Events) {
      const evSec = ev.timeBeat * secPerBeat;
      if (evSec > windowStart && evSec <= windowEnd) {
        const when = this.startCtxTime + evSec;
        if (when >= nowCtx - 0.02) {
          triggerCh3Note(
            this.ctx,
            this.buses.ch4.input,
            ev.instrument,
            ev.midiNote,
            Math.max(nowCtx, when),
            ev.durationBeat * secPerBeat,
            ev.velocity
          );
        }
      }
    }

    this.lastScheduledSec = windowEnd;
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export async function renderStemsToWav(
  composition: CompositionData,
  stems: StemId[],
  stemVolumes?: Record<StemId, number>,
  enabledCh1Voices?: Ch1PercussionVoice[]
): Promise<Uint8Array> {
  const sampleRate = 44100;
  const totalFrames = Math.round(composition.durationSec * sampleRate);
  const secPerBeat = getSecondsPerBeat(composition.bpm);
  const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

  const master = offline.createGain();
  master.gain.value = 0.92;

  const comp = offline.createDynamicsCompressor();
  comp.threshold.value = -9;
  comp.knee.value = 10;
  comp.ratio.value = 2.8;
  comp.attack.value = 0.005;
  comp.release.value = 0.14;

  master.connect(comp);
  comp.connect(offline.destination);

  const reverbIr = getRoomReverbIR(offline);

  const makeOfflineBus = (wetAmount: number, gainVal: number): GainNode => {
    const input = offline.createGain();
    const dry = offline.createGain();
    dry.gain.value = 1.0;

    const conv = offline.createConvolver();
    conv.buffer = reverbIr;
    const wet = offline.createGain();
    wet.gain.value = wetAmount;

    const out = offline.createGain();
    out.gain.value = gainVal;

    input.connect(dry);
    input.connect(conv);
    conv.connect(wet);
    dry.connect(out);
    wet.connect(out);
    out.connect(master);
    return input;
  };

  const isSingleStem = stems.length === 1;
  const voiceFilter = enabledCh1Voices ? new Set(enabledCh1Voices) : null;

  if (stems.includes('ch1')) {
    const bus = makeOfflineBus(0.13, isSingleStem ? 1.0 : (stemVolumes?.ch1 ?? 0.92));
    for (const ev of composition.ch1Events) {
      if (voiceFilter && !voiceFilter.has(ev.voice)) continue;
      const t = ev.timeBeat * secPerBeat;
      if (t < composition.durationSec) {
        triggerCh1Voice(offline, bus, ev.voice, t, ev.velocity);
      }
    }
  }

  if (stems.includes('ch2')) {
    const bus = makeOfflineBus(0.22, isSingleStem ? 1.0 : (stemVolumes?.ch2 ?? 0.78));
    for (const ev of composition.ch2Events) {
      const t = ev.timeBeat * secPerBeat;
      if (t < composition.durationSec) {
        triggerCh2Voice(offline, bus, ev.voice, t, ev.velocity);
      }
    }
  }

  if (stems.includes('ch3')) {
    const bus = makeOfflineBus(0.18, isSingleStem ? 1.0 : (stemVolumes?.ch3 ?? 0.86));
    for (const ev of composition.ch3Events) {
      const t = ev.timeBeat * secPerBeat;
      if (t < composition.durationSec) {
        triggerCh3Note(
          offline,
          bus,
          ev.instrument,
          ev.midiNote,
          t,
          ev.durationBeat * secPerBeat,
          ev.velocity
        );
      }
    }
  }

  if (stems.includes('ch4')) {
    const bus = makeOfflineBus(0.26, isSingleStem ? 1.0 : (stemVolumes?.ch4 ?? 0.9));
    for (const ev of composition.ch4Events) {
      const t = ev.timeBeat * secPerBeat;
      if (t < composition.durationSec) {
        triggerCh3Note(
          offline,
          bus,
          ev.instrument,
          ev.midiNote,
          t,
          ev.durationBeat * secPerBeat,
          ev.velocity
        );
      }
    }
  }

  const renderedBuffer = await offline.startRendering();
  return encodeAudioBufferToWav(renderedBuffer);
}

export function computeStemPreviewBars(
  composition: CompositionData,
  stem: StemId,
  buckets = 64,
  enabledCh1Voices?: Ch1PercussionVoice[]
): number[] {
  const bins = new Array<number>(buckets).fill(0.06);
  const dur = composition.durationSec;
  const secPerBeat = getSecondsPerBeat(composition.bpm);

  const voiceFilter = enabledCh1Voices ? new Set(enabledCh1Voices) : null;
  const events =
    stem === 'ch1'
      ? voiceFilter
        ? composition.ch1Events.filter((e) => voiceFilter.has(e.voice))
        : composition.ch1Events
      : stem === 'ch2'
        ? composition.ch2Events
        : stem === 'ch3'
          ? composition.ch3Events
          : composition.ch4Events;

  for (const ev of events) {
    const t = ev.timeBeat * secPerBeat;
    const idx = Math.min(buckets - 1, Math.max(0, Math.floor((t / dur) * buckets)));
    bins[idx] = Math.min(1, Math.max(bins[idx], ev.velocity));
    if (idx + 1 < buckets) {
      bins[idx + 1] = Math.min(1, Math.max(bins[idx + 1], ev.velocity * 0.48));
    }
  }

  return bins;
}
