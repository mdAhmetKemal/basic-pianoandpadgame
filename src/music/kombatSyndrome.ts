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
 * Ders 5: "Kombat New Beat — 134 BPM" (4 Kanallı Genişletilmiş Pedagojik Düzenleme)
 * 28 ölçü x 4 vuruş = 112 vuruş @ 134 BPM = 50.15 saniye.
 * Makam / Dizi: La Frigyen (A – Bb – C – D – E – F – G)
 */
const BPM = 134;
const TOTAL_BARS = 28;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 112
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 50.15 sn

const SYNDROME_CH1_VOICES: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'ebmKick',
    label: 'New Beat Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: '134 BPM sert 90’lar Belçika tekno bas davul (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'ebmClap',
    label: 'Arena Clap',
    shortLabel: 'CLAP',
    midiChannel: 2,
    midiNote: 39,
    role: 'Senkoplu Belçika EBM alkış ve geçiş vurguları (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'ebmSnare',
    label: 'Gated Combat Snare',
    shortLabel: 'SNARE',
    midiChannel: 3,
    midiNote: 38,
    role: 'Gür gated rave trampet ve dövüş atakları (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'ebmHat',
    label: 'Techno Hi-Hat',
    shortLabel: 'HAT',
    midiChannel: 4,
    midiNote: 42,
    role: 'Keskin 134 BPM ara vuruş ve 16’lık tekno hi-hat (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Arena Pedal Gerilimi',
    subtitle: 'La Frigyen (A – Bb) bozuk synth bas, Orchestra Hit ve staccato açılış',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — New Beat Ana Ostinato',
    subtitle: 'Durmayan 16’lık tekno synth kancası ve Belçika EBM 4/4 itişi',
    startBar: 5,
    endBar: 10,
  },
  {
    id: 'B',
    label: 'Bölüm B — Karşı Riff & Senkop',
    subtitle: 'Si bemol – Sol – Fa armonik dönüşümü, senkoplu alkış ve agogo dokusu',
    startBar: 11,
    endBar: 16,
  },
  {
    id: 'KOPRU',
    label: 'Köprü — Yarı-Zamanlı Arena Gerilimi',
    subtitle: 'Boşaltılmış davul dokusu, yükselen trampet rulosu ve Frigyen gerilim',
    startBar: 17,
    endBar: 20,
  },
  {
    id: 'C',
    label: 'Bölüm C — Finish Overdrive',
    subtitle: 'Oktav katmanlı hızlı Frigyen saldırısı ve tam enerjili dörtlü pad akışı',
    startBar: 21,
    endBar: 26,
  },
  {
    id: 'FINAL',
    label: 'Final — Zafer Akoru & Gong',
    subtitle: 'Yükselen 16’lık kreşendo ve La Minör karar + Arena Gong kapanışı',
    startBar: 27,
    endBar: 28,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(SYNDROME_CH1_VOICES, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isA = bar >= 4 && bar < 10;
    const isB = bar >= 10 && bar < 16;
    const isBridge = bar >= 16 && bar < 20;
    const isC = bar >= 20 && bar < 26;
    const isBuild = bar === 26;
    const isFinalBar = bar === 27;

    if (isFinalBar) {
      // Final Bar 28: Massive victory hit on Beat 1, rings cleanly to 50.15s
      pb.hit1('ebmKick', b, 1.0, 0.5);
      pb.hit1('ebmClap', b, 0.96, 0.4);
      pb.hit1('ebmSnare', b, 1.0, 0.45);
      pb.hit1('ebmHat', b, 0.95, 0.45);
      pb.hit2('orchHit', 55, b, 1.0, 1.3);
      pb.hit2('gongCrash', 49, b, 1.0, 2.2);
      continue;
    }

    // === KANAL 1: 4-PAD TEACHING PERCUSSION (L1 Kick, L2 Clap, R1 Snare, R2 Hat) ===
    if (isIntro) {
      // Gradual build across bars 1-4
      pb.hit1('ebmKick', b + 0, 1.0, 0.34);
      pb.hit1('ebmKick', b + 2, 0.98, 0.34);
      if (bar >= 2) {
        pb.hit1('ebmKick', b + 1, 0.92, 0.32);
        pb.hit1('ebmKick', b + 3, 0.94, 0.32);
      }
      if (bar === 1 || bar === 3) {
        pb.hit1('ebmKick', b + 3.5, 0.9, 0.2);
      }

      if (bar < 2) {
        pb.hit1('ebmSnare', b + 2, 0.94, 0.25);
        pb.hit1('ebmClap', b + 3, 0.86, 0.22);
      } else {
        pb.hit1('ebmSnare', b + 1, 0.94, 0.22);
        pb.hit1('ebmSnare', b + 3, 0.98, 0.22);
        pb.hit1('ebmClap', b + 3, 0.88, 0.2);
      }
      if (bar === 3) {
        pb.hit1('ebmSnare', b + 3.25, 0.82, 0.14);
        pb.hit1('ebmSnare', b + 3.5, 0.92, 0.14);
        pb.hit1('ebmSnare', b + 3.75, 1.0, 0.14);
      }

      for (const off of [0.5, 1.5, 2.5, 3.5]) {
        pb.hit1('ebmHat', b + off, 0.88, 0.2);
      }
    } else if (isA) {
      // Classic 4-on-the-floor Belgian New Beat groove
      for (let q = 0; q < 4; q++) {
        pb.hit1('ebmKick', b + q, q % 2 === 0 ? 1.0 : 0.94, 0.32);
      }
      if (bar % 2 === 1) pb.hit1('ebmKick', b + 3.5, 0.9, 0.2);

      pb.hit1('ebmSnare', b + 1, 0.96, 0.22);
      pb.hit1('ebmSnare', b + 3, 1.0, 0.22);
      pb.hit1('ebmClap', b + 1, 0.82, 0.18);
      if (bar % 2 === 1) pb.hit1('ebmClap', b + 3.5, 0.86, 0.18);

      for (let s = 0; s < 16; s++) {
        if (s % 4 === 2) pb.hit1('ebmHat', b + s * 0.25, 0.92, 0.2);
        else if (s % 4 === 1) pb.hit1('ebmHat', b + s * 0.25, 0.48, 0.1);
      }
      if (bar === 9) {
        pb.hit1('ebmSnare', b + 3.5, 0.92, 0.14);
        pb.hit1('ebmSnare', b + 3.75, 0.98, 0.14);
      }
    } else if (isB) {
      // Syncopated EBM drive with offbeat claps & double-kicks
      pb.hit1('ebmKick', b + 0, 1.0, 0.32);
      pb.hit1('ebmKick', b + 1, 0.94, 0.3);
      pb.hit1('ebmKick', b + 2, 0.98, 0.32);
      pb.hit1('ebmKick', b + 2.5, 0.86, 0.2);
      pb.hit1('ebmKick', b + 3, 0.94, 0.3);

      pb.hit1('ebmSnare', b + 1, 0.96, 0.22);
      pb.hit1('ebmSnare', b + 3, 1.0, 0.22);
      pb.hit1('ebmClap', b + 1.75, 0.84, 0.16);
      pb.hit1('ebmClap', b + 3, 0.92, 0.2);
      if (bar === 15) {
        pb.hit1('ebmClap', b + 3.5, 0.92, 0.15);
        pb.hit1('ebmSnare', b + 3.75, 1.0, 0.15);
      }

      for (const s of [2, 3, 6, 10, 11, 14]) {
        pb.hit1('ebmHat', b + s * 0.25, s % 4 === 2 ? 0.92 : 0.62, 0.14);
      }
    } else if (isBridge) {
      // Dramatic half-time arena breakdown (Bars 17-20) ramping back in
      const bIdx = bar - 16;
      if (bIdx < 2) {
        pb.hit1('ebmKick', b + 0, 1.0, 0.38);
        pb.hit1('ebmKick', b + 1.5, 0.9, 0.24);
        pb.hit1('ebmKick', b + 2.75, 0.92, 0.24);
        pb.hit1('ebmSnare', b + 2, 0.98, 0.28);
        pb.hit1('ebmClap', b + 2, 0.9, 0.24);
        pb.hit1('ebmHat', b + 0.5, 0.78, 0.18);
        pb.hit1('ebmHat', b + 2.5, 0.84, 0.18);
      } else if (bIdx === 2) {
        for (let q = 0; q < 4; q++) pb.hit1('ebmKick', b + q, 0.96, 0.28);
        pb.hit1('ebmSnare', b + 1, 0.94, 0.2);
        pb.hit1('ebmSnare', b + 3, 0.98, 0.2);
        pb.hit1('ebmClap', b + 1, 0.88, 0.18);
        pb.hit1('ebmClap', b + 3, 0.92, 0.18);
        for (let q = 0; q < 4; q++) pb.hit1('ebmHat', b + q + 0.5, 0.88, 0.18);
      } else {
        // Bar 20 snare crescendo into Overdrive
        for (const s of [0, 4, 8, 10, 12, 13, 14, 15]) {
          pb.hit1('ebmSnare', b + s * 0.25, 0.82 + (s / 15) * 0.18, 0.14);
        }
        pb.hit1('ebmKick', b + 0, 1.0, 0.3);
        pb.hit1('ebmKick', b + 2, 0.98, 0.3);
        pb.hit1('ebmClap', b + 3, 0.94, 0.16);
        pb.hit1('ebmClap', b + 3.5, 0.98, 0.16);
      }
    } else if (isC) {
      // Full-throttle Overdrive climax (Bars 21-26)
      for (let q = 0; q < 4; q++) pb.hit1('ebmKick', b + q, 1.0, 0.32);
      if (bar % 2 === 0) pb.hit1('ebmKick', b + 2.5, 0.88, 0.2);
      else pb.hit1('ebmKick', b + 3.5, 0.92, 0.2);

      pb.hit1('ebmSnare', b + 1, 0.98, 0.22);
      pb.hit1('ebmSnare', b + 3, 1.0, 0.22);
      pb.hit1('ebmClap', b + 1, 0.9, 0.18);
      pb.hit1('ebmClap', b + 3, 0.94, 0.18);
      if (bar === 23 || bar === 25) {
        pb.hit1('ebmSnare', b + 3.5, 0.92, 0.14);
        pb.hit1('ebmSnare', b + 3.75, 1.0, 0.14);
      }

      for (let s = 0; s < 16; s++) {
        if (s % 4 === 2) pb.hit1('ebmHat', b + s * 0.25, 0.94, 0.2);
        else if (s % 2 === 1) pb.hit1('ebmHat', b + s * 0.25, 0.6, 0.11);
      }
    } else if (isBuild) {
      // Bar 27: Final arena slam build
      pb.hit1('ebmKick', b + 0, 1.0, 0.3);
      pb.hit1('ebmKick', b + 1, 0.98, 0.28);
      pb.hit1('ebmKick', b + 2, 1.0, 0.28);
      for (const s of [0, 4, 8, 10, 12, 13, 14, 15]) {
        pb.hit1('ebmSnare', b + s * 0.25, 0.85 + (s / 15) * 0.15, 0.12);
      }
      for (const s of [4, 12, 14, 15]) {
        pb.hit1('ebmClap', b + s * 0.25, 0.92, 0.14);
      }
      for (const s of [2, 6, 10, 14]) {
        pb.hit1('ebmHat', b + s * 0.25, 0.92, 0.16);
      }
    }

    // === KANAL 2: SECTION-AWARE BACKGROUND PERCUSSION (Orch Hit, Gong, Arcade Perc) ===
    if (bar === 0 || bar === 4 || bar === 10 || bar === 16 || bar === 20) {
      pb.hit2('orchHit', 55, b, 1.0, 0.5);
      pb.hit2('gongCrash', 49, b, 0.94, 0.95);
    }

    if (isIntro) {
      if (bar < 2) {
        pb.hit2('orchHit', 55, b + 1.5, 0.88, 0.34);
        pb.hit2('orchHit', 55, b + 3.0, 0.94, 0.36);
      } else {
        pb.hit2('orchHit', 55, b + 3.5, 0.9, 0.28);
      }
      pb.hit2('arcadePerc', 56, b + 0.75, 0.56, 0.14);
      pb.hit2('arcadePerc', 56, b + 2.75, 0.62, 0.14);
    } else if (isA) {
      if (bar % 2 === 0) pb.hit2('orchHit', 55, b + 0, 0.86, 0.36);
      else pb.hit2('orchHit', 55, b + 3.5, 0.9, 0.28);
      for (const s of [2, 6, 10, 14]) {
        pb.hit2('arcadePerc', 56, b + s * 0.25, s === 6 || s === 14 ? 0.78 : 0.56, 0.14);
      }
    } else if (isB) {
      if (bar % 2 === 1) {
        pb.hit2('orchHit', 55, b + 2.5, 0.9, 0.28);
        pb.hit2('orchHit', 55, b + 3.5, 0.95, 0.28);
      }
      for (const s of [3, 6, 11, 14, 15]) {
        pb.hit2('arcadePerc', 56, b + s * 0.25, 0.74, 0.14);
      }
    } else if (isBridge) {
      // Sparse gong swells & dramatic tension hits
      if (bar === 18) pb.hit2('gongCrash', 49, b + 0, 0.84, 0.9);
      if (bar === 19) {
        for (let q = 0; q < 4; q++) pb.hit2('orchHit', 55, b + q, 0.9 + q * 0.03, 0.28);
      }
    } else if (isC) {
      if (bar % 2 === 0) pb.hit2('orchHit', 55, b + 0, 0.94, 0.36);
      if (bar === 22 || bar === 25) pb.hit2('gongCrash', 49, b + 0, 0.88, 0.8);
      for (const s of [2, 3, 6, 10, 11, 14, 15]) {
        pb.hit2('arcadePerc', 56, b + s * 0.25, s === 6 || s === 14 ? 0.84 : 0.62, 0.14);
      }
    } else if (isBuild) {
      for (let q = 0; q < 4; q++) pb.hit2('orchHit', 55, b + q, 0.96, 0.3);
    }
  }

  return {
    ch1: pb.ch1.sort((a, b) => a.timeBeat - b.timeBeat || a.midiChannel - b.midiChannel),
    ch2: pb.ch2.sort((a, b) => a.timeBeat - b.timeBeat || a.midiNote - b.midiNote),
  };
}

