import { triggerCh1Voice, triggerCh2Voice, triggerCh3Note } from './synth';
import { Ch1PercussionVoice, Ch2PercussionVoice, Ch3Instrument } from './types';

export interface Sf2SampleEntry {
  name: string;
  pcm: Int16Array;
  sampleRate: number;
  originalKey: number;
}

export interface Sf2InstrumentZone {
  loKey: number;
  hiKey: number;
  rootKey: number;
  sampleIndex: number;
  releaseSec: number;
}

export interface Sf2InstrumentDef {
  name: string;
  zones: Sf2InstrumentZone[];
}

export interface Sf2PresetDef {
  name: string;
  bank: number;
  preset: number;
  instrumentIndex: number;
}

export interface Sf2MetadataSummary {
  filename: string;
  totalPresets: number;
  totalInstruments: number;
  totalPercussionVoices: number;
  totalMelodicInstruments: number;
  sampleRate: number;
  presetListText: string;
}

const SF2_SAMPLE_RATE = 44100;
const SF2_ZERO_PAD_FRAMES = 46;

function writeAsciiFixed(view: Uint8Array, offset: number, text: string, maxLen: number): void {
  const clean = text.replace(/[^\x20-\x7e]/g, ' ').slice(0, maxLen);
  for (let i = 0; i < maxLen; i++) {
    view[offset + i] = i < clean.length ? clean.charCodeAt(i) : 0;
  }
}

function encodeInfoString(text: string): Uint8Array {
  const clean = text.replace(/[^\x20-\x7e\r\n]/g, ' ');
  const rawLen = clean.length + 1; // null terminator
  const paddedLen = rawLen % 2 === 1 ? rawLen + 1 : rawLen;
  const out = new Uint8Array(paddedLen);
  for (let i = 0; i < clean.length; i++) {
    out[i] = clean.charCodeAt(i);
  }
  return out;
}

function makeSubChunk(fourCC: string, payload: Uint8Array): Uint8Array {
  const pad = payload.length % 2;
  const out = new Uint8Array(8 + payload.length + pad);
  const dv = new DataView(out.buffer);
  for (let i = 0; i < 4; i++) {
    out[i] = fourCC.charCodeAt(i);
  }
  dv.setUint32(4, payload.length, true);
  out.set(payload, 8);
  return out;
}

