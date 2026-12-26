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
 * Ders 6: "Reptile Control Goa — 142 BPM" (4 Kanallı Genişletilmiş Pedagojik Düzenleme)
 * 28 ölçü x 4 vuruş = 112 vuruş @ 142 BPM = 47.32 saniye.
 * Makam / Dizi: Re# Frigyen / Minör (D# – E – F# – G# – A# – B – C#)
 */
const BPM = 142;
const TOTAL_BARS = 28;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 112
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 47.32 sn

const CONTROL_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'raveKick',
    label: '909 Industrial Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: '142 BPM kesintisiz 909 endüstriyel Goa bas davulu (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'raveSnare',
    label: 'Breakbeat Snare',
    shortLabel: 'SNARE',
    midiChannel: 2,
    midiNote: 38,
    role: 'Sıkıştırılmış 90’lar endüstriyel breakbeat trampet (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'closedHat909',
    label: '909 Closed Hat',
    shortLabel: 'C-HAT',
    midiChannel: 3,
    midiNote: 42,
    role: 'Sıkı 16’lık kapalı 909 Goa hi-hat motoru (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'openHat',
    label: '909 Open Acid Hat',
    shortLabel: 'O-HAT',
    midiChannel: 4,
    midiNote: 46,
    role: 'Parlak ara vuruş açık 909 acid hi-hat (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Acid Filter Sweep & Kabile',
    subtitle: 'Açılan Re# Frigyen 303 acid bas, kabile tomları ve soğuk synth vuruşları',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — Control Goa Ana Ostinato',
    subtitle: 'Hipnotik 16’lık Goa/Psytrance kancası, breakbeat trampet ve kapalı/açık 909 hat',
    startBar: 5,
    endBar: 10,
  },
  {
    id: 'B',
    label: 'Bölüm B — Breakbeat & Frigyen Arpej',
    subtitle: 'Senkoplu breakbeat hayalet vuruşları, derin kabile tomları ve yeni Goa varyasyonu',
    startBar: 11,
    endBar: 16,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Bilim-Kurgu Siren Molası',
    subtitle: 'Yarı-zamanlı tiz D#6–E6 siren gerilimi, metalik örs ve kabile yükselişi',
    startBar: 17,
    endBar: 20,
  },
  {
    id: 'C',
    label: 'Bölüm C — Reptile Overdrive Zirvesi',
    subtitle: 'Tiz oktav Goa saldırısı, tam açık TB-303 filtresi ve 4 pad’li hızlanma',
    startBar: 21,
    endBar: 26,
  },
  {
    id: 'FINAL',
    label: 'Final — Endüstriyel Karar',
    subtitle: 'Kromatik yükseliş ve Re# Minör endüstriyel metal kapanış',
    startBar: 27,
    endBar: 28,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CONTROL_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isA = bar >= 4 && bar < 10;
    const isB = bar >= 10 && bar < 16;
    const isBridge = bar >= 16 && bar < 20;
    const isC = bar >= 20 && bar < 26;
    const isBuild = bar === 26;
    const isFinal = bar === 27;

    if (isFinal) {
      pb.hit1('raveKick', b, 1.0, 0.55);
      pb.hit1('raveSnare', b, 1.0, 0.45);
      pb.hit1('closedHat909', b, 0.9, 0.2);
      pb.hit1('openHat', b, 0.98, 0.6);
      pb.hit2('metalPerc', 49, b, 1.0, 1.5);
      pb.hit2('breakClap', 39, b, 1.0, 0.5);
      pb.hit2('tribalTom', 45, b, 0.96, 0.45);
      continue;
    }

    // === KANAL 1: 4-PAD GOA / INDUSTRIAL PERCUSSION ===
    if (isIntro) {
      for (let q = 0; q < 4; q++) {
        if (bar >= 1 || q % 2 === 0) pb.hit1('raveKick', b + q, 0.98, 0.32);
      }
      if (bar >= 2) {
        pb.hit1('raveSnare', b + 1, 0.92, 0.22);
        pb.hit1('raveSnare', b + 3, 0.96, 0.22);
      } else {
        pb.hit1('raveSnare', b + 3, 0.9, 0.22);
      }
      if (bar === 3) {
        pb.hit1('raveSnare', b + 3.5, 0.88, 0.14);
        pb.hit1('raveSnare', b + 3.75, 0.98, 0.14);
      }
      for (let q = 0; q < 4; q++) {
        pb.hit1('openHat', b + q + 0.5, 0.88, 0.22);
        if (bar >= 2) pb.hit1('closedHat909', b + q + 0.25, 0.55, 0.1);
      }
    } else if (isA) {
      for (let q = 0; q < 4; q++) pb.hit1('raveKick', b + q, q % 2 === 0 ? 1.0 : 0.95, 0.32);
      if (bar % 2 === 1) pb.hit1('raveKick', b + 3.5, 0.9, 0.2);

      pb.hit1('raveSnare', b + 1, 0.96, 0.22);
      pb.hit1('raveSnare', b + 3, 1.0, 0.22);
      pb.hit1('raveSnare', b + 1.75, 0.56, 0.14); // Breakbeat ghost

      for (let q = 0; q < 4; q++) {
        pb.hit1('closedHat909', b + q + 0.25, 0.54, 0.1);
        pb.hit1('closedHat909', b + q + 0.75, 0.64, 0.1);
        pb.hit1('openHat', b + q + 0.5, 0.92, 0.22);
      }
    } else if (isB) {
      // Breakbeat-infused Goa groove
      pb.hit1('raveKick', b + 0, 1.0, 0.32);
      pb.hit1('raveKick', b + 1, 0.94, 0.3);
      pb.hit1('raveKick', b + 2.5, 0.94, 0.24);
      pb.hit1('raveKick', b + 3, 0.96, 0.3);

      pb.hit1('raveSnare', b + 1, 0.96, 0.22);
      pb.hit1('raveSnare', b + 1.75, 0.62, 0.14);
      pb.hit1('raveSnare', b + 2.25, 0.68, 0.14);
      pb.hit1('raveSnare', b + 3, 1.0, 0.22);
      if (bar === 15) {
        pb.hit1('raveSnare', b + 3.5, 0.9, 0.14);
        pb.hit1('raveSnare', b + 3.75, 0.98, 0.14);
      }

      for (let q = 0; q < 4; q++) {
        pb.hit1('closedHat909', b + q, 0.58, 0.1);
        pb.hit1('closedHat909', b + q + 0.25, 0.5, 0.1);
        pb.hit1('openHat', b + q + 0.5, 0.92, 0.2);
      }
    } else if (isBridge) {
      const bIdx = bar - 16;
      if (bIdx < 2) {
        pb.hit1('raveKick', b + 0, 1.0, 0.38);
        pb.hit1('raveKick', b + 1.5, 0.9, 0.24);
        pb.hit1('raveKick', b + 2.5, 0.92, 0.24);
        pb.hit1('raveSnare', b + 2, 0.95, 0.26);
        pb.hit1('openHat', b + 0.5, 0.84, 0.24);
        pb.hit1('openHat', b + 2.5, 0.88, 0.24);
      } else if (bIdx === 2) {
        for (let q = 0; q < 4; q++) pb.hit1('raveKick', b + q, 0.96, 0.3);
        pb.hit1('raveSnare', b + 1, 0.94, 0.2);
        pb.hit1('raveSnare', b + 3, 0.98, 0.2);
        for (let q = 0; q < 4; q++) {
          pb.hit1('closedHat909', b + q + 0.25, 0.62, 0.1);
          pb.hit1('openHat', b + q + 0.5, 0.9, 0.2);
        }
      } else {
        for (const s of [0, 4, 6, 8, 10, 12, 13, 14, 15]) {
          pb.hit1('raveSnare', b + s * 0.25, 0.8 + (s / 15) * 0.2, 0.13);
        }
        pb.hit1('raveKick', b + 0, 1.0, 0.3);
        pb.hit1('raveKick', b + 2, 0.98, 0.3);
      }
    } else if (isC) {
      for (let q = 0; q < 4; q++) pb.hit1('raveKick', b + q, 1.0, 0.32);
      if (bar % 2 === 0) pb.hit1('raveKick', b + 2.5, 0.88, 0.2);
      else pb.hit1('raveKick', b + 3.5, 0.92, 0.2);

      pb.hit1('raveSnare', b + 1, 0.98, 0.22);
      pb.hit1('raveSnare', b + 1.75, 0.62, 0.14);
      pb.hit1('raveSnare', b + 3, 1.0, 0.22);

      for (let q = 0; q < 4; q++) {
        pb.hit1('closedHat909', b + q + 0.25, 0.58, 0.1);
        pb.hit1('closedHat909', b + q + 0.75, 0.7, 0.11);
        pb.hit1('openHat', b + q + 0.5, 0.95, 0.22);
      }
    } else if (isBuild) {
      pb.hit1('raveKick', b + 0, 1.0, 0.3);
      pb.hit1('raveKick', b + 1, 0.96, 0.28);
      pb.hit1('raveKick', b + 2, 1.0, 0.28);
      for (const s of [0, 4, 6, 8, 10, 12, 13, 14, 15]) {
        pb.hit1('raveSnare', b + s * 0.25, 0.82 + (s / 15) * 0.18, 0.12);
      }
      for (const q of [0, 1, 2, 3]) {
        pb.hit1('openHat', b + q + 0.5, 0.94, 0.18);
      }
    }

    // === KANAL 2: SECTION-AWARE BACKGROUND (Tribal Tom, Break Clap, Metal Perc) ===
    if (bar === 0 || bar === 4 || bar === 10 || bar === 16 || bar === 20 || bar === 26) {
      pb.hit2('metalPerc', 49, b, 0.96, 0.65);
    }

    if (isIntro) {
      const pat: [number, number][] = [
        [0, 0.62], [3, 0.86], [6, 0.72], [10, 0.88], [14, 0.92],
      ];
      for (const [s, v] of pat) pb.hit2('tribalTom', 45, b + s * 0.25, v, 0.16);
      if (bar >= 2) {
        pb.hit2('breakClap', 39, b + 1, 0.82, 0.2);
        pb.hit2('breakClap', 39, b + 3, 0.88, 0.2);
      }
    } else if (isA) {
      const pat: [number, number][] =
        bar % 2 === 0
          ? [[0, 0.64], [3, 0.88], [6, 0.74], [10, 0.92], [11, 0.66], [14, 0.95]]
          : [[2, 0.78], [3, 0.94], [6, 0.68], [9, 0.86], [13, 0.74], [15, 0.98]];
      for (const [s, v] of pat) pb.hit2('tribalTom', 45, b + s * 0.25, v, 0.16);
      pb.hit2('breakClap', 39, b + 1, 0.86, 0.2);
      pb.hit2('breakClap', 39, b + 3, 0.92, 0.2);
    } else if (isB) {
      // Denser breakbeat clap + metallic syncopation
      const pat: [number, number][] = [[1, 0.72], [4, 0.84], [7, 0.9], [10, 0.76], [14, 0.95]];
      for (const [s, v] of pat) pb.hit2('tribalTom', 45, b + s * 0.25, v, 0.16);
      pb.hit2('breakClap', 39, b + 1, 0.9, 0.2);
      pb.hit2('breakClap', 39, b + 2.25, 0.76, 0.16);
      pb.hit2('breakClap', 39, b + 3, 0.94, 0.2);
      if (bar % 2 === 1) pb.hit2('metalPerc', 49, b + 3.5, 0.84, 0.35);
    } else if (isBridge) {
      // Sparse atmospheric tribal echo & anvil hits
      pb.hit2('tribalTom', 45, b + 0.75, 0.84, 0.18);
      pb.hit2('tribalTom', 45, b + 2.25, 0.88, 0.18);
      if (bar === 18) pb.hit2('metalPerc', 49, b + 2, 0.88, 0.55);
      if (bar === 19) {
        for (const s of [8, 10, 12, 14]) pb.hit2('tribalTom', 45, b + s * 0.25, 0.94, 0.16);
      }
    } else if (isC || isBuild) {
      const pat: [number, number][] = [[0, 0.7], [3, 0.92], [6, 0.8], [9, 0.88], [11, 0.74], [14, 0.98], [15, 0.94]];
      for (const [s, v] of pat) pb.hit2('tribalTom', 45, b + s * 0.25, v, 0.16);
      pb.hit2('breakClap', 39, b + 1, 0.92, 0.2);
      pb.hit2('breakClap', 39, b + 3, 0.96, 0.2);
      if (bar === 23 || bar === 25) pb.hit2('metalPerc', 49, b + 2.5, 0.84, 0.35);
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

  // === LEFT HAND (KANAL 3 — SWEEPING TB-303 ACID BASS, MIDI Ch 6) ===
  const bassPatA = [39, 39, 51, 39, 40, 39, 42, 39, 39, 51, 46, 39, 47, 46, 42, 40];
  const bassPatB = [39, 51, 39, 40, 39, 42, 51, 39, 46, 39, 47, 46, 42, 40, 39, 51];
  const bassPatC = [39, 39, 42, 39, 44, 39, 46, 39, 47, 46, 44, 42, 40, 42, 46, 51];
  const bassPatBridge = [39, 39, 51, 39, 40, 52, 40, 39];

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    if (bar === 27) {
      addLH(bar, 0, 3.0, 39, 1.0);
      continue;
    }
    if (bar === 26) {
      for (let s = 0; s < 16; s++) {
        const root = s < 4 ? 39 : s < 8 ? 42 : s < 12 ? 46 : 47;
        addLH(bar, s * 0.25, 0.19, root + (s % 2) * 12, 0.9 + s * 0.006);
      }
      continue;
    }
    if (bar >= 16 && bar < 18) {
      bassPatBridge.forEach((n, i) => {
        addLH(bar, i * 0.5, 0.34, n, 0.72 + (i % 2) * 0.12);
      });
      continue;
    }

    const cyclePos = (bar % 4) / 3;
    const sectionBoost = bar >= 20 ? 0.16 : bar >= 4 ? 0.08 : 0.0;
    const baseOpen = Math.min(0.92, 0.56 + cyclePos * 0.26 + sectionBoost);
    const pat = bar % 4 === 3 ? bassPatC : bar % 2 === 0 ? bassPatA : bassPatB;

    // 8th notes in Intro for clean pedagogical entry, 16ths from Section A onward
    const stepStride = bar < 2 ? 2 : 1;
    for (let s = 0; s < 16; s += stepStride) {
      const isAcc = s === 0 || s === 2 || s === 6 || s === 10 || s === 14;
      const vel = Math.min(1.0, baseOpen + (isAcc ? 0.14 : -0.04));
      addLH(bar, s * 0.25, stepStride === 2 ? 0.32 : 0.19, pat[s], vel);
    }
  }

  // === RIGHT HAND (KANAL 4 — PREDATORY GOA SYNTH LEAD, MIDI Ch 7) ===
  const stab1: NoteTuple[] = [
    [0.0, 0.25, 75, 0.86], [1.5, 0.25, 76, 0.9], [2.75, 0.22, 75, 0.88], [3.5, 0.28, 70, 0.84],
  ];
  const stab2: NoteTuple[] = [
    [0.0, 0.25, 75, 0.9], [0.75, 0.2, 76, 0.88], [1.5, 0.25, 78, 0.94],
    [2.5, 0.25, 76, 0.92], [3.0, 0.25, 75, 0.95], [3.5, 0.25, 82, 0.96],
  ];
  const ramp3: NoteTuple[] = [
    [0.0, 0.2, 75, 0.94], [0.5, 0.2, 76, 0.9], [1.0, 0.2, 75, 0.92], [1.5, 0.2, 78, 0.96],
    [2.0, 0.2, 82, 0.98], [2.5, 0.2, 83, 0.96], [3.0, 0.2, 82, 0.98], [3.5, 0.2, 78, 0.94],
  ];
  const ramp4: NoteTuple[] = [
    [0.0, 0.2, 75, 0.96], [0.5, 0.2, 76, 0.94], [1.0, 0.2, 78, 0.96], [1.5, 0.2, 80, 0.98],
    [2.0, 0.2, 82, 1.0], [2.5, 0.2, 83, 1.0], [3.0, 0.25, 82, 1.0], [3.5, 0.25, 87, 1.0],
  ];

  const goa1: NoteTuple[] = [
    [0.0, 0.18, 75, 1.0], [0.25, 0.16, 75, 0.8], [0.5, 0.18, 87, 0.98], [0.75, 0.16, 75, 0.82],
    [1.0, 0.18, 76, 0.98], [1.25, 0.16, 75, 0.82], [1.5, 0.18, 78, 0.96], [1.75, 0.16, 76, 0.86],
    [2.0, 0.18, 75, 1.0], [2.25, 0.16, 78, 0.88], [2.5, 0.18, 82, 1.0], [2.75, 0.16, 80, 0.88],
    [3.0, 0.18, 83, 1.0], [3.25, 0.16, 82, 0.9], [3.5, 0.18, 78, 0.96], [3.75, 0.16, 76, 0.9],
  ];
  const goa2: NoteTuple[] = [
    [0.0, 0.18, 76, 1.0], [0.25, 0.16, 75, 0.84], [0.5, 0.18, 88, 0.98], [0.75, 0.16, 76, 0.84],
    [1.0, 0.18, 82, 0.98], [1.25, 0.16, 78, 0.86], [1.5, 0.18, 83, 1.0], [1.75, 0.16, 82, 0.9],
    [2.0, 0.18, 78, 0.98], [2.25, 0.16, 76, 0.86], [2.5, 0.18, 75, 1.0], [2.75, 0.16, 73, 0.88],
    [3.0, 0.18, 75, 0.98], [3.25, 0.16, 76, 0.92], [3.5, 0.18, 78, 1.0], [3.75, 0.16, 82, 0.96],
  ];
  const goa3: NoteTuple[] = [
    [0.0, 0.18, 82, 1.0], [0.25, 0.16, 75, 0.84], [0.5, 0.18, 83, 0.98], [0.75, 0.16, 75, 0.84],
    [1.0, 0.18, 82, 0.98], [1.25, 0.16, 78, 0.86], [1.5, 0.18, 80, 0.98], [1.75, 0.16, 78, 0.88],
    [2.0, 0.18, 76, 1.0], [2.25, 0.16, 75, 0.86], [2.5, 0.18, 78, 0.98], [2.75, 0.16, 76, 0.88],
    [3.0, 0.18, 75, 1.0], [3.25, 0.16, 70, 0.88], [3.5, 0.18, 73, 0.96], [3.75, 0.16, 76, 0.94],
  ];

  // Section B: Hypnotic Phrygian arpeggio variation
  const bArp1: NoteTuple[] = [
    [0.0, 0.22, 78, 0.98], [0.5, 0.22, 82, 0.96], [1.0, 0.22, 83, 1.0], [1.5, 0.22, 82, 0.94],
    [2.0, 0.22, 78, 0.98], [2.5, 0.22, 76, 0.96], [3.0, 0.22, 75, 1.0], [3.5, 0.22, 76, 0.94],
  ];
  const bArp2: NoteTuple[] = [
    [0.0, 0.22, 80, 0.98], [0.5, 0.22, 83, 0.98], [1.0, 0.22, 85, 1.0], [1.5, 0.22, 83, 0.96],
    [2.0, 0.22, 82, 0.98], [2.5, 0.22, 78, 0.94], [3.0, 0.22, 76, 0.98], [3.5, 0.22, 75, 0.96],
  ];

  // Bridge siren bars
  const siren1: NoteTuple[] = [
    [0.0, 0.6, 87, 1.0], [0.75, 0.35, 88, 0.98], [1.5, 0.5, 87, 0.96],
    [2.25, 0.25, 83, 0.92], [2.5, 0.3, 82, 0.96], [3.0, 0.4, 78, 0.96], [3.5, 0.4, 76, 0.98],
  ];
  const siren2: NoteTuple[] = [
    [0.0, 0.4, 75, 0.96], [0.5, 0.4, 76, 0.94], [1.0, 0.4, 78, 0.96], [1.5, 0.4, 82, 0.98],
    [2.0, 0.4, 83, 1.0], [2.5, 0.4, 85, 0.98], [3.0, 0.4, 87, 1.0], [3.5, 0.4, 88, 1.0],
  ];

  // Climax overdrive
  const high1: NoteTuple[] = [
    [0.0, 0.18, 87, 1.0], [0.25, 0.16, 75, 0.86], [0.5, 0.18, 88, 1.0], [0.75, 0.16, 76, 0.86],
    [1.0, 0.18, 90, 1.0], [1.25, 0.16, 87, 0.9], [1.5, 0.18, 88, 1.0], [1.75, 0.16, 87, 0.9],
    [2.0, 0.18, 83, 1.0], [2.25, 0.16, 82, 0.88], [2.5, 0.18, 87, 1.0], [2.75, 0.16, 83, 0.9],
    [3.0, 0.18, 82, 1.0], [3.25, 0.16, 78, 0.9], [3.5, 0.18, 80, 0.98], [3.75, 0.16, 76, 0.92],
  ];
  const high2: NoteTuple[] = [
    [0.0, 0.18, 87, 1.0], [0.25, 0.16, 82, 0.88], [0.5, 0.18, 88, 1.0], [0.75, 0.16, 83, 0.88],
    [1.0, 0.18, 90, 1.0], [1.25, 0.16, 88, 0.92], [1.5, 0.18, 87, 1.0], [1.75, 0.16, 85, 0.9],
    [2.0, 0.18, 83, 1.0], [2.25, 0.16, 82, 0.9], [2.5, 0.18, 80, 0.98], [2.75, 0.16, 78, 0.9],
    [3.0, 0.18, 76, 1.0], [3.25, 0.16, 75, 0.92], [3.5, 0.18, 78, 1.0], [3.75, 0.16, 82, 0.96],
  ];
  const build27: NoteTuple[] = [
    [0.0, 0.18, 75, 0.96], [0.5, 0.18, 78, 0.96], [1.0, 0.18, 82, 0.98], [1.5, 0.18, 85, 0.98],
    [2.0, 0.18, 88, 1.0], [2.5, 0.18, 90, 1.0], [3.0, 0.3, 88, 1.0], [3.5, 0.3, 88, 1.0],
  ];

  const leadBars: NoteTuple[][] = [
    stab1, stab2, ramp3, ramp4, // Giris (1-4)
    goa1, goa2, goa1, goa3, goa1, goa2, // A (5-10)
    bArp1, bArp2, goa3, bArp1, bArp2, ramp4, // B (11-16)
    siren1, siren2, siren1, siren2, // Kopru (17-20)
    high1, high2, goa1, goa3, high1, high2, // C (21-26)
    build27, // Bar 27
  ];

  leadBars.forEach((notes, barIdx) => {
    for (const [off, dur, midi, vel] of notes) {
      addRH(barIdx, off, dur, midi, vel);
    }
  });

  // Final Bar 28: D# Minor industrial victory chord (D#5 + A#5 + D#6)
  addRH(27, 0.0, 3.0, 75, 1.0);
  addRH(27, 0.0, 3.0, 82, 0.92);
  addRH(27, 0.0, 3.0, 87, 0.98);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'goaAcidBass', 'rc6_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'goaLead', 'rc6_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 39, 58);
