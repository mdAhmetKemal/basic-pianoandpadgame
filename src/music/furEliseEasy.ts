import {
  assignErgonomicFingers,
  buildSections,
  computeHandMidiBounds,
  makeCh1VoiceMeta,
  PercussionBuilder,
  RawMelodicNote,
} from './pedagogyHelpers';
import { Ch1VoiceMeta, CompositionData, FingerNumber } from './types';

/**
 * Ders 8 — Beethoven: Für Elise (WoO 59) — 4 Kanallı Kolay Ritim & Piyano Dersi (108 BPM, 3/4)
 * 28 ölçü x 3 vuruş = 84 vuruş @ 108 BPM = 46.67 saniye.
 * - Kanal 1: 4 pad'li kolay 3/4 klasik vals perküsyonu (Sol 1-2 / Sağ 1-2)
 * - Kanal 2: Bölümlere göre değişen hafif oda orkestrası eşliği (Timpani, Pizzicato, Çan)
 * - Kanal 3: Sol El Piyano Arpejleri (5-2-1 klasik parmak numaraları)
 * - Kanal 4: Sağ El Für Elise Ana Melodisi (5-4-5-4-5-2-4-3-1 otantik parmak numaraları)
 */
const BPM = 108;
const BEATS_PER_BAR = 3;
const TOTAL_BARS = 28;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 84
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 46.67 sn