function concatUint8(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function makeListChunk(listType: string, children: Uint8Array[]): Uint8Array {
  const typeBytes = new Uint8Array(4);
  for (let i = 0; i < 4; i++) {
    typeBytes[i] = listType.charCodeAt(i);
  }
  const body = concatUint8([typeBytes, ...children]);
  return makeSubChunk('LIST', body);
}

function secondsToTimecents(sec: number): number {
  const clamped = Math.max(0.001, Math.min(30, sec));
  const tc = Math.round(1200 * Math.log2(clamped));
  return Math.max(-12000, Math.min(8000, tc));
}

/**
 * Pure, spec-compliant SoundFont 2.01 (RIFF 'sfbk') binary serializer.
 * Compatible with FluidSynth, Polyphone, FL Studio, MuseScore, Ableton, Godot, Unity, and Unreal.
 */
export function buildSf2Binary(params: {
  bankName: string;
  comment: string;
  samples: Sf2SampleEntry[];
  instruments: Sf2InstrumentDef[];
  presets: Sf2PresetDef[];
}): Uint8Array {
  const { bankName, comment, samples, instruments } = params;
  // SF2 spec requires phdr sorted by (bank, preset) ascending
  const presets = [...params.presets].sort((a, b) => a.bank - b.bank || a.preset - b.preset);

  // 1) INFO LIST
  const ifilPayload = new Uint8Array(4);
  const ifilDv = new DataView(ifilPayload.buffer);
  ifilDv.setUint16(0, 2, true); // Major version 2
  ifilDv.setUint16(2, 1, true); // Minor version 1 (SF 2.01)

  const infoList = makeListChunk('INFO', [
    makeSubChunk('ifil', ifilPayload),
    makeSubChunk('isng', encodeInfoString('EMU8000')),
    makeSubChunk('INAM', encodeInfoString(bankName)),
    makeSubChunk('ICRD', encodeInfoString(new Date().toISOString().slice(0, 10))),
    makeSubChunk('IENG', encodeInfoString('Anadolu Ritim Studyosu')),
    makeSubChunk('ISFT', encodeInfoString('Anadolu Ritim Studyosu SF2 Builder 2.01')),
    makeSubChunk('ICMT', encodeInfoString(comment)),
  ]);

  // 2) sdta LIST (16-bit signed LE mono PCM with mandatory 46 zero frames after each sample)
  let totalSampleFrames = 0;
  const sampleOffsets: { start: number; end: number }[] = [];
  for (const s of samples) {
    const start = totalSampleFrames;
    const end = start + s.pcm.length;
    sampleOffsets.push({ start, end });
    totalSampleFrames = end + SF2_ZERO_PAD_FRAMES;
  }

  const smplBytes = new Uint8Array(totalSampleFrames * 2);
  const smplDv = new DataView(smplBytes.buffer);
  for (let idx = 0; idx < samples.length; idx++) {
    const pcm = samples[idx].pcm;
    const baseFrame = sampleOffsets[idx].start;
    for (let i = 0; i < pcm.length; i++) {
      smplDv.setInt16((baseFrame + i) * 2, pcm[i], true);
    }
  }
  const sdtaList = makeListChunk('sdta', [makeSubChunk('smpl', smplBytes)]);

  // 3) pdta LIST — 9 required subchunks in strict SF2.01 order
  // 3a) phdr (38 bytes each + terminal EOP)
  const phdrBytes = new Uint8Array((presets.length + 1) * 38);
  const phdrDv = new DataView(phdrBytes.buffer);
  for (let i = 0; i < presets.length; i++) {
    const p = presets[i];
    const base = i * 38;
    writeAsciiFixed(phdrBytes, base, p.name, 20);
    phdrDv.setUint16(base + 20, p.preset, true);
    phdrDv.setUint16(base + 22, p.bank, true);
    phdrDv.setUint16(base + 24, i, true); // 1 preset bag per preset
    phdrDv.setUint32(base + 26, 0, true);
    phdrDv.setUint32(base + 30, 0, true);
    phdrDv.setUint32(base + 34, 0, true);
  }
  // Terminal EOP record
  const eopBase = presets.length * 38;
  writeAsciiFixed(phdrBytes, eopBase, 'EOP', 20);
  phdrDv.setUint16(eopBase + 24, presets.length, true);

  // 3b) pbag (4 bytes each + terminal)
  const pbagBytes = new Uint8Array((presets.length + 1) * 4);
  const pbagDv = new DataView(pbagBytes.buffer);
  for (let i = 0; i <= presets.length; i++) {
    pbagDv.setUint16(i * 4, i, true); // 1 pgen per pbag
    pbagDv.setUint16(i * 4 + 2, 0, true);
  }

  // 3c) pmod (10-byte terminal zero record)
  const pmodBytes = new Uint8Array(10);

  // 3d) pgen (4 bytes each + terminal zero record)
  const pgenBytes = new Uint8Array((presets.length + 1) * 4);
  const pgenDv = new DataView(pgenBytes.buffer);
  for (let i = 0; i < presets.length; i++) {
    pgenDv.setUint16(i * 4, 41, true); // sfGenOper 41 = instrument
    pgenDv.setUint16(i * 4 + 2, presets[i].instrumentIndex, true);
  }

  // 3e) inst, ibag, igen
  const instBagStarts: number[] = [];
  const ibagGenStarts: number[] = [];
  const igenRecords: { oper: number; val: number; signed?: boolean }[] = [];

  for (const inst of instruments) {
    instBagStarts.push(ibagGenStarts.length);
    for (const z of inst.zones) {
      ibagGenStarts.push(igenRecords.length);
      // 43 = keyRange (MUST be first generator in zone)
      igenRecords.push({ oper: 43, val: ((z.hiKey & 0x7f) << 8) | (z.loKey & 0x7f) });
      // 38 = releaseVolEnv (timecents, signed int16)
      igenRecords.push({ oper: 38, val: secondsToTimecents(z.releaseSec), signed: true });
      // 54 = sampleModes (0 = no loop)
      igenRecords.push({ oper: 54, val: 0 });
      // 58 = overridingRootKey
      igenRecords.push({ oper: 58, val: z.rootKey & 0x7f });
      // 53 = sampleID (MUST be last generator in zone)
      igenRecords.push({ oper: 53, val: z.sampleIndex });
    }
  }
  const totalInstBags = ibagGenStarts.length;
  const totalInstGens = igenRecords.length;

  const instBytes = new Uint8Array((instruments.length + 1) * 22);
  const instDv = new DataView(instBytes.buffer);
  for (let i = 0; i < instruments.length; i++) {
    const base = i * 22;
    writeAsciiFixed(instBytes, base, instruments[i].name, 20);
    instDv.setUint16(base + 20, instBagStarts[i], true);
  }
  const eoiBase = instruments.length * 22;
  writeAsciiFixed(instBytes, eoiBase, 'EOI', 20);
  instDv.setUint16(eoiBase + 20, totalInstBags, true);

  const ibagBytes = new Uint8Array((totalInstBags + 1) * 4);
  const ibagDv = new DataView(ibagBytes.buffer);
  for (let i = 0; i < totalInstBags; i++) {
    ibagDv.setUint16(i * 4, ibagGenStarts[i], true);
    ibagDv.setUint16(i * 4 + 2, 0, true);
  }
  ibagDv.setUint16(totalInstBags * 4, totalInstGens, true);
  ibagDv.setUint16(totalInstBags * 4 + 2, 0, true);

  // 3g) imod (10-byte terminal zero record)
  const imodBytes = new Uint8Array(10);

  // 3h) igen (4 bytes each + terminal zero record)
  const igenBytes = new Uint8Array((totalInstGens + 1) * 4);
  const igenDv = new DataView(igenBytes.buffer);
  for (let i = 0; i < totalInstGens; i++) {
    const rec = igenRecords[i];
    igenDv.setUint16(i * 4, rec.oper, true);
    if (rec.signed) {
      igenDv.setInt16(i * 4 + 2, rec.val, true);
    } else {
      igenDv.setUint16(i * 4 + 2, rec.val, true);
    }
  }

  // 3i) shdr (46 bytes each + terminal EOS)
  const shdrBytes = new Uint8Array((samples.length + 1) * 46);
  const shdrDv = new DataView(shdrBytes.buffer);
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const { start, end } = sampleOffsets[i];
    const base = i * 46;
    writeAsciiFixed(shdrBytes, base, s.name, 20);
    shdrDv.setUint32(base + 20, start, true);
    shdrDv.setUint32(base + 24, end, true);
    shdrDv.setUint32(base + 28, start, true); // dwStartloop
    shdrDv.setUint32(base + 32, Math.max(start, end - 1), true); // dwEndloop
    shdrDv.setUint32(base + 36, s.sampleRate, true);
    shdrBytes[base + 40] = s.originalKey & 0x7f; // byOriginalKey
    shdrDv.setInt8(base + 41, 0); // chCorrection
    shdrDv.setUint16(base + 42, 0, true); // wSampleLink
    shdrDv.setUint16(base + 44, 1, true); // sfSampleType = 1 (monoSample)
  }
  const eosBase = samples.length * 46;
  writeAsciiFixed(shdrBytes, eosBase, 'EOS', 20);

  const pdtaList = makeListChunk('pdta', [
    makeSubChunk('phdr', phdrBytes),
    makeSubChunk('pbag', pbagBytes),
    makeSubChunk('pmod', pmodBytes),
    makeSubChunk('pgen', pgenBytes),
    makeSubChunk('inst', instBytes),
    makeSubChunk('ibag', ibagBytes),
    makeSubChunk('imod', imodBytes),
    makeSubChunk('igen', igenBytes),
    makeSubChunk('shdr', shdrBytes),
  ]);

  // Wrap in top-level RIFF 'sfbk'
  const sfbkTag = new Uint8Array([0x73, 0x66, 0x62, 0x6b]); // "sfbk"
  const riffBody = concatUint8([sfbkTag, infoList, sdtaList, pdtaList]);
  return makeSubChunk('RIFF', riffBody);
}

