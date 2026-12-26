import {
  assignErgonomicFingers,
  buildSections,
  computeHandMidiBounds,
  makeCh1VoiceMeta,
  PercussionBuilder,
  RawMelodicNote,
} from './pedagogyHelpers';
import { Ch1VoiceMeta, CompositionData } from './types';

const BPM = 98;
const TOTAL_BARS = 20;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 80 beats
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 48.98 sn

const ANATOLIAN_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'dum',
    label: 'Darbuka Düm',
    shortLabel: 'DÜM',
    midiChannel: 1,
    midiNote: 36,
    role: 'Temel bas vuruş (1. ve 3. zaman)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'darbukaSlap',
    label: 'Darbuka Ka / Slap',
    shortLabel: 'KA',
    midiChannel: 2,
    midiNote: 39,
    role: 'Sol el tok kenar cevap vuruşu',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'tek',
    label: 'Darbuka Tek',
    shortLabel: 'TEK',
    midiChannel: 3,
    midiNote: 38,
    role: 'Sağ el keskin rim & oynak senkop',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'zil',
    label: 'Parmak Zili',
    shortLabel: 'ZİL',
    midiChannel: 4,
    midiNote: 42,
    role: 'Parlak pirinç aksan & süsleme vuruşu',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş',
    subtitle: 'Sıcak Ud + Bendir açılışı ve sade 2-pad Düm-Tek nabzı',
    startBar: 1,
    endBar: 2,
  },
  {
    id: 'A',
    label: 'Bölüm A — Temel Oyun Havası',
    subtitle: 'Dengeli 4-pad Düm-Ka-Tek-Zil kalıbı ve La Hicaz ana teması',
    startBar: 3,
    endBar: 6,
  },
  {
    id: 'B',
    label: 'Bölüm B — Oynak Nakarat',
    subtitle: 'Çift düm zıplaması, tiz Bağlama çıkışı ve hareketli kaşık eşliği',
    startBar: 7,
    endBar: 10,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Darbuka & Ud Diyaloğu',
    subtitle: 'Sol el Ka/Slap vurgulu ritim kırılımı ve yürüyen Ud bas hattı',
    startBar: 11,
    endBar: 14,
  },
  {
    id: 'C',
    label: 'Bölüm C — Zirve & Saz Yürüyüşü',
    subtitle: 'Enerjik 16’lık Bağlama koşusu, tam 4 pad ve coşkulu davul dolguları',
    startBar: 15,
    endBar: 19,
  },
  {
    id: 'FINAL',
    label: 'Final',
    subtitle: 'La Hicaz karar akoru ve tınlayan Anadolu kapanışı',
    startBar: 20,
    endBar: 20,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(ANATOLIAN_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS - 1; bar++) {
    const b = bar * 4;

    if (bar < 2) {
      // GIRIS (Bars 1-2): Warm sparse intro building groove
      pb.hit1('dum', b + 0.0, 0.9, 0.35);
      pb.hit1('tek', b + 1.0, 0.78, 0.2);
      pb.hit1('dum', b + 2.0, 0.86, 0.32);
      pb.hit1('tek', b + 3.0, 0.82, 0.22);
      if (bar === 1) {
        pb.hit1('darbukaSlap', b + 2.75, 0.76, 0.18);
        pb.hit1('tek', b + 3.5, 0.84, 0.18);
        pb.hit1('zil', b + 3.75, 0.86, 0.22);
      }

      // Ch2 Intro: Gentle Bendir pulse, Davul enters softly on bar 2
      pb.hit2('bendir', 41, b + 0.0, 0.62, 0.35);
      pb.hit2('bendir', 41, b + 1.5, 0.56, 0.25);
      pb.hit2('bendir', 41, b + 2.0, 0.66, 0.35);
      pb.hit2('bendir', 41, b + 3.0, 0.7, 0.28);
      if (bar === 1) {
        pb.hit2('davul', 35, b + 0.0, 0.74, 0.42);
        pb.hit2('davul', 35, b + 2.0, 0.78, 0.42);
        pb.hit2('kasik', 76, b + 3.0, 0.66, 0.14);
        pb.hit2('kasik', 76, b + 3.5, 0.74, 0.14);
      }
    } else if (bar < 6) {
      // BÖLÜM A (Bars 3-6): Clear 4-pad Anatolian groove
      pb.hit1('dum', b + 0.0, 0.96, 0.35);
      pb.hit1('tek', b + 0.75, 0.84, 0.2);
      pb.hit1('zil', b + 1.0, 0.78, 0.24);
      pb.hit1('darbukaSlap', b + 1.5, 0.82, 0.18);
      pb.hit1('dum', b + 2.0, 0.92, 0.34);
      pb.hit1('zil', b + 2.5, 0.82, 0.24);
      pb.hit1('tek', b + 3.0, 0.9, 0.22);
      if (bar % 2 === 1) {
        pb.hit1('darbukaSlap', b + 3.5, 0.78, 0.18);
      }
      if (bar === 5) {
        pb.hit1('tek', b + 3.5, 0.86, 0.18);
        pb.hit1('zil', b + 3.75, 0.9, 0.22);
      }

      // Ch2 Section A: Steady Davul + Bendir + offbeat Kaşık
      pb.hit2('davul', 35, b + 0.0, 0.84, 0.45);
      pb.hit2('davul', 35, b + 2.0, 0.78, 0.42);
      if (bar === 5) pb.hit2('davul', 35, b + 3.0, 0.86, 0.36);

      pb.hit2('bendir', 41, b + 0.0, 0.66, 0.32);
      pb.hit2('bendir', 41, b + 1.0, 0.72, 0.26);
      pb.hit2('bendir', 41, b + 2.0, 0.68, 0.32);
      pb.hit2('bendir', 41, b + 3.0, 0.76, 0.26);

      for (const s of [0.5, 1.5, 2.5, 3.5]) {
        pb.hit2('kasik', 76, b + s, s === 1.5 || s === 3.5 ? 0.74 : 0.64, 0.14);
      }
    } else if (bar < 10) {
      // BÖLÜM B (Bars 7-10): Energetic double-düm dance chorus
      pb.hit1('dum', b + 0.0, 0.98, 0.35);
      pb.hit1('zil', b + 0.5, 0.78, 0.22);
      pb.hit1('tek', b + 0.75, 0.86, 0.18);
      pb.hit1('darbukaSlap', b + 1.5, 0.88, 0.18);
      pb.hit1('dum', b + 2.0, 0.95, 0.32);
      pb.hit1('dum', b + 2.5, 0.86, 0.28);
      pb.hit1('tek', b + 3.0, 0.92, 0.22);
      if (bar < 9) {
        pb.hit1('zil', b + 3.5, 0.86, 0.24);
      } else {
        pb.hit1('darbukaSlap', b + 3.25, 0.82, 0.16);
        pb.hit1('dum', b + 3.5, 0.92, 0.24);
        pb.hit1('zil', b + 3.75, 0.92, 0.24);
      }

      // Ch2 Section B: Syncopated double-davul + lively kaşık dance pattern
      pb.hit2('davul', 35, b + 0.0, 0.92, 0.45);
      pb.hit2('davul', 35, b + 2.0, 0.88, 0.42);
      pb.hit2('davul', 35, b + 2.5, 0.78, 0.34);
      if (bar === 9) pb.hit2('davul', 35, b + 3.25, 0.88, 0.32);

      for (const s of [0.0, 1.0, 1.5, 2.0, 3.0, 3.5]) {
        pb.hit2('bendir', 41, b + s, s === 1.0 || s === 3.0 ? 0.78 : 0.62, 0.24);
      }
      for (const s of [0.5, 1.0, 1.5, 2.5, 3.0, 3.5]) {
        pb.hit2('kasik', 76, b + s, s === 1.0 || s === 3.0 ? 0.84 : 0.68, 0.14);
      }
    } else if (bar < 14) {
      // KÖPRÜ (Bars 11-14): Percussive call-and-response spotlight (Ka/Slap & Tek dialogue)
      pb.hit1('dum', b + 0.0, 0.94, 0.34);
      pb.hit1('darbukaSlap', b + 0.5, 0.84, 0.18);
      pb.hit1('tek', b + 1.0, 0.88, 0.2);
      pb.hit1('darbukaSlap', b + 1.25, 0.76, 0.16);
      pb.hit1('zil', b + 1.5, 0.82, 0.22);
      pb.hit1('dum', b + 2.0, 0.9, 0.32);
      pb.hit1('tek', b + 2.5, 0.86, 0.18);
      pb.hit1('darbukaSlap', b + 2.75, 0.84, 0.18);
      pb.hit1('tek', b + 3.0, 0.92, 0.2);
      if (bar === 13) {
        pb.hit1('darbukaSlap', b + 3.25, 0.86, 0.16);
        pb.hit1('tek', b + 3.5, 0.92, 0.16);
        pb.hit1('zil', b + 3.75, 0.94, 0.22);
      } else {
        pb.hit1('zil', b + 3.5, 0.8, 0.22);
      }

      // Ch2 Bridge: Pulls back Davul on bars 11-12 for breathing room, builds on 13-14!
      if (bar >= 12) {
        pb.hit2('davul', 35, b + 0.0, 0.86, 0.42);
        pb.hit2('davul', 35, b + 1.5, 0.72, 0.34);
        pb.hit2('davul', 35, b + 2.5, 0.8, 0.34);
      } else {
        pb.hit2('davul', 35, b + 0.0, 0.76, 0.42);
      }
      pb.hit2('bendir', 41, b + 0.0, 0.72, 0.32);
      pb.hit2('bendir', 41, b + 0.75, 0.62, 0.22);
      pb.hit2('bendir', 41, b + 2.0, 0.74, 0.32);
      pb.hit2('bendir', 41, b + 2.75, 0.68, 0.24);
      if (bar === 13) {
        pb.hit2('kasik', 76, b + 2.5, 0.76, 0.14);
        pb.hit2('kasik', 76, b + 3.0, 0.84, 0.14);
        pb.hit2('kasik', 76, b + 3.5, 0.9, 0.14);
      }
    } else {
      // BÖLÜM C (Bars 15-19): Full climactic festival energy
      const isLastRun = bar === 18;
      pb.hit1('dum', b + 0.0, 1.0, 0.35);
      pb.hit1('zil', b + 0.5, 0.86, 0.22);
      pb.hit1('tek', b + 0.75, 0.88, 0.18);
      pb.hit1('darbukaSlap', b + 1.0, 0.82, 0.18);
      pb.hit1('zil', b + 1.5, 0.88, 0.22);
      pb.hit1('dum', b + 2.0, 0.98, 0.32);
      if (!isLastRun) {
        pb.hit1('dum', b + 2.5, 0.9, 0.28);
        pb.hit1('tek', b + 3.0, 0.95, 0.2);
        pb.hit1('darbukaSlap', b + 3.5, 0.86, 0.18);
        if (bar % 2 === 1) pb.hit1('zil', b + 3.75, 0.88, 0.22);
      } else {
        // Bar 19 climactic 4-pad percussion roll into Bar 20 final hit
        pb.hit1('tek', b + 2.5, 0.9, 0.18);
        pb.hit1('darbukaSlap', b + 2.75, 0.88, 0.18);
        pb.hit1('dum', b + 3.0, 0.98, 0.26);
        pb.hit1('tek', b + 3.25, 0.92, 0.16);
        pb.hit1('darbukaSlap', b + 3.5, 0.94, 0.16);
        pb.hit1('zil', b + 3.75, 0.98, 0.22);
      }

      // Ch2 Climax: Full festive Davul, Bendir & dense Kaşık shimmer
      pb.hit2('davul', 35, b + 0.0, 0.96, 0.45);
      pb.hit2('davul', 35, b + 2.0, 0.94, 0.42);
      pb.hit2('davul', 35, b + 2.5, 0.86, 0.35);
      if (isLastRun) {
        pb.hit2('davul', 35, b + 3.0, 0.94, 0.34);
        pb.hit2('davul', 35, b + 3.5, 0.98, 0.34);
      }
      for (const s of [0.0, 1.0, 1.5, 2.0, 3.0, 3.5]) {
        pb.hit2('bendir', 41, b + s, 0.76, 0.25);
      }
      for (const s of [0.5, 1.0, 1.5, 1.75, 2.5, 3.0, 3.5, 3.75]) {
        pb.hit2('kasik', 76, b + s, s % 1 === 0 ? 0.88 : 0.72, 0.14);
      }
    }
  }

  // FINAL Bar 20 (beat 76..80): Grand unison cadence on Beat 1
  const fin = 19 * 4;
  pb.hit1('dum', fin + 0.0, 1.0, 0.8);
  pb.hit1('zil', fin + 0.0, 0.98, 0.8);
  pb.hit2('davul', 35, fin + 0.0, 1.0, 0.9);
  pb.hit2('bendir', 41, fin + 0.0, 0.9, 0.7);
  pb.hit2('kasik', 76, fin + 0.0, 0.92, 0.25);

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

  // --- RIGHT HAND (KANAL 4 — BAĞLAMA MELODİSİ, La Hicaz) ---
  // Bars 1-2 (GİRİŞ): Expressive slow Hicaz taksim motif
  addRH(0, [
    [0.0, 0.9, 69, 0.86],
    [1.0, 0.45, 73, 0.84],
    [1.5, 0.45, 74, 0.88],
    [2.0, 0.9, 76, 0.92],
    [3.0, 0.45, 74, 0.84],
    [3.5, 0.45, 73, 0.86],
  ]);
  addRH(1, [
    [0.0, 0.45, 74, 0.88],
    [0.5, 0.45, 73, 0.86],
    [1.0, 0.45, 70, 0.84],
    [1.5, 0.45, 69, 0.88],
    [2.0, 0.9, 69, 0.9],
    [3.0, 0.45, 73, 0.86],
    [3.5, 0.45, 74, 0.9],
  ]);

  // Bars 3-6 (BÖLÜM A): Classic Hicaz Oyun Havası theme
  const themeA: NoteTuple[][] = [
    [
      [0.0, 0.45, 69, 0.9], [0.5, 0.22, 73, 0.84], [0.75, 0.22, 74, 0.86],
      [1.0, 0.45, 76, 0.94], [1.5, 0.22, 77, 0.88], [1.75, 0.22, 76, 0.84],
      [2.0, 0.45, 74, 0.9], [2.5, 0.45, 73, 0.88], [3.0, 0.45, 74, 0.86], [3.5, 0.45, 76, 0.92],
    ],
    [
      [0.0, 0.45, 77, 0.92], [0.5, 0.22, 76, 0.85], [0.75, 0.22, 74, 0.85],
      [1.0, 0.45, 73, 0.9], [1.5, 0.45, 70, 0.86],
      [2.0, 0.22, 73, 0.88], [2.25, 0.22, 74, 0.86], [2.5, 0.22, 73, 0.84], [2.75, 0.22, 70, 0.84],
      [3.0, 0.9, 69, 0.94],
    ],
    [
      [0.0, 0.22, 69, 0.88], [0.25, 0.22, 70, 0.82], [0.5, 0.22, 73, 0.86], [0.75, 0.22, 74, 0.88],
      [1.0, 0.45, 76, 0.95], [1.5, 0.45, 79, 0.92],
      [2.0, 0.22, 77, 0.9], [2.25, 0.22, 76, 0.86], [2.5, 0.45, 74, 0.88],
      [3.0, 0.45, 76, 0.9], [3.5, 0.45, 73, 0.86],
    ],
    [
      [0.0, 0.45, 74, 0.9], [0.5, 0.22, 73, 0.86], [0.75, 0.22, 70, 0.84],
      [1.0, 0.45, 73, 0.9], [1.5, 0.45, 70, 0.84],
      [2.0, 0.45, 69, 0.92], [2.5, 0.22, 67, 0.8], [2.75, 0.22, 69, 0.84],
      [3.0, 0.65, 69, 0.92], [3.75, 0.22, 76, 0.88],
    ],
  ];
  themeA.forEach((n, i) => addRH(2 + i, n));

  // Bars 7-10 (BÖLÜM B): High-octave lively chorus
  const themeB: NoteTuple[][] = [
    [
      [0.0, 0.45, 81, 0.96], [0.5, 0.22, 79, 0.88], [0.75, 0.22, 77, 0.88],
      [1.0, 0.45, 76, 0.94], [1.5, 0.22, 77, 0.86], [1.75, 0.22, 79, 0.9],
      [2.0, 0.22, 77, 0.9], [2.25, 0.22, 76, 0.86], [2.5, 0.45, 74, 0.9],
      [3.0, 0.45, 76, 0.92], [3.5, 0.45, 77, 0.88],
    ],
    [
      [0.0, 0.45, 76, 0.94], [0.5, 0.22, 74, 0.86], [0.75, 0.22, 73, 0.86],
      [1.0, 0.45, 74, 0.9], [1.5, 0.45, 76, 0.92], [2.0, 0.45, 73, 0.9],
      [2.5, 0.22, 74, 0.84], [2.75, 0.22, 73, 0.84], [3.0, 0.45, 70, 0.88], [3.5, 0.45, 69, 0.92],
    ],
    [
      [0.0, 0.22, 76, 0.9], [0.25, 0.22, 77, 0.86], [0.5, 0.22, 79, 0.9], [0.75, 0.22, 81, 0.95],
      [1.0, 0.45, 79, 0.92], [1.5, 0.45, 77, 0.9],
      [2.0, 0.22, 76, 0.9], [2.25, 0.22, 77, 0.86], [2.5, 0.22, 76, 0.86], [2.75, 0.22, 74, 0.86],
      [3.0, 0.45, 73, 0.9], [3.5, 0.45, 74, 0.9],
    ],
    [
      [0.0, 0.45, 76, 0.94], [0.5, 0.22, 74, 0.88], [0.75, 0.22, 73, 0.86],
      [1.0, 0.45, 70, 0.88], [1.5, 0.45, 73, 0.9],
      [2.0, 0.22, 74, 0.88], [2.25, 0.22, 73, 0.84], [2.5, 0.22, 70, 0.84], [2.75, 0.22, 67, 0.8],
      [3.0, 0.9, 69, 0.94],
    ],
  ];
  themeB.forEach((n, i) => addRH(6 + i, n));

  // Bars 11-14 (KÖPRÜ): Melodic call-and-response (Re-Hicaz excursion + syncopated Bağlama phrases)
  const bridgeBars: NoteTuple[][] = [
    [
      [0.0, 0.45, 74, 0.92], [0.5, 0.45, 77, 0.9], [1.0, 0.45, 76, 0.92], [1.5, 0.45, 74, 0.88],
      [2.0, 0.9, 73, 0.92], [3.0, 0.45, 74, 0.88], [3.5, 0.45, 76, 0.9],
    ],
    [
      [0.0, 0.45, 77, 0.94], [0.5, 0.45, 79, 0.94], [1.0, 0.9, 81, 0.96],
      [2.0, 0.45, 79, 0.9], [2.5, 0.45, 77, 0.88], [3.0, 0.9, 76, 0.92],
    ],
    [
      [0.0, 0.22, 74, 0.9], [0.25, 0.22, 76, 0.88], [0.5, 0.45, 77, 0.92],
      [1.0, 0.45, 76, 0.9], [1.5, 0.45, 74, 0.88],
      [2.0, 0.22, 73, 0.9], [2.25, 0.22, 74, 0.88], [2.5, 0.45, 76, 0.92],
      [3.0, 0.45, 73, 0.88], [3.5, 0.45, 70, 0.86],
    ],
    [
      [0.0, 0.45, 69, 0.92], [0.5, 0.45, 70, 0.86], [1.0, 0.45, 73, 0.9], [1.5, 0.45, 74, 0.92],
      [2.0, 0.45, 76, 0.94], [2.5, 0.45, 77, 0.94], [3.0, 0.45, 79, 0.96], [3.5, 0.45, 81, 0.98],
    ],
  ];
  bridgeBars.forEach((n, i) => addRH(10 + i, n));

  // Bars 15-19 (BÖLÜM C): Virtuoso 16th-note Hicaz saz climax
  const themeC: NoteTuple[][] = [
    [
      [0.0, 0.45, 81, 0.98], [0.5, 0.22, 79, 0.9], [0.75, 0.22, 77, 0.88],
      [1.0, 0.22, 76, 0.92], [1.25, 0.22, 77, 0.88], [1.5, 0.45, 79, 0.94],
      [2.0, 0.22, 77, 0.9], [2.25, 0.22, 76, 0.88], [2.5, 0.22, 74, 0.88], [2.75, 0.22, 73, 0.86],
      [3.0, 0.45, 74, 0.92], [3.5, 0.45, 76, 0.94],
    ],
    [
      [0.0, 0.22, 81, 0.96], [0.25, 0.22, 79, 0.9], [0.5, 0.22, 77, 0.88], [0.75, 0.22, 76, 0.88],
      [1.0, 0.45, 77, 0.92], [1.5, 0.45, 74, 0.9],
      [2.0, 0.22, 76, 0.92], [2.25, 0.22, 74, 0.88], [2.5, 0.22, 73, 0.88], [2.75, 0.22, 70, 0.86],
      [3.0, 0.9, 69, 0.95],
    ],
    [
      [0.0, 0.22, 69, 0.9], [0.25, 0.22, 73, 0.86], [0.5, 0.22, 74, 0.88], [0.75, 0.22, 76, 0.9],
      [1.0, 0.22, 77, 0.92], [1.25, 0.22, 76, 0.88], [1.5, 0.22, 74, 0.88], [1.75, 0.22, 73, 0.86],
      [2.0, 0.45, 74, 0.92], [2.5, 0.45, 76, 0.94],
      [3.0, 0.22, 77, 0.92], [3.25, 0.22, 79, 0.94], [3.5, 0.45, 81, 0.98],
    ],
    [
      [0.0, 0.22, 79, 0.94], [0.25, 0.22, 77, 0.9], [0.5, 0.22, 76, 0.9], [0.75, 0.22, 74, 0.88],
      [1.0, 0.45, 73, 0.92], [1.5, 0.45, 70, 0.88],
      [2.0, 0.22, 73, 0.9], [2.25, 0.22, 74, 0.9], [2.5, 0.22, 76, 0.92], [2.75, 0.22, 77, 0.92],
      [3.0, 0.45, 79, 0.96], [3.5, 0.45, 81, 0.98],
    ],
    [
      [0.0, 0.22, 81, 0.98], [0.25, 0.22, 79, 0.92], [0.5, 0.22, 77, 0.92], [0.75, 0.22, 76, 0.92],
      [1.0, 0.22, 74, 0.92], [1.25, 0.22, 73, 0.9], [1.5, 0.45, 70, 0.9],
      [2.0, 0.45, 73, 0.94], [2.5, 0.45, 74, 0.94], [3.0, 0.45, 76, 0.96], [3.5, 0.45, 73, 0.96],
    ],
  ];
  themeC.forEach((n, i) => addRH(14 + i, n));

  // Bar 20 (FINAL): Resonant La Hicaz octave resolution
  addRH(19, [
    [0.0, 3.2, 69, 1.0],
    [0.0, 3.2, 81, 0.88],
  ]);

  // --- LEFT HAND (KANAL 3 — UD BAS & EŞLİK, La Hicaz) ---
  for (let bar = 0; bar < TOTAL_BARS - 1; bar++) {
    const b = bar * 4;
    if (bar < 2) {
      // Intro: Warm open fifth drone
      lhRaw.push({ timeBeat: b + 0.0, durationBeat: 1.8, midiNote: 45, velocity: 0.82 });
      lhRaw.push({ timeBeat: b + 2.0, durationBeat: 1.0, midiNote: 52, velocity: 0.76 });
      lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.9, midiNote: 50, velocity: 0.78 });
    } else if (bar >= 10 && bar < 14) {
      // Köprü: Walking modal Ud bassline (Dm -> Gm/Bb -> A -> E7/Bb)
      const walkRoots = [50, 46, 45, 52][bar - 10];
      const fifth = walkRoots + 7;
      const stepNote = bar === 13 ? 58 : walkRoots + 5;
      lhRaw.push({ timeBeat: b + 0.0, durationBeat: 0.85, midiNote: walkRoots, velocity: 0.86 });
      lhRaw.push({ timeBeat: b + 1.0, durationBeat: 0.85, midiNote: fifth, velocity: 0.78 });
      lhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.85, midiNote: stepNote, velocity: 0.82 });
      lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.85, midiNote: bar === 13 ? 52 : walkRoots + 2, velocity: 0.8 });
    } else {
      const isSub = bar === 6 || bar === 14 || bar === 16;
      const isDom = bar === 18;
      if (isDom) {
        lhRaw.push({ timeBeat: b + 0.0, durationBeat: 0.65, midiNote: 52, velocity: 0.86 });
        lhRaw.push({ timeBeat: b + 0.75, durationBeat: 0.4, midiNote: 58, velocity: 0.76 });
        lhRaw.push({ timeBeat: b + 1.5, durationBeat: 0.45, midiNote: 57, velocity: 0.8 });
        lhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.5, midiNote: 52, velocity: 0.86 });
        lhRaw.push({ timeBeat: b + 2.5, durationBeat: 0.45, midiNote: 58, velocity: 0.78 });
        lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.45, midiNote: 52, velocity: 0.9 });
        lhRaw.push({ timeBeat: b + 3.5, durationBeat: 0.45, midiNote: 55, velocity: 0.82 });
      } else if (isSub) {
        lhRaw.push({ timeBeat: b + 0.0, durationBeat: 0.65, midiNote: 50, velocity: 0.84 });
        lhRaw.push({ timeBeat: b + 0.75, durationBeat: 0.4, midiNote: 57, velocity: 0.74 });
        lhRaw.push({ timeBeat: b + 1.5, durationBeat: 0.45, midiNote: 62, velocity: 0.72 });
        lhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.55, midiNote: 50, velocity: 0.82 });
        lhRaw.push({ timeBeat: b + 2.5, durationBeat: 0.45, midiNote: 57, velocity: 0.76 });
        lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.45, midiNote: 53, velocity: 0.74 });
        lhRaw.push({ timeBeat: b + 3.5, durationBeat: 0.45, midiNote: 52, velocity: 0.78 });
      } else {
        lhRaw.push({ timeBeat: b + 0.0, durationBeat: 0.65, midiNote: 45, velocity: 0.86 });
        lhRaw.push({ timeBeat: b + 0.75, durationBeat: 0.4, midiNote: 52, velocity: 0.74 });
        lhRaw.push({ timeBeat: b + 1.5, durationBeat: 0.45, midiNote: 57, velocity: 0.78 });
        lhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.55, midiNote: 45, velocity: 0.84 });
        lhRaw.push({ timeBeat: b + 2.5, durationBeat: 0.4, midiNote: 52, velocity: 0.76 });
        lhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.45, midiNote: bar % 2 === 0 ? 58 : 55, velocity: 0.74 });
        lhRaw.push({ timeBeat: b + 3.5, durationBeat: 0.45, midiNote: 52, velocity: 0.76 });
      }
    }
  }

  // Final Bar 20 Ud root + fifth cadence
  lhRaw.push({ timeBeat: 19 * 4 + 0.0, durationBeat: 3.4, midiNote: 45, velocity: 0.94, finger: 5 });
  lhRaw.push({ timeBeat: 19 * 4 + 0.0, durationBeat: 3.4, midiNote: 52, velocity: 0.82, finger: 1 });

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'ud', 'a_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'baglama', 'a_rh');

  return { ch3Events, ch4Events };
}

