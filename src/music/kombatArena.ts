import {
  assignErgonomicFingers,
  buildSections,
  computeHandMidiBounds,
  makeCh1VoiceMeta,
  PercussionBuilder,
  RawMelodicNote,
} from './pedagogyHelpers';
import { Ch1VoiceMeta, CompositionData } from './types';

const BPM = 132;
const TOTAL_BARS = 24;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 96 beats
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 43.64 sn

const KOMBAT_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'ebmKick',
    label: 'EBM Arena Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: '132 BPM sert 90’lar Euro-tekno bas davul',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'ebmClap',
    label: 'EBM Metal Clap',
    shortLabel: 'CLAP',
    midiChannel: 2,
    midiNote: 39,
    role: 'Sol el endüstriyel rave alkış vurgusu',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'ebmSnare',
    label: '90s Rave Snare',
    shortLabel: 'SNARE',
    midiChannel: 3,
    midiNote: 38,
    role: 'Sağ el gür gated rave trampet & dövüş atakları',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'ebmHat',
    label: 'Euro-Techno Hat',
    shortLabel: 'HAT',
    midiChannel: 4,
    midiNote: 42,
    role: 'Sağ el keskin ara vuruş ve 16’lık tekno zil',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Arena Çağrısı',
    subtitle: 'Orchestra Hit, Arena Gong ve La Minör staccato açılış teması',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — Am–C–G–F Marş',
    subtitle: 'Tam 4-pad EBM ritmi ve ikonik dövüş marşı ana riff’i',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Bölüm B — Karşı Melodi',
    subtitle: 'Çağrı-cevap synth brass ve yüksek enerjili EBM oktav bas',
    startBar: 9,
    endBar: 12,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Yarı Tempo Gerilim',
    subtitle: 'Dramatik arena duraksaması, gong çarpmaları ve final yükselişi',
    startBar: 13,
    endBar: 16,
  },
  {
    id: 'C',
    label: 'Bölüm C — Final Round Overdrive',
    subtitle: 'Üst oktav synth saldırısı, yoğun 4 pad ve seri trampet tırmanışı',
    startBar: 17,
    endBar: 23,
  },
  {
    id: 'FINAL',
    label: 'Final',
    subtitle: 'La Minör Orchestra Hit + Arena Gong zafer kapanışı',
    startBar: 24,
    endBar: 24,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(KOMBAT_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS - 1; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isBreak = bar >= 12 && bar < 15;
    const isBreakBuild = bar === 15;
    const isFinalBuild = bar === 22;

    if (isBreak) {
      // Half-time dramatic battle tension
      pb.hit1('ebmKick', b + 0.0, 1.0, 0.38);
      pb.hit1('ebmKick', b + 1.5, 0.88, 0.28);
      pb.hit1('ebmSnare', b + 2.0, 0.96, 0.28);
      pb.hit1('ebmClap', b + 2.0, 0.9, 0.24);
      pb.hit1('ebmHat', b + 0.5, 0.72, 0.18);
      pb.hit1('ebmHat', b + 2.5, 0.78, 0.18);

      if (bar === 12) {
        pb.hit2('gongCrash', 49, b + 0.0, 0.96, 1.0);
        pb.hit2('orchHit', 55, b + 0.0, 0.96, 0.45);
      }
      if (bar === 14) {
        pb.hit2('orchHit', 55, b + 0.0, 0.9, 0.35);
        pb.hit2('orchHit', 55, b + 2.0, 0.94, 0.35);
      }
      pb.hit2('arcadePerc', 56, b + 1.0, 0.65, 0.14);
      pb.hit2('arcadePerc', 56, b + 3.0, 0.72, 0.14);
    } else if (isBreakBuild) {
      // Bar 16 Pre-Overdrive Build
      for (const s of [0, 1, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
        pb.hit1('ebmSnare', b + s, 0.8 + (s / 4) * 0.2, 0.14);
      }
      pb.hit1('ebmKick', b + 0.0, 1.0, 0.32);
      pb.hit1('ebmKick', b + 1.0, 0.96, 0.32);
      pb.hit1('ebmClap', b + 3.0, 0.94, 0.2);
      pb.hit1('ebmClap', b + 3.5, 0.98, 0.2);
      pb.hit2('orchHit', 55, b + 0.0, 0.94, 0.35);
      pb.hit2('orchHit', 55, b + 2.0, 0.98, 0.35);
    } else {
      for (const s of [0, 1, 2]) pb.hit1('ebmKick', b + s, 1.0, 0.34);
      if (!isFinalBuild) pb.hit1('ebmKick', b + 3, 0.96, 0.34);
      if (bar % 4 === 1 && !isFinalBuild) pb.hit1('ebmKick', b + 3.5, 0.88, 0.22);

      if (!isFinalBuild) {
        pb.hit1('ebmSnare', b + 1.0, isIntro ? 0.86 : 0.96, 0.24);
        pb.hit1('ebmSnare', b + 3.0, isIntro ? 0.9 : 1.0, 0.24);
        if (!isIntro) {
          pb.hit1('ebmClap', b + 1.0, 0.84, 0.22);
          pb.hit1('ebmClap', b + 3.0, 0.9, 0.22);
          if (bar >= 16 && bar % 2 === 1) pb.hit1('ebmClap', b + 3.5, 0.82, 0.18);
        }
        if (bar === 3 || bar === 7 || bar === 11 || bar === 19) {
          pb.hit1('ebmSnare', b + 3.5, 0.86, 0.16);
          pb.hit1('ebmSnare', b + 3.75, 0.96, 0.16);
        }
      } else {
        for (const s of [1, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
          pb.hit1('ebmSnare', b + s, 0.88 + (s / 4) * 0.12, 0.14);
        }
      }

      for (const s of [0.5, 1.5, 2.5, 3.5]) pb.hit1('ebmHat', b + s, 0.9, 0.22);
      if (!isIntro) {
        pb.hit1('ebmHat', b + 0.75, 0.56, 0.12);
        pb.hit1('ebmHat', b + 2.75, 0.58, 0.12);
      }
      if (bar >= 16 && !isFinalBuild) {
        pb.hit1('ebmHat', b + 1.75, 0.64, 0.12);
        pb.hit1('ebmHat', b + 3.75, 0.68, 0.12);
      }

      // Ch2 Arena Orchestra Hit & Gong Dynamics
      if (bar === 0 || bar === 4 || bar === 8 || bar === 16 || bar === 20) {
        pb.hit2('orchHit', 55, b + 0.0, 0.98, 0.45);
        pb.hit2('gongCrash', 49, b + 0.0, 0.92, 0.78);
      } else if (bar % 4 === 2) {
        pb.hit2('orchHit', 55, b + 0.0, 0.84, 0.4);
      }
      if (bar === 3 || bar === 7 || bar === 11 || bar === 19) {
        pb.hit2('orchHit', 55, b + 2.5, 0.88, 0.32);
        pb.hit2('orchHit', 55, b + 3.5, 0.95, 0.34);
      }
      if (isFinalBuild) {
        pb.hit2('orchHit', 55, b + 0.0, 0.94, 0.35);
        pb.hit2('orchHit', 55, b + 1.5, 0.96, 0.35);
        pb.hit2('orchHit', 55, b + 3.0, 1.0, 0.35);
      }
      const percSteps = isIntro ? [0.75, 1.5, 2.75, 3.5] : [0.5, 0.75, 1.5, 2.5, 2.75, 3.5];
      for (const s of percSteps) {
        pb.hit2('arcadePerc', 56, b + s, s === 1.5 || s === 3.5 ? 0.76 : 0.58, 0.14);
      }
    }
  }

  // FINAL Bar 24
  const fin = 23 * 4;
  pb.hit1('ebmKick', fin, 1.0, 0.55);
  pb.hit1('ebmSnare', fin, 0.98, 0.45);
  pb.hit1('ebmClap', fin, 0.96, 0.45);
  pb.hit1('ebmHat', fin, 0.95, 0.45);
  pb.hit2('orchHit', 55, fin, 1.0, 1.0);
  pb.hit2('gongCrash', 49, fin, 1.0, 1.6);

  return pb;
}

type NoteTuple = [number, number, number, number];

function buildMelodicChannels() {
  const rhRaw: RawMelodicNote[] = [];
  const lhRaw: RawMelodicNote[] = [];

  const addRH = (bar: number, notes: NoteTuple[], addOctaveAccent = false) => {
    for (const [off, dur, midi, vel] of notes) {
      rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
      if (addOctaveAccent && (off === 0 || off === 2)) {
        rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi + 12, velocity: vel * 0.74 });
      }
    }
  };

  const themeAm: NoteTuple[] = [[0, 0.35, 69, 0.98], [0.5, 0.35, 69, 0.92], [1, 0.35, 72, 0.96], [1.5, 0.35, 69, 0.92], [2, 0.35, 74, 0.98], [2.5, 0.35, 69, 0.92], [3, 0.35, 76, 0.98], [3.5, 0.35, 74, 0.94]];
  const themeC: NoteTuple[] = [[0, 0.35, 72, 0.98], [0.5, 0.35, 72, 0.92], [1, 0.35, 76, 0.96], [1.5, 0.35, 72, 0.92], [2, 0.35, 79, 0.98], [2.5, 0.35, 72, 0.92], [3, 0.35, 76, 0.96], [3.5, 0.35, 74, 0.92]];
  const themeG: NoteTuple[] = [[0, 0.35, 67, 0.96], [0.5, 0.35, 67, 0.9], [1, 0.35, 71, 0.96], [1.5, 0.35, 67, 0.9], [2, 0.35, 72, 0.96], [2.5, 0.35, 67, 0.9], [3, 0.35, 74, 0.98], [3.5, 0.35, 72, 0.94]];
  const themeF: NoteTuple[] = [[0, 0.35, 65, 0.96], [0.5, 0.35, 65, 0.9], [1, 0.35, 69, 0.96], [1.5, 0.35, 65, 0.9], [2, 0.35, 72, 0.98], [2.5, 0.35, 65, 0.92], [3, 0.35, 72, 0.98], [3.5, 0.35, 71, 0.96]];

  const anthem1: NoteTuple[] = [[0, 0.22, 69, 1.0], [0.25, 0.22, 69, 0.86], [0.5, 0.35, 72, 0.96], [1, 0.35, 74, 0.96], [1.5, 0.22, 76, 0.98], [1.75, 0.22, 74, 0.9], [2, 0.35, 72, 0.96], [2.5, 0.35, 71, 0.92], [3, 0.35, 69, 0.98], [3.5, 0.35, 76, 0.96]];
  const anthem2: NoteTuple[] = [[0, 0.35, 72, 0.98], [0.5, 0.22, 74, 0.9], [0.75, 0.22, 76, 0.94], [1, 0.35, 79, 1.0], [1.5, 0.35, 76, 0.94], [2, 0.35, 81, 1.0], [2.5, 0.35, 79, 0.96], [3, 0.35, 76, 0.96], [3.5, 0.35, 74, 0.92]];
  const anthem3: NoteTuple[] = [[0, 0.22, 79, 0.98], [0.25, 0.22, 79, 0.88], [0.5, 0.35, 76, 0.94], [1, 0.35, 74, 0.96], [1.5, 0.35, 72, 0.94], [2, 0.35, 74, 0.98], [2.5, 0.35, 76, 0.96], [3, 0.35, 74, 0.96], [3.5, 0.35, 71, 0.94]];
  const anthem4: NoteTuple[] = [[0, 0.35, 77, 0.98], [0.5, 0.35, 76, 0.94], [1, 0.35, 74, 0.96], [1.5, 0.35, 72, 0.94], [2, 0.22, 74, 0.96], [2.25, 0.22, 76, 0.96], [2.5, 0.35, 77, 0.98], [3, 0.35, 76, 0.98], [3.5, 0.35, 79, 1.0]];

  // Dramatic half-time bridge (Bars 13-16)
  const brk1: NoteTuple[] = [[0, 1.4, 69, 0.94], [1.5, 0.9, 72, 0.92], [2.5, 1.4, 76, 0.96]];
  const brk2: NoteTuple[] = [[0, 1.4, 74, 0.94], [1.5, 0.9, 72, 0.92], [2.5, 1.4, 71, 0.94]];
  const brk3: NoteTuple[] = [[0, 0.9, 72, 0.94], [1.0, 0.9, 74, 0.95], [2.0, 0.9, 76, 0.96], [3.0, 0.9, 79, 0.98]];
  const brk4: NoteTuple[] = [[0, 0.45, 77, 0.96], [0.5, 0.45, 76, 0.94], [1.0, 0.45, 77, 0.96], [1.5, 0.45, 79, 0.98], [2.0, 0.45, 81, 1.0], [2.5, 0.45, 79, 0.98], [3.0, 0.45, 83, 1.0], [3.5, 0.45, 83, 1.0]];

  const climax1: NoteTuple[] = [[0, 0.35, 81, 1.0], [0.5, 0.22, 81, 0.9], [0.75, 0.22, 84, 0.96], [1, 0.35, 81, 0.98], [1.5, 0.35, 79, 0.94], [2, 0.35, 81, 1.0], [2.5, 0.22, 79, 0.92], [2.75, 0.22, 76, 0.94], [3, 0.35, 79, 0.98], [3.5, 0.35, 76, 0.96]];
  const climax2: NoteTuple[] = [[0, 0.35, 84, 1.0], [0.5, 0.35, 81, 0.96], [1, 0.35, 79, 0.98], [1.5, 0.35, 76, 0.94], [2, 0.22, 79, 0.98], [2.25, 0.22, 81, 0.98], [2.5, 0.35, 84, 1.0], [3, 0.35, 83, 0.98], [3.5, 0.35, 79, 0.96]];
  const climax3: NoteTuple[] = [[0, 0.35, 79, 0.98], [0.5, 0.22, 76, 0.92], [0.75, 0.22, 74, 0.94], [1, 0.35, 79, 0.98], [1.5, 0.35, 77, 0.96], [2, 0.35, 76, 0.98], [2.5, 0.35, 74, 0.94], [3, 0.35, 72, 0.96], [3.5, 0.35, 74, 0.96]];
  const climaxEnd: NoteTuple[] = [[0, 0.22, 77, 0.98], [0.25, 0.22, 76, 0.92], [0.5, 0.22, 74, 0.94], [0.75, 0.22, 76, 0.96], [1, 0.22, 77, 0.98], [1.25, 0.22, 79, 0.98], [1.5, 0.35, 81, 1.0], [2, 0.35, 79, 0.98], [2.5, 0.35, 79, 0.98], [3, 0.35, 83, 1.0], [3.5, 0.35, 83, 1.0]];

  // Bars 1-4: Giriş (clean main theme)
  [themeAm, themeC, themeG, themeF].forEach((n, i) => addRH(i, n));
  // Bars 5-8: Bölüm A (anthem expansion)
  [anthem1, anthem2, anthem3, anthem4].forEach((n, i) => addRH(4 + i, n));
  // Bars 9-12: Bölüm B (octave-accented reprise)
  [themeAm, themeC, themeG, themeF].forEach((n, i) => addRH(8 + i, n, true));
  // Bars 13-16: Köprü
  [brk1, brk2, brk3, brk4].forEach((n, i) => addRH(12 + i, n));
  // Bars 17-23: Bölüm C Overdrive
  [climax1, climax2, climax3, anthem4, climax1, climax2, climaxEnd].forEach((n, i) => addRH(16 + i, n));

  // Final Bar 24 Am victory chord
  addRH(23, [
    [0.0, 3.4, 69, 1.0],
    [0.0, 3.4, 76, 0.9],
    [0.0, 3.4, 81, 0.95],
  ]);

  // --- LEFT HAND (KANAL 3 — BELGIAN EBM OCTAVE BASS) ---
  const bassRoots = [
    45, 48, 43, 41, // 1-4: Giris
    45, 48, 43, 41, // 5-8: A
    45, 48, 43, 41, // 9-12: B
    45, 43, 41, 40, // 13-16: Köprü (Am -> G -> F -> E dominant push)
    45, 48, 43, 41, // 17-20: C1
    45, 43, 40,     // 21-23: C2 -> E dominant surge
  ];

  bassRoots.forEach((root, barIdx) => {
    const b = barIdx * 4;
    const oct = root + 12;

    if (barIdx >= 12 && barIdx < 15) {
      lhRaw.push({ timeBeat: b + 0.0, durationBeat: 1.4, midiNote: root, velocity: 0.92 });
      lhRaw.push({ timeBeat: b + 1.5, durationBeat: 0.45, midiNote: oct, velocity: 0.86 });
      lhRaw.push({ timeBeat: b + 2.0, durationBeat: 1.8, midiNote: root, velocity: 0.9 });
    } else if (barIdx === 15 || barIdx === 22) {
      for (let s = 0; s < 16; s++) {
        const note = s < 8 ? (s % 2 === 0 ? 40 : 52) : s % 2 === 0 ? 43 : 55;
        lhRaw.push({ timeBeat: b + s * 0.25, durationBeat: 0.2, midiNote: note, velocity: 0.84 + s * 0.01 });
      }
    } else {
      lhRaw.push({ timeBeat: b + 0.0, durationBeat: 0.22, midiNote: root, velocity: 0.94 });
      lhRaw.push({ timeBeat: b + 0.5, durationBeat: 0.35, midiNote: oct, velocity: 0.92 });
      lhRaw.push({ timeBeat: b + 1.0, durationBeat: 0.22, midiNote: root, velocity: 0.86 });
      lhRaw.push({ timeBeat: b + 1.5, durationBeat: 0.35, midiNote: oct, velocity: 0.92 });
      lhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.22, midiNote: root, velocity: 0.94 });
      lhRaw.push({ timeBeat: b + 2.5, durationBeat: 0.35, midiNote: oct, velocity: 0.92 });
      lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.22, midiNote: root, velocity: 0.88 });
      lhRaw.push({ timeBeat: b + 3.25, durationBeat: 0.2, midiNote: root, velocity: 0.74 });
      lhRaw.push({ timeBeat: b + 3.5, durationBeat: 0.35, midiNote: oct, velocity: 0.95 });
    }
  });

  lhRaw.push({ timeBeat: 23 * 4, durationBeat: 3.4, midiNote: 45, velocity: 1.0, finger: 5 });
  lhRaw.push({ timeBeat: 23 * 4, durationBeat: 3.4, midiNote: 57, velocity: 0.85, finger: 1 });

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'ebmBass', 'k_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'arenaLead', 'k_rh');

  return { ch3Events, ch4Events };
}

