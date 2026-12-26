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
 * Ders 14 — J.S. Bach: Prelude in C Major (BWV 846) — 4 Kanallı Kolay Arpej Dersi (96 BPM, 4/4)
 * 18 ölçü x 4 vuruş = 72 vuruş @ 96 BPM = 45.00 saniye TAM!
 * Otantik BWV 846 kırık akor yürüyüşü (LH 5-2 tutulan bas + RH 1-3-5 çıkan kırık akor).
 */
const BPM = 96;
const BEATS_PER_BAR = 4;
const TOTAL_BARS = 18;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 72
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 45.00 sn

const C_MAJOR_BACH_PCS = [0, 2, 4, 5, 6, 7, 9, 10, 11];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'woodblock',
    label: 'Tahta Blok',
    shortLabel: 'BLOK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. ve 3. vuruş kırık akor başlangıç kılavuzu (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'softRim',
    label: 'Yumuşak Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Modülasyon ve kadans bölümlerinde hafif 4. vuruş kasnak vurgusu (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'softShaker',
    label: 'Yumuşak Shaker',
    shortLabel: 'SHAKER',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 4. vuruş akıcı 8’lik arpej dengesi (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'triangleBell',
    label: 'Üçgen Zil',
    shortLabel: 'ÜÇGEN',
    midiChannel: 4,
    midiNote: 42,
    role: '4 ölçülük armoni dönüm noktaları ve final (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'A',
    label: 'Bölüm A — Do Majör Açılış (C – Dm7 – G7 – C)',
    subtitle: 'Bach’ın en ünlü 4 ölçülük kırık akor kalıbı (LH 5–2 / RH 1–3–5)',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'B',
    label: 'Bölüm B — Sol Majör Geçkisi (Am – D7 – G – Cmaj7)',
    subtitle: 'Zarif Fa# rengi ve basamak basamak inen sol el bas yürüyüşü',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'C',
    label: 'Bölüm C — Kromatik Renk & Gelişme (Am7 – D7 – G – G°7)',
    subtitle: 'Otantik BWV 846 orta bölümü ve derinleşen armonik renkler',
    startBar: 9,
    endBar: 13,
  },
  {
    id: 'FINAL',
    label: 'Final — II–V–I Kadans & Do Majör Karar',
    subtitle: 'Fmaj7 – Dm7 – G7 çözülmesi ve parlak Do Majör kapanış akoru',
    startBar: 14,
    endBar: 18,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isFinalBar = bar === 17;

    if (isFinalBar) {
      pb.hit1('woodblock', b, 0.86, 0.35);
      pb.hit1('triangleBell', b, 0.9, 2.0);
      pb.hit2('softTimpani', 48, b, 0.82, 1.6);
      pb.hit2('chimeBell', 72, b, 0.86, 2.0);
      continue;
    }

    pb.hit1('woodblock', b + 0, 0.8, 0.25);
    pb.hit1('woodblock', b + 2, 0.74, 0.25);
    pb.hit1('softShaker', b + 1, 0.56, 0.2);
    pb.hit1('softShaker', b + 3, 0.56, 0.2);

    if (bar >= 8 && bar < 17) {
      pb.hit1('softRim', b + 3, 0.54, 0.16);
    }

    if (bar === 0 || bar === 4 || bar === 8 || bar === 13) {
      pb.hit1('triangleBell', b, 0.78, 0.75);
    }

    // Section-aware whisper-light Baroque chamber support (Ch 2)
    if (bar < 4) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 48, b, 0.52, 0.8);
    } else if (bar < 8) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 43, b, 0.56, 0.8);
      if (bar === 4) pb.hit2('chimeBell', 72, b, 0.62, 0.95);
    } else if (bar < 13) {
      pb.hit2('softTimpani', 45, b, 0.58, 0.75);
      pb.hit2('pizzTick', 56, b + 1, 0.42, 0.2);
      pb.hit2('pizzTick', 56, b + 3, 0.42, 0.2);
      if (bar === 8) pb.hit2('chimeBell', 72, b, 0.66, 0.95);
    } else {
      pb.hit2('softTimpani', 43, b, 0.62, 0.8);
      if (bar === 13) pb.hit2('chimeBell', 72, b, 0.68, 1.0);
    }
  }

  return {
    ch1: pb.ch1.sort((a, b) => a.timeBeat - b.timeBeat || a.midiChannel - b.midiChannel),
    ch2: pb.ch2.sort((a, b) => a.timeBeat - b.timeBeat || a.midiNote - b.midiNote),
  };
}

