import {
  assignErgonomicFingers,
  buildSections,
  computeHandMidiBounds,
  makeCh1VoiceMeta,
  PercussionBuilder,
  RawMelodicNote,
} from './pedagogyHelpers';
import { Ch1VoiceMeta, CompositionData } from './types';

/**
 * Ders 7: "Tower Encounter Metal — 94 BPM" (4 Kanallı Genişletilmiş Pedagojik Düzenleme)
 * 20 ölçü x 4 vuruş = 80 vuruş @ 94 BPM = 51.06 saniye.
 * Makam / Dizi: Fa# Frigyen / Minör Metal (F# – G – A – B – C# – D – E)
 */
const BPM = 94;
const TOTAL_BARS = 20;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 80
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 51.06 sn

const TOWER_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'metalKick',
    label: 'Double-Bass Metal Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: '94 BPM sert Nu-Metal çift bas davul ve dörtnala vuruşlar (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'metalSnare',
    label: 'Nu-Metal Crack Snare',
    shortLabel: 'SNARE',
    midiChannel: 2,
    midiNote: 38,
    role: 'Keskin metal trampet ve ağır dövüş atakları (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'metalHat',
    label: 'Half-Open Metal Hat',
    shortLabel: 'M-HAT',
    midiChannel: 3,
    midiNote: 42,
    role: 'Sert yarı-açık rock/metal 8’lik hi-hat akışı (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'metalCrash',
    label: 'China & Crash Zil',
    shortLabel: 'CRASH',
    midiChannel: 4,
    midiNote: 49,
    role: 'Bölüm başı ve zirve patlayıcı china/crash vurguları (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Mekanik Kule & Drop-F#',
    subtitle: 'Palm-mute Drop-F# chug rifleri, kule örsü ve Doğu Frigyen açılış',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — Savaşçı Kılıç Rifi',
    subtitle: 'Yüksek gain’li F# Frigyen elektro gitar melodisi, Fars darbukası ve çift bas',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Bölüm B — Fars Frigyen Varyasyon',
    subtitle: 'Geniş oktavlı Doğu metal ezgisi ve senkoplu floor-tom atakları',
    startBar: 9,
    endBar: 12,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Saat Kulesi Yarı-Zaman',
    subtitle: 'Ağır yarı-zamanlı kule davulları, demir örs vuruşları ve Fars darbuka solosu',
    startBar: 13,
    endBar: 15,
  },
  {
    id: 'C',
    label: 'Bölüm C — Çift Bas Saldırısı & Zirve',
    subtitle: '16’lık seri metal gitar saldırısı, china crash ve tam güç çift bas davul',
    startBar: 16,
    endBar: 18,
  },
  {
    id: 'FINAL',
    label: 'Final — F#5 Power-Chord & Örs',
    subtitle: 'Trampet + floor-tom yükselişi ve görkemli F#5 + China Crash kapanışı',
    startBar: 19,
    endBar: 20,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(TOWER_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isA = bar >= 4 && bar < 8;
    const isB = bar >= 8 && bar < 12;
    const isBridge = bar >= 12 && bar < 15;
    const isC = bar >= 15 && bar < 18;
    const isBuild = bar === 18;
    const isFinal = bar === 19;

    if (isFinal) {
      pb.hit1('metalKick', b, 1.0, 0.5);
      pb.hit1('metalSnare', b, 1.0, 0.45);
      pb.hit1('metalHat', b, 0.85, 0.25);
      pb.hit1('metalCrash', b, 1.0, 1.4);
      pb.hit2('anvilClang', 49, b, 1.0, 2.0);
      pb.hit2('floorTom', 43, b, 1.0, 0.7);
      continue;
    }

    // === KANAL 1: 4-PAD NU-METAL DRUMS ===
    if (isIntro) {
      const kickSteps = bar < 2 ? [0, 2, 6, 8, 10, 14] : [0, 2, 3, 6, 8, 10, 14];
      for (const s of kickSteps) pb.hit1('metalKick', b + s * 0.25, s === 0 || s === 8 ? 1.0 : 0.88, 0.2);

      pb.hit1('metalSnare', b + 1, 0.96, 0.24);
      pb.hit1('metalSnare', b + 3, 1.0, 0.24);
      if (bar === 3) {
        pb.hit1('metalSnare', b + 3.5, 0.9, 0.16);
        pb.hit1('metalSnare', b + 3.75, 0.98, 0.16);
      }

      for (let s = 0; s < 16; s += 2) {
        if (s === 0 && (bar === 0 || bar === 2)) pb.hit1('metalCrash', b, 0.98, 0.7);
        else pb.hit1('metalHat', b + s * 0.25, s % 4 === 0 ? 0.84 : 0.72, 0.18);
      }
    } else if (isA || isB) {
      const kickSteps =
        bar % 2 === 0 ? [0, 2, 3, 6, 8, 10, 11, 14] : [0, 2, 3, 6, 8, 9, 10, 14, 15];
      for (const s of kickSteps) pb.hit1('metalKick', b + s * 0.25, s === 0 || s === 8 ? 1.0 : 0.9, 0.2);

      pb.hit1('metalSnare', b + 1, 0.98, 0.24);
      pb.hit1('metalSnare', b + 3, 1.0, 0.24);
      if (bar === 7 || bar === 11) {
        pb.hit1('metalSnare', b + 3.5, 0.92, 0.16);
        pb.hit1('metalSnare', b + 3.75, 1.0, 0.16);
      }

      for (let s = 0; s < 16; s += 2) {
        if (s === 0 && (bar === 4 || bar === 8 || bar === 10)) {
          pb.hit1('metalCrash', b, 0.98, 0.75);
        } else if (s === 8 && (bar === 6 || bar === 10)) {
          pb.hit1('metalCrash', b + 2, 0.94, 0.6);
        } else {
          pb.hit1('metalHat', b + s * 0.25, s % 4 === 0 ? 0.86 : 0.74, 0.18);
        }
      }
    } else if (isBridge) {
      // Heavy half-time clocktower bridge (Bars 13-15)
      pb.hit1('metalKick', b + 0, 1.0, 0.34);
      pb.hit1('metalKick', b + 0.75, 0.88, 0.22);
      pb.hit1('metalKick', b + 1.5, 0.92, 0.24);
      pb.hit1('metalKick', b + 2.75, 0.94, 0.24);

      pb.hit1('metalSnare', b + 2, 1.0, 0.3);
      if (bar === 14) {
        pb.hit1('metalSnare', b + 3, 0.92, 0.2);
        pb.hit1('metalSnare', b + 3.5, 0.96, 0.18);
        pb.hit1('metalSnare', b + 3.75, 1.0, 0.16);
      }
      for (let q = 0; q < 4; q++) {
        if (q === 0) pb.hit1('metalCrash', b, 0.94, 0.75);
        else pb.hit1('metalHat', b + q, 0.76, 0.22);
      }
    } else if (isC) {
      // Blistering double-bass metal climax (Bars 16-18)
      const kickSteps = [0, 1, 2, 3, 6, 8, 9, 10, 11, 14, 15];
      for (const s of kickSteps) pb.hit1('metalKick', b + s * 0.25, s % 4 === 0 ? 1.0 : 0.9, 0.18);

      pb.hit1('metalSnare', b + 1, 0.98, 0.24);
      pb.hit1('metalSnare', b + 3, 1.0, 0.24);
      if (bar === 17) pb.hit1('metalSnare', b + 3.75, 0.96, 0.15);

      for (let s = 0; s < 16; s += 2) {
        if (s === 0 || s === 8) pb.hit1('metalCrash', b + s * 0.25, 0.96, 0.65);
        else pb.hit1('metalHat', b + s * 0.25, 0.8, 0.18);
      }
    } else if (isBuild) {
      // Bar 19 thunderous snare + double-kick build
      for (const s of [0, 2, 4, 6, 8, 9, 10, 11, 12, 14]) {
        pb.hit1('metalKick', b + s * 0.25, 0.95, 0.18);
      }
      for (const s of [4, 8, 10, 12, 13, 14, 15]) {
        pb.hit1('metalSnare', b + s * 0.25, 0.86 + (s / 15) * 0.14, 0.14);
      }
      pb.hit1('metalCrash', b + 0, 0.98, 0.7);
      pb.hit1('metalCrash', b + 2, 0.98, 0.65);
    }

    // === KANAL 2: SECTION-AWARE BACKGROUND (Persian Darbuka, Anvil, Floor Tom) ===
    if (isIntro) {
      // Sparse atmospheric clocktower anvil + light Persian percussion
      if (bar === 0 || bar === 2) pb.hit2('anvilClang', 49, b + 0, 0.92, 0.75);
      for (const s of [0, 6, 10, 14]) pb.hit2('darbukaMetal', 60, b + s * 0.25, 0.78, 0.16);
      if (bar === 3) {
        pb.hit2('floorTom', 43, b + 2.75, 0.88, 0.22);
        pb.hit2('floorTom', 43, b + 3.25, 0.94, 0.22);
      }
    } else if (isA || isB) {
      const groove: [number, number][] =
        bar % 2 === 0
          ? [[0, 0.74], [2, 0.9], [3, 0.68], [6, 0.92], [8, 0.76], [10, 0.88], [14, 0.94], [15, 0.86]]
          : [[0, 0.74], [2, 0.92], [6, 0.88], [7, 0.72], [8, 0.76], [10, 0.94], [13, 0.72], [14, 0.9], [15, 0.96]];
      for (const [s, v] of groove) pb.hit2('darbukaMetal', 60, b + s * 0.25, v, 0.16);
      if (bar === 4 || bar === 8) pb.hit2('anvilClang', 49, b + 0, 0.95, 0.75);
      if (bar === 6 || bar === 10) pb.hit2('anvilClang', 49, b + 3, 0.8, 0.5);
      if (bar === 7 || bar === 11) {
        pb.hit2('floorTom', 43, b + 2.75, 0.9, 0.24);
        pb.hit2('floorTom', 43, b + 3.25, 0.96, 0.24);
      }
    } else if (isBridge) {
      // Prominent Persian Tombak solo pattern + heavy clocktower anvil on beat 1 & 3
      const solo: [number, number][] = [
        [0, 0.92], [2, 0.82], [3, 0.94], [5, 0.76], [6, 0.9], [8, 0.94],
        [10, 0.84], [11, 0.92], [13, 0.82], [14, 0.96], [15, 0.94],
      ];
      for (const [s, v] of solo) pb.hit2('darbukaMetal', 60, b + s * 0.25, v, 0.15);
      pb.hit2('anvilClang', 49, b + 0, 0.96, 0.85);
      if (bar === 14) {
        pb.hit2('floorTom', 43, b + 2.5, 0.92, 0.22);
        pb.hit2('floorTom', 43, b + 3.0, 0.96, 0.22);
        pb.hit2('floorTom', 43, b + 3.5, 1.0, 0.22);
      }
    } else if (isC || isBuild) {
      for (const s of [0, 2, 6, 8, 10, 14, 15]) pb.hit2('darbukaMetal', 60, b + s * 0.25, 0.88, 0.15);
      if (bar === 15 || bar === 18) pb.hit2('anvilClang', 49, b + 0, 0.98, 0.8);
      if (isBuild) {
        for (const off of [1.5, 2.25, 2.75, 3.5]) pb.hit2('floorTom', 43, b + off, 0.96, 0.22);
      }
    }
  }

  return {
    ch1: pb.ch1.sort((a, b) => a.timeBeat - b.timeBeat || a.midiChannel - b.midiChannel),
    ch2: pb.ch2.sort((a, b) => a.timeBeat - b.timeBeat || a.midiNote - b.midiNote),
  };
}

