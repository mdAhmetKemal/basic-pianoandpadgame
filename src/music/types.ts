export type StemId = 'ch1' | 'ch2' | 'ch3' | 'ch4';

export type HandSlot = 'L1' | 'L2' | 'R1' | 'R2';
export type HandSide = 'left' | 'right';
export type FingerNumber = 1 | 2 | 3 | 4 | 5;

export interface HandSlotMeta {
  slot: HandSlot;
  label: 'Sol 1' | 'Sol 2' | 'Sağ 1' | 'Sağ 2';
  fingerHint: string;
  handSide: HandSide;
  color: string;
}

export const HAND_SLOT_META: Record<HandSlot, HandSlotMeta> = {
  L1: {
    slot: 'L1',
    label: 'Sol 1',
    fingerHint: 'Sol İşaret',
    handSide: 'left',
    color: '#38BDF8',
  },
  L2: {
    slot: 'L2',
    label: 'Sol 2',
    fingerHint: 'Sol Orta',
    handSide: 'left',
    color: '#0EA5E9',
  },
  R1: {
    slot: 'R1',
    label: 'Sağ 1',
    fingerHint: 'Sağ İşaret',
    handSide: 'right',
    color: '#E59A2E',
  },
  R2: {
    slot: 'R2',
    label: 'Sağ 2',
    fingerHint: 'Sağ Orta',
    handSide: 'right',
    color: '#F59E0B',
  },
};

export const FINGER_LABELS_TR: Record<FingerNumber, string> = {
  1: '1 · Başparmak',
  2: '2 · İşaret',
  3: '3 · Orta',
  4: '4 · Yüzük',
  5: '5 · Serçe',
};

export type Ch1PercussionVoice =
  | 'dum'
  | 'tek'
  | 'zil'
  | 'darbukaSlap'
  | 'kick'
  | 'snare'
  | 'hihat'
  | 'electroClap'
  | 'raveKick'
  | 'raveSnare'
  | 'openHat'
  | 'closedHat909'
  | 'ebmKick'
  | 'ebmSnare'
  | 'ebmHat'
  | 'ebmClap'
  | 'metalKick'
  | 'metalSnare'
  | 'metalCrash'
  | 'metalHat'
  | 'woodblock'
  | 'softShaker'
  | 'triangleBell'
  | 'softRim'
  | 'rockKick'
  | 'sideStick'
  | 'rideCymbal'
  | 'rockSnare';

export type Ch2PercussionVoice =
  | 'davul'
  | 'bendir'
  | 'kasik'
  | 'clap'
  | 'tom'
  | 'shaker'
  | 'metalPerc'
  | 'raveRim'
  | 'ride909'
  | 'orchHit'
  | 'gongCrash'
  | 'arcadePerc'
  | 'tribalTom'
  | 'breakClap'
  | 'darbukaMetal'
  | 'anvilClang'
  | 'floorTom'
  | 'softTimpani'
  | 'pizzTick'
  | 'chimeBell'
  | 'bongoPerc'
  | 'surdoPerc'
  | 'rockCrash';

export type MelodicInstrument =
  | 'baglama'
  | 'ud'
  | 'synthLead'
  | 'synthBass'
  | 'raveLead'
  | 'acidBass'
  | 'arenaLead'
  | 'ebmBass'
  | 'newBeatLead'
  | 'phrygianBass'
  | 'goaLead'
  | 'goaAcidBass'
  | 'persianGuitar'
  | 'chugBass'
  | 'grandPiano'
  | 'pianoBass'
  | 'acousticGuitar'
  | 'anatolianOrgan'
  | 'acousticBass';

/** Alias kept for compatibility across synth/sf2 modules */
export type Ch3Instrument = MelodicInstrument;

export interface Ch1Event {
  id: string;
  timeBeat: number;
  durationBeat: number;
  voice: Ch1PercussionVoice;
  /** 1-indexed MIDI channel (1, 2, 3, or 4 — up to 4 teaching percussion pads) */
  midiChannel: 1 | 2 | 3 | 4;
  midiNote: number;
  velocity: number; // 0.0 - 1.0
  handSlot: HandSlot;
}

export interface Ch2Event {
  id: string;
  timeBeat: number;
  durationBeat: number;
  voice: Ch2PercussionVoice;
  /** 1-indexed MIDI channel 5 (Background Accompanying Percussion) */
  midiChannel: 5;
  midiNote: number;
  velocity: number; // 0.0 - 1.0
}