function buildMelodicHands() {
  const lhRaw: RawMelodicNote[] = [];
  const rhRaw: RawMelodicNote[] = [];

  // Authentic BWV 846 chord progression (17 broken-chord bars + Bar 18 final C Major resolution)
  // [lh1 (finger 5), lh2 (finger 2), rh1 (finger 1), rh2 (finger 3), rh3 (finger 5)]
  const chords: [number, number, number, number, number][] = [
    [48, 52, 67, 72, 76], // Bar 1:  C
    [48, 50, 69, 74, 77], // Bar 2:  Dm7/C
    [47, 50, 67, 74, 77], // Bar 3:  G7/B
    [48, 52, 67, 72, 76], // Bar 4:  C
    [48, 52, 69, 72, 76], // Bar 5:  Am/C
    [48, 50, 66, 69, 74], // Bar 6:  D7/C
    [47, 50, 67, 71, 74], // Bar 7:  G/B
    [47, 48, 64, 67, 72], // Bar 8:  Cmaj7/B
    [45, 48, 64, 67, 72], // Bar 9:  Am7
    [42, 45, 62, 66, 72], // Bar 10: D7/F#
    [43, 47, 62, 67, 71], // Bar 11: G
    [43, 46, 64, 67, 73], // Bar 12: C#dim7/G (iconic Bach color!)
    [41, 45, 62, 65, 69], // Bar 13: Dm/F
    [41, 45, 64, 69, 72], // Bar 14: Fmaj7
    [45, 48, 64, 69, 72], // Bar 15: Am
    [50, 53, 69, 72, 77], // Bar 16: Dm7
    [43, 47, 65, 67, 74], // Bar 17: G7 dominant preparation
  ];

  chords.forEach(([lh1, lh2, rh1, rh2, rh3], bar) => {
    const b = bar * 4;
    // Explicit ergonomic Bach arpeggio fingering: LH 5-2, RH 1-3-5
    lhRaw.push({ timeBeat: b + 0.0, durationBeat: 3.75, midiNote: lh1, velocity: 0.78, finger: 5 });
    lhRaw.push({ timeBeat: b + 0.5, durationBeat: 3.25, midiNote: lh2, velocity: 0.7, finger: 2 });

    rhRaw.push({ timeBeat: b + 1.0, durationBeat: 0.48, midiNote: rh1, velocity: 0.78, finger: 1 });
    rhRaw.push({ timeBeat: b + 1.5, durationBeat: 0.48, midiNote: rh2, velocity: 0.82, finger: 3 });
    rhRaw.push({ timeBeat: b + 2.0, durationBeat: 0.48, midiNote: rh3, velocity: 0.86, finger: 5 });
    rhRaw.push({ timeBeat: b + 2.5, durationBeat: 0.48, midiNote: rh1, velocity: 0.76, finger: 1 });
    rhRaw.push({ timeBeat: b + 3.0, durationBeat: 0.48, midiNote: rh2, velocity: 0.8, finger: 3 });
    rhRaw.push({ timeBeat: b + 3.5, durationBeat: 0.48, midiNote: rh3, velocity: 0.84, finger: 5 });
  });

  // Bar 18: Final Radiant C Major Resolution
  const fb = 17 * 4;
  lhRaw.push({ timeBeat: fb, durationBeat: 3.85, midiNote: 48, velocity: 0.84, finger: 5 });
  lhRaw.push({ timeBeat: fb, durationBeat: 3.85, midiNote: 55, velocity: 0.74, finger: 1 });
  rhRaw.push({ timeBeat: fb, durationBeat: 3.85, midiNote: 64, velocity: 0.84, finger: 1 });
  rhRaw.push({ timeBeat: fb, durationBeat: 3.85, midiNote: 67, velocity: 0.82, finger: 2 });
  rhRaw.push({ timeBeat: fb, durationBeat: 3.85, midiNote: 72, velocity: 0.88, finger: 4 });
  rhRaw.push({ timeBeat: fb, durationBeat: 3.85, midiNote: 76, velocity: 0.86, finger: 5 });

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'pc14_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'grandPiano', 'pc14_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 41, 57);
const rhBounds = computeHandMidiBounds(ch4Events, 62, 77);