type NoteTuple = [number, number, number, number]; // [offsetBeat, durBeat, midi, vel]

function buildMelodicHands() {
  const lhRaw: RawMelodicNote[] = [];
  const rhRaw: RawMelodicNote[] = [];

  const addLH = (bar: number, off: number, dur: number, midi: number, vel: number) => {
    lhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };
  const addRH = (bar: number, off: number, dur: number, midi: number, vel: number) => {
    rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };

  // === LEFT HAND (KANAL 3 — PHRYGIAN SYNTH BASS, MIDI Ch 6) ===
  const barRoots = [
    45, 45, 45, 45, // Giris (1-4): A2 pedal
    45, 46, 43, 41, 45, 40, // A (5-10): A -> Bb -> G -> F -> A -> E
    46, 45, 43, 41, 43, 40, // B (11-16): Bb -> A -> G -> F -> G -> E
    45, 45, 46, 40, // Kopru (17-20): A -> A -> Bb -> E
    45, 46, 43, 41, 45, 46, // C (21-26): Overdrive A -> Bb -> G -> F -> A -> Bb
    40, // Bar 27 build (E->F->G->Bb)
    45, // Bar 28 final A2
  ];

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const root = barRoots[bar];
    const oct = root + 12;

    if (bar === 27) {
      addLH(bar, 0, 3.0, 45, 1.0);
      continue;
    }
    if (bar === 26) {
      // Bar 27 ascending 8th/16th build
      const climb = [40, 40, 41, 41, 43, 43, 46, 46];
      climb.forEach((n, i) => {
        addLH(bar, i * 0.5, 0.24, n, 0.92 + i * 0.01);
        addLH(bar, i * 0.5 + 0.25, 0.2, n + 12, 0.86);
      });
      continue;
    }
    if (bar < 2) {
      const introPat: [number, number, number][] = [
        [0, root, 1.0],
        [0.75, root, 0.88],
        [1.0, oct, 0.92],
        [1.5, root, 0.96],
        [2.0, root, 1.0],
        [2.5, 46, 0.92],
        [3.0, root, 0.98],
        [3.5, oct, 0.9],
      ];
      for (const [o, n, v] of introPat) addLH(bar, o, 0.24, n, v);
      continue;
    }
    if (bar >= 16 && bar < 18) {
      // Half-time dramatic bass sustains in Bridge
      addLH(bar, 0.0, 0.9, root, 0.96);
      addLH(bar, 1.5, 0.45, root + 1, 0.9);
      addLH(bar, 2.0, 0.9, root, 0.98);
      addLH(bar, 3.0, 0.4, oct, 0.92);
      addLH(bar, 3.5, 0.4, 46, 0.94);
      continue;
    }

    // Driving 8th/16th New Beat bass groove
    for (let s = 0; s < 8; s++) {
      const off = s * 0.5;
      const isOct = s % 2 === 1;
      const note = s === 7 && root === 45 ? 46 : isOct ? oct : root;
      addLH(bar, off, 0.24, note, isOct ? 0.9 : 0.98);
      if (bar >= 20 || (bar >= 10 && bar < 16 && s % 2 === 0)) {
        addLH(bar, off + 0.25, 0.18, root, 0.78);
      }
    }
  }

  // === RIGHT HAND (KANAL 4 — 1994 NEW BEAT LEAD, MIDI Ch 7) ===
  const introBar1: NoteTuple[] = [
    [0.0, 0.35, 69, 1.0], [0.75, 0.22, 69, 0.88], [1.0, 0.35, 72, 0.96], [1.5, 0.35, 70, 0.98],
    [2.0, 0.35, 69, 0.96], [2.5, 0.22, 76, 0.92], [3.0, 0.35, 74, 0.98], [3.5, 0.35, 70, 0.94],
  ];
  const introBar2: NoteTuple[] = [
    [0.0, 0.35, 69, 1.0], [0.5, 0.2, 69, 0.85], [0.75, 0.2, 72, 0.92], [1.0, 0.35, 76, 1.0],
    [1.5, 0.35, 77, 0.98], [2.0, 0.35, 76, 0.96], [2.5, 0.22, 74, 0.9], [2.75, 0.22, 72, 0.92],
    [3.0, 0.35, 70, 0.98], [3.5, 0.35, 69, 0.96],
  ];
  const rampBar3: NoteTuple[] = [
    [0.0, 0.2, 69, 1.0], [0.5, 0.2, 72, 0.96], [1.0, 0.2, 74, 0.98], [1.5, 0.2, 76, 1.0],
    [2.0, 0.2, 69, 0.98], [2.5, 0.2, 70, 0.96], [3.0, 0.2, 72, 0.98], [3.5, 0.2, 76, 1.0],
  ];
  const rampBar4: NoteTuple[] = [
    [0.0, 0.2, 77, 1.0], [0.5, 0.2, 76, 0.96], [1.0, 0.2, 74, 0.96], [1.5, 0.2, 72, 0.96],
    [2.0, 0.2, 69, 0.98], [2.5, 0.2, 72, 0.96], [3.0, 0.35, 76, 1.0], [3.5, 0.35, 76, 1.0],
  ];

  const mainOstinatoA: NoteTuple[] = [
    [0.0, 0.2, 69, 1.0], [0.25, 0.18, 69, 0.84], [0.5, 0.2, 81, 0.98], [0.75, 0.18, 69, 0.84],
    [1.0, 0.2, 72, 0.96], [1.25, 0.18, 69, 0.84], [1.5, 0.2, 70, 0.98], [1.75, 0.18, 69, 0.84],
    [2.0, 0.2, 69, 1.0], [2.25, 0.18, 72, 0.9], [2.5, 0.2, 76, 1.0], [2.75, 0.18, 74, 0.9],
    [3.0, 0.2, 72, 0.96], [3.25, 0.18, 70, 0.92], [3.5, 0.2, 69, 0.98], [3.75, 0.18, 76, 0.9],
  ];
  const mainOstinatoBb: NoteTuple[] = [
    [0.0, 0.2, 70, 1.0], [0.25, 0.18, 70, 0.86], [0.5, 0.2, 82, 0.98], [0.75, 0.18, 70, 0.84],
    [1.0, 0.2, 74, 0.96], [1.25, 0.18, 70, 0.84], [1.5, 0.2, 77, 1.0], [1.75, 0.18, 74, 0.9],
    [2.0, 0.2, 70, 0.98], [2.25, 0.18, 72, 0.88], [2.5, 0.2, 74, 0.96], [2.75, 0.18, 77, 0.96],
    [3.0, 0.2, 76, 1.0], [3.25, 0.18, 74, 0.9], [3.5, 0.2, 72, 0.96], [3.75, 0.18, 70, 0.92],
  ];
  const mainOstinatoG: NoteTuple[] = [
    [0.0, 0.2, 67, 1.0], [0.25, 0.18, 67, 0.84], [0.5, 0.2, 79, 0.98], [0.75, 0.18, 67, 0.84],
    [1.0, 0.2, 70, 0.96], [1.25, 0.18, 67, 0.84], [1.5, 0.2, 74, 1.0], [1.75, 0.18, 72, 0.88],
    [2.0, 0.2, 67, 0.98], [2.25, 0.18, 70, 0.9], [2.5, 0.2, 74, 0.98], [2.75, 0.18, 76, 0.94],
    [3.0, 0.2, 74, 0.96], [3.25, 0.18, 72, 0.9], [3.5, 0.2, 70, 0.96], [3.75, 0.18, 67, 0.9],
  ];
  const mainOstinatoTurn: NoteTuple[] = [
    [0.0, 0.2, 65, 1.0], [0.5, 0.2, 72, 0.96], [1.0, 0.2, 77, 1.0], [1.5, 0.2, 74, 0.96],
    [2.0, 0.35, 76, 1.0], [2.5, 0.2, 76, 0.94], [2.75, 0.2, 77, 0.96], [3.0, 0.35, 79, 1.0],
    [3.5, 0.35, 76, 1.0],
  ];

  // Section B counter-hook (melodic call-response)
  const bHook1: NoteTuple[] = [
    [0.0, 0.35, 70, 1.0], [0.5, 0.25, 74, 0.96], [1.0, 0.35, 77, 1.0], [1.5, 0.25, 76, 0.94],
    [2.0, 0.35, 74, 0.98], [2.5, 0.25, 72, 0.92], [3.0, 0.35, 70, 0.98], [3.5, 0.35, 69, 0.96],
  ];
  const bHook2: NoteTuple[] = [
    [0.0, 0.35, 69, 1.0], [0.5, 0.25, 72, 0.96], [1.0, 0.35, 76, 1.0], [1.5, 0.25, 74, 0.94],
    [2.0, 0.35, 72, 0.98], [2.5, 0.25, 70, 0.92], [3.0, 0.35, 69, 0.98], [3.5, 0.35, 67, 0.94],
  ];

  // Bridge dramatic siren & rising phrase
  const bridge1: NoteTuple[] = [
    [0.0, 0.75, 81, 1.0], [1.0, 0.45, 79, 0.94], [1.5, 0.45, 76, 0.98],
    [2.0, 0.75, 77, 0.98], [3.0, 0.45, 76, 0.94], [3.5, 0.45, 74, 0.92],
  ];
  const bridge2: NoteTuple[] = [
    [0.0, 0.45, 72, 0.98], [0.5, 0.45, 74, 0.96], [1.0, 0.45, 76, 1.0], [1.5, 0.45, 77, 0.98],
    [2.0, 0.45, 79, 1.0], [2.5, 0.45, 81, 1.0], [3.0, 0.45, 82, 1.0], [3.5, 0.45, 79, 0.96],
  ];

  // Climax overdrive bars
  const climax1: NoteTuple[] = [
    [0.0, 0.2, 81, 1.0], [0.25, 0.18, 69, 0.88], [0.5, 0.2, 81, 0.98], [0.75, 0.18, 72, 0.9],
    [1.0, 0.2, 84, 1.0], [1.25, 0.18, 82, 0.92], [1.5, 0.2, 81, 1.0], [1.75, 0.18, 76, 0.92],
    [2.0, 0.2, 79, 0.98], [2.25, 0.18, 76, 0.9], [2.5, 0.2, 81, 1.0], [2.75, 0.18, 79, 0.92],
    [3.0, 0.2, 76, 0.98], [3.25, 0.18, 74, 0.92], [3.5, 0.2, 72, 0.96], [3.75, 0.18, 70, 0.94],
  ];
  const climax2: NoteTuple[] = [
    [0.0, 0.2, 82, 1.0], [0.25, 0.18, 70, 0.88], [0.5, 0.2, 82, 0.98], [0.75, 0.18, 74, 0.9],
    [1.0, 0.2, 84, 1.0], [1.25, 0.18, 81, 0.94], [1.5, 0.2, 79, 0.98], [1.75, 0.18, 77, 0.92],
    [2.0, 0.2, 76, 1.0], [2.25, 0.18, 77, 0.92], [2.5, 0.2, 79, 0.98], [2.75, 0.18, 81, 0.96],
    [3.0, 0.2, 82, 1.0], [3.25, 0.18, 81, 0.94], [3.5, 0.2, 79, 0.96], [3.75, 0.18, 76, 0.94],
  ];
  const buildBar27: NoteTuple[] = [
    [0.0, 0.2, 76, 1.0], [0.5, 0.2, 77, 1.0], [1.0, 0.2, 79, 1.0], [1.5, 0.2, 81, 1.0],
    [2.0, 0.2, 82, 1.0], [2.5, 0.2, 84, 1.0], [3.0, 0.35, 81, 1.0], [3.5, 0.35, 81, 1.0],
  ];

  const leadBars: NoteTuple[][] = [
    introBar1, introBar2, rampBar3, rampBar4, // Giris (1-4)
    mainOstinatoA, mainOstinatoBb, mainOstinatoG, mainOstinatoTurn, mainOstinatoA, mainOstinatoTurn, // A (5-10)
    bHook1, bHook2, mainOstinatoG, mainOstinatoTurn, bHook1, rampBar4, // B (11-16)
    bridge1, bridge2, bridge1, bridge2, // Kopru (17-20)
    climax1, climax2, mainOstinatoG, mainOstinatoTurn, climax1, climax2, // C (21-26)
    buildBar27, // Bar 27
  ];

  leadBars.forEach((notes, barIdx) => {
    for (const [off, dur, midi, vel] of notes) {
      addRH(barIdx, off, dur, midi, vel);
    }
  });

  // Final Bar 28: A Minor victory triad (A4 + E5 + A5)
  addRH(27, 0.0, 3.0, 69, 1.0);
  addRH(27, 0.0, 3.0, 76, 0.92);
  addRH(27, 0.0, 3.0, 81, 0.98);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'phrygianBass', 's5_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'newBeatLead', 's5_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 40, 60);
