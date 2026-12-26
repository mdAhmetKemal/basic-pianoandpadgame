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
 * Ders 13 — Johann Pachelbel: Canon in D — 4 Kanallı Kolay Barok Dersi (96 BPM, 4/4)
 * 20 ölçü x 4 vuruş = 80 vuruş @ 96 BPM = 50.00 saniye TAM!
 * 5 bölümlük otantik Pachelbel varyasyon akışı (D–A–Bm–F#m–G–D–G–A ostinato bas üzerinde).
 */
const BPM = 96;
const BEATS_PER_BAR = 4;
const TOTAL_BARS = 20;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 80
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 50.00 sn

const D_MAJOR_PCS = [2, 4, 6, 7, 9, 11, 1];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'woodblock',
    label: 'Tahta Blok',
    shortLabel: 'BLOK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. ve 3. vuruş ostinato bas yürüyüşü kılavuzu (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'softRim',
    label: 'Yumuşak Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Varyasyon 2 ve 3’te ritmik Barok kasnak zenginliği (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'softShaker',
    label: 'Yumuşak Shaker',
    shortLabel: 'SHAKER',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 4. vuruş hafif Barok denge (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'triangleBell',
    label: 'Üçgen Zil',
    shortLabel: 'ÜÇGEN',
    midiChannel: 4,
    midiNote: 42,
    role: 'Her 4 ölçülük kanon döngüsü başında kristal vurgu (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — İkilik Ana Tema',
    subtitle: 'Ünlü F#–E–D–C#–B–A–B–C# teması ve D–A–Bm–F#m ostinato bası',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Varyasyon 1 — Akıcı Dörtlükler',
    subtitle: 'Aynı sol el bas döngüsü üzerinde parlak dörtlük sağ el melodisi',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Varyasyon 2 — 8’lik Barok Akış',
    subtitle: 'Meşhur 8’lik kanon deseni, Rim vurgusu ve pizzicato eşlik',
    startBar: 9,
    endBar: 12,
  },
  {
    id: 'C',
    label: 'Varyasyon 3 — Lirik Zirve',
    subtitle: 'Geniş oktavlı akıcı melodi ve hareketli sol el bas desteği',
    startBar: 13,
    endBar: 16,
  },
  {
    id: 'FINAL',
    label: 'Final — Kadans & Re Majör Karar',
    subtitle: 'Dingin kapanış yürüyüşü ve parlak Re Majör (D–F#–A) karar akoru',
    startBar: 17,
    endBar: 20,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isFinalBar = bar === 19;

    if (isFinalBar) {
      pb.hit1('woodblock', b, 0.88, 0.35);
      pb.hit1('triangleBell', b, 0.92, 2.0);
      pb.hit2('softTimpani', 38, b, 0.84, 1.6);
      pb.hit2('chimeBell', 74, b, 0.86, 2.0);
      continue;
    }

    pb.hit1('woodblock', b + 0, 0.84, 0.25);
    pb.hit1('woodblock', b + 2, 0.78, 0.25);
    pb.hit1('softShaker', b + 1, 0.58, 0.2);
    pb.hit1('softShaker', b + 3, 0.58, 0.2);

    // Sol 2 (Soft Rim) enters progressively across variations
    if (bar >= 8 && bar < 16) {
      pb.hit1('softRim', b + 1, 0.56, 0.16);
      pb.hit1('softRim', b + 3, 0.62, 0.16);
    } else if (bar >= 16) {
      pb.hit1('softRim', b + 3, 0.56, 0.16);
    }

    if (bar % 4 === 0) {
      pb.hit1('triangleBell', b, 0.82, 0.75);
    }

    // Section-aware Chamber Accompaniment (Ch 2)
    if (bar < 4) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 38, b, 0.56, 0.75);
    } else if (bar < 8) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 38, b, 0.62, 0.7);
      pb.hit2('pizzTick', 56, b + 1, 0.44, 0.2);
      pb.hit2('pizzTick', 56, b + 3, 0.44, 0.2);
      if (bar === 4) pb.hit2('chimeBell', 74, b, 0.66, 0.9);
    } else if (bar < 16) {
      pb.hit2('softTimpani', 38, b, 0.66, 0.65);
      pb.hit2('softTimpani', 45, b + 2, 0.56, 0.55);
      pb.hit2('pizzTick', 56, b + 1, 0.5, 0.2);
      pb.hit2('pizzTick', 56, b + 3, 0.5, 0.2);
      if (bar === 8 || bar === 12) pb.hit2('chimeBell', 74, b, 0.72, 0.95);
    } else {
      if (bar % 2 === 0) pb.hit2('softTimpani', 38, b, 0.68, 0.7);
      if (bar === 16) pb.hit2('chimeBell', 74, b, 0.7, 0.95);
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

  const addRH = (bar: number, off: number, midi: number, dur: number, vel = 0.85) => {
    rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };
  const addLH = (bar: number, off: number, midi: number, dur: number, vel = 0.74) => {
    lhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };

  // Classic 4-bar Pachelbel Ground Bass (D3-A2 | B2-F#2 | G2-D2 | G2-A2)
  const addGroundBass = (startBar: number, walking = false) => {
    const pairs: [number, number][] = [
      [50, 45], [47, 42], [43, 38], [43, 45],
    ];
    pairs.forEach(([r1, r2], i) => {
      if (!walking) {
        addLH(startBar + i, 0, r1, 1.9, 0.76);
        addLH(startBar + i, 2, r2, 1.9, 0.74);
      } else {
        // Gentle root + fifth walking quarter notes in Variation 3
        addLH(startBar + i, 0, r1, 0.94, 0.76);
        addLH(startBar + i, 1, r1 + 7, 0.92, 0.66);
        addLH(startBar + i, 2, r2, 0.94, 0.76);
        addLH(startBar + i, 3, r2 + 7, 0.92, 0.66);
      }
    });
  };

  // === GIRIS (Bars 1-4): Half-Note Iconic Singing Theme ===
  addGroundBass(0, false);
  addRH(0, 0, 78, 1.9, 0.86); addRH(0, 2, 76, 1.9, 0.84);
  addRH(1, 0, 74, 1.9, 0.84); addRH(1, 2, 73, 1.9, 0.82);
  addRH(2, 0, 71, 1.9, 0.82); addRH(2, 2, 69, 1.9, 0.8);
  addRH(3, 0, 71, 1.9, 0.82); addRH(3, 2, 73, 1.9, 0.84);

  // === VARIATION 1 (Bars 5-8): Flowing Quarter Notes ===
  addGroundBass(4, false);
  [74, 78, 81, 79].forEach((n, i) => addRH(4, i, n, 0.92, 0.86));
  [78, 74, 78, 76].forEach((n, i) => addRH(5, i, n, 0.92, 0.86));
  [74, 71, 74, 69].forEach((n, i) => addRH(6, i, n, 0.92, 0.84));
  [71, 67, 69, 73].forEach((n, i) => addRH(7, i, n, 0.92, 0.84));

  // === VARIATION 2 (Bars 9-12): Famous 8th-Note Baroque Melody ===
  addGroundBass(8, false);
  [78, 76, 78, 74, 76, 73, 76, 74].forEach((n, i) => addRH(8, i * 0.5, n, 0.46, 0.84));
  [74, 71, 74, 73, 71, 69, 71, 73].forEach((n, i) => addRH(9, i * 0.5, n, 0.46, 0.84));
  [71, 67, 69, 71, 74, 73, 74, 78].forEach((n, i) => addRH(10, i * 0.5, n, 0.46, 0.85));
  [79, 78, 76, 74, 76, 74, 73, 76].forEach((n, i) => addRH(11, i * 0.5, n, 0.46, 0.86));

  // === VARIATION 3 (Bars 13-16): High Lyrical Peak with Walking LH ===
  addGroundBass(12, true);
  [81, 78, 79, 81, 76, 73, 76, 79].forEach((n, i) => addRH(12, i * 0.5, n, 0.46, 0.88));
  [78, 74, 76, 78, 73, 69, 73, 76].forEach((n, i) => addRH(13, i * 0.5, n, 0.46, 0.86));
  [74, 71, 74, 79, 78, 74, 76, 78].forEach((n, i) => addRH(14, i * 0.5, n, 0.46, 0.86));
  [79, 74, 71, 79, 76, 73, 76, 81].forEach((n, i) => addRH(15, i * 0.5, n, 0.46, 0.88));

  // === FINAL SECTION (Bars 17-20): Warm Return & Radiant D Major Resolution ===
  addLH(16, 0, 50, 1.9, 0.76); addLH(16, 2, 45, 1.9, 0.74);
  [74, 78, 76, 73].forEach((n, i) => addRH(16, i, n, 0.92, 0.86));

  addLH(17, 0, 47, 1.9, 0.74); addLH(17, 2, 42, 1.9, 0.72);
  [74, 71, 69, 66].forEach((n, i) => addRH(17, i, n, 0.92, 0.84));

  addLH(18, 0, 43, 1.9, 0.74); addLH(18, 2, 45, 1.9, 0.78);
  [67, 71, 69, 73].forEach((n, i) => addRH(18, i, n, 0.92, 0.86));

  // Bar 20: Radiant D Major Cadence
  addLH(19, 0, 38, 3.85, 0.84);
  addLH(19, 0, 45, 3.85, 0.72);
  addLH(19, 0, 50, 3.85, 0.72);
  addRH(19, 0, 74, 3.85, 0.88);
  addRH(19, 0, 78, 3.85, 0.84);
  addRH(19, 0, 81, 3.85, 0.88);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'cd13_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'grandPiano', 'cd13_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 38, 57);