type NoteTuple = [number, number, number, number];

function buildMelodicHands() {
  const lhRaw: RawMelodicNote[] = [];
  const rhRaw: RawMelodicNote[] = [];

  const addLH = (bar: number, off: number, dur: number, midi: number, vel: number) => {
    lhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };
  const addRH = (bar: number, off: number, dur: number, midi: number, vel: number) => {
    rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };

  // === LEFT HAND (KANAL 3 — DROP-F# CHUG & ROCK BASS, MIDI Ch 6) ===
  const chugA: NoteTuple[] = [
    [0.0, 0.22, 42, 0.96], [0.5, 0.18, 42, 0.78], [0.75, 0.18, 42, 0.76],
    [1.0, 0.35, 43, 0.94], [1.5, 0.18, 42, 0.78], [1.75, 0.18, 42, 0.76],
    [2.0, 0.22, 42, 0.96], [2.5, 0.18, 42, 0.78], [2.75, 0.18, 42, 0.76],
    [3.0, 0.35, 48, 0.96], [3.5, 0.35, 43, 0.94],
  ];
  const chugB: NoteTuple[] = [
    [0.0, 0.22, 42, 0.98], [0.5, 0.18, 42, 0.78], [0.75, 0.18, 42, 0.78],
    [1.0, 0.35, 45, 0.94], [1.5, 0.18, 42, 0.78], [1.75, 0.18, 42, 0.76],
    [2.0, 0.35, 50, 0.96], [2.5, 0.18, 49, 0.82], [2.75, 0.18, 45, 0.8],
    [3.0, 0.35, 47, 0.95], [3.5, 0.35, 43, 0.96],
  ];
  const chugBridge: NoteTuple[] = [
    [0.0, 0.7, 42, 0.98], [0.75, 0.45, 43, 0.94], [1.5, 0.45, 42, 0.9],
    [2.0, 0.7, 45, 0.96], [2.75, 0.45, 48, 0.96], [3.5, 0.4, 43, 0.94],
  ];
  const chugOver: NoteTuple[] = [
    [0.0, 0.22, 42, 0.98], [0.25, 0.18, 42, 0.8], [0.5, 0.18, 42, 0.82], [0.75, 0.18, 43, 0.92],
    [1.0, 0.22, 42, 0.96], [1.25, 0.18, 42, 0.8], [1.5, 0.22, 45, 0.94], [1.75, 0.18, 43, 0.84],
    [2.0, 0.22, 42, 0.98], [2.25, 0.18, 42, 0.8], [2.5, 0.22, 50, 0.96], [2.75, 0.18, 49, 0.92],
    [3.0, 0.22, 48, 0.96], [3.25, 0.18, 47, 0.9], [3.5, 0.22, 45, 0.94], [3.75, 0.18, 43, 0.96],
  ];
  const chugBuild: NoteTuple[] = [
    [0.0, 0.2, 42, 0.96], [0.5, 0.2, 43, 0.94], [1.0, 0.2, 45, 0.96], [1.5, 0.2, 47, 0.96],
    [2.0, 0.2, 48, 0.98], [2.5, 0.2, 50, 0.98], [3.0, 0.4, 43, 1.0], [3.5, 0.4, 43, 1.0],
  ];

  const lhBars: NoteTuple[][] = [
    chugA, chugB, chugA, chugB, // Giris (1-4)
    chugA, chugB, chugA, chugB, // A (5-8)
    chugA, chugB, chugOver, chugB, // B (9-12)
    chugBridge, chugBridge, chugBridge, // Kopru (13-15)
    chugOver, chugOver, chugOver, // C (16-18)
    chugBuild, // Bar 19
  ];

  lhBars.forEach((notes, barIdx) => {
    for (const [off, dur, midi, vel] of notes) addLH(barIdx, off, dur, midi, vel);
  });
  addLH(19, 0.0, 3.2, 42, 1.0); // Final Drop-F# sustain

  // === RIGHT HAND (KANAL 4 — PERSIAN METAL LEAD GUITAR, MIDI Ch 7) ===
  const lead1: NoteTuple[] = [
    [0.0, 0.45, 66, 0.96], [0.5, 0.22, 67, 0.92], [0.75, 0.22, 66, 0.88], [1.0, 0.45, 69, 0.96],
    [1.5, 0.45, 67, 0.94], [2.0, 0.45, 66, 0.96], [2.5, 0.22, 72, 0.96], [2.75, 0.22, 71, 0.92],
    [3.0, 0.45, 69, 0.96], [3.5, 0.45, 67, 0.94],
  ];
  const lead2: NoteTuple[] = [
    [0.0, 0.45, 66, 0.98], [0.5, 0.22, 69, 0.92], [0.75, 0.22, 71, 0.94], [1.0, 0.45, 73, 0.98],
    [1.5, 0.45, 74, 1.0], [2.0, 0.45, 73, 0.96], [2.5, 0.22, 71, 0.92], [2.75, 0.22, 69, 0.92],
    [3.0, 0.45, 67, 0.98], [3.5, 0.45, 66, 0.96],
  ];
  const lead3: NoteTuple[] = [
    [0.0, 0.22, 66, 0.96], [0.5, 0.22, 69, 0.96], [1.0, 0.22, 71, 0.96], [1.5, 0.22, 73, 0.98],
    [2.0, 0.45, 76, 1.0], [2.5, 0.45, 74, 0.98], [3.0, 0.45, 73, 1.0], [3.5, 0.45, 78, 1.0],
  ];

  const hook4: NoteTuple[] = [
    [0.0, 0.42, 78, 1.0], [0.5, 0.22, 79, 0.96], [0.75, 0.22, 78, 0.9], [1.0, 0.42, 81, 0.98],
    [1.5, 0.22, 79, 0.94], [1.75, 0.22, 78, 0.92], [2.0, 0.42, 76, 0.96], [2.5, 0.22, 78, 0.94],
    [2.75, 0.22, 79, 0.96], [3.0, 0.42, 78, 0.98], [3.5, 0.42, 73, 0.96],
  ];
  const hook5: NoteTuple[] = [
    [0.0, 0.42, 74, 0.98], [0.5, 0.22, 73, 0.92], [0.75, 0.22, 74, 0.94], [1.0, 0.42, 76, 0.98],
    [1.5, 0.42, 78, 1.0], [2.0, 0.42, 79, 1.0], [2.5, 0.22, 78, 0.94], [2.75, 0.22, 74, 0.92],
    [3.0, 0.42, 73, 0.98], [3.5, 0.42, 71, 0.94],
  ];
  const hook6: NoteTuple[] = [
    [0.0, 0.42, 78, 1.0], [0.5, 0.22, 79, 0.96], [0.75, 0.22, 81, 0.98], [1.0, 0.42, 83, 1.0],
    [1.5, 0.42, 81, 0.96], [2.0, 0.42, 79, 0.98], [2.5, 0.22, 78, 0.94], [2.75, 0.22, 79, 0.96],
    [3.0, 0.42, 81, 1.0], [3.5, 0.42, 79, 0.96],
  ];
  const hook7: NoteTuple[] = [
    [0.0, 0.42, 85, 1.0], [0.5, 0.22, 86, 1.0], [0.75, 0.22, 85, 0.96], [1.0, 0.42, 81, 0.98],
    [1.5, 0.42, 79, 0.96], [2.0, 0.22, 78, 0.98], [2.5, 0.22, 81, 0.98],
    [3.0, 0.42, 78, 1.0], [3.5, 0.42, 79, 0.98],
  ];

  // Bridge haunting Persian melody
  const bridgeLead1: NoteTuple[] = [
    [0.0, 0.85, 78, 0.98], [1.0, 0.45, 79, 0.96], [1.5, 0.45, 78, 0.92],
    [2.0, 0.85, 74, 0.96], [3.0, 0.45, 73, 0.94], [3.5, 0.45, 71, 0.92],
  ];
  const bridgeLead2: NoteTuple[] = [
    [0.0, 0.45, 69, 0.94], [0.5, 0.45, 71, 0.94], [1.0, 0.45, 73, 0.96], [1.5, 0.45, 74, 0.98],
    [2.0, 0.45, 78, 1.0], [2.5, 0.45, 79, 1.0], [3.0, 0.45, 81, 1.0], [3.5, 0.45, 79, 0.96],
  ];

  // Shred climax
  const shred1: NoteTuple[] = [
    [0.0, 0.2, 78, 1.0], [0.25, 0.18, 79, 0.92], [0.5, 0.2, 78, 0.96], [0.75, 0.18, 73, 0.9],
    [1.0, 0.2, 81, 1.0], [1.25, 0.18, 79, 0.92], [1.5, 0.2, 78, 0.98], [1.75, 0.18, 74, 0.9],
    [2.0, 0.2, 85, 1.0], [2.25, 0.18, 86, 0.98], [2.5, 0.2, 85, 0.98], [2.75, 0.18, 81, 0.94],
    [3.0, 0.2, 83, 1.0], [3.25, 0.18, 81, 0.94], [3.5, 0.2, 79, 0.98], [3.75, 0.18, 78, 0.94],
  ];
  const shred2: NoteTuple[] = [
    [0.0, 0.2, 81, 1.0], [0.25, 0.18, 78, 0.9], [0.5, 0.2, 83, 1.0], [0.75, 0.18, 78, 0.9],
    [1.0, 0.2, 85, 1.0], [1.25, 0.18, 83, 0.94], [1.5, 0.2, 86, 1.0], [1.75, 0.18, 85, 0.96],
    [2.0, 0.2, 81, 1.0], [2.25, 0.18, 79, 0.94], [2.5, 0.2, 78, 0.98], [2.75, 0.18, 76, 0.92],
    [3.0, 0.2, 78, 0.98], [3.25, 0.18, 79, 0.94], [3.5, 0.2, 81, 1.0], [3.75, 0.18, 79, 0.94],
  ];
  const shredBuild: NoteTuple[] = [
    [0.0, 0.2, 73, 0.96], [0.25, 0.18, 74, 0.92], [0.5, 0.2, 76, 0.96], [0.75, 0.18, 78, 0.96],
    [1.0, 0.2, 79, 0.98], [1.25, 0.18, 81, 0.96], [1.5, 0.2, 83, 0.98], [1.75, 0.18, 85, 0.98],
    [2.0, 0.2, 86, 1.0], [2.5, 0.2, 86, 1.0], [3.0, 0.42, 79, 1.0], [3.5, 0.42, 79, 1.0],
  ];

  const rhBars: NoteTuple[][] = [
    lead1, lead2, lead1, lead3, // Giris (1-4)
    hook4, hook5, hook6, hook7, // A (5-8)
    hook6, hook5, hook4, lead3, // B (9-12)
    bridgeLead1, bridgeLead2, bridgeLead1, // Kopru (13-15)
    shred1, shred2, shred1, // C (16-18)
    shredBuild, // Bar 19
  ];

  rhBars.forEach((notes, barIdx) => {
    for (const [off, dur, midi, vel] of notes) addRH(barIdx, off, dur, midi, vel);
  });

  // Final Bar 20: Soaring F#5 distorted power chord (F#4 + C#5 + F#5)
  addRH(19, 0.0, 3.0, 66, 1.0);
  addRH(19, 0.0, 3.0, 73, 0.92);
  addRH(19, 0.0, 3.0, 78, 0.98);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'chugBass', 'tw7_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'persianGuitar', 'tw7_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 42, 56);
