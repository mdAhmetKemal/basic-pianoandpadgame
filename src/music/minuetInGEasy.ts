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
 * Ders 11 — Christian Petzold (J.S. Bach Defteri): Minuet in G Major (BWV Anh. 114) — 4 Kanallı
 * 32 ölçü x 3 vuruş = 96 vuruş @ 108 BPM = 53.33 saniye!
 * Tam otantik 32 ölçülük form: Bölüm A (1–16) + Bölüm B (17–32)!
 */
const BPM = 108;
const BEATS_PER_BAR = 3;
const TOTAL_BARS = 32;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 96
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 53.33 sn

const G_MAJOR_PCS = [7, 9, 11, 0, 2, 4, 6];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'woodblock',
    label: 'Tahta Blok',
    shortLabel: 'BLOK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. vuruş Barok 3/4 menüet ölçü başı kılavuzu (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'softRim',
    label: 'Yumuşak Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Bölüm B’de 3. vuruş zarif Barok saray dans vurgusu (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'softShaker',
    label: 'Yumuşak Shaker',
    shortLabel: 'SHAKER',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 3. vuruş hafif menüet akışı (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'triangleBell',
    label: 'Üçgen Zil',
    shortLabel: 'ÜÇGEN',
    midiChannel: 4,
    midiNote: 42,
    role: '4 ölçülük Barok cümle başları ve finalde kristal vurgu (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'A1',
    label: 'Bölüm A — 1. Menüet Cümlesi',
    subtitle: 'D5–G4–A4–B4–C5 ikonik Barok açılış ve yarım karar',
    startBar: 1,
    endBar: 8,
  },
  {
    id: 'A2',
    label: 'Bölüm A’ — 2. Menüet Cümlesi',
    subtitle: 'İki el bağımsızlığı ve Sol Majör birinci tam karar',
    startBar: 9,
    endBar: 16,
  },
  {
    id: 'B1',
    label: 'Bölüm B — Tiz Barok Gelişme',
    subtitle: 'B5–G5–A5–B5 tiz oktav çıkışı, Re Majör geçkisi ve Rim vurgusu',
    startBar: 17,
    endBar: 24,
  },
  {
    id: 'B2',
    label: 'Bölüm B’ — Kontrpuan & Final Karar',
    subtitle: 'Dengeli iki el Barok inişi ve Sol Majör (G–B–D) kapanış',
    startBar: 25,
    endBar: 32,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * BEATS_PER_BAR;
    const isFinalBar = bar === 31;

    if (isFinalBar) {
      pb.hit1('woodblock', b, 0.88, 0.35);
      pb.hit1('triangleBell', b, 0.92, 1.8);
      pb.hit2('softTimpani', 43, b, 0.82, 1.4);
      pb.hit2('chimeBell', 72, b, 0.84, 1.8);
      continue;
    }

    pb.hit1('woodblock', b, 0.84, 0.25);
    pb.hit1('softShaker', b + 1, 0.6, 0.2);
    pb.hit1('softShaker', b + 2, 0.54, 0.2);

    // Sol 2 (Soft Rim) adds crisp Baroque dance poise in Section B (Bars 17-31)
    if (bar >= 16) {
      pb.hit1('softRim', b + 2, bar >= 24 ? 0.64 : 0.58, 0.16);
    }

    if (bar % 4 === 0) {
      pb.hit1('triangleBell', b, 0.8, 0.6);
    }

    // Section-aware Chamber Accompaniment (Ch 2)
    if (bar < 8) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 43, b, 0.58, 0.6);
    } else if (bar < 16) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 43, b, 0.62, 0.6);
      pb.hit2('pizzTick', 56, b + 1, 0.46, 0.2);
      if (bar === 8) pb.hit2('chimeBell', 72, b, 0.66, 0.9);
    } else if (bar < 24) {
      pb.hit2('softTimpani', 50, b, 0.66, 0.6);
      pb.hit2('pizzTick', 56, b + 1, 0.5, 0.2);
      pb.hit2('pizzTick', 56, b + 2, 0.46, 0.2);
      if (bar === 16 || bar === 20) pb.hit2('chimeBell', 72, b, 0.72, 0.9);
    } else {
      if (bar % 2 === 0) pb.hit2('softTimpani', 43, b, 0.68, 0.65);
      pb.hit2('pizzTick', 56, b + 1, 0.48, 0.2);
      if (bar === 24) pb.hit2('chimeBell', 72, b, 0.7, 0.9);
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

  const addRH = (bar: number, off: number, midi: number, dur: number, vel = 0.84) => {
    rhRaw.push({ timeBeat: bar * BEATS_PER_BAR + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };
  const addLH = (bar: number, off: number, midi: number, dur: number, vel = 0.72) => {
    lhRaw.push({ timeBeat: bar * BEATS_PER_BAR + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };

  // === SECTION A (Bars 1-16: Authentic BWV Anh. 114 Part 1) ===
  const addPartAOpening = (s: number) => {
    // +0
    addRH(s, 0, 74, 0.92, 0.86); addRH(s, 1, 67, 0.46, 0.78); addRH(s, 1.5, 69, 0.46, 0.8);
    addRH(s, 2, 71, 0.46, 0.82); addRH(s, 2.5, 72, 0.46, 0.84);
    addLH(s, 0, 55, 1.9, 0.74); addLH(s, 2, 57, 0.92, 0.7);
    // +1
    addRH(s + 1, 0, 74, 0.92, 0.88); addRH(s + 1, 1, 67, 0.9, 0.8); addRH(s + 1, 2, 67, 0.9, 0.82);
    addLH(s + 1, 0, 59, 2.75, 0.74);
    // +2
    addRH(s + 2, 0, 76, 0.92, 0.88); addRH(s + 2, 1, 72, 0.46, 0.8); addRH(s + 2, 1.5, 74, 0.46, 0.82);
    addRH(s + 2, 2, 76, 0.46, 0.84); addRH(s + 2, 2.5, 78, 0.46, 0.86);
    addLH(s + 2, 0, 60, 2.75, 0.74);
    // +3
    addRH(s + 3, 0, 79, 0.92, 0.9); addRH(s + 3, 1, 67, 0.9, 0.8); addRH(s + 3, 2, 67, 0.9, 0.82);
    addLH(s + 3, 0, 59, 2.75, 0.74);
    // +4
    addRH(s + 4, 0, 72, 0.92, 0.86); addRH(s + 4, 1, 74, 0.46, 0.82); addRH(s + 4, 1.5, 72, 0.46, 0.8);
    addRH(s + 4, 2, 71, 0.46, 0.82); addRH(s + 4, 2.5, 69, 0.46, 0.8);
    addLH(s + 4, 0, 57, 2.75, 0.74);
    // +5
    addRH(s + 5, 0, 71, 0.92, 0.86); addRH(s + 5, 1, 72, 0.46, 0.82); addRH(s + 5, 1.5, 71, 0.46, 0.8);
    addRH(s + 5, 2, 69, 0.46, 0.8); addRH(s + 5, 2.5, 67, 0.46, 0.78);
    addLH(s + 5, 0, 55, 2.75, 0.74);
  };

  addPartAOpening(0);
  // Bars 7-8 (Half cadence on D)
  addRH(6, 0, 66, 0.92, 0.84); addRH(6, 1, 67, 0.46, 0.8); addRH(6, 1.5, 69, 0.46, 0.82);
  addRH(6, 2, 71, 0.46, 0.84); addRH(6, 2.5, 67, 0.46, 0.8);
  addLH(6, 0, 50, 0.92, 0.74); addLH(6, 1, 59, 0.92, 0.7); addLH(6, 2, 55, 0.92, 0.72);
  addRH(7, 0, 69, 2.75, 0.88);
  addLH(7, 0, 50, 0.92, 0.76); addLH(7, 1, 54, 0.92, 0.72); addLH(7, 2, 50, 0.92, 0.72);

  addPartAOpening(8);
  // Bars 15-16 (Full cadence on G)
  addRH(14, 0, 69, 0.92, 0.86); addRH(14, 1, 71, 0.46, 0.82); addRH(14, 1.5, 69, 0.46, 0.8);
  addRH(14, 2, 67, 0.46, 0.8); addRH(14, 2.5, 66, 0.46, 0.82);
  addLH(14, 0, 60, 0.92, 0.74); addLH(14, 1, 50, 1.9, 0.76);
  addRH(15, 0, 67, 2.75, 0.88);
  addLH(15, 0, 55, 0.92, 0.76); addLH(15, 1, 50, 0.92, 0.72); addLH(15, 2, 43, 0.92, 0.76);

  // === SECTION B (Bars 17-32: Authentic BWV Anh. 114 Part 2!) ===
  // Bar 17: RH B5(1) G5(0.5) A5(0.5) B5(0.5) G5(0.5) | LH G3(2.8)
  addRH(16, 0, 83, 0.92, 0.88); addRH(16, 1, 79, 0.46, 0.82); addRH(16, 1.5, 81, 0.46, 0.84);
  addRH(16, 2, 83, 0.46, 0.86); addRH(16, 2.5, 79, 0.46, 0.82);
  addLH(16, 0, 55, 2.75, 0.76);

  // Bar 18: RH A5(1) D5(0.5) E5(0.5) F#5(0.5) D5(0.5) | LH F#3(2.8)
  addRH(17, 0, 81, 0.92, 0.88); addRH(17, 1, 74, 0.46, 0.8); addRH(17, 1.5, 76, 0.46, 0.82);
  addRH(17, 2, 78, 0.46, 0.84); addRH(17, 2.5, 74, 0.46, 0.8);
  addLH(17, 0, 54, 2.75, 0.74);

  // Bar 19: RH G5(1) E5(0.5) F#5(0.5) G5(0.5) D5(0.5) | LH E3(2) G3(1)
  addRH(18, 0, 79, 0.92, 0.88); addRH(18, 1, 76, 0.46, 0.82); addRH(18, 1.5, 78, 0.46, 0.84);
  addRH(18, 2, 79, 0.46, 0.86); addRH(18, 2.5, 74, 0.46, 0.82);
  addLH(18, 0, 52, 1.9, 0.74); addLH(18, 2, 55, 0.92, 0.72);

  // Bar 20: RH C#5(1) B4(0.5) C#5(0.5) A4(1) | LH A3(2) G3(1)
  addRH(19, 0, 73, 0.92, 0.86); addRH(19, 1, 71, 0.46, 0.82); addRH(19, 1.5, 73, 0.46, 0.84);
  addRH(19, 2, 69, 0.92, 0.84);
  addLH(19, 0, 57, 1.9, 0.76); addLH(19, 2, 55, 0.92, 0.72);

  // Bar 21: RH A4(0.5) B4(0.5) C#5(0.5) D5(0.5) E5(0.5) F#5(0.5) | LH F#3(2.8)
  [69, 71, 73, 74, 76, 78].forEach((n, i) => addRH(20, i * 0.5, n, 0.46, 0.82 + i * 0.01));
  addLH(20, 0, 54, 2.75, 0.74);

  // Bar 22: RH G5(1) F#5(1) E5(1) | LH E3(1) F#3(1) G3(1)
  addRH(21, 0, 79, 0.92, 0.88); addRH(21, 1, 78, 0.92, 0.86); addRH(21, 2, 76, 0.92, 0.84);
  addLH(21, 0, 52, 0.92, 0.74); addLH(21, 1, 54, 0.92, 0.72); addLH(21, 2, 55, 0.92, 0.74);

  // Bar 23: RH F#5(1) A4(1) C#5(1) | LH A3(1) A2(2)
  addRH(22, 0, 78, 0.92, 0.88); addRH(22, 1, 69, 0.92, 0.82); addRH(22, 2, 73, 0.92, 0.86);
  addLH(22, 0, 57, 0.92, 0.74); addLH(22, 1, 45, 1.9, 0.76);

  // Bar 24: RH D5(2.8) | LH D3(1) E3(1) F#3(1)
  addRH(23, 0, 74, 2.75, 0.88);
  addLH(23, 0, 50, 0.92, 0.76); addLH(23, 1, 52, 0.92, 0.72); addLH(23, 2, 54, 0.92, 0.74);

  // Bar 25: RH D5(1) G4(0.5) F#4(0.5) G4(1) | LH G3(2) F#3(1)
  addRH(24, 0, 74, 0.92, 0.86); addRH(24, 1, 67, 0.46, 0.8); addRH(24, 1.5, 66, 0.46, 0.8);
  addRH(24, 2, 67, 0.92, 0.84);
  addLH(24, 0, 55, 1.9, 0.76); addLH(24, 2, 54, 0.92, 0.72);

  // Bar 26: RH E5(1) G4(0.5) F#4(0.5) G4(1) | LH E3(2) G3(1)
  addRH(25, 0, 76, 0.92, 0.88); addRH(25, 1, 67, 0.46, 0.8); addRH(25, 1.5, 66, 0.46, 0.8);
  addRH(25, 2, 67, 0.92, 0.84);
  addLH(25, 0, 52, 1.9, 0.74); addLH(25, 2, 55, 0.92, 0.72);

  // Bar 27: RH D5(1) C5(1) B4(1) | LH B3(1) A3(1) G3(1)
  addRH(26, 0, 74, 0.92, 0.86); addRH(26, 1, 72, 0.92, 0.84); addRH(26, 2, 71, 0.92, 0.84);
  addLH(26, 0, 59, 0.92, 0.74); addLH(26, 1, 57, 0.92, 0.72); addLH(26, 2, 55, 0.92, 0.74);

  // Bar 28: RH A4(0.5) G4(0.5) F#4(0.5) G4(0.5) A4(1) | LH D3(2.8)
  addRH(27, 0, 69, 0.46, 0.84); addRH(27, 0.5, 67, 0.46, 0.8); addRH(27, 1, 66, 0.46, 0.8);
  addRH(27, 1.5, 67, 0.46, 0.82); addRH(27, 2, 69, 0.92, 0.86);
  addLH(27, 0, 50, 2.75, 0.76);

  // Bar 29: RH D4(0.5) E4(0.5) F#4(0.5) G4(0.5) A4(0.5) B4(0.5) | LH D3(1) F#3(1) D3(1)
  [62, 64, 66, 67, 69, 71].forEach((n, i) => addRH(28, i * 0.5, n, 0.46, 0.78 + i * 0.015));
  addLH(28, 0, 50, 0.92, 0.74); addLH(28, 1, 54, 0.92, 0.72); addLH(28, 2, 50, 0.92, 0.72);

  // Bar 30: RH C5(1) B4(1) A4(1) | LH E3(1) G3(1) F#3(1)
  addRH(29, 0, 72, 0.92, 0.86); addRH(29, 1, 71, 0.92, 0.84); addRH(29, 2, 69, 0.92, 0.84);
  addLH(29, 0, 52, 0.92, 0.74); addLH(29, 1, 55, 0.92, 0.72); addLH(29, 2, 54, 0.92, 0.74);

  // Bar 31: RH B4(0.5) D5(0.5) G4(1) F#4(1) | LH G3(1) B2(1) D3(1)
  addRH(30, 0, 71, 0.46, 0.86); addRH(30, 0.5, 74, 0.46, 0.88);
  addRH(30, 1, 67, 0.92, 0.84); addRH(30, 2, 66, 0.92, 0.84);
  addLH(30, 0, 55, 0.92, 0.74); addLH(30, 1, 47, 0.92, 0.74); addLH(30, 2, 50, 0.92, 0.78);

  // Bar 32: Final G Major Cadence
  addRH(31, 0, 67, 2.8, 0.9); addRH(31, 0, 71, 2.8, 0.84); addRH(31, 0, 74, 2.8, 0.88);
  addLH(31, 0, 43, 2.8, 0.84); addLH(31, 0, 55, 2.8, 0.74);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'mg11_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'grandPiano', 'mg11_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 43, 62);
const rhBounds = computeHandMidiBounds(ch4Events, 62, 83);

export const MINUET_IN_G_EASY_COMPOSITION: CompositionData = {
  id: 'minuet-in-g-easy-108',
  shortTabLabel: 'Ders 11 · Minuet in G — Kolay (108 BPM)',
  title: 'Minuet in G Major (BWV Anh. 114) — Tam Barok Ders (108 BPM)',
  description:
    'Christian Petzold / J.S. Bach’ın Sol Majör Menüet’inin tam 32 ölçülük (Bölüm A + Bölüm B), 53.33 saniyelik 4 kanallı piyano dersi. İki el Barok bağımsızlığını öğreten 1–5 parmak numaralı Sol El & Sağ El partileri ve 4 pad’li menüet perküsyonu.',
  referenceNote:
    'Kamu Malı · Zorluk: Kolay · Christian Petzold / J.S. Bach — BWV Anh. 114 Tam Form (Sol Majör · 3/4)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '3/4 Barok · Tam Form',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Sol Majör (G – A – B – C – D – E – F#)',
  scaleShortLabel: 'Sol Majör (Kolay)',
  scalePitchClasses: G_MAJOR_PCS,
  tonicPitchClass: 7,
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
      title: 'Barok Menüet 4-Pad Perküsyon',
      instruments: 'Tahta Blok (Sol 1) · Yumuşak Rim (Sol 2) · Shaker (Sağ 1) · Üçgen Zil (Sağ 2)',
      roleDescription:
        '3/4 Barok menüet dans nabzını öğreten, Bölüm B’de Rim vurgusuyla açılan 4 pad’li perküsyon kanalı.',
      wavFilename: '01_minuet_in_g_4pad_perkusyon_108bpm.wav',
      midiFilename: '01_minuet_in_g_4pad_perkusyon_108bpm.mid',
      midiTrackTitle: 'Kanal 1 - Minuet in G 4-Pad Perkusyon (108 BPM)',
    },
    ch2: {
      title: 'Barok Oda Orkestrası Eşlik',
      instruments: 'Yumuşak Timpani · Pizzicato · Çan',
      roleDescription: 'Bölüm A ve Bölüm B geçişlerini zarifçe renklendiren oda müziği eşliği.',
      wavFilename: '02_minuet_in_g_arka_fon_orkestra_108bpm.wav',
      midiTrackName: 'Ch5 - Barok Oda Orkestrasi Eslik',
    },
    ch3: {
      title: 'Sol El — Barok Bas Kontrpuanı',
      instruments: 'Konser Piyanosu Sol El (1-5 Parmak Numaralı)',
      roleDescription:
        'Tam 32 ölçülük Barok sol el bas yürüyüşü — Sol El Key Piano Roll’da 1-5 parmak numaralı.',
      instrumentLabel: 'Piyano Sol El',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Minuet in G Sol El Bas',
      wavFilename: '03_minuet_in_g_sol_el_bas_108bpm.wav',
      midiFilename: '03_minuet_in_g_sol_el_bas_108bpm.mid',
      midiTrackTitle: 'Kanal 3 - Minuet in G Sol El MIDI',
    },
    ch4: {
      title: 'Sağ El — Menüet Ana Melodi (A + B)',
      instruments: 'Konser Piyanosu Sağ El (1-5 Parmak Numaralı)',
      roleDescription:
        'BWV Anh. 114’ün tam 32 ölçülük A ve B bölümü sağ el melodisi — 1-5 parmak numaralı.',
      instrumentLabel: 'Piyano Sağ El',
      instrument: 'grandPiano',
      midiProgram: 0,
      midiTrackName: 'Ch7 - Minuet in G Sag El Melodi',
      wavFilename: '04_minuet_in_g_sag_el_melodi_108bpm.wav',
      midiFilename: '04_minuet_in_g_sag_el_melodi_108bpm.mid',
      midiTrackTitle: 'Kanal 4 - Minuet in G Sag El MIDI',
    },
    mixWavFilename: '00_minuet_in_g_tam_miks_108bpm.wav',
    fullMidiFilename: '00_minuet_in_g_tum_parca_108bpm.mid',
    fullMidiTitle: 'Minuet in G Tam Form - 108 BPM 3/4 Birlesik 4 Kanal',
    zipFilename: 'minuet_in_g_108bpm_ders11_4kanal_paket.zip',
  },
};