/**
 * Normalizes a rendered mono AudioBuffer into signed 16-bit PCM with clean fade-out tail
 * and trims trailing near-silence so the SoundFont stays crisp and compact.
 */
function audioBufferToNormalizedInt16(buffer: AudioBuffer, targetPeak: number): Int16Array {
  const data = buffer.getChannelData(0);
  let peak = 0;
  let lastSignificant = Math.min(data.length, Math.floor(buffer.sampleRate * 0.12));

  for (let i = 0; i < data.length; i++) {
    const abs = Math.abs(data[i]);
    if (abs > peak) peak = abs;
    if (abs > 0.0012) lastSignificant = i;
  }

  // Keep a small 18ms smooth fade tail after last significant audio
  const fadeSamples = Math.floor(buffer.sampleRate * 0.018);
  const length = Math.min(data.length, Math.max(256, lastSignificant + fadeSamples));
  const scale = peak > 0.0001 ? targetPeak / peak : 1;

  const pcm = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    let v = data[i] * scale;
    const rem = length - 1 - i;
    if (rem < fadeSamples) {
      v *= rem / fadeSamples;
    }
    const clamped = Math.max(-1, Math.min(1, v));
    pcm[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
  }
  return pcm;
}

async function renderOneShotSample(
  renderFn: (ctx: OfflineAudioContext, dest: AudioNode) => void,
  durationSec: number,
  targetPeak: number
): Promise<Int16Array> {
  const frames = Math.ceil(durationSec * SF2_SAMPLE_RATE);
  const offline = new OfflineAudioContext(1, frames, SF2_SAMPLE_RATE);
  renderFn(offline, offline.destination);
  const rendered = await offline.startRendering();
  return audioBufferToNormalizedInt16(rendered, targetPeak);
}

interface PercSpec {
  id: string;
  sampleName: string;
  render: (ctx: OfflineAudioContext, dest: AudioNode) => void;
  durationSec: number;
}

interface MelodicSpec {
  id: Ch3Instrument;
  instName: string;
  presetName: string;
  presetNum: number;
  gmAliasPreset?: number;
  gmAliasName?: string;
  sampleNotes: number[];
  noteDurationSec: number;
  renderDurationSec: number;
  releaseSec: number;
  velocity: number;
}