const rhBounds = computeHandMidiBounds(ch4Events, 66, 86);

export const TOWER_ENCOUNTER_COMPOSITION: CompositionData = {
  id: 'tower-encounter-94',
  shortTabLabel: 'Ders 7 · Tower Encounter Metal (94 BPM)',
  title: 'Tower Encounter — 94 BPM Fars Nu-Metal & Endüstriyel Rock',
  description:
    'Doğu-Metal füzyonu tarzında 51.06 saniyelik 4 kanallı ders: 4 pad’li çift bas metal davul (Sol 1-2 / Sağ 1-2), bölümlere göre değişen Fars darbukası + kule örs eşliği, Sol El Drop-F# palm-mute chug bas ve Sağ El Fa# Frigyen yüksek gain’li gitar melodisi.',
  referenceNote:
    'Referans tarz: Fars Nu-Metal / Endüstriyel Rock · 94 BPM · Fa# Frigyen Metal (F#m)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Fars Nu-Metal',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Fa# Frigyen / Minör Metal (F# – G – A – B – C# – D – E)',
  scaleShortLabel: 'Fa# Frigyen (F#m)',
  scalePitchClasses: [6, 7, 9, 11, 1, 2, 4],
  tonicPitchClass: 6,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: TOWER_CH1_VOICES,
  ch1Events: ch1,
  ch2Events: ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'Nu-Metal 4-Pad Davul Seti',
      instruments: 'Double-Bass Kick (Sol 1) · Metal Snare (Sol 2) · Metal Hat (Sağ 1) · China Crash (Sağ 2)',
      roleDescription:
        '94 BPM 4 pad’li öğretici Nu-Metal davul kanalı. Sol 1-2 ve Sağ 1-2 el yerleşimiyle 1-4 enstrüman arasında çalışılabilir.',
      wavFilename: '01_tower7_4pad_metal_davul_94bpm.wav',
      midiFilename: '01_tower7_4pad_metal_midi_94bpm.mid',
      midiTrackTitle: 'Tower Encounter Metal - Ders 7 Kanal 1 (4-Pad Davul MIDI)',
    },
    ch2: {
      title: 'Fars Darbuka, Kule Örs & Floor Tom',
      instruments: 'Persian Tombak / Darbuka · Mechanical Anvil Clang · Metal Floor Tom',
      roleDescription:
        'Giriş, Ana Rif, Saat Kulesi Köprüsü ve Zirve bölümlerine özel Fars darbukası, demir örs ve ağır floor tom atakları.',
      wavFilename: '02_tower7_arka_fon_persian_anvil_94bpm.wav',
      midiTrackName: 'Ch5 - Persian Darbuka, Mechanical Anvil & Floor Tom',
    },
    ch3: {
      title: 'Sol El — Drop-F# Palm-Mute Chug',
      instruments: 'Drop-F# Power-Chord Chug & Bass (Sol El · 1-5 Parmak)',
      roleDescription:
        'Palm-mute Drop-F# power-chord bas hattı. Sol El Key Piano Roll’da 1-5 parmak numaralarıyla gösterilir.',
      instrumentLabel: 'Drop-F# Chug & Bass',
      instrument: 'chugBass',
      midiProgram: 29,
      midiTrackName: 'Ch6 - Left Hand Drop-F# Palm-Mute Chug & Bass',
      wavFilename: '03_tower7_sol_el_chug_bas_94bpm.wav',
      midiFilename: '03_tower7_sol_el_chug_bas_94bpm.mid',
      midiTrackTitle: 'Tower Encounter Metal - Kanal 3 Sol El Chug Bas MIDI',
    },
    ch4: {
      title: 'Sağ El — Fars Metal Elektro Gitar',
      instruments: 'High-Gain Persian Lead Guitar (Sağ El · 1-5 Parmak)',
      roleDescription:
        'Fa# Frigyen yüksek gain’li Doğu metal lead melodisi. Sağ El Key Piano Roll’da 1-5 parmak numaralarıyla gösterilir.',
      instrumentLabel: 'Persian Metal Guitar',
      instrument: 'persianGuitar',
      midiProgram: 30,
      midiTrackName: 'Ch7 - Right Hand Persian Metal Guitar (F# Phrygian)',
      wavFilename: '04_tower7_sag_el_metal_gitar_94bpm.wav',
      midiFilename: '04_tower7_sag_el_metal_gitar_94bpm.mid',
      midiTrackTitle: 'Tower Encounter Metal - Kanal 4 Sag El Gitar Melodi MIDI',
    },
    mixWavFilename: '00_tower7_encounter_tam_miks_94bpm.wav',
    fullMidiFilename: '00_tower7_encounter_tum_parca_94bpm.mid',
    fullMidiTitle: 'Tower Encounter Metal 94 BPM - Birlesik 4 Kanal (F# Phrygian)',
    zipFilename: 'tower_encounter_metal_94bpm_ders7_4kanal_paket.zip',
  },
};