const perc = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicChannels();
const lhBounds = computeHandMidiBounds(ch3Events, 44, 64);
const rhBounds = computeHandMidiBounds(ch4Events, 65, 83);

export const ANATOLIAN_COMPOSITION: CompositionData = {
  id: 'anadolu-hicaz-98',
  shortTabLabel: 'Ders 1 · Hicaz Oyun Havası (98 BPM)',
  title: 'Hicaz Oyun Havası — 98 BPM 4 Kanallı Stüdyo Dersi',
  description:
    '48.98 saniyelik tam formlu (Giriş → A → B → Köprü → C → Final) Anadolu Hicaz oyun havası. Kanal 1’de 4 padli Darbuka & Zil (Sol 1–2 / Sağ 1–2), Kanal 2’de bölüme özel Davul/Bendir/Kaşık, Kanal 3’te Sol El Ud Bas ve Kanal 4’te Sağ El Bağlama melodisi.',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Oyun Havası',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'La Hicaz (A – Bb – C# – D – E – F – G)',
  scaleShortLabel: 'La Hicaz',
  scalePitchClasses: [9, 10, 1, 2, 4, 5, 7],
  tonicPitchClass: 9,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: ANATOLIAN_CH1_VOICES,
  ch1Events: perc.ch1,
  ch2Events: perc.ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'Öğretici Perküsyon (4 Pad)',
      instruments: 'Darbuka Düm · Darbuka Ka · Darbuka Tek · Parmak Zili',
      roleDescription:
        'Sol 1–2 ve Sağ 1–2 el işaretli 4 enstrümanlı öğretici darbuka & zil kanalı.',
      wavFilename: '01_anadolu_k1_perkusyon_98bpm.wav',
      midiFilename: '01_anadolu_k1_4pad_perkusyon_98bpm.mid',
      midiTrackTitle: 'Anadolu Hicaz - Kanal 1 (4 Pad Perkusyon)',
    },
    ch2: {
      title: 'Arka Fon Perküsyon',
      instruments: 'Davul · Bendir · Tahta Kaşık (Bölüme Özel)',
      roleDescription:
        'Her bölümde ritmik dokusu ve geçiş dolguları değişen dinamik Anadolu eşlik perküsyonu.',
      wavFilename: '02_anadolu_k2_arkafon_98bpm.wav',
      midiTrackName: 'Ch5 - Arka Fon Perkusyon (Davul, Bendir, Kasik)',
    },
    ch3: {
      title: 'Sol El / Bas (Ud)',
      instruments: 'Ud Hicaz Bas & Armoni Eşliği',
      roleDescription:
        'Sol el Key Piano Roll için 1–5 parmak numaralı La Hicaz Ud bas hattı.',
      instrumentLabel: 'Ud (Sol El Bas)',
      instrument: 'ud',
      midiProgram: 24,
      midiTrackName: 'Ch6 - Sol El Ud Hicaz Bas',
      wavFilename: '03_anadolu_k3_solel_ud_bas_98bpm.wav',
      midiFilename: '03_anadolu_k3_solel_ud_98bpm.mid',
      midiTrackTitle: 'Anadolu Hicaz - Kanal 3 Sol El Ud Bas MIDI',
    },
    ch4: {
      title: 'Sağ El / Melodi (Bağlama)',
      instruments: 'Bağlama Ana Melodi (La Hicaz)',
      roleDescription:
        'Sağ el Key Piano Roll için 1–5 parmak numaralı oynak Bağlama ana melodisi.',
      instrumentLabel: 'Bağlama (Sağ El Melodi)',
      instrument: 'baglama',
      midiProgram: 25,
      midiTrackName: 'Ch7 - Sag El Baglama Hicaz Melodi',
      wavFilename: '04_anadolu_k4_sagel_baglama_98bpm.wav',
      midiFilename: '04_anadolu_k4_sagel_baglama_98bpm.mid',
      midiTrackTitle: 'Anadolu Hicaz - Kanal 4 Sag El Baglama Melodi MIDI',
    },
    mixWavFilename: '00_anadolu_hicaz_birlesik_miks_98bpm.wav',
    fullMidiFilename: '00_anadolu_hicaz_tum_kanallar_98bpm.mid',
    fullMidiTitle: 'Anadolu Hicaz 98 BPM - Birlesik 4 Kanal Tam Parca',
    zipFilename: 'anadolu_hicaz_98bpm_4kanal_paket.zip',
  },
};