export const PRELUDE_IN_C_EASY_COMPOSITION: CompositionData = {
  id: 'prelude-in-c-easy-96',
  shortTabLabel: 'Ders 14 · Prelude in C — Kolay (96 BPM)',
  title: 'Prelude in C Major (BWV 846) — Kolay Arpej Dersi (96 BPM)',
  description:
    'Johann Sebastian Bach’ın Do Majör Prelüd’ünün (BWV 846) 45.00 saniyelik 4 kanallı başlangıç arpej uyarlaması: Sol El’de 5–2 parmaklı tutulan armoni temeli, Sağ El’de 1–3–5 parmaklı rahat 8’lik kırık akorlar ve 4 pad’li sakin arpej perküsyonu.',
  referenceNote:
    'Kamu Malı · Zorluk: Kolay · J.S. Bach — Prelude in C Major, BWV 846 (Do Majör · LH 5-2 / RH 1-3-5)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Barok · Kolay Arpej',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Do Majör / Kromatik Geçki (C – D – E – F – F# – G – A – Bb – B)',
  scaleShortLabel: 'Do Majör (Kolay)',
  scalePitchClasses: C_MAJOR_BACH_PCS,
  tonicPitchClass: 0,
  leftHandMinMidi: lhBounds.minMidi,
  leftHandMaxMidi: lhBounds.maxMidi,
  rightHandMinMidi: rhBounds.minMidi,
  rightHandMaxMidi: rhBounds.maxMidi,
  sections: SECTIONS,
  ch1VoiceMeta: CH1_VOICE_META,
  ch1Events: ch1,
  ch2Events: ch2,
  ch3Events,
  ch4Events,
  stems: {
    ch1: {
      title: 'Kolay 4/4 Arpej 4-Pad Perküsyon',
      instruments: 'Tahta Blok (Sol 1) · Yumuşak Rim (Sol 2) · Shaker (Sağ 1) · Üçgen Zil (Sağ 2)',
      roleDescription:
        'Akıcı 8’lik kırık akorları sabit tempoda tutan sade 4 pad’li perküsyon kılavuzu.',
      wavFilename: '01_prelude_in_c_4pad_perkusyon_96bpm.wav',
      midiFilename: '01_prelude_in_c_4pad_perkusyon_96bpm.mid',
      midiTrackTitle: 'Kanal 1 - Prelude in C 4-Pad Perkusyon (96 BPM)',
    },
    ch2: {
      title: 'Hafif Barok Oda Eşlik',
      instruments: 'Yumuşak Timpani · Pizzicato · Çan',
      roleDescription: 'Akor ve modülasyon geçişlerini yumuşakça destekleyen minimal orkestra tınıları.',
      wavFilename: '02_prelude_in_c_arka_fon_oda_96bpm.wav',
      midiTrackName: 'Ch5 - Hafif Barok Oda Eslik',
    },
    ch3: {
      title: 'Sol El — Tutulan Bas Temeli (5–2)',
      instruments: 'Konser Piyanosu Sol El (5–2 Parmak Numaralı)',
      roleDescription:
        'Bach BWV 846’nın her ölçüde 5. ve 2. parmakla tutulan iki notalı armoni temeli.',
      instrumentLabel: 'Piyano Sol El',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Prelude in C Sol El Bas',
      wavFilename: '03_prelude_in_c_sol_el_bas_96bpm.wav',
      midiFilename: '03_prelude_in_c_sol_el_bas_96bpm.mid',
      midiTrackTitle: 'Kanal 3 - Prelude in C Sol El MIDI',
    },
    ch4: {
      title: 'Sağ El — Kırık Akor Arpeji (1–3–5)',
      instruments: 'Konser Piyanosu Sağ El (1–3–5 Parmak Numaralı)',
      roleDescription:
        'Orijinal 16’lık kırık akorların rahat 8’lik notalara açılmış 1–3–5 parmaklı sağ el akışı.',
      instrumentLabel: 'Piyano Sağ El',
      instrument: 'grandPiano',
      midiProgram: 0,
      midiTrackName: 'Ch7 - Prelude in C Sag El Arpej',
      wavFilename: '04_prelude_in_c_sag_el_arpej_96bpm.wav',
      midiFilename: '04_prelude_in_c_sag_el_arpej_96bpm.mid',
      midiTrackTitle: 'Kanal 4 - Prelude in C Sag El MIDI',
    },
    mixWavFilename: '00_prelude_in_c_tam_miks_96bpm.wav',
    fullMidiFilename: '00_prelude_in_c_tum_parca_96bpm.mid',
    fullMidiTitle: 'Prelude in C Kolay - 96 BPM 4/4 Birlesik 4 Kanal',
    zipFilename: 'prelude_in_c_96bpm_ders14_4kanal_paket.zip',
  },
};