export interface MelodicEvent {
  id: string;
  timeBeat: number;
  durationBeat: number;
  instrument: MelodicInstrument;
  /** 'left' = Kanal 3 (Sol El / Bas, MIDI Ch 6), 'right' = Kanal 4 (Sağ El / Melodi, MIDI Ch 7) */
  hand: HandSide;
  /** Ergonomic piano finger number (1=Başparmak .. 5=Serçe) */
  finger: FingerNumber;
  midiChannel: 6 | 7;
  midiNote: number;
  velocity: number; // 0.0 - 1.0
}

/** Legacy alias for backward compatibility during transition */
export type Ch3Event = MelodicEvent;

export interface TrackSection {
  id: string;
  label: string;
  subtitle: string;
  startBar: number; // 1-indexed
  endBar: number; // inclusive
  startBeat: number;
  endBeat: number;
}

export interface Ch1VoiceMeta {
  voice: Ch1PercussionVoice;
  label: string;
  shortLabel: string;
  midiChannel: 1 | 2 | 3 | 4;
  midiNote: number;
  noteName: string;
  role: string;
  color: string;
  handSlot: HandSlot;
  handLabel: 'Sol 1' | 'Sol 2' | 'Sağ 1' | 'Sağ 2';
  handSide: HandSide;
}

export interface CompositionData {
  id: string;
  shortTabLabel: string;
  title: string;
  description: string;
  referenceNote?: string;
  bpm: number;
  timeSignatureNum: number;
  timeSignatureDen: number;
  styleLabel: string;
  totalBars: number;
  totalBeats: number;
  durationSec: number;
  scaleName: string;
  scaleShortLabel: string;
  scalePitchClasses: number[]; // pitch classes 0..11
  tonicPitchClass: number; // 0..11
  /** Left Hand (Kanal 3) Key Piano Roll MIDI pitch range */
  leftHandMinMidi: number;
  leftHandMaxMidi: number;
  /** Right Hand (Kanal 4) Key Piano Roll MIDI pitch range */
  rightHandMinMidi: number;
  rightHandMaxMidi: number;
  sections: TrackSection[];
  /** Up to 4 teaching percussion instruments mapped to Sol 1, Sol 2, Sağ 1, Sağ 2 */
  ch1VoiceMeta: Ch1VoiceMeta[];
  /** Kanal 1: Teaching Percussion (1-4 selectable instruments) */
  ch1Events: Ch1Event[];
  /** Kanal 2: Dynamic Section-Aware Background Percussion */
  ch2Events: Ch2Event[];
  /** Kanal 3: Left Hand / Bass Channel (MIDI Ch 6) with 1-5 fingerings */
  ch3Events: MelodicEvent[];
  /** Kanal 4: Right Hand / Melody Channel (MIDI Ch 7) with 1-5 fingerings */
  ch4Events: MelodicEvent[];
  /** Per-song 4-channel metadata & export naming */
  stems: {
    ch1: {
      title: string;
      instruments: string;
      roleDescription: string;
      wavFilename: string;
      midiFilename: string;
      midiTrackTitle: string;
    };
    ch2: {
      title: string;
      instruments: string;
      roleDescription: string;
      wavFilename: string;
      midiTrackName: string;
    };
    ch3: {
      title: string;
      instruments: string;
      roleDescription: string;
      instrumentLabel: string;
      instrument: MelodicInstrument;
      midiProgram: number;
      midiTrackName: string;
      wavFilename: string;
      midiFilename: string;
      midiTrackTitle: string;
    };
    ch4: {
      title: string;
      instruments: string;
      roleDescription: string;
      instrumentLabel: string;
      instrument: MelodicInstrument;
      midiProgram: number;
      midiTrackName: string;
      wavFilename: string;
      midiFilename: string;
      midiTrackTitle: string;
    };
    mixWavFilename: string;
    fullMidiFilename: string;
    fullMidiTitle: string;
    zipFilename: string;
  };
}

export interface StemMixerState {
  volume: number; // 0.0 - 1.0
  muted: boolean;
  soloed: boolean;
}

export type MixerState = Record<StemId, StemMixerState>;

export function getSecondsPerBeat(bpm: number): number {
  return 60 / bpm;
}

export function formatDurationSec(sec: number): string {
  return `${sec.toFixed(2)} sn`;
}

export function formatTimecodeDynamic(sec: number, maxSec: number): string {
  const clamped = Math.max(0, Math.min(maxSec, sec));
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_HICAZ = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

export function midiNoteToName(midi: number, useFlatBb = false): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${(useFlatBb ? NOTE_NAMES_HICAZ : NOTE_NAMES_SHARP)[pc]}${octave}`;
}

export function midiNoteToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function isInScale(midi: number, scalePitchClasses: number[]): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return scalePitchClasses.includes(pc);
}

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}