const PERCUSSION_SPECS: PercSpec[] = [
  // Lesson 1: Anatolian Hicaz
  { id: 'dum', sampleName: 'D1_Darbuka_Dum', durationSec: 0.42, render: (c, d) => triggerCh1Voice(c, d, 'dum', 0.002, 0.96) },
  { id: 'tek', sampleName: 'D1_Darbuka_Tek', durationSec: 0.22, render: (c, d) => triggerCh1Voice(c, d, 'tek', 0.002, 0.96) },
  { id: 'zil', sampleName: 'D1_Parmak_Zili', durationSec: 0.42, render: (c, d) => triggerCh1Voice(c, d, 'zil', 0.002, 0.95) },
  { id: 'darbukaSlap', sampleName: 'D1_Darbuka_Slap', durationSec: 0.16, render: (c, d) => triggerCh1Voice(c, d, 'darbukaSlap', 0.002, 0.96) },
  { id: 'davul', sampleName: 'D1_Davul', durationSec: 0.5, render: (c, d) => triggerCh2Voice(c, d, 'davul', 0.002, 0.96) },
  { id: 'bendir', sampleName: 'D1_Bendir', durationSec: 0.34, render: (c, d) => triggerCh2Voice(c, d, 'bendir', 0.002, 0.94) },
  { id: 'kasik', sampleName: 'D1_Tahta_Kasik', durationSec: 0.12, render: (c, d) => triggerCh2Voice(c, d, 'kasik', 0.002, 0.96) },

  // Lesson 2: Hurricane Electro
  { id: 'kick', sampleName: 'D2_Electro_Kick', durationSec: 0.36, render: (c, d) => triggerCh1Voice(c, d, 'kick', 0.002, 0.98) },
  { id: 'snare', sampleName: 'D2_Electro_Snare', durationSec: 0.28, render: (c, d) => triggerCh1Voice(c, d, 'snare', 0.002, 0.98) },
  { id: 'hihat', sampleName: 'D2_Disco_HiHat', durationSec: 0.24, render: (c, d) => triggerCh1Voice(c, d, 'hihat', 0.002, 0.92) },
  { id: 'electroClap', sampleName: 'D2_Electro_Clap', durationSec: 0.24, render: (c, d) => triggerCh1Voice(c, d, 'electroClap', 0.002, 0.96) },
  { id: 'clap', sampleName: 'D2_Disco_Clap', durationSec: 0.26, render: (c, d) => triggerCh2Voice(c, d, 'clap', 0.002, 0.96) },
  { id: 'tom', sampleName: 'D2_Analog_Tom', durationSec: 0.32, render: (c, d) => triggerCh2Voice(c, d, 'tom', 0.002, 0.95) },
  { id: 'shaker', sampleName: 'D2_Shaker', durationSec: 0.14, render: (c, d) => triggerCh2Voice(c, d, 'shaker', 0.002, 0.94) },

  // Lesson 3 & 6: 909 Reptile / Goa Techno
  { id: 'raveKick', sampleName: 'D3_909_Rave_Kick', durationSec: 0.36, render: (c, d) => triggerCh1Voice(c, d, 'raveKick', 0.002, 1.0) },
  { id: 'raveSnare', sampleName: 'D3_Ind_Snare', durationSec: 0.26, render: (c, d) => triggerCh1Voice(c, d, 'raveSnare', 0.002, 0.98) },
  { id: 'openHat', sampleName: 'D3_909_OpenHat', durationSec: 0.24, render: (c, d) => triggerCh1Voice(c, d, 'openHat', 0.002, 0.92) },
  { id: 'closedHat909', sampleName: 'D3_909_ClosedHat', durationSec: 0.14, render: (c, d) => triggerCh1Voice(c, d, 'closedHat909', 0.002, 0.92) },
  { id: 'metalPerc', sampleName: 'D3_Metal_Perc', durationSec: 0.52, render: (c, d) => triggerCh2Voice(c, d, 'metalPerc', 0.002, 0.96) },
  { id: 'raveRim', sampleName: 'D3_909_Rimshot', durationSec: 0.12, render: (c, d) => triggerCh2Voice(c, d, 'raveRim', 0.002, 0.96) },
  { id: 'ride909', sampleName: 'D3_909_Ride', durationSec: 0.34, render: (c, d) => triggerCh2Voice(c, d, 'ride909', 0.002, 0.94) },

  // Lesson 4 & 5: Kombat Arena / New Beat
  { id: 'ebmKick', sampleName: 'D4_EBM_Kick', durationSec: 0.34, render: (c, d) => triggerCh1Voice(c, d, 'ebmKick', 0.002, 1.0) },
  { id: 'ebmSnare', sampleName: 'D4_Gated_Snare', durationSec: 0.26, render: (c, d) => triggerCh1Voice(c, d, 'ebmSnare', 0.002, 0.98) },
  { id: 'ebmHat', sampleName: 'D4_Euro_Hat', durationSec: 0.24, render: (c, d) => triggerCh1Voice(c, d, 'ebmHat', 0.002, 0.92) },
  { id: 'ebmClap', sampleName: 'D4_EBM_Clap', durationSec: 0.24, render: (c, d) => triggerCh1Voice(c, d, 'ebmClap', 0.002, 0.96) },
  { id: 'orchHit', sampleName: 'D4_Orchestra_Hit', durationSec: 0.54, render: (c, d) => triggerCh2Voice(c, d, 'orchHit', 0.002, 0.98) },
  { id: 'gongCrash', sampleName: 'D4_Arena_Gong', durationSec: 1.0, render: (c, d) => triggerCh2Voice(c, d, 'gongCrash', 0.002, 0.98) },
  { id: 'arcadePerc', sampleName: 'D4_Arcade_Perc', durationSec: 0.18, render: (c, d) => triggerCh2Voice(c, d, 'arcadePerc', 0.002, 0.94) },

  // Lesson 6 extra Juno Reactor tribal-industrial voices
  { id: 'tribalTom', sampleName: 'D6_Tribal_Tom', durationSec: 0.26, render: (c, d) => triggerCh2Voice(c, d, 'tribalTom', 0.002, 0.92) },
  { id: 'breakClap', sampleName: 'D6_Break_Clap', durationSec: 0.24, render: (c, d) => triggerCh2Voice(c, d, 'breakClap', 0.002, 0.96) },

  // Lesson 7: Prince of Persia Tower Encounter Metal
  { id: 'metalKick', sampleName: 'D7_Metal_Kick', durationSec: 0.28, render: (c, d) => triggerCh1Voice(c, d, 'metalKick', 0.002, 1.0) },
  { id: 'metalSnare', sampleName: 'D7_Metal_Snare', durationSec: 0.28, render: (c, d) => triggerCh1Voice(c, d, 'metalSnare', 0.002, 1.0) },
  { id: 'metalHat', sampleName: 'D7_Rock_Hat', durationSec: 0.22, render: (c, d) => triggerCh1Voice(c, d, 'metalHat', 0.002, 0.88) },
  { id: 'metalChina', sampleName: 'D7_China_Crash', durationSec: 0.74, render: (c, d) => triggerCh1Voice(c, d, 'metalCrash', 0.002, 1.0) },
  { id: 'darbukaMetal', sampleName: 'D7_Persian_Darbuka', durationSec: 0.24, render: (c, d) => triggerCh2Voice(c, d, 'darbukaMetal', 0.002, 0.94) },
  { id: 'anvilClang', sampleName: 'D7_Tower_Anvil', durationSec: 0.76, render: (c, d) => triggerCh2Voice(c, d, 'anvilClang', 0.002, 0.98) },
  { id: 'floorTom', sampleName: 'D7_Floor_Tom', durationSec: 0.4, render: (c, d) => triggerCh2Voice(c, d, 'floorTom', 0.002, 0.98) },

  // Lesson 8 & 10-14: Classical Piano Kit
  { id: 'woodblock', sampleName: 'D8_Woodblock', durationSec: 0.16, render: (c, d) => triggerCh1Voice(c, d, 'woodblock', 0.002, 0.96) },
  { id: 'softShaker', sampleName: 'D8_Soft_Shaker', durationSec: 0.14, render: (c, d) => triggerCh1Voice(c, d, 'softShaker', 0.002, 0.92) },
  { id: 'triangleBell', sampleName: 'D8_Triangle_Bell', durationSec: 0.95, render: (c, d) => triggerCh1Voice(c, d, 'triangleBell', 0.002, 0.94) },
  { id: 'softRim', sampleName: 'D8_Soft_Rim', durationSec: 0.14, render: (c, d) => triggerCh1Voice(c, d, 'softRim', 0.002, 0.92) },
  { id: 'softTimpani', sampleName: 'D8_Soft_Timpani', durationSec: 0.72, render: (c, d) => triggerCh2Voice(c, d, 'softTimpani', 0.002, 0.96) },
  { id: 'pizzTick', sampleName: 'D8_Pizzicato_Tick', durationSec: 0.24, render: (c, d) => triggerCh2Voice(c, d, 'pizzTick', 0.002, 0.94) },
  { id: 'chimeBell', sampleName: 'D8_Chime_Bell', durationSec: 1.05, render: (c, d) => triggerCh2Voice(c, d, 'chimeBell', 0.002, 0.94) },

  // Lesson 9: Dönence — Easy Anatolian Rock
  { id: 'rockKick', sampleName: 'D9_Rock_Kick', durationSec: 0.34, render: (c, d) => triggerCh1Voice(c, d, 'rockKick', 0.002, 0.96) },
  { id: 'sideStick', sampleName: 'D9_Side_Stick', durationSec: 0.16, render: (c, d) => triggerCh1Voice(c, d, 'sideStick', 0.002, 0.8) },
  { id: 'rockSnare', sampleName: 'D9_Rock_Snare', durationSec: 0.28, render: (c, d) => triggerCh1Voice(c, d, 'rockSnare', 0.002, 0.96) },
  { id: 'rideCymbal', sampleName: 'D9_Ride_Cymbal', durationSec: 0.44, render: (c, d) => triggerCh1Voice(c, d, 'rideCymbal', 0.002, 0.86) },
  { id: 'bongoPerc', sampleName: 'D9_Bongo_Perc', durationSec: 0.22, render: (c, d) => triggerCh2Voice(c, d, 'bongoPerc', 0.002, 0.86) },
  { id: 'surdoPerc', sampleName: 'D9_Surdo_Perc', durationSec: 0.36, render: (c, d) => triggerCh2Voice(c, d, 'surdoPerc', 0.002, 0.92) },
  { id: 'rockCrash', sampleName: 'D9_Rock_Crash', durationSec: 1.0, render: (c, d) => triggerCh2Voice(c, d, 'rockCrash', 0.002, 0.92) },
];