const perc = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicChannels();
const lhBounds = computeHandMidiBounds(ch3Events, 39, 61);
const rhBounds = computeHandMidiBounds(ch4Events, 64, 91);

export const KOMBAT_ARENA_COMPOSITION: CompositionData = {
  id: 'kombat-arena-132',
  shortTabLabel: 'Ders 4 · Kombat Arena Theme (132 BPM)',
  title: 'Kombat Arena Theme — 132 BPM 4 Kanallı Euro-Tekno Marşı',
  description:
    '43.64 saniyelik tam formlu 90’lar Euro-Tekno dövüş arenası marşı. 4 padli EBM davul (Kick, Clap, Gated Snare, Hat), Orchestra Hit & Arena Gong arka fonu, ayrı Sol El EBM Oktav Bas ve Sağ El Arcade Synth Brass.',
  referenceNote: 'Referans tarz: Mortal Kombat Ana Tema (90’lar Euro-Tekno / EBM) · 132 BPM · La Minör (Am)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Euro-Tekno',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'La Minör (A – B – C – D – E – F – G)',
  scaleShortLabel: 'La Minör (Am)',
  scalePitchClasses: [9, 11, 0, 2, 4, 5, 7],
  tonicPitchClass: 9,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: KOMBAT_CH1_VOICES,
  ch1Events: perc.ch1,
  ch2Events: perc.ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'Öğretici Perküsyon (4 Pad)',
      instruments: 'EBM Arena Kick · EBM Metal Clap · 90s Rave Snare · Euro Hat',
      roleDescription:
        'Sol 1–2 ve Sağ 1–2 el işaretli 4 padli 132 BPM Euro-Tekno davul kanalı.',
      wavFilename: '01_kombat_k1_perkusyon_132bpm.wav',
      midiFilename: '01_kombat_k1_4pad_perkusyon_132bpm.mid',
      midiTrackTitle: 'Kombat Arena Theme - Kanal 1 (4 Pad Perkusyon)',
    },
    ch2: {
      title: 'Arka Fon Orchestra Hit & Gong',
      instruments: '90s Orchestra Hit · Arena Gong Crash · Arcade Perc',
      roleDescription:
        'Bölüm girişlerinde, yarı-tempo köprüde ve finalde vuran dinamik Orchestra Hit & Gong katmanı.',
      wavFilename: '02_kombat_k2_arkafon_132bpm.wav',
      midiTrackName: 'Ch5 - Orchestra Hit, Arena Gong & Arcade Perc',
    },
    ch3: {
      title: 'Sol El / Bas (EBM Bass)',
      instruments: 'Belgian EBM Octave Bass (Am)',
      roleDescription:
        'Sol el Key Piano Roll için 1–5 parmak numaralı pompalayan EBM oktav bas hattı.',
      instrumentLabel: 'EBM Octave Bass (Sol El)',
      instrument: 'ebmBass',
      midiProgram: 38,
      midiTrackName: 'Ch6 - Sol El Belgian EBM Octave Bass',
      wavFilename: '03_kombat_k3_solel_ebmbas_132bpm.wav',
      midiFilename: '03_kombat_k3_solel_ebmbas_132bpm.mid',
      midiTrackTitle: 'Kombat Arena Theme - Kanal 3 Sol El EBM Bass MIDI',
    },
    ch4: {
      title: 'Sağ El / Melodi (Arcade Brass)',
      instruments: '90s Arcade Synth Brass Lead (Am)',
      roleDescription:
        'Sağ el Key Piano Roll için 1–5 parmak numaralı staccato tekno synth brass marşı.',
      instrumentLabel: 'Arcade Synth Brass (Sağ El)',
      instrument: 'arenaLead',
      midiProgram: 62,
      midiTrackName: 'Ch7 - Sag El 90s Arcade Synth Brass Lead',
      wavFilename: '04_kombat_k4_sagel_brass_132bpm.wav',
      midiFilename: '04_kombat_k4_sagel_brass_132bpm.mid',
      midiTrackTitle: 'Kombat Arena Theme - Kanal 4 Sag El Synth Brass MIDI',
    },
    mixWavFilename: '00_kombat_arena_birlesik_miks_132bpm.wav',
    fullMidiFilename: '00_kombat_arena_tum_kanallar_132bpm.mid',
    fullMidiTitle: 'Kombat Arena Theme 132 BPM - Birlesik 4 Kanal Tam Parca',
    zipFilename: 'kombat_arena_132bpm_4kanal_paket.zip',
  },
};