const A_MINOR_FUR_ELISE_PCS = [9, 11, 0, 2, 3, 4, 5, 7, 8];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'woodblock',
    label: 'Tahta Blok',
    shortLabel: 'BLOK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. vuruş ölçü başı vals kılavuzu (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'softRim',
    label: 'Yumuşak Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Köprü ve tekrar bölümlerinde hafif 3. vuruş kasnak vurgusu (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'softShaker',
    label: 'Yumuşak Shaker',
    shortLabel: 'SHAKER',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 3. vuruş hafif 3/4 vals akışı (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'triangleBell',
    label: 'Üçgen Zil',
    shortLabel: 'ÜÇGEN',
    midiChannel: 4,
    midiNote: 42,
    role: '4 ölçülük cümle başları ve finalde kristal vurgu (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'A1',
    label: 'Bölüm A — Ana Tema (1. Cümle)',
    subtitle: 'Ünlü E–D#–E girişi (5–4–5–4–5) ve La Minör sol el kırık akorları',
    startBar: 1,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Bölüm B — Do Majör Köprü',
    subtitle: 'Aydınlık Do Majör – Sol Majör – La Minör geçişi ve Rim vurgusu',
    startBar: 9,
    endBar: 16,
  },
  {
    id: 'A2',
    label: 'Bölüm A’ — Ana Tema Dönüşü',
    subtitle: 'Zenginleşmiş oda orkestrası eşliğiyle tanıdık ana tema',
    startBar: 17,
    endBar: 24,
  },
  {
    id: 'FINAL',
    label: 'Final — La Minör Karar',
    subtitle: 'Dominant hazırlığı ve sıcak La Minör (A–C–E) kapanış',
    startBar: 25,
    endBar: 28,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * BEATS_PER_BAR;
    const isA1 = bar < 8;
    const isB = bar >= 8 && bar < 16;
    const isA2 = bar >= 16 && bar < 24;
    const isFinalSec = bar >= 24 && bar < 27;
    const isLastBar = bar === 27;

    if (isLastBar) {
      pb.hit1('woodblock', b, 0.88, 0.35);
      pb.hit1('triangleBell', b, 0.92, 1.8);
      pb.hit2('softTimpani', 45, b, 0.84, 1.4);
      pb.hit2('chimeBell', 72, b, 0.82, 2.0);
      continue;
    }

    // === KANAL 1: 4-PAD EASY CLASSICAL WALTZ ===
    pb.hit1('woodblock', b, bar === 0 ? 0.72 : 0.84, 0.25);

    if (bar >= 1) {
      pb.hit1('softShaker', b + 1, isB ? 0.68 : 0.6, 0.2);
      pb.hit1('softShaker', b + 2, isB ? 0.62 : 0.54, 0.2);
    }

    // Pad 2 (Sol 2 — Soft Rim) enters musically in Section B, A2 and cadence build
    if (isB) {
      pb.hit1('softRim', b + 2, 0.62, 0.18);
    } else if (isA2 && bar % 2 === 1) {
      pb.hit1('softRim', b + 1, 0.56, 0.16);
      pb.hit1('softRim', b + 2, 0.64, 0.16);
    } else if (isFinalSec) {
      pb.hit1('softRim', b + 2, 0.58, 0.16);
    }

    // Pad 4 (Sağ 2 — Triangle Bell) at phrase starts
    if (bar % 4 === 0) {
      pb.hit1('triangleBell', b, bar === 0 ? 0.68 : 0.82, 0.6);
    }

    // === KANAL 2: SECTION-AWARE CHAMBER ACCOMPANIMENT ===
    if (isA1) {
      if (bar >= 2 && bar % 2 === 0) pb.hit2('softTimpani', 45, b, 0.62, 0.65);
      if (bar === 4) pb.hit2('chimeBell', 72, b, 0.56, 0.8);
    } else if (isB) {
      pb.hit2('softTimpani', 48, b, 0.68, 0.65);
      pb.hit2('pizzTick', 56, b + 1, 0.52, 0.2);
      pb.hit2('pizzTick', 56, b + 2, 0.48, 0.2);
      if (bar === 8 || bar === 12) pb.hit2('chimeBell', 72, b, 0.68, 0.9);
    } else if (isA2) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 45, b, 0.68, 0.65);
      if (bar % 2 === 1) {
        pb.hit2('pizzTick', 56, b + 1, 0.5, 0.2);
        pb.hit2('pizzTick', 56, b + 2, 0.48, 0.2);
      }
      if (bar === 16 || bar === 20) pb.hit2('chimeBell', 72, b, 0.7, 0.9);
    } else if (isFinalSec) {
      pb.hit2('softTimpani', 45, b, 0.72, 0.7);
      if (bar === 26) pb.hit2('pizzTick', 56, b + 2, 0.54, 0.2);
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

  const addRH = (bar: number, off: number, midi: number, dur: number, vel: number, finger?: FingerNumber) => {
    rhRaw.push({
      timeBeat: bar * BEATS_PER_BAR + off,
      durationBeat: dur,
      midiNote: midi,
      velocity: vel,
      finger,
    });
  };
  const addLH = (bar: number, off: number, midi: number, dur: number, vel: number, finger?: FingerNumber) => {
    lhRaw.push({
      timeBeat: bar * BEATS_PER_BAR + off,
      durationBeat: dur,
      midiNote: midi,
      velocity: vel,
      finger,
    });
  };

  // Classic 3-note Beethoven LH arpeggio with authentic 5-2-1 fingering
  const arpLH = (bar: number, n1: number, n2: number, n3: number, vel = 0.7) => {
    addLH(bar, 0.0, n1, 1.45, vel, 5);
    addLH(bar, 0.5, n2, 1.0, vel - 0.08, 2);
    addLH(bar, 1.0, n3, 0.95, vel - 0.1, 1);
  };

  // Iconic Für Elise main motif bar: E5-D#5-E5-B4-D5-C5 with authentic 5-4-5-2-4-3 fingering
  const addMainMotifBar = (bar: number, velBoost = 0) => {
    addRH(bar, 0.0, 76, 0.48, 0.84 + velBoost, 5); // E5
    addRH(bar, 0.5, 75, 0.48, 0.76 + velBoost, 4); // D#5
    addRH(bar, 1.0, 76, 0.48, 0.82 + velBoost, 5); // E5
    addRH(bar, 1.5, 71, 0.48, 0.78 + velBoost, 2); // B4
    addRH(bar, 2.0, 74, 0.48, 0.8 + velBoost, 4);  // D5
    addRH(bar, 2.5, 72, 0.48, 0.78 + velBoost, 3); // C5
  };

  // === SECTION A1 (Bars 1-8) ===
  addLH(0, 0.0, 45, 1.8, 0.56, 5);
  addRH(0, 2.0, 76, 0.48, 0.78, 5); // E5
  addRH(0, 2.5, 75, 0.48, 0.74, 4); // D#5

  addMainMotifBar(1, 0);

  arpLH(2, 45, 52, 57, 0.7);
  addRH(2, 0.0, 69, 1.35, 0.86, 1); // A4
  addRH(2, 1.5, 60, 0.48, 0.72, 1); // C4
  addRH(2, 2.0, 64, 0.48, 0.76, 2); // E4
  addRH(2, 2.5, 69, 0.48, 0.8, 4);  // A4

  arpLH(3, 40, 52, 56, 0.68);
  addRH(3, 0.0, 71, 1.35, 0.84, 5); // B4
  addRH(3, 1.5, 64, 0.48, 0.72, 1); // E4
  addRH(3, 2.0, 68, 0.48, 0.76, 3); // G#4
  addRH(3, 2.5, 71, 0.48, 0.82, 5); // B4

  arpLH(4, 45, 52, 57, 0.7);
  addRH(4, 0.0, 72, 1.35, 0.86, 5); // C5
  addRH(4, 1.5, 64, 0.48, 0.72, 1); // E4
  addRH(4, 2.0, 76, 0.48, 0.82, 5); // E5
  addRH(4, 2.5, 75, 0.48, 0.78, 4); // D#5

  addMainMotifBar(5, 0.02);

  arpLH(6, 45, 52, 57, 0.7);
  addRH(6, 0.0, 69, 1.35, 0.86, 1);
  addRH(6, 1.5, 60, 0.48, 0.72, 1);
  addRH(6, 2.0, 64, 0.48, 0.76, 2);
  addRH(6, 2.5, 69, 0.48, 0.82, 4);

  arpLH(7, 40, 52, 56, 0.68);
  addRH(7, 0.0, 71, 1.35, 0.84, 5);
  addRH(7, 1.5, 64, 0.48, 0.72, 1);
  addRH(7, 2.0, 72, 0.48, 0.8, 4); // C5
  addRH(7, 2.5, 71, 0.48, 0.78, 3); // B4

  // === SECTION B (Bars 9-16: Bright C Major Bridge + Full Repeat) ===
  const addCBridgeCycle = (startBar: number) => {
    arpLH(startBar, 45, 52, 57, 0.72);
    addRH(startBar, 0.0, 69, 1.35, 0.88, 1); // A4
    addRH(startBar, 1.5, 71, 0.48, 0.76, 2); // B4
    addRH(startBar, 2.0, 72, 0.48, 0.8, 3);  // C5
    addRH(startBar, 2.5, 74, 0.48, 0.84, 4); // D5

    arpLH(startBar + 1, 48, 55, 60, 0.72);
    addRH(startBar + 1, 0.0, 76, 1.35, 0.9, 5);  // E5
    addRH(startBar + 1, 1.5, 67, 0.48, 0.74, 1); // G4
    addRH(startBar + 1, 2.0, 77, 0.48, 0.88, 5); // F5
    addRH(startBar + 1, 2.5, 76, 0.48, 0.84, 4); // E5

    arpLH(startBar + 2, 43, 55, 59, 0.7);
    addRH(startBar + 2, 0.0, 74, 1.35, 0.88, 3); // D5
    addRH(startBar + 2, 1.5, 65, 0.48, 0.74, 1); // F4
    addRH(startBar + 2, 2.0, 76, 0.48, 0.86, 5); // E5
    addRH(startBar + 2, 2.5, 74, 0.48, 0.82, 4); // D5

    arpLH(startBar + 3, 45, 52, 57, 0.7);
    addRH(startBar + 3, 0.0, 72, 1.35, 0.86, 3); // C5
    addRH(startBar + 3, 1.5, 64, 0.48, 0.74, 1); // E4
    addRH(startBar + 3, 2.0, 74, 0.48, 0.84, 4); // D5
    addRH(startBar + 3, 2.5, 72, 0.48, 0.8, 3);  // C5
  };

  addCBridgeCycle(8);
  // Bars 13-16: Gentle E-pedal transition leading back into iconic A2 theme
  arpLH(12, 40, 52, 56, 0.7);
  addRH(12, 0.0, 71, 1.35, 0.84, 2); // B4
  addRH(12, 1.5, 64, 0.48, 0.74, 1); // E4
  addRH(12, 2.0, 76, 0.48, 0.82, 5); // E5
  addRH(12, 2.5, 74, 0.48, 0.8, 4);  // D5

  arpLH(13, 45, 52, 57, 0.7);
  addRH(13, 0.0, 72, 1.35, 0.86, 3); // C5
  addRH(13, 1.5, 71, 0.48, 0.78, 2); // B4
  addRH(13, 2.0, 69, 0.48, 0.82, 1); // A4
  addRH(13, 2.5, 71, 0.48, 0.8, 2);  // B4

  arpLH(14, 41, 48, 53, 0.7); // F major warmth
  addRH(14, 0.0, 72, 1.35, 0.86, 3); // C5
  addRH(14, 1.5, 74, 0.48, 0.82, 4); // D5
  addRH(14, 2.0, 76, 0.48, 0.86, 5); // E5
  addRH(14, 2.5, 74, 0.48, 0.82, 4); // D5

  arpLH(15, 40, 52, 56, 0.72); // E7 turnaround
  addRH(15, 0.0, 71, 1.35, 0.84, 2); // B4
  addRH(15, 1.5, 64, 0.48, 0.74, 1); // E4
  addRH(15, 2.0, 76, 0.48, 0.86, 5); // E5 pickup!
  addRH(15, 2.5, 75, 0.48, 0.8, 4);  // D#5

  // === SECTION A2 (Bars 17-24: Return to Main Theme) ===
  addMainMotifBar(16, 0.04);

  arpLH(17, 45, 52, 57, 0.72);
  addRH(17, 0.0, 69, 1.35, 0.88, 1);
  addRH(17, 1.5, 60, 0.48, 0.74, 1);
  addRH(17, 2.0, 64, 0.48, 0.78, 2);
  addRH(17, 2.5, 69, 0.48, 0.84, 4);

  arpLH(18, 40, 52, 56, 0.7);
  addRH(18, 0.0, 71, 1.35, 0.86, 5);
  addRH(18, 1.5, 64, 0.48, 0.74, 1);
  addRH(18, 2.0, 68, 0.48, 0.78, 3);
  addRH(18, 2.5, 71, 0.48, 0.84, 5);

  arpLH(19, 45, 52, 57, 0.72);
  addRH(19, 0.0, 72, 1.35, 0.88, 5);
  addRH(19, 1.5, 64, 0.48, 0.74, 1);
  addRH(19, 2.0, 76, 0.48, 0.86, 5);
  addRH(19, 2.5, 75, 0.48, 0.8, 4);

  addMainMotifBar(20, 0.04);

  arpLH(21, 45, 52, 57, 0.72);
  addRH(21, 0.0, 69, 1.35, 0.88, 1);
  addRH(21, 1.5, 60, 0.48, 0.74, 1);
  addRH(21, 2.0, 64, 0.48, 0.78, 2);
  addRH(21, 2.5, 69, 0.48, 0.84, 4);

  arpLH(22, 40, 52, 56, 0.7);
  addRH(22, 0.0, 71, 1.35, 0.86, 5);
  addRH(22, 1.5, 64, 0.48, 0.74, 1);
  addRH(22, 2.0, 72, 0.48, 0.84, 4);
  addRH(22, 2.5, 71, 0.48, 0.82, 3);

  arpLH(23, 45, 52, 57, 0.72);
  addRH(23, 0.0, 69, 1.85, 0.88, 1);
  addRH(23, 2.0, 76, 0.48, 0.84, 5);
  addRH(23, 2.5, 75, 0.48, 0.78, 4);

  // === FINAL SECTION (Bars 25-28: Gentle Coda & Resolution) ===
  addMainMotifBar(24, 0.02);

  arpLH(25, 45, 52, 57, 0.72);
  addRH(25, 0.0, 69, 1.35, 0.86, 1);
  addRH(25, 1.5, 60, 0.48, 0.74, 1);
  addRH(25, 2.0, 64, 0.48, 0.78, 2);
  addRH(25, 2.5, 69, 0.48, 0.82, 4);

  arpLH(26, 40, 52, 56, 0.7);
  addRH(26, 0.0, 71, 1.35, 0.86, 3);
  addRH(26, 1.5, 64, 0.48, 0.74, 1);
  addRH(26, 2.0, 72, 0.48, 0.84, 4);
  addRH(26, 2.5, 71, 0.48, 0.8, 3);

  // Bar 28: Warm A Minor Concert Grand Resolution
  addLH(27, 0.0, 45, 2.8, 0.82, 5);
  addLH(27, 0.5, 52, 2.3, 0.72, 2);
  addLH(27, 1.0, 57, 1.8, 0.68, 1);
  addRH(27, 0.0, 69, 2.8, 0.88, 1);
  addRH(27, 0.0, 72, 2.8, 0.84, 3);
  addRH(27, 0.0, 76, 2.8, 0.88, 5);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'fe8_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'grandPiano', 'fe8_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 40, 62);