const MELODIC_SPECS: MelodicSpec[] = [
  {
    id: 'baglama',
    instName: 'D1 Baglama',
    presetName: 'D1 Baglama (Hicaz)',
    presetNum: 0,
    gmAliasPreset: 105,
    gmAliasName: 'GM105 Baglama',
    sampleNotes: [57, 62, 67, 72, 77, 81],
    noteDurationSec: 0.95,
    renderDurationSec: 1.25,
    releaseSec: 0.45,
    velocity: 0.94,
  },
  {
    id: 'ud',
    instName: 'D1 Ud',
    presetName: 'D1 Ud (Hicaz)',
    presetNum: 1,
    gmAliasPreset: 25,
    gmAliasName: 'GM25 Ud',
    sampleNotes: [45, 50, 55, 60, 65],
    noteDurationSec: 1.0,
    renderDurationSec: 1.35,
    releaseSec: 0.5,
    velocity: 0.92,
  },
  {
    id: 'synthLead',
    instName: 'D2 Electro Lead',
    presetName: 'D2 Electro Saw Lead',
    presetNum: 2,
    sampleNotes: [54, 61, 68, 75, 82],
    noteDurationSec: 0.78,
    renderDurationSec: 1.0,
    releaseSec: 0.26,
    velocity: 0.94,
  },
  {
    id: 'synthBass',
    instName: 'D2 French Bass',
    presetName: 'D2 FrenchHouse Bass',
    presetNum: 3,
    sampleNotes: [37, 42, 47, 52, 57],
    noteDurationSec: 0.72,
    renderDurationSec: 0.92,
    releaseSec: 0.2,
    velocity: 0.94,
  },
  {
    id: 'raveLead',
    instName: 'D3 Rave Lead',
    presetName: 'D3 Rave Supersaw',
    presetNum: 4,
    sampleNotes: [57, 63, 70, 77, 84],
    noteDurationSec: 0.72,
    renderDurationSec: 0.94,
    releaseSec: 0.24,
    velocity: 0.96,
  },
  {
    id: 'acidBass',
    instName: 'D3 Acid 303 Bass',
    presetName: 'D3 TB-303 Acid Bass',
    presetNum: 5,
    sampleNotes: [36, 41, 46, 51, 56],
    noteDurationSec: 0.58,
    renderDurationSec: 0.72,
    releaseSec: 0.16,
    velocity: 0.94,
  },
  {
    id: 'arenaLead',
    instName: 'D4 Arena Brass',
    presetName: 'D4 Arcade Brass',
    presetNum: 6,
    gmAliasPreset: 62,
    gmAliasName: 'GM62 Arcade Brass',
    sampleNotes: [57, 64, 71, 78, 86],
    noteDurationSec: 0.72,
    renderDurationSec: 0.9,
    releaseSec: 0.2,
    velocity: 0.96,
  },
  {
    id: 'ebmBass',
    instName: 'D4 EBM Bass',
    presetName: 'D4 EBM Octave Bass',
    presetNum: 7,
    gmAliasPreset: 38,
    gmAliasName: 'GM38 EBM Bass',
    sampleNotes: [36, 41, 46, 51, 57],
    noteDurationSec: 0.62,
    renderDurationSec: 0.78,
    releaseSec: 0.16,
    velocity: 0.95,
  },
  {
    id: 'newBeatLead',
    instName: 'D5 NewBeat Lead',
    presetName: 'D5 New Beat Lead',
    presetNum: 8,
    sampleNotes: [57, 64, 70, 76, 82],
    noteDurationSec: 0.7,
    renderDurationSec: 0.88,
    releaseSec: 0.18,
    velocity: 0.96,
  },
  {
    id: 'phrygianBass',
    instName: 'D5 Phrygian Bass',
    presetName: 'D5 Phrygian Bass',
    presetNum: 9,
    sampleNotes: [36, 41, 46, 51, 57],
    noteDurationSec: 0.6,
    renderDurationSec: 0.74,
    releaseSec: 0.15,
    velocity: 0.95,
  },
  {
    id: 'goaLead',
    instName: 'D6 Goa Lead',
    presetName: 'D6 Goa Synth Lead',
    presetNum: 10,
    gmAliasPreset: 81,
    gmAliasName: 'GM81 Goa Rave Lead',
    sampleNotes: [58, 65, 72, 79, 87],
    noteDurationSec: 0.68,
    renderDurationSec: 0.86,
    releaseSec: 0.18,
    velocity: 0.96,
  },
  {
    id: 'goaAcidBass',
    instName: 'D6 Sweep 303',
    presetName: 'D6 Sweeping 303',
    presetNum: 11,
    gmAliasPreset: 39,
    gmAliasName: 'GM39 Acid 303 Bass',
    sampleNotes: [36, 41, 46, 51, 56],
    noteDurationSec: 0.56,
    renderDurationSec: 0.7,
    releaseSec: 0.14,
    velocity: 0.95,
  },
  {
    id: 'persianGuitar',
    instName: 'D7 Persian Gtr',
    presetName: 'D7 Persian Guitar',
    presetNum: 12,
    gmAliasPreset: 30,
    gmAliasName: 'GM30 Persian Guitar',
    sampleNotes: [54, 61, 68, 75, 83],
    noteDurationSec: 0.85,
    renderDurationSec: 1.08,
    releaseSec: 0.25,
    velocity: 0.96,
  },
  {
    id: 'chugBass',
    instName: 'D7 DropF# Chug',
    presetName: 'D7 Drop-F# Chug',
    presetNum: 13,
    gmAliasPreset: 29,
    gmAliasName: 'GM29 Drop-F# Chug',
    sampleNotes: [38, 42, 46, 50, 55],
    noteDurationSec: 0.78,
    renderDurationSec: 0.98,
    releaseSec: 0.22,
    velocity: 0.95,
  },
  {
    id: 'grandPiano',
    instName: 'D8 Grand Piano',
    presetName: 'D8 Concert Piano',
    presetNum: 14,
    sampleNotes: [48, 55, 62, 69, 76, 83],
    noteDurationSec: 1.15,
    renderDurationSec: 1.5,
    releaseSec: 0.55,
    velocity: 0.9,
  },
  {
    id: 'pianoBass',
    instName: 'D8 Piano Bass',
    presetName: 'D8 Piano Left Hand',
    presetNum: 15,
    sampleNotes: [36, 43, 50, 57, 64],
    noteDurationSec: 1.2,
    renderDurationSec: 1.55,
    releaseSec: 0.6,
    velocity: 0.88,
  },
  {
    id: 'acousticGuitar',
    instName: 'D9 Steel Guitar',
    presetName: 'D9 Acoustic Guitar',
    presetNum: 16,
    sampleNotes: [52, 57, 62, 67, 72, 76],
    noteDurationSec: 0.85,
    renderDurationSec: 1.15,
    releaseSec: 0.36,
    velocity: 0.9,
  },
  {
    id: 'anatolianOrgan',
    instName: 'D9 Rock Organ',
    presetName: 'D9 Anatolian Organ',
    presetNum: 17,
    sampleNotes: [60, 67, 74, 81, 86],
    noteDurationSec: 1.1,
    renderDurationSec: 1.35,
    releaseSec: 0.2,
    velocity: 0.92,
  },
  {
    id: 'acousticBass',
    instName: 'D9 Acoustic Bass',
    presetName: 'D9 Acoustic Bass',
    presetNum: 18,
    gmAliasPreset: 32,
    gmAliasName: 'GM32 Acoustic Bass',
    sampleNotes: [36, 40, 45, 50, 55],
    noteDurationSec: 1.05,
    renderDurationSec: 1.3,
    releaseSec: 0.26,
    velocity: 0.92,
  },
];

