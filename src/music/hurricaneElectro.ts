import {
  assignErgonomicFingers,
  buildSections,
  computeHandMidiBounds,
  makeCh1VoiceMeta,
  PercussionBuilder,
  RawMelodicNote,
} from './pedagogyHelpers';
import { Ch1VoiceMeta, CompositionData } from './types';

const BPM = 126;
const TOTAL_BARS = 24;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 96 beats
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 45.71 sn

const HURRICANE_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'kick',
    label: 'Electro Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: 'French-house 4/4 itişli elektro bas davul',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'electroClap',
    label: 'Electro Clap',
    shortLabel: 'CLAP',
    midiChannel: 2,
    midiNote: 39,
    role: 'Sol el senkoplu disko alkış vurgusu',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'snare',
    label: 'Electro Snare',
    shortLabel: 'SNARE',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 4. zaman keskin elektro trampet & ataklar',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'hihat',
    label: 'Disco Hi-Hat',
    shortLabel: 'HAT',
    midiChannel: 4,
    midiNote: 42,
    role: 'Ara vuruş ve 16’lık parlak metalik hi-hat',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — C#m Nabız',
    subtitle: 'Sade Kick + Hi-Hat açılışı ve filtreli elektro synth girişi',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — French-House Tema',
    subtitle: '4-pad elektro groove, C#m–B–A–F#m yürüyüşü ve analog lead',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Bölüm B — Yükselen Nakarat',
    subtitle: 'Üst oktav sawtooth melodi ve senkoplu disko çift kick',
    startBar: 9,
    endBar: 12,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Breakdown & Build-Up',
    subtitle: 'Yarı zamanlı elektro kırılım, analog tom geçişleri ve snare tırmanışı',
    startBar: 13,
    endBar: 16,
  },
  {
    id: 'C',
    label: 'Bölüm C — Synthwave Zirve Drop',
    subtitle: 'Tam 4-pad enerji, 16’lık arpej zirvesi ve final tırmanışı',
    startBar: 17,
    endBar: 23,
  },
  {
    id: 'FINAL',
    label: 'Final',
    subtitle: 'Do# Minör tam akor vuruşu ve temiz kapanış',
    startBar: 24,
    endBar: 24,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(HURRICANE_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS - 1; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isBreak = bar >= 12 && bar < 15;
    const isBuild = bar === 15;
    const isFinalBuild = bar === 22;

    if (isIntro) {
      // Intro: Four-on-the-floor kick + offbeat hi-hat; snare/clap enter in bars 3-4
      for (const s of [0, 1, 2, 3]) pb.hit1('kick', b + s, 0.92, 0.34);
      for (const s of [0.5, 1.5, 2.5, 3.5]) pb.hit1('hihat', b + s, 0.78, 0.18);
      if (bar >= 2) {
        pb.hit1('snare', b + 1.0, 0.84, 0.22);
        pb.hit1('snare', b + 3.0, 0.88, 0.22);
        pb.hit1('electroClap', b + 3.0, 0.8, 0.22);
      }
      if (bar === 3) {
        pb.hit1('snare', b + 3.5, 0.86, 0.18);
        pb.hit1('snare', b + 3.75, 0.94, 0.18);
      }

      // Ch2 Intro: Soft 8th shaker, tom turnaround on bar 4
      for (let s = 0; s < 4; s += 0.5) pb.hit2('shaker', 70, b + s, 0.45 + (s % 1) * 0.2, 0.12);
      if (bar === 3) {
        pb.hit2('tom', 45, b + 2.5, 0.8, 0.24);
        pb.hit2('tom', 45, b + 3.0, 0.86, 0.24);
        pb.hit2('tom', 45, b + 3.5, 0.92, 0.24);
      }
    } else if (isBreak) {
      // Breakdown (Bars 13-15): Half-time atmospheric pulse so the track breathes!
      pb.hit1('kick', b + 0.0, 0.95, 0.38);
      if (bar === 14) pb.hit1('kick', b + 2.0, 0.9, 0.34);
      pb.hit1('electroClap', b + 2.0, 0.88, 0.26);
      pb.hit1('hihat', b + 1.0, 0.7, 0.2);
      pb.hit1('hihat', b + 3.0, 0.74, 0.2);

      // Ch2 Breakdown: Wide clap + melodic analog tom hits
      pb.hit2('clap', 39, b + 2.0, 0.82, 0.28);
      pb.hit2('tom', 45, b + 3.5, 0.78, 0.24);
      if (bar === 14) {
        pb.hit2('tom', 45, b + 2.75, 0.82, 0.22);
        pb.hit2('tom', 45, b + 3.25, 0.86, 0.22);
      }
    } else if (isBuild) {
      // Bar 16 Build-Up before Drop!
      pb.hit1('kick', b + 0.0, 0.96, 0.28);
      pb.hit1('kick', b + 1.0, 0.96, 0.28);
      pb.hit1('kick', b + 2.0, 0.98, 0.24);
      pb.hit1('kick', b + 2.5, 0.96, 0.22);
      for (const s of [0, 1, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
        pb.hit1('snare', b + s, 0.76 + (s / 4) * 0.24, 0.16);
      }
      pb.hit1('electroClap', b + 3.0, 0.94, 0.2);
      pb.hit1('electroClap', b + 3.5, 0.98, 0.2);

      pb.hit2('tom', 45, b + 2.0, 0.86, 0.2);
      pb.hit2('tom', 45, b + 2.5, 0.9, 0.2);
      pb.hit2('tom', 45, b + 3.0, 0.94, 0.2);
      pb.hit2('clap', 39, b + 3.5, 0.98, 0.22);
    } else {
      // Sections A (5-8), B (9-12), C (17-23)
      const isClimax = bar >= 16;
      for (const s of [0, 1, 2]) pb.hit1('kick', b + s, 0.98, 0.34);
      if (!isFinalBuild) pb.hit1('kick', b + 3, 0.94, 0.34);
      if (bar % 2 === 1 && !isFinalBuild) pb.hit1('kick', b + 3.5, 0.86, 0.24);

      if (!isFinalBuild) {
        pb.hit1('snare', b + 1.0, 0.94, 0.24);
        pb.hit1('snare', b + 3.0, 0.98, 0.24);
        pb.hit1('electroClap', b + 1.0, 0.84, 0.22);
        pb.hit1('electroClap', b + 3.0, 0.9, 0.22);
        if (isClimax && bar % 2 === 1) pb.hit1('electroClap', b + 3.75, 0.78, 0.16);
        if (bar === 7 || bar === 11 || bar === 19) {
          pb.hit1('snare', b + 3.5, 0.84, 0.18);
          pb.hit1('snare', b + 3.75, 0.92, 0.18);
        }
      } else {
        for (const s of [1, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
          pb.hit1('snare', b + s, 0.84 + (s / 4) * 0.16, 0.16);
        }
      }

      for (const s of [0.5, 1.5, 2.5, 3.5]) pb.hit1('hihat', b + s, 0.86, 0.2);
      pb.hit1('hihat', b + 0.75, 0.56, 0.14);
      pb.hit1('hihat', b + 2.75, 0.58, 0.14);
      if (isClimax && !isFinalBuild) {
        pb.hit1('hihat', b + 1.75, 0.62, 0.14);
        pb.hit1('hihat', b + 3.75, 0.66, 0.14);
      }

      // Ch2 Dynamic Electro Backing
      pb.hit2('clap', 39, b + 1.0, isClimax ? 0.94 : 0.84, 0.26);
      pb.hit2('clap', 39, b + 3.0, isClimax ? 0.96 : 0.88, 0.26);
      const shakerSteps = isClimax
        ? [0, 0.5, 0.75, 1, 1.5, 1.75, 2, 2.5, 2.75, 3, 3.5, 3.75]
        : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
      for (const s of shakerSteps) {
        pb.hit2('shaker', 70, b + s, s % 1 === 0.5 ? 0.72 : 0.48, 0.12);
      }
      if (bar === 7 || bar === 11 || bar === 19 || isFinalBuild) {
        pb.hit2('tom', 45, b + 2.5, 0.86, 0.22);
        pb.hit2('tom', 45, b + 3.0, 0.92, 0.22);
        pb.hit2('tom', 45, b + 3.5, 0.96, 0.22);
      }
    }
  }

  // FINAL Bar 24 (beat 92..96)
  const fin = 23 * 4;
  pb.hit1('kick', fin, 1.0, 0.6);
  pb.hit1('electroClap', fin, 0.96, 0.5);
  pb.hit1('hihat', fin, 0.96, 0.5);
  pb.hit2('clap', 39, fin, 0.98, 0.5);
  pb.hit2('tom', 45, fin, 0.9, 0.5);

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

  // GIRIS (Bars 1-4): Atmospheric C#m arpeggio pulse building anticipation
  const introArps: NoteTuple[][] = [
    [[0, 0.45, 73, 0.82], [1, 0.45, 76, 0.84], [2, 0.45, 80, 0.88], [3, 0.45, 76, 0.84]],
    [[0, 0.45, 71, 0.82], [1, 0.45, 75, 0.84], [2, 0.45, 78, 0.88], [3, 0.45, 75, 0.84]],
    [[0, 0.45, 69, 0.84], [0.5, 0.4, 73, 0.82], [1.5, 0.45, 76, 0.88], [2.5, 0.45, 80, 0.9], [3.5, 0.45, 76, 0.86]],
    [[0, 0.45, 78, 0.88], [0.5, 0.4, 76, 0.86], [1.5, 0.45, 75, 0.88], [2.5, 0.45, 76, 0.92], [3.0, 0.45, 78, 0.94], [3.5, 0.45, 80, 0.96]],
  ];
  introArps.forEach((n, i) => addRH(i, n));

  // BÖLÜM A (Bars 5-8): Signature C#m French-House riff
  const themeA: NoteTuple[][] = [
    [[0, 0.45, 73, 0.92], [0.5, 0.22, 75, 0.82], [0.75, 0.45, 76, 0.9], [1.5, 0.45, 73, 0.86], [2.0, 0.45, 80, 0.94], [2.5, 0.45, 78, 0.88], [3.0, 0.45, 76, 0.9], [3.5, 0.45, 75, 0.84]],
    [[0, 0.45, 71, 0.9], [0.5, 0.22, 73, 0.84], [0.75, 0.45, 75, 0.88], [1.5, 0.45, 76, 0.92], [2.0, 0.45, 75, 0.86], [2.5, 0.45, 73, 0.88], [3.0, 0.9, 71, 0.86]],
    [[0, 0.45, 69, 0.9], [0.5, 0.22, 73, 0.84], [0.75, 0.45, 76, 0.92], [1.5, 0.45, 80, 0.95], [2.0, 0.45, 81, 0.94], [2.5, 0.45, 80, 0.9], [3.0, 0.45, 76, 0.88], [3.5, 0.45, 73, 0.84]],
    [[0, 0.45, 78, 0.92], [0.5, 0.45, 76, 0.88], [1.0, 0.45, 75, 0.88], [1.5, 0.45, 73, 0.86], [2.0, 0.45, 75, 0.9], [2.5, 0.45, 76, 0.9], [3.0, 0.45, 78, 0.94], [3.5, 0.45, 80, 0.96]],
  ];
  themeA.forEach((n, i) => addRH(4 + i, n));

  // BÖLÜM B (Bars 9-12): Soaring C#6 French-House Chorus
  const themeB: NoteTuple[][] = [
    [[0, 0.65, 85, 0.98], [0.75, 0.45, 83, 0.92], [1.5, 0.45, 80, 0.94], [2.0, 0.45, 78, 0.9], [2.5, 0.45, 76, 0.92], [3.0, 0.45, 78, 0.9], [3.5, 0.45, 80, 0.94]],
    [[0, 0.65, 83, 0.96], [0.75, 0.45, 80, 0.9], [1.5, 0.45, 78, 0.9], [2.0, 0.45, 75, 0.92], [2.5, 0.45, 76, 0.88], [3.0, 0.45, 78, 0.92], [3.5, 0.45, 80, 0.92]],
    [[0, 0.65, 81, 0.96], [0.75, 0.45, 80, 0.92], [1.5, 0.45, 76, 0.92], [2.0, 0.45, 73, 0.9], [2.5, 0.45, 76, 0.9], [3.0, 0.45, 80, 0.94], [3.5, 0.45, 81, 0.94]],
    [[0, 0.45, 78, 0.92], [0.5, 0.22, 80, 0.88], [0.75, 0.45, 81, 0.94], [1.5, 0.45, 80, 0.9], [2.0, 0.45, 78, 0.9], [2.5, 0.45, 76, 0.88], [3.0, 0.45, 75, 0.92], [3.5, 0.45, 80, 0.95]],
  ];
  themeB.forEach((n, i) => addRH(8 + i, n));

  // KÖPRÜ (Bars 13-16): Emotional synthwave breakdown & build-up
  const bridgeBars: NoteTuple[][] = [
    [[0, 1.4, 76, 0.86], [1.5, 0.9, 80, 0.9], [2.5, 1.4, 78, 0.88]],
    [[0, 1.4, 75, 0.86], [1.5, 0.9, 78, 0.9], [2.5, 1.4, 76, 0.88]],
    [[0, 0.9, 73, 0.88], [1.0, 0.9, 76, 0.9], [2.0, 0.9, 80, 0.94], [3.0, 0.9, 81, 0.95]],
    [[0, 0.45, 78, 0.92], [0.5, 0.45, 80, 0.94], [1.0, 0.45, 81, 0.96], [1.5, 0.45, 83, 0.98], [2.0, 0.45, 80, 0.96], [2.5, 0.45, 81, 0.98], [3.0, 0.45, 83, 1.0], [3.5, 0.45, 83, 1.0]],
  ];
  bridgeBars.forEach((n, i) => addRH(12 + i, n));

  // BÖLÜM C (Bars 17-23): Climactic arpeggio drop & anthemic finale
  const climaxBars: NoteTuple[][] = [
    [[0, 0.22, 85, 0.98], [0.25, 0.22, 80, 0.88], [0.5, 0.22, 76, 0.88], [0.75, 0.22, 80, 0.9], [1.0, 0.45, 85, 0.98], [1.5, 0.45, 83, 0.94], [2.0, 0.22, 80, 0.92], [2.25, 0.22, 78, 0.88], [2.5, 0.45, 76, 0.92], [3.0, 0.45, 78, 0.92], [3.5, 0.45, 80, 0.95]],
    [[0, 0.22, 83, 0.96], [0.25, 0.22, 78, 0.88], [0.5, 0.22, 75, 0.88], [0.75, 0.22, 78, 0.9], [1.0, 0.45, 83, 0.96], [1.5, 0.45, 80, 0.92], [2.0, 0.45, 78, 0.92], [2.5, 0.45, 76, 0.9], [3.0, 0.45, 75, 0.92], [3.5, 0.45, 78, 0.94]],
    [[0, 0.22, 81, 0.96], [0.25, 0.22, 76, 0.88], [0.5, 0.22, 73, 0.88], [0.75, 0.22, 76, 0.9], [1.0, 0.45, 81, 0.98], [1.5, 0.45, 80, 0.94], [2.0, 0.45, 76, 0.92], [2.5, 0.45, 78, 0.92], [3.0, 0.45, 80, 0.95], [3.5, 0.45, 81, 0.96]],
    [[0, 0.45, 78, 0.94], [0.5, 0.45, 80, 0.94], [1.0, 0.45, 81, 0.96], [1.5, 0.45, 83, 0.98], [2.0, 0.45, 80, 0.94], [2.5, 0.45, 78, 0.92], [3.0, 0.45, 76, 0.92], [3.5, 0.45, 75, 0.94]],
    [[0, 0.45, 73, 0.95], [0.5, 0.45, 85, 0.98], [1.0, 0.45, 83, 0.94], [1.5, 0.45, 80, 0.94], [2.0, 0.22, 78, 0.9], [2.25, 0.22, 76, 0.9], [2.5, 0.45, 78, 0.92], [3.0, 0.45, 80, 0.95], [3.5, 0.45, 76, 0.92]],
    [[0, 0.45, 81, 0.96], [0.5, 0.45, 80, 0.94], [1.0, 0.45, 78, 0.94], [1.5, 0.45, 76, 0.92], [2.0, 0.45, 75, 0.94], [2.5, 0.45, 76, 0.94], [3.0, 0.45, 78, 0.96], [3.5, 0.45, 80, 0.98]],
    [[0, 0.45, 73, 0.94], [0.5, 0.45, 75, 0.94], [1.0, 0.45, 76, 0.96], [1.5, 0.45, 78, 0.96], [2.0, 0.45, 80, 0.98], [2.5, 0.45, 81, 0.98], [3.0, 0.45, 83, 1.0], [3.5, 0.45, 83, 1.0]],
  ];
  climaxBars.forEach((n, i) => addRH(16 + i, n));

  // FINAL Bar 24: Wide C#m power chord
  addRH(23, [
    [0.0, 3.4, 73, 1.0],
    [0.0, 3.4, 80, 0.88],
    [0.0, 3.4, 85, 0.95],
  ]);

  // --- LEFT HAND (KANAL 3 — FRENCH-HOUSE OCTAVE SYNTH BASS) ---
  const barRoots = [
    49, 47, 45, 42, // Bars 1-4:  Giris
    49, 47, 45, 42, // Bars 5-8:  A
    49, 47, 45, 42, // Bars 9-12: B
    45, 47, 49, 44, // Bars 13-16: Köprü (A -> B -> C#m -> G# build)
    49, 47, 45, 42, // Bars 17-20: C Drop 1
    49, 45, 44,     // Bars 21-23: C Finale -> G# dominant surge
  ];

  barRoots.forEach((root, barIdx) => {
    const b = barIdx * 4;
    const oct = root + 12;

    if (barIdx < 4) {
      // Intro: Smooth pulsing quarter-note roots with octave lift
      lhRaw.push({ timeBeat: b + 0.0, durationBeat: 0.85, midiNote: root, velocity: 0.86 });
      lhRaw.push({ timeBeat: b + 1.0, durationBeat: 0.85, midiNote: root, velocity: 0.8 });
      lhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.85, midiNote: root, velocity: 0.86 });
      lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.45, midiNote: oct, velocity: 0.82 });
      lhRaw.push({ timeBeat: b + 3.5, durationBeat: 0.45, midiNote: root, velocity: 0.84 });
    } else if (barIdx >= 12 && barIdx < 15) {
      // Breakdown: Sustained deep bass anchors
      lhRaw.push({ timeBeat: b + 0.0, durationBeat: 1.85, midiNote: root, velocity: 0.88 });
      lhRaw.push({ timeBeat: b + 2.0, durationBeat: 1.85, midiNote: root + 7, velocity: 0.8 });
    } else if (barIdx === 15 || barIdx === 22) {
      // Build-up: Driving 8th octave surge
      for (let i = 0; i < 8; i++) {
        lhRaw.push({
          timeBeat: b + i * 0.5,
          durationBeat: 0.42,
          midiNote: i % 2 === 0 ? root : oct,
          velocity: 0.86 + i * 0.018,
        });
      }
    } else {
      // Pumping French-house octave bounce
      for (let i = 0; i < 8; i++) {
        const isLastTurn = i === 7 && (barIdx === 11 || barIdx === 19);
        lhRaw.push({
          timeBeat: b + i * 0.5,
          durationBeat: 0.42,
          midiNote: isLastTurn ? 44 : i % 2 === 0 ? root : oct,
          velocity: i % 2 === 0 ? 0.92 : 0.8,
        });
      }
    }
  });

  lhRaw.push({ timeBeat: 23 * 4 + 0.0, durationBeat: 3.4, midiNote: 49, velocity: 0.98, finger: 5 });
  lhRaw.push({ timeBeat: 23 * 4 + 0.0, durationBeat: 3.4, midiNote: 61, velocity: 0.82, finger: 1 });

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'synthBass', 'h_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'synthLead', 'h_rh');

  return { ch3Events, ch4Events };
}