const rhBounds = computeHandMidiBounds(ch4Events, 65, 84);

export const KOMBAT_SYNDROME_COMPOSITION: CompositionData = {
  id: 'kombat-syndrome-134',
  shortTabLabel: 'Ders 5 · Kombat New Beat (134 BPM)',
  title: 'Kombat New Beat — 134 BPM La Frigyen Marşı',
  description:
    'Klasik 90’lar Belçika New Beat / Euro-Tekno tarzında 50.15 saniyelik 4 kanallı ders: 4 pad’li öğretici perküsyon (Sol 1-2 / Sağ 1-2), bölümlere göre değişen Orchestra Hit + Gong eşliği, Sol El Frigyen synth bas ve Sağ El 16’lık ostinato lead.',
  referenceNote:
    'Referans tarz: 1994 Belçika New Beat / Euro-Tekno Arena Marşı · 134 BPM · La Frigyen (A – Bb)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 New Beat Tekno',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'La Frigyen (A – Bb – C – D – E – F – G)',
  scaleShortLabel: 'La Frigyen',
  scalePitchClasses: [9, 10, 0, 2, 4, 5, 7],
  tonicPitchClass: 9,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: SYNDROME_CH1_VOICES,
  ch1Events: ch1,
  ch2Events: ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'New Beat 4-Pad Perküsyon',
      instruments: 'New Beat Kick (Sol 1) · Arena Clap (Sol 2) · Gated Snare (Sağ 1) · Techno Hat (Sağ 2)',
      roleDescription:
        '134 BPM 4 pad’li öğretici Belçika New Beat davul kanalı. 1 ila 4 enstrüman arasında açılıp kapatılabilir.',
      wavFilename: '01_kombat5_4pad_perkusyon_134bpm.wav',
      midiFilename: '01_kombat5_4pad_perkusyon_midi_134bpm.mid',
      midiTrackTitle: 'Kombat New Beat - Ders 5 Kanal 1 (4-Pad Perkusyon MIDI)',
    },
    ch2: {
      title: 'Orchestra Hit, Gong & Agogo',
      instruments: '90s Orchestra Hit · Arena Gong Crash · Arcade Perc',
      roleDescription:
        'Giriş, Ana Ostinato, Köprü ve Overdrive bölümlerine göre dinamik değişen 90’lar Orchestra Hit ve arena gong eşliği.',
      wavFilename: '02_kombat5_arka_fon_orchestra_gong_134bpm.wav',
      midiTrackName: 'Ch5 - Orchestra Hit, Arena Gong & New Beat Perc',
    },
    ch3: {
      title: 'Sol El — Phrygian Synth Bass',
      instruments: 'Distorted Phrygian Synth Bass (Sol El · 1-5 Parmak)',
      roleDescription:
        'La Frigyen (A – Bb) bozuk synth bas hattı. Sol El Key Piano Roll üzerinde 1-5 parmak numaralarıyla gösterilir.',
      instrumentLabel: 'Phrygian Synth Bass',
      instrument: 'phrygianBass',
      midiProgram: 39,
      midiTrackName: 'Ch6 - Left Hand Phrygian Synth Bass (A Phrygian)',
      wavFilename: '03_kombat5_sol_el_bas_134bpm.wav',
      midiFilename: '03_kombat5_sol_el_bas_134bpm.mid',
      midiTrackTitle: 'Kombat New Beat - Kanal 3 Sol El Bas MIDI',
    },
    ch4: {
      title: 'Sağ El — New Beat Synth Lead',
      instruments: '1994 Belgian New Beat Lead (Sağ El · 1-5 Parmak)',
      roleDescription:
        'Durmayan staccato 90’lar tekno ostinato melodisi. Sağ El Key Piano Roll üzerinde 1-5 parmak numaralarıyla gösterilir.',
      instrumentLabel: 'New Beat Lead',
      instrument: 'newBeatLead',
      midiProgram: 81,
      midiTrackName: 'Ch7 - Right Hand New Beat Lead (A Phrygian)',
      wavFilename: '04_kombat5_sag_el_melodi_134bpm.wav',
      midiFilename: '04_kombat5_sag_el_melodi_134bpm.mid',
      midiTrackTitle: 'Kombat New Beat - Kanal 4 Sag El Melodi MIDI',
    },
    mixWavFilename: '00_kombat5_newbeat_tam_miks_134bpm.wav',
    fullMidiFilename: '00_kombat5_newbeat_tum_parca_134bpm.mid',
    fullMidiTitle: 'Kombat New Beat 134 BPM - Birlesik 4 Kanal (A Phrygian)',
    zipFilename: 'kombat_newbeat_134bpm_ders5_4kanal_paket.zip',
  },
};