const rhBounds = computeHandMidiBounds(ch4Events, 70, 90);

export const REPTILE_CONTROL_COMPOSITION: CompositionData = {
  id: 'reptile-control-142',
  shortTabLabel: 'Ders 6 · Reptile Control Goa (142 BPM)',
  title: 'Reptile Control Goa — 142 BPM Acid & Endüstriyel Tekno',
  description:
    '90’lar Acid / Goa / Endüstriyel Tekno ses mimarisiyle hazırlanmış 47.32 saniyelik 4 kanallı ders: 4 pad’li 909 breakbeat perküsyon (Sol 1-2 / Sağ 1-2), bölümlere göre değişen kabile tom + örs eşliği, Sol El filtresi açılan TB-303 acid bas ve Sağ El Goa synth lead.',
  referenceNote:
    'Referans tarz: 1995 Acid / Goa / Endüstriyel Tekno · 142 BPM · Re# Frigyen (D#m)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Acid / Goa Tekno',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Re# Frigyen / Minör (D# – E – F# – G# – A# – B – C#)',
  scaleShortLabel: 'Re# Frigyen (D#m)',
  scalePitchClasses: [3, 4, 6, 8, 10, 11, 1],
  tonicPitchClass: 3,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: CONTROL_CH1_VOICES,
  ch1Events: ch1,
  ch2Events: ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: '909 Goa 4-Pad Perküsyon',
      instruments: '909 Kick (Sol 1) · Break Snare (Sol 2) · 909 Closed Hat (Sağ 1) · 909 Open Hat (Sağ 2)',
      roleDescription:
        '142 BPM 4 pad’li öğretici Goa/Endüstriyel tekno davul kanalı. Sol 1-2 ve Sağ 1-2 pad’leriyle ayrı ayrı çalışılabilir.',
      wavFilename: '01_reptile6_4pad_perkusyon_142bpm.wav',
      midiFilename: '01_reptile6_4pad_perkusyon_midi_142bpm.mid',
      midiTrackTitle: 'Reptile Control Goa - Ders 6 Kanal 1 (4-Pad Perkusyon MIDI)',
    },
    ch2: {
      title: 'Kabile Tom, Break Clap & Metal',
      instruments: 'Tribal Tom · Industrial Break Clap · Metal Anvil',
      roleDescription:
        'Giriş, Ana Ostinato, Breakbeat ve Siren Köprüsü bölümlerine özel kabile tom yürüyüşleri ve soğuk metalik darbeler.',
      wavFilename: '02_reptile6_arka_fon_tribal_metal_142bpm.wav',
      midiTrackName: 'Ch5 - Tribal Tom, Industrial Clap & Metallic Anvil',
    },
    ch3: {
      title: 'Sol El — Sweeping TB-303 Acid Bass',
      instruments: 'Sweeping TB-303 Acid Bass (Sol El · 1-5 Parmak)',
      roleDescription:
        'Re# Frigyen ölçüler boyunca filtresi açılan hırçın 303 acid bas hattı. Sol El Key Piano Roll’da 1-5 parmak numaralı.',
      instrumentLabel: 'Sweeping 303 Bass',
      instrument: 'goaAcidBass',
      midiProgram: 39,
      midiTrackName: 'Ch6 - Left Hand TB-303 Acid Bass (D# Phrygian)',
      wavFilename: '03_reptile6_sol_el_acid_bas_142bpm.wav',
      midiFilename: '03_reptile6_sol_el_acid_bas_142bpm.mid',
      midiTrackTitle: 'Reptile Control Goa - Kanal 3 Sol El Acid Bas MIDI',
    },
    ch4: {
      title: 'Sağ El — Goa Synth Lead',
      instruments: 'Predatory Goa Synth Lead (Sağ El · 1-5 Parmak)',
      roleDescription:
        'Re# Frigyen keskin 16’lık Goa/Psytrance synth kancaları ve siren köprüsü. Sağ El Key Piano Roll’da 1-5 parmak numaralı.',
      instrumentLabel: 'Goa Synth Lead',
      instrument: 'goaLead',
      midiProgram: 81,
      midiTrackName: 'Ch7 - Right Hand Goa Synth Lead (D# Phrygian)',
      wavFilename: '04_reptile6_sag_el_goa_lead_142bpm.wav',
      midiFilename: '04_reptile6_sag_el_goa_lead_142bpm.mid',
      midiTrackTitle: 'Reptile Control Goa - Kanal 4 Sag El Goa Melodi MIDI',
    },
    mixWavFilename: '00_reptile6_control_tam_miks_142bpm.wav',
    fullMidiFilename: '00_reptile6_control_tum_parca_142bpm.mid',
    fullMidiTitle: 'Reptile Control Goa 142 BPM - Birlesik 4 Kanal (D# Phrygian)',
    zipFilename: 'reptile_control_goa_142bpm_ders6_4kanal_paket.zip',
  },
};