const rhBounds = computeHandMidiBounds(ch4Events, 60, 79);

export const FUR_ELISE_EASY_COMPOSITION: CompositionData = {
  id: 'fur-elise-easy-108',
  shortTabLabel: 'Ders 8 · Für Elise — Kolay (108 BPM)',
  title: 'Für Elise — Kolay Klasik Ritim & Piyano Dersi (108 BPM)',
  description:
    'Ludwig van Beethoven’ın Für Elise (WoO 59) eserinin 46.67 saniyelik 4 kanallı başlangıç düzenlemesi: 4 pad’li kolay 3/4 vals perküsyonu (Sol 1-2 / Sağ 1-2), bölümlere duyarlı oda orkestrası eşliği, Sol El 5-2-1 kırık akor arpejleri ve Sağ El 5-4-5-4-5 otantik parmak numaralı ana melodi.',
  referenceNote:
    'Kamu Malı · Zorluk: Kolay · Ludwig van Beethoven — Für Elise (La Minör · 3/4 Vals · 1-5 Parmak Numaralı)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '3/4 Klasik · Kolay',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'La Minör / Armonik (A – B – C – D – D# – E – F – G – G#)',
  scaleShortLabel: 'La Minör (Kolay)',
  scalePitchClasses: A_MINOR_FUR_ELISE_PCS,
  tonicPitchClass: 9,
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
      title: 'Kolay 3/4 Vals 4-Pad Perküsyon',
      instruments: 'Tahta Blok (Sol 1) · Yumuşak Rim (Sol 2) · Shaker (Sağ 1) · Üçgen Zil (Sağ 2)',
      roleDescription:
        'Başlangıç seviyesi 4 pad’li 3/4 vals ritmi: 1. vuruş Tahta Blok, 2–3 Shaker, köprüde Rim ve cümle başında Üçgen Zil.',
      wavFilename: '01_fur_elise_4pad_perkusyon_108bpm.wav',
      midiFilename: '01_fur_elise_4pad_perkusyon_108bpm.mid',
      midiTrackTitle: 'Kanal 1 - Fur Elise 4-Pad Vals Perkusyon (108 BPM)',
    },
    ch2: {
      title: 'Klasik Oda Orkestrası Eşlik',
      instruments: 'Yumuşak Timpani · Pizzicato · Çan (Glockenspiel)',
      roleDescription:
        'Ana tema, Do Majör köprü ve final bölümlerine göre değişen hafif orkestra perküsyonu.',
      wavFilename: '02_fur_elise_arka_fon_orkestra_108bpm.wav',
      midiTrackName: 'Ch5 - Klasik Oda Orkestrasi Eslik',
    },
    ch3: {
      title: 'Sol El — Piyano Kırık Akor (Arpej)',
      instruments: 'Konser Piyanosu Sol El (5-2-1 Parmak Numaralı)',
      roleDescription:
        'Beethoven’ın klasik 3 notalı La Minör, Mi Majör ve Do Majör sol el kırık akor arpejleri.',
      instrumentLabel: 'Piyano Sol El',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Fur Elise Sol El Arpej',
      wavFilename: '03_fur_elise_sol_el_piyano_108bpm.wav',
      midiFilename: '03_fur_elise_sol_el_piyano_108bpm.mid',
      midiTrackTitle: 'Kanal 3 - Fur Elise Sol El Piyano MIDI',
    },
    ch4: {
      title: 'Sağ El — Für Elise Ana Melodi',
      instruments: 'Konser Piyanosu Sağ El (5-4-5-4-5 Parmak Numaralı)',
      roleDescription:
        'Otantik parmak numaralarıyla ünlü E–D#–E ana teması ve Do Majör köprü melodisi.',
      instrumentLabel: 'Piyano Sağ El',
      instrument: 'grandPiano',
      midiProgram: 0,
      midiTrackName: 'Ch7 - Fur Elise Sag El Melodi',
      wavFilename: '04_fur_elise_sag_el_piyano_108bpm.wav',
      midiFilename: '04_fur_elise_sag_el_piyano_108bpm.mid',
      midiTrackTitle: 'Kanal 4 - Fur Elise Sag El Melodi MIDI',
    },
    mixWavFilename: '00_fur_elise_kolay_tam_miks_108bpm.wav',
    fullMidiFilename: '00_fur_elise_kolay_tum_parca_108bpm.mid',
    fullMidiTitle: 'Fur Elise Kolay - 108 BPM 3/4 Birlesik 4 Kanal',
    zipFilename: 'fur_elise_kolay_108bpm_ders8_4kanal_paket.zip',
  },
};