interface DrumKitDef {
  kitNum: number; // 0 = Master, 1..9 = Lessons 1..9
  name: string;
  keyMap: { key: number; percId: string }[];
}

const DRUM_KITS: DrumKitDef[] = [
  {
    kitNum: 0,
    name: 'All 14 Lessons Drum',
    keyMap: PERCUSSION_SPECS.map((spec, idx) => ({
      key: 36 + idx, // C2 (36) up to G#5 (80)
      percId: spec.id,
    })),
  },
  {
    kitNum: 1,
    name: 'D1 Anadolu Kit',
    keyMap: [
      { key: 35, percId: 'davul' },
      { key: 36, percId: 'dum' },
      { key: 38, percId: 'tek' },
      { key: 39, percId: 'darbukaSlap' },
      { key: 41, percId: 'bendir' },
      { key: 42, percId: 'zil' },
      { key: 56, percId: 'kasik' },
    ],
  },
  {
    kitNum: 2,
    name: 'D2 Hurricane Kit',
    keyMap: [
      { key: 36, percId: 'kick' },
      { key: 38, percId: 'snare' },
      { key: 39, percId: 'electroClap' },
      { key: 40, percId: 'clap' },
      { key: 42, percId: 'hihat' },
      { key: 45, percId: 'tom' },
      { key: 70, percId: 'shaker' },
    ],
  },
  {
    kitNum: 3,
    name: 'D3 Reptile 909 Kit',
    keyMap: [
      { key: 36, percId: 'raveKick' },
      { key: 37, percId: 'raveRim' },
      { key: 38, percId: 'raveSnare' },
      { key: 42, percId: 'closedHat909' },
      { key: 46, percId: 'openHat' },
      { key: 49, percId: 'metalPerc' },
      { key: 51, percId: 'ride909' },
    ],
  },
  {
    kitNum: 4,
    name: 'D4 Kombat Arena Kit',
    keyMap: [
      { key: 36, percId: 'ebmKick' },
      { key: 38, percId: 'ebmSnare' },
      { key: 39, percId: 'ebmClap' },
      { key: 42, percId: 'ebmHat' },
      { key: 49, percId: 'gongCrash' },
      { key: 55, percId: 'orchHit' },
      { key: 56, percId: 'arcadePerc' },
    ],
  },
  {
    kitNum: 5,
    name: 'D5 New Beat Kit',
    keyMap: [
      { key: 36, percId: 'ebmKick' },
      { key: 38, percId: 'ebmSnare' },
      { key: 39, percId: 'ebmClap' },
      { key: 42, percId: 'ebmHat' },
      { key: 49, percId: 'gongCrash' },
      { key: 55, percId: 'orchHit' },
      { key: 56, percId: 'arcadePerc' },
    ],
  },
  {
    kitNum: 6,
    name: 'D6 Reptile Goa Kit',
    keyMap: [
      { key: 36, percId: 'raveKick' },
      { key: 38, percId: 'raveSnare' },
      { key: 39, percId: 'breakClap' },
      { key: 42, percId: 'closedHat909' },
      { key: 45, percId: 'tribalTom' },
      { key: 46, percId: 'openHat' },
      { key: 49, percId: 'metalPerc' },
    ],
  },
  {
    kitNum: 7,
    name: 'D7 Tower Metal Kit',
    keyMap: [
      { key: 36, percId: 'metalKick' },
      { key: 38, percId: 'metalSnare' },
      { key: 42, percId: 'metalHat' },
      { key: 43, percId: 'floorTom' },
      { key: 49, percId: 'anvilClang' },
      { key: 57, percId: 'metalChina' },
      { key: 60, percId: 'darbukaMetal' },
    ],
  },
  {
    kitNum: 8,
    name: 'D8 Classical Kit',
    keyMap: [
      { key: 36, percId: 'woodblock' },
      { key: 37, percId: 'softRim' },
      { key: 38, percId: 'softShaker' },
      { key: 42, percId: 'triangleBell' },
      { key: 45, percId: 'softTimpani' },
      { key: 56, percId: 'pizzTick' },
      { key: 72, percId: 'chimeBell' },
    ],
  },
  {
    kitNum: 9,
    name: 'D9 Donence Kit',
    keyMap: [
      { key: 36, percId: 'rockKick' },
      { key: 37, percId: 'sideStick' },
      { key: 38, percId: 'rockSnare' },
      { key: 49, percId: 'rockCrash' },
      { key: 51, percId: 'rideCymbal' },
      { key: 60, percId: 'bongoPerc' },
      { key: 86, percId: 'surdoPerc' },
    ],
  },
  {
    kitNum: 10,
    name: 'D15 Flower Kit',
    keyMap: [
      { key: 36, percId: 'rockKick' },
      { key: 37, percId: 'sideStick' },
      { key: 38, percId: 'rockSnare' },
      { key: 40, percId: 'clap' },
      { key: 42, percId: 'hihat' },
      { key: 43, percId: 'floorTom' },
      { key: 49, percId: 'rockCrash' },
      { key: 70, percId: 'shaker' },
    ],
  },
];