const rhBounds = computeHandMidiBounds(ch4Events, 66, 81);

export const CANON_IN_D_EASY_COMPOSITION: CompositionData = {
  id: 'canon-in-d-easy-96',
  shortTabLabel: 'Ders 13 · Canon in D — Kolay (96 BPM)',
  title: 'Canon in D (Pachelbel) — 3 Varyasyonlu Klavye Dersi (96 BPM)',
  description:
    'Johann Pachelbel’in Re Majör Kanon’unun 50.00 saniyelik 4 kanallı pedagojik uyarlaması: ikilik ana temadan dörtlük ve 8’lik Barok varyasyonlara kademeli ilerleyen Sağ El melodisi, klasik D–A–Bm–F#m–G–D–G–A Sol El bası ve 4 pad’li Barok perküsyon.',
  referenceNote:
    'Kamu Malı · Zorluk: Kolay · Johann Pachelbel — Canon in D (Re Majör · 3 Varyasyon · 1-5 Parmak)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Barok · 3 Varyasyon',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Re Majör (D – E – F# – G – A – B – C#)',
  scaleShortLabel: 'Re Majör (Kolay)',
  scalePitchClasses: D_MAJOR_PCS,
  tonicPitchClass: 2,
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
      title: 'Barok Kanon 4-Pad Perküsyon',
      instruments: 'Tahta Blok (Sol 1) · Yumuşak Rim (Sol 2) · Shaker (Sağ 1) · Üçgen Zil (Sağ 2)',
      roleDescription:
        'Varyasyonlara göre kademeli açılan, ostinato bas yürüyüşüne kilitlenen 4 pad’li perküsyon.',
      wavFilename: '01_canon_in_d_4pad_perkusyon_96bpm.wav',
      midiFilename: '01_canon_in_d_4pad_perkusyon_96bpm.mid',
      midiTrackTitle: 'Kanal 1 - Canon in D 4-Pad Perkusyon (96 BPM)',
    },
    ch2: {
      title: 'Barok Oda Orkestrası Eşlik',
      instruments: 'Yumuşak Timpani · Pizzicato · Çan',
      roleDescription: 'Her 4 ölçülük kanon döngüsünde katmanlanan zarif oda müziği eşliği.',
      wavFilename: '02_canon_in_d_arka_fon_oda_96bpm.wav',
      midiTrackName: 'Ch5 - Barok Oda Orkestrasi Eslik',
    },
    ch3: {
      title: 'Sol El — Pachelbel Ostinato Bas',
      instruments: 'Konser Piyanosu Sol El (1-5 Parmak Numaralı)',
      roleDescription:
        'Efsanevi D–A–Bm–F#m–G–D–G–A bas döngüsü ve Varyasyon 3’te kök-beşli yürüyüş.',
      instrumentLabel: 'Piyano Sol El',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Canon in D Sol El Ostinato Bas',
      wavFilename: '03_canon_in_d_sol_el_bas_96bpm.wav',
      midiFilename: '03_canon_in_d_sol_el_bas_96bpm.mid',
      midiTrackTitle: 'Kanal 3 - Canon in D Sol El Bas MIDI',
    },
    ch4: {
      title: 'Sağ El — 3 Varyasyonlu Kanon Melodisi',
      instruments: 'Konser Piyanosu Sağ El (1-5 Parmak Numaralı)',
      roleDescription:
        'İkilik tema, dörtlük varyasyon ve 8’lik Barok zirve melodisi — 1-5 parmak numaralı.',
      instrumentLabel: 'Piyano Sağ El',
      instrument: 'grandPiano',
      midiProgram: 0,
      midiTrackName: 'Ch7 - Canon in D Sag El Melodi',
      wavFilename: '04_canon_in_d_sag_el_melodi_96bpm.wav',
      midiFilename: '04_canon_in_d_sag_el_melodi_96bpm.mid',
      midiTrackTitle: 'Kanal 4 - Canon in D Sag El Melodi MIDI',
    },
    mixWavFilename: '00_canon_in_d_tam_miks_96bpm.wav',
    fullMidiFilename: '00_canon_in_d_tum_parca_96bpm.mid',
    fullMidiTitle: 'Canon in D 3 Varyasyon - 96 BPM 4/4 Birlesik 4 Kanal',
    zipFilename: 'canon_in_d_96bpm_ders13_4kanal_paket.zip',
  },
};
