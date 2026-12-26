import {
  assignErgonomicFingers,
  buildSections,
  computeHandMidiBounds,
  makeCh1VoiceMeta,
  PercussionBuilder,
  RawMelodicNote,
} from './pedagogyHelpers';
import { Ch1VoiceMeta, CompositionData } from './types';

const BPM = 140;
const TOTAL_BARS = 28;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 112 beats
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 48.00 sn

const REPTILE_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'raveKick',
    label: '909 Techno Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: '140 BPM kesintisiz 909 tekno bas davulu',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'raveSnare',
    label: 'Industrial Snare',
    shortLabel: 'SNARE',
    midiChannel: 2,
    midiNote: 38,
    role: 'Sol el sert endüstriyel rave trampet & ataklar',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'closedHat909',
    label: '909 Closed Hat',
    shortLabel: 'C-HAT',
    midiChannel: 3,
    midiNote: 42,
    role: 'Sağ el hızlı 16’lık kapalı 909 zil akışı',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'openHat',
    label: '909 Open Hat',
    shortLabel: 'O-HAT',
    midiChannel: 4,
    midiNote: 46,
    role: 'Sağ el açık ara vuruş 909 tekno aksanı',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Acid 303 & 909',
    subtitle: 'D#m 16’lık TB-303 acid bas ve karanlık tekno açılışı',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — Rave Dövüş Teması',
    subtitle: '90’lar Goa/Tekno ana synth riff’i ve 4-pad 909 sürüşü',
    startBar: 5,
    endBar: 10,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Acid Break & Metal',
    subtitle: 'Endüstriyel metal darbeler, 303 bas solo ve gerilim tırmanışı',
    startBar: 11,
    endBar: 14,
  },
  {
    id: 'B',
    label: 'Bölüm B — Goa Yükselişi',
    subtitle: 'Yüksek enerjili oktav rave stabs ve 909 ride ivmesi',
    startBar: 15,
    endBar: 20,
  },
  {
    id: 'C',
    label: 'Bölüm C — Arena Zirvesi',
    subtitle: '16’lık trance/tekno arpej saldırısı ve seri snare atağı',
    startBar: 21,
    endBar: 27,
  },
  {
    id: 'FINAL',
    label: 'Final',
    subtitle: 'Re# Minör karar darbesi ve tam 48.00 sn kapanış',
    startBar: 28,
    endBar: 28,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(REPTILE_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS - 1; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isBreak = bar >= 10 && bar < 13;
    const isBreakBuild = bar === 13;
    const isClimax = bar >= 20;
    const isFinalBuild = bar === 26;

    if (isBreak) {
      // Industrial atmospheric acid break (half-time kick + sparse rim/metal)
      pb.hit1('raveKick', b + 0.0, 0.96, 0.34);
      if (bar === 12) pb.hit1('raveKick', b + 2.0, 0.92, 0.3);
      pb.hit1('closedHat909', b + 0.5, 0.65, 0.12);
      pb.hit1('closedHat909', b + 1.5, 0.68, 0.12);
      pb.hit1('openHat', b + 2.5, 0.82, 0.22);
      pb.hit1('raveSnare', b + 3.0, 0.84, 0.2);

      if (bar === 10) pb.hit2('metalPerc', 49, b + 0.0, 0.96, 0.6);
      pb.hit2('raveRim', 37, b + 0.75, 0.72, 0.14);
      pb.hit2('raveRim', 37, b + 2.25, 0.76, 0.14);
      pb.hit2('metalPerc', 49, b + 3.5, 0.66, 0.3);
    } else if (isBreakBuild) {
      // Bar 14 Riser into Section B
      for (const s of [0, 1, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
        pb.hit1('raveSnare', b + s, 0.76 + (s / 4) * 0.24, 0.14);
      }
      pb.hit1('raveKick', b + 0.0, 0.98, 0.3);
      pb.hit1('raveKick', b + 1.0, 0.98, 0.3);
      pb.hit1('openHat', b + 0.5, 0.86, 0.18);
      pb.hit1('openHat', b + 1.5, 0.88, 0.18);
      pb.hit2('metalPerc', 49, b + 2.0, 0.86, 0.35);
      pb.hit2('metalPerc', 49, b + 3.0, 0.94, 0.35);
    } else {
      // Standard driving 140 BPM 909 techno
      for (const s of [0, 1, 2]) pb.hit1('raveKick', b + s, 1.0, 0.32);
      if (!isFinalBuild) pb.hit1('raveKick', b + 3, 0.96, 0.32);
      if ((bar === 5 || bar === 9 || bar === 17 || bar === 23) && !isFinalBuild) {
        pb.hit1('raveKick', b + 3.5, 0.88, 0.22);
      }

      if (!isFinalBuild) {
        if (bar >= 2) {
          pb.hit1('raveSnare', b + 1.0, isIntro ? 0.84 : 0.96, 0.22);
          pb.hit1('raveSnare', b + 3.0, isIntro ? 0.88 : 0.98, 0.22);
        }
        if (bar === 3 || bar === 9 || bar === 19 || bar === 23) {
          pb.hit1('raveSnare', b + 3.5, 0.86, 0.16);
          pb.hit1('raveSnare', b + 3.75, 0.94, 0.16);
        }
      } else {
        for (const s of [1, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
          pb.hit1('raveSnare', b + s, 0.88 + (s / 4) * 0.12, 0.14);
        }
      }

      // 4-pad split: Closed Hat on 16th subdivisions, Open Hat on driving offbeats
      for (const s of [0.5, 1.5, 2.5, 3.5]) pb.hit1('openHat', b + s, 0.88, 0.2);
      if (!isIntro) {
        for (const s of [0.25, 0.75, 1.75, 2.25, 2.75, 3.75]) {
          if (isFinalBuild && s >= 3) continue;
          pb.hit1('closedHat909', b + s, isClimax ? 0.72 : 0.58, 0.12);
        }
      } else {
        for (const s of [0.75, 2.75]) pb.hit1('closedHat909', b + s, 0.55, 0.12);
      }

      // Ch2 Section-aware industrial percussion
      if (bar === 0 || bar === 4 || bar === 14 || bar === 20 || bar === 24) {
        pb.hit2('metalPerc', 49, b + 0.0, 0.94, 0.5);
      }
      if (!isIntro && bar % 2 === 1) pb.hit2('metalPerc', 49, b + 1.5, 0.58, 0.28);

      const rimSteps = isIntro ? [0.75, 2.25, 3.5] : [0.75, 1.5, 2.25, 2.75, 3.5];
      for (const s of rimSteps) pb.hit2('raveRim', 37, b + s, 0.7, 0.14);

      if (bar >= 14) {
        const rideSteps = isClimax ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5] : [0.5, 1.5, 2.5, 3.5];
        for (const s of rideSteps) pb.hit2('ride909', 51, b + s, s % 1 === 0.5 ? 0.74 : 0.54, 0.2);
      }
    }
  }

  // FINAL Bar 28
  const fin = 27 * 4;
  pb.hit1('raveKick', fin, 1.0, 0.5);
  pb.hit1('raveSnare', fin, 0.98, 0.45);
  pb.hit1('openHat', fin, 0.96, 0.45);
  pb.hit2('metalPerc', 49, fin, 1.0, 0.9);
  pb.hit2('ride909', 51, fin, 0.92, 0.8);

  return pb;
}

type NoteTuple = [number, number, number, number];

function buildMelodicChannels() {
  const rhRaw: RawMelodicNote[] = [];
  const lhRaw: RawMelodicNote[] = [];

  const addRH = (bar: number, notes: NoteTuple[]) => {
    for (const [off, dur, midi, vel] of notes) {
      rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
    }
  };

  // --- LEFT HAND (KANAL 3 — TB-303 ACID TECHNO BASS) ---
  const acidPatterns: Record<'root' | 'lift' | 'tension' | 'break' | 'climax', [number, number][]> = {
    root: [
      [39, 0.98], [39, 0.65], [51, 0.92], [39, 0.68],
      [42, 0.88], [39, 0.64], [51, 0.94], [46, 0.78],
      [39, 0.96], [39, 0.65], [54, 0.95], [39, 0.68],
      [44, 0.88], [42, 0.76], [49, 0.92], [46, 0.8],
    ],
    lift: [
      [47, 0.96], [47, 0.65], [59, 0.92], [47, 0.68],
      [49, 0.9], [47, 0.66], [56, 0.94], [46, 0.78],
      [44, 0.96], [44, 0.65], [56, 0.94], [44, 0.68],
      [46, 0.9], [49, 0.84], [51, 0.95], [46, 0.8],
    ],
    tension: [
      [42, 0.96], [42, 0.66], [54, 0.94], [42, 0.68],
      [44, 0.9], [46, 0.84], [58, 0.96], [46, 0.78],
      [47, 0.96], [49, 0.88], [51, 0.98], [49, 0.82],
      [46, 0.94], [44, 0.86], [42, 0.92], [41, 0.88],
    ],
    break: [
      [39, 0.95], [39, 0.6], [42, 0.84], [39, 0.62],
      [44, 0.88], [39, 0.64], [46, 0.92], [42, 0.72],
      [47, 0.94], [46, 0.78], [44, 0.88], [42, 0.74],
      [39, 0.92], [42, 0.82], [46, 0.92], [51, 0.95],
    ],
    climax: [
      [39, 1.0], [51, 0.94], [39, 0.72], [54, 0.98],
      [39, 0.76], [56, 0.96], [46, 0.84], [58, 0.98],
      [39, 1.0], [51, 0.94], [42, 0.82], [54, 0.96],
      [47, 0.92], [49, 0.94], [51, 1.0], [58, 0.98],
    ],
  };

  for (let bar = 0; bar < TOTAL_BARS - 1; bar++) {
    const mode: keyof typeof acidPatterns =
      bar < 4
        ? bar === 3 ? 'tension' : 'root'
        : bar < 10
          ? bar % 3 === 2 ? 'lift' : 'root'
          : bar < 14
            ? bar === 13 ? 'tension' : 'break'
            : bar < 20
              ? bar % 4 === 2 ? 'lift' : bar % 4 === 3 ? 'tension' : 'root'
              : bar === 26
                ? 'tension'
                : bar % 2 === 0 ? 'lift' : 'climax';

    const pattern = acidPatterns[mode];
    for (let s = 0; s < 16; s++) {
      // Sparse 8th-note acid feel in Intro bar 1-2 for progressive build
      if (bar < 2 && s % 2 === 1) continue;
      const [midi, vel] = pattern[s];
      lhRaw.push({
        timeBeat: bar * 4 + s * 0.25,
        durationBeat: bar < 2 ? 0.4 : 0.21,
        midiNote: midi,
        velocity: vel,
      });
    }
  }
  lhRaw.push({ timeBeat: 27 * 4, durationBeat: 3.4, midiNote: 39, velocity: 1.0, finger: 5 });

  // --- RIGHT HAND (KANAL 4 — 90s RAVE TECHNO LEAD) ---
  const stabA: NoteTuple[] = [[0, 0.42, 75, 0.92], [1.5, 0.22, 75, 0.84], [2.0, 0.42, 78, 0.94], [3.0, 0.42, 75, 0.88], [3.5, 0.42, 73, 0.86]];
  const stabB: NoteTuple[] = [[0, 0.42, 75, 0.92], [1.5, 0.22, 78, 0.86], [2.0, 0.42, 80, 0.94], [2.5, 0.42, 78, 0.88], [3.0, 0.85, 75, 0.9]];
  const climb3: NoteTuple[] = [[0, 0.22, 75, 0.92], [0.5, 0.22, 78, 0.88], [1.0, 0.42, 80, 0.94], [1.5, 0.22, 82, 0.96], [2.0, 0.42, 83, 0.96], [2.5, 0.42, 82, 0.92], [3.0, 0.42, 80, 0.9], [3.5, 0.42, 78, 0.88]];
  const launch4: NoteTuple[] = [[0, 0.42, 75, 0.92], [0.5, 0.22, 73, 0.86], [1.0, 0.42, 75, 0.9], [1.5, 0.42, 78, 0.92], [2.0, 0.22, 80, 0.92], [2.25, 0.22, 82, 0.94], [2.5, 0.22, 83, 0.96], [2.75, 0.22, 85, 0.98], [3.0, 0.85, 87, 1.0]];

  const main1: NoteTuple[] = [[0, 0.22, 75, 0.96], [0.25, 0.22, 75, 0.82], [0.5, 0.22, 78, 0.92], [0.75, 0.22, 75, 0.84], [1.0, 0.42, 82, 0.98], [1.5, 0.42, 80, 0.94], [2.0, 0.22, 78, 0.92], [2.5, 0.22, 75, 0.9], [3.0, 0.42, 78, 0.94], [3.5, 0.42, 80, 0.96]];
  const main2: NoteTuple[] = [[0, 0.22, 82, 0.96], [0.25, 0.22, 83, 0.92], [0.5, 0.42, 82, 0.94], [1.0, 0.42, 80, 0.92], [1.5, 0.42, 78, 0.92], [2.0, 0.42, 75, 0.94], [2.5, 0.22, 73, 0.88], [2.75, 0.22, 75, 0.9], [3.0, 0.85, 75, 0.94]];
  const main3: NoteTuple[] = [[0, 0.22, 83, 0.98], [0.25, 0.22, 78, 0.86], [0.5, 0.22, 75, 0.86], [0.75, 0.22, 78, 0.9], [1.0, 0.42, 83, 0.98], [1.5, 0.42, 85, 0.98], [2.0, 0.22, 80, 0.96], [2.25, 0.22, 78, 0.88], [2.5, 0.42, 80, 0.94], [3.0, 0.42, 82, 0.96], [3.5, 0.42, 80, 0.92]];
  const main4: NoteTuple[] = [[0, 0.42, 78, 0.94], [0.5, 0.42, 80, 0.94], [1.0, 0.42, 82, 0.96], [1.5, 0.42, 83, 0.98], [2.0, 0.22, 82, 0.94], [2.25, 0.22, 80, 0.9], [2.5, 0.22, 78, 0.9], [2.75, 0.22, 77, 0.88], [3.0, 0.85, 75, 0.96]];

  // Bridge eerie sparse combat chimes (Bars 11-14)
  const brk1: NoteTuple[] = [[0, 0.8, 75, 0.88], [2.0, 0.8, 78, 0.9]];
  const brk2: NoteTuple[] = [[0, 0.8, 80, 0.92], [1.5, 0.45, 78, 0.88], [2.5, 0.9, 75, 0.9]];
  const brk3: NoteTuple[] = [[0, 0.45, 75, 0.9], [1.0, 0.45, 78, 0.92], [2.0, 0.45, 82, 0.95], [3.0, 0.45, 83, 0.96]];
  const brk4: NoteTuple[] = [[0, 0.42, 82, 0.95], [0.5, 0.42, 83, 0.96], [1.0, 0.42, 85, 0.98], [1.5, 0.42, 87, 1.0], [2.0, 0.42, 85, 0.98], [2.5, 0.42, 87, 1.0], [3.0, 0.42, 87, 1.0], [3.5, 0.42, 87, 1.0]];

  const octDrive: NoteTuple[] = [[0, 0.22, 75, 0.96], [0.5, 0.22, 87, 0.98], [1.0, 0.42, 85, 0.94], [1.5, 0.42, 82, 0.96], [2.0, 0.22, 83, 0.96], [2.5, 0.22, 82, 0.92], [3.0, 0.42, 80, 0.94], [3.5, 0.42, 78, 0.92]];
  const climax1: NoteTuple[] = [[0, 0.22, 87, 1.0], [0.25, 0.22, 82, 0.9], [0.5, 0.22, 78, 0.9], [0.75, 0.22, 82, 0.94], [1.0, 0.22, 87, 1.0], [1.25, 0.22, 85, 0.94], [1.5, 0.42, 83, 0.96], [2.0, 0.22, 82, 0.96], [2.25, 0.22, 80, 0.9], [2.5, 0.42, 78, 0.94], [3.0, 0.42, 80, 0.94], [3.5, 0.42, 82, 0.98]];
  const climax2: NoteTuple[] = [[0, 0.22, 83, 0.98], [0.25, 0.22, 78, 0.9], [0.5, 0.22, 75, 0.9], [0.75, 0.22, 78, 0.92], [1.0, 0.22, 85, 0.98], [1.25, 0.22, 83, 0.94], [1.5, 0.42, 82, 0.96], [2.0, 0.22, 80, 0.96], [2.25, 0.22, 78, 0.9], [2.5, 0.42, 80, 0.94], [3.0, 0.42, 82, 0.96], [3.5, 0.42, 85, 0.98]];
  const climaxEnd: NoteTuple[] = [[0, 0.22, 75, 0.96], [0.25, 0.22, 78, 0.94], [0.5, 0.22, 80, 0.96], [0.75, 0.22, 82, 0.98], [1.0, 0.22, 83, 0.98], [1.25, 0.22, 85, 0.98], [1.5, 0.42, 87, 1.0], [2.0, 0.22, 85, 0.98], [2.5, 0.22, 85, 0.98], [3.0, 0.22, 85, 1.0], [3.5, 0.42, 85, 1.0]];

  const allLeadBars: NoteTuple[][] = [
    stabA, stabB, climb3, launch4,              // 1-4: Giriş
    main1, main2, main3, main4, main1, main4,   // 5-10: Bölüm A
    brk1, brk2, brk3, brk4,                     // 11-14: Köprü
    octDrive, main2, main3, octDrive, main1, launch4, // 15-20: Bölüm B
    climax1, climax2, climax1, main4, climax1, climax2, climaxEnd, // 21-27: Bölüm C
  ];
  allLeadBars.forEach((n, i) => addRH(i, n));

  // Final Bar 28 D#m power chord
  addRH(27, [
    [0.0, 3.4, 75, 1.0],
    [0.0, 3.4, 82, 0.9],
    [0.0, 3.4, 87, 0.96],
  ]);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'acidBass', 'r_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'raveLead', 'r_rh');

  return { ch3Events, ch4Events };
}

const perc = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicChannels();
const lhBounds = computeHandMidiBounds(ch3Events, 38, 60);
const rhBounds = computeHandMidiBounds(ch4Events, 71, 88);

export const REPTILE_TECHNO_COMPOSITION: CompositionData = {
  id: 'reptile-techno-140',
  shortTabLabel: 'Ders 3 · Reptile Techno (140 BPM)',
  title: 'Reptile Techno — 140 BPM 4 Kanallı Acid & Rave Dersi',
  description:
    '48.00 saniyelik tam formlu 90’lar Goa/Acid Tekno dersi. 4 padli 909 davul (Kick, Snare, Closed Hat, Open Hat), dinamik endüstriyel arka fon, ayrı Sol El TB-303 Acid Bas ve Sağ El Rave Supersaw Lead.',
  referenceNote: 'Referans tarz: Mortal Kombat Reptile Theme (90’lar Acid / Goa Tekno) · 140 BPM · D#m',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Acid Tekno',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Re# Minör (D# – F – F# – G# – A# – B – C#)',
  scaleShortLabel: 'Re# Minör (D#m)',
  scalePitchClasses: [3, 5, 6, 8, 10, 11, 1],
  tonicPitchClass: 3,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: REPTILE_CH1_VOICES,
  ch1Events: perc.ch1,
  ch2Events: perc.ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'Öğretici Perküsyon (4 Pad)',
      instruments: '909 Kick · Industrial Snare · 909 Closed Hat · 909 Open Hat',
      roleDescription:
        'Sol 1–2 ve Sağ 1–2 el işaretli 4 padli 140 BPM 909 tekno davul seti.',
      wavFilename: '01_reptile_k1_perkusyon_140bpm.wav',
      midiFilename: '01_reptile_k1_4pad_perkusyon_140bpm.mid',
      midiTrackTitle: 'Reptile Techno - Kanal 1 (4 Pad Perkusyon)',
    },
    ch2: {
      title: 'Arka Fon Endüstriyel Perküsyon',
      instruments: 'Endüstriyel Metal · 909 Rimshot · 909 Ride',
      roleDescription:
        'Acid break, geçiş vurguları ve arena zirvesine göre dinamik değişen endüstriyel perküsyon.',
      wavFilename: '02_reptile_k2_arkafon_140bpm.wav',
      midiTrackName: 'Ch5 - Endustriyel Arka Fon Perkusyon (Metal, Rim, Ride)',
    },
    ch3: {
      title: 'Sol El / Bas (Acid 303)',
      instruments: 'TB-303 Acid Techno Bass (D#m)',
      roleDescription:
        'Sol el Key Piano Roll için 1–5 parmak numaralı 16’lık TB-303 acid bas hattı.',
      instrumentLabel: 'Acid 303 Bass (Sol El)',
      instrument: 'acidBass',
      midiProgram: 39,
      midiTrackName: 'Ch6 - Sol El TB-303 Acid Techno Bass',
      wavFilename: '03_reptile_k3_solel_acid303_140bpm.wav',
      midiFilename: '03_reptile_k3_solel_acid303_140bpm.mid',
      midiTrackTitle: 'Reptile Techno - Kanal 3 Sol El Acid 303 Bass MIDI',
    },
    ch4: {
      title: 'Sağ El / Melodi (Rave Lead)',
      instruments: '90’lar Rave Supersaw Lead (D#m)',
      roleDescription:
        'Sağ el Key Piano Roll için 1–5 parmak numaralı agresif 90’lar rave synth melodisi.',
      instrumentLabel: 'Rave Lead (Sağ El)',
      instrument: 'raveLead',
      midiProgram: 81,
      midiTrackName: 'Ch7 - Sag El 90s Rave Techno Lead',
      wavFilename: '04_reptile_k4_sagel_ravelead_140bpm.wav',
      midiFilename: '04_reptile_k4_sagel_ravelead_140bpm.mid',
      midiTrackTitle: 'Reptile Techno - Kanal 4 Sag El Rave Lead MIDI',
    },
    mixWavFilename: '00_reptile_techno_birlesik_miks_140bpm.wav',
    fullMidiFilename: '00_reptile_techno_tum_kanallar_140bpm.mid',
    fullMidiTitle: 'Reptile Techno 140 BPM - Birlesik 4 Kanal Tam Parca',
    zipFilename: 'reptile_techno_140bpm_4kanal_paket.zip',
  },
};