export const SF2_FILENAME = 'anadolu_ritim_studyosu_15ders_soundfont.sf2';

export function buildSf2PresetMapGuide(): string {
  const lines: string[] = [
    'ANADOLU RITIM STUDYOSU — 15 DERS TAM SOUNDFONT (.SF2) HARITASI',
    '========================================================================',
    `Dosya       : ${SF2_FILENAME}`,
    'Format      : SoundFont 2.01 (RIFF sfbk · 44.1 kHz 16-bit PCM)',
    'Uyumluluk   : FluidSynth, FL Studio, MuseScore, Polyphone, Ableton, Godot, Unity',
    '',
    'BANK 0 — MELODIK ENSTRUMANLAR (19 ENSTRUMAN · DERS 1–15):',
    ...MELODIC_SPECS.map(
      (m) =>
        `  Bank 000 : Prog ${String(m.presetNum).padStart(3, '0')} -> ${m.presetName}${
          m.gmAliasPreset !== undefined ? `  (GM Alias: Prog ${m.gmAliasPreset})` : ''
        }`
    ),
    '',
    'BANK 128 — DAVUL & PERKUSYON KITLERI (AYRICA BANK 0 PROG 110–120):',
    ...DRUM_KITS.map((k) => {
      const notes = k.keyMap
        .slice(0, 8)
        .map((km) => `${km.key}=${km.percId}`)
        .join(', ');
      const suffix = k.keyMap.length > 8 ? ` (+${k.keyMap.length - 8} ses daha)` : '';
      return `  Bank 128 : Prog ${String(k.kitNum).padStart(3, '0')} (Bank 0:${110 + k.kitNum}) -> ${k.name} [${notes}${suffix}]`;
    }),
    '',
  ];
  return lines.join('\r\n');
}

export function getSf2CatalogSummary(): Sf2MetadataSummary {
  const gmAliasCount = MELODIC_SPECS.filter((m) => m.gmAliasPreset !== undefined).length;
  return {
    filename: SF2_FILENAME,
    totalPresets: MELODIC_SPECS.length + gmAliasCount + DRUM_KITS.length * 2,
    totalInstruments: MELODIC_SPECS.length + DRUM_KITS.length,
    totalPercussionVoices: PERCUSSION_SPECS.length,
    totalMelodicInstruments: MELODIC_SPECS.length,
    sampleRate: SF2_SAMPLE_RATE,
    presetListText: buildSf2PresetMapGuide(),
  };
}