const perc = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicChannels();
const lhBounds = computeHandMidiBounds(ch3Events, 41, 62);
const rhBounds = computeHandMidiBounds(ch4Events, 68, 86);

export const HURRICANE_ELECTRO_COMPOSITION: CompositionData = {
  id: 'hurricane-electro-126',
  shortTabLabel: 'Ders 2 · Hurricane Electro (126 BPM)',
  title: 'Hurricane Electro — 126 BPM 4 Kanallı Electro Stüdyo',
  description:
    '“Flower In A Hurricane (Justice)” tarzından esinlenen 45.71 saniyelik çok bölümlü French-house elektro dersi. Giriş, Nakarat, Breakdown, Build-Up ve Zirve Drop akışıyla 4 padli elektro davul, ayrı Sol El Oktav Bas ve Sağ El Sawtooth Lead.',
  referenceNote: 'Referans esinlenme: Flower In A Hurricane (Justice) · 126 BPM · C#m',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Electro-Disco',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Do# Minör (C# – D# – E – F# – G# – A – B)',
  scaleShortLabel: 'Do# Minör (C#m)',
  scalePitchClasses: [1, 3, 4, 6, 8, 9, 11],
  tonicPitchClass: 1,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: HURRICANE_CH1_VOICES,
  ch1Events: perc.ch1,
  ch2Events: perc.ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'Öğretici Perküsyon (4 Pad)',
      instruments: 'Electro Kick · Electro Clap · Electro Snare · Disco Hi-Hat',
      roleDescription:
        'Sol 1–2 ve Sağ 1–2 el işaretli 4 padli French-house elektro davul kanalı.',
      wavFilename: '01_hurricane_k1_perkusyon_126bpm.wav',
      midiFilename: '01_hurricane_k1_4pad_perkusyon_126bpm.mid',
      midiTrackTitle: 'Hurricane Electro - Kanal 1 (4 Pad Perkusyon)',
    },
    ch2: {
      title: 'Arka Fon Elektro Perküsyon',
      instruments: 'Disco Clap · Analog Tom · Dinamik Shaker',
      roleDescription:
        'Breakdown, tom yükselişleri ve nakarat geçişlerine uyumlu dinamik arka fon perküsyon.',
      wavFilename: '02_hurricane_k2_arkafon_126bpm.wav',
      midiTrackName: 'Ch5 - Arka Fon Elektro Perkusyon (Clap, Tom, Shaker)',
    },
    ch3: {
      title: 'Sol El / Bas (Synth Bass)',
      instruments: 'French-House Octave Synth Bass (C#m)',
      roleDescription:
        'Sol el Key Piano Roll için 1–5 parmak numaralı pompalayan elektro oktav bas hattı.',
      instrumentLabel: 'Synth Bass (Sol El)',
      instrument: 'synthBass',
      midiProgram: 38,
      midiTrackName: 'Ch6 - Sol El French-House Octave Bass',
      wavFilename: '03_hurricane_k3_solel_bas_126bpm.wav',
      midiFilename: '03_hurricane_k3_solel_bas_126bpm.mid',
      midiTrackTitle: 'Hurricane Electro - Kanal 3 Sol El Synth Bass MIDI',
    },
    ch4: {
      title: 'Sağ El / Melodi (Synth Lead)',
      instruments: 'Analog Saw Lead (Do# Minör)',
      roleDescription:
        'Sağ el Key Piano Roll için 1–5 parmak numaralı analog sawtooth elektro ana melodi.',
      instrumentLabel: 'Analog Saw Lead (Sağ El)',
      instrument: 'synthLead',
      midiProgram: 81,
      midiTrackName: 'Ch7 - Sag El Analog Saw Synth Lead',
      wavFilename: '04_hurricane_k4_sagel_lead_126bpm.wav',
      midiFilename: '04_hurricane_k4_sagel_lead_126bpm.mid',
      midiTrackTitle: 'Hurricane Electro - Kanal 4 Sag El Synth Lead MIDI',
    },
    mixWavFilename: '00_hurricane_electro_birlesik_miks_126bpm.wav',
    fullMidiFilename: '00_hurricane_electro_tum_kanallar_126bpm.mid',
    fullMidiTitle: 'Hurricane Electro 126 BPM - Birlesik 4 Kanal Tam Parca',
    zipFilename: 'hurricane_electro_126bpm_4kanal_paket.zip',
  },
};