/**
 * Renders EVERY drum, percussion, synth, string, and distorted guitar sound across all 7 lessons
 * via Web Audio OfflineAudioContext and compiles them into a single SoundFont 2.01 (.sf2) file.
 */
export async function renderAllLessonsSoundFontSf2(
  onProgress?: (percent: number, label: string) => void
): Promise<Uint8Array> {
  const samples: Sf2SampleEntry[] = [];
  const percSampleIndexMap = new Map<string, number>();

  const totalMelodicSamples = MELODIC_SPECS.reduce((acc, m) => acc + m.sampleNotes.length, 0);
  const totalRenderSteps = PERCUSSION_SPECS.length + totalMelodicSamples;
  let completed = 0;

  const report = (label: string) => {
    if (onProgress) {
      const pct = Math.min(99, Math.round((completed / totalRenderSteps) * 96));
      onProgress(pct, label);
    }
  };

  // 1) Render all 33 unique percussion & FX samples from Lessons 1–7
  for (const spec of PERCUSSION_SPECS) {
    report(`Perküsyon örnekleniyor (${completed + 1}/${PERCUSSION_SPECS.length})...`);
    const pcm = await renderOneShotSample(spec.render, spec.durationSec, 0.9);
    const sampleIdx = samples.length;
    samples.push({
      name: spec.sampleName,
      pcm,
      sampleRate: SF2_SAMPLE_RATE,
      originalKey: 60,
    });
    percSampleIndexMap.set(spec.id, sampleIdx);
    completed++;
  }

  // 2) Render all 14 multisampled melodic instruments from Lessons 1–7
  const instruments: Sf2InstrumentDef[] = [];
  const presets: Sf2PresetDef[] = [];

  for (const m of MELODIC_SPECS) {
    const zones: Sf2InstrumentZone[] = [];
    const sortedNotes = [...m.sampleNotes].sort((a, b) => a - b);

    for (let i = 0; i < sortedNotes.length; i++) {
      const rootKey = sortedNotes[i];
      report(`${m.instName} örnekleniyor (${Math.round((completed / totalRenderSteps) * 100)}%)...`);

      const pcm = await renderOneShotSample(
        (ctx, dest) =>
          triggerCh3Note(ctx, dest, m.id, rootKey, 0.002, m.noteDurationSec, m.velocity),
        m.renderDurationSec,
        0.84
      );
      const sampleIndex = samples.length;
      samples.push({
        name: `${m.instName.slice(0, 15)}_${rootKey}`,
        pcm,
        sampleRate: SF2_SAMPLE_RATE,
        originalKey: rootKey,
      });

      const loKey = i === 0 ? 0 : Math.floor((sortedNotes[i - 1] + rootKey) / 2) + 1;
      const hiKey =
        i === sortedNotes.length - 1 ? 127 : Math.floor((rootKey + sortedNotes[i + 1]) / 2);

      zones.push({
        loKey,
        hiKey,
        rootKey,
        sampleIndex,
        releaseSec: m.releaseSec,
      });
      completed++;
    }

    const instIndex = instruments.length;
    instruments.push({ name: m.instName, zones });

    // Primary lesson-ordered preset (Bank 0, Prog 0..13)
    presets.push({
      name: m.presetName,
      bank: 0,
      preset: m.presetNum,
      instrumentIndex: instIndex,
    });

    // Optional GM program alias pointing to the exact same instrument (zero extra sample bytes!)
    if (m.gmAliasPreset !== undefined && m.gmAliasName) {
      presets.push({
        name: m.gmAliasName,
        bank: 0,
        preset: m.gmAliasPreset,
        instrumentIndex: instIndex,
      });
    }
  }

  // 3) Assemble all 8 Drum/Percussion Kit instruments (Master Kit + Lesson 1..7 Kits)
  for (const kit of DRUM_KITS) {
    const zones: Sf2InstrumentZone[] = [];
    for (const km of kit.keyMap) {
      const sampleIndex = percSampleIndexMap.get(km.percId);
      if (sampleIndex === undefined) continue;
      zones.push({
        loKey: km.key,
        hiKey: km.key,
        rootKey: km.key,
        sampleIndex,
        releaseSec: 2.2, // Let drum one-shots decay naturally even on short MIDI triggers
      });
    }

    const instIndex = instruments.length;
    instruments.push({ name: kit.name, zones });

    // Standard General MIDI Drum Bank (Bank 128, Prog 0..7)
    presets.push({
      name: kit.name,
      bank: 128,
      preset: kit.kitNum,
      instrumentIndex: instIndex,
    });

    // Bank 0 Mirror (Prog 110..117) for single-bank MIDI players & DAWs
    presets.push({
      name: `Kit ${kit.name}`.slice(0, 20),
      bank: 0,
      preset: 110 + kit.kitNum,
      instrumentIndex: instIndex,
    });
  }

  onProgress?.(98, 'SF2 ikili dosyası derleniyor...');

  const sf2Bytes = buildSf2Binary({
    bankName: 'Anadolu Ritim Studyosu 15-Ders',
    comment:
      '15 Lessons Full SoundFont (Lessons 1-15: Anatolian Hicaz, Hurricane Electro, Reptile Techno, Kombat Arena, Kombat New Beat, Reptile Control Goa, Tower Encounter Metal, Fur Elise, Donence Keyboard, Ode to Joy, Minuet in G, Gymnopedie No.1, Canon in D, Prelude in C, Flower in a Hurricane). Bank 0 Prog 0-18 Melodic, Bank 128 Prog 0-10 Drum Kits.',
    samples,
    instruments,
    presets,
  });

  onProgress?.(100, 'Tamamlandı');
  return sf2Bytes;
}
