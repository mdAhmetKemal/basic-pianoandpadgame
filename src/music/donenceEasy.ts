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
 * Ders 9 — Dönence — Kolay Klavye Ritim Dersi (96 BPM, 4/4, 4 Kanallı)
 * 20 ölçü x 4 vuruş = 80 vuruş @ 96 BPM = 50.00 saniye TAM!
 * - Sadece Klavye Düzeni (Ud/Gitar arpeji yok):
 *     Kanal 3 (Sol El): Kolay piyano bas / kök-beşli eşlik (Em -> Am -> G -> Em)
 *     Kanal 4 (Sağ El): Rahat tek oktav (E4–E5) Anadolu Klavye Org melodisi
 * - Kanal 1: 4 pad'li Anadolu Rock davul (Rock Kick, Side Stick, Rock Snare, Ride Zil)
 * - Kanal 2: Bölümlere göre değişen Bongo, Surdo ve Vintage Crash eşliği
 */
const BPM = 96;
const BEATS_PER_BAR = 4;
const TOTAL_BARS = 20;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 80
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 50.00 sn

const E_MINOR_PCS = [4, 6, 7, 9, 11, 0, 2];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'rockKick',
    label: 'Rock Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. ve 3. vuruş Anadolu rock bas davul temeli (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'sideStick',
    label: 'Side Stick',
    shortLabel: 'STICK',
    midiChannel: 2,
    midiNote: 37,
    role: 'Sakin giriş ve kıtalarda 2–4 kasnak vuruşu (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'rockSnare',
    label: 'Anadolu Rock Snare',
    shortLabel: 'SNARE',
    midiChannel: 3,
    midiNote: 38,
    role: 'Nakarat ve yükseliş bölümlerinde sıcak rock trampeti (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'rideCymbal',
    label: 'Ride / Hi-Hat',
    shortLabel: 'RIDE',
    midiChannel: 4,
    midiNote: 51,
    role: 'Sakin, kolay takip edilen Anadolu rock zil nabzı (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Mi Minör Klavye Açılışı',
    subtitle: 'Sade Mi Minör klavye motifi, Side Stick kasnak ve yumuşak Ride',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — 1. Kıta (Em → Am → G)',
    subtitle: 'Rahat tek oktav Anadolu org melodisi ve kolay sol el kök-beşli eşlik',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Bölüm B — Anadolu Rock Nakarat',
    subtitle: 'Rock Snare trampetin girişi, Bongo-Surdo eşliği ve güçlü melodi',
    startBar: 9,
    endBar: 12,
  },
  {
    id: 'C',
    label: 'Bölüm C — 2. Kıta & Melodik Dönüş',
    subtitle: 'Mi Minör – La Minör – Sol Majör klavye akışı ve geçiş vurguları',
    startBar: 13,
    endBar: 18,
  },
  {
    id: 'FINAL',
    label: 'Final — Mi Minör Sakin Kapanış',
    subtitle: 'Yumuşak Side Stick dönüşü ve sıcak Mi Minör (Em) karar akoru',
    startBar: 19,
    endBar: 20,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isA = bar >= 4 && bar < 8;
    const isB = bar >= 8 && bar < 12;
    const isC = bar >= 12 && bar < 18;
    const isEnding = bar === 18;
    const isFinalBar = bar === 19;

    if (isFinalBar) {
      pb.hit1('rockKick', b + 0, 0.9, 0.35);
      pb.hit1('rideCymbal', b + 0, 0.88, 1.0);
      pb.hit1('sideStick', b + 1, 0.72, 0.22);
      pb.hit1('rockKick', b + 2, 0.86, 0.55);
      pb.hit1('rideCymbal', b + 2, 0.9, 1.8);
      pb.hit2('rockCrash', 49, b + 0, 0.76, 1.8);
      pb.hit2('surdoPerc', 86, b + 0, 0.74, 0.9);
      continue;
    }

    // === KANAL 1: 4-PAD ANATOLIAN ROCK DRUMS (Dynamic per section!) ===
    if (isIntro) {
      pb.hit1('rockKick', b + 0, 0.86, 0.25);
      pb.hit1('rockKick', b + 2, 0.8, 0.25);
      pb.hit1('sideStick', b + 1, 0.76, 0.22);
      pb.hit1('sideStick', b + 3, bar === 3 ? 0.88 : 0.76, 0.22);
      if (bar === 3) pb.hit1('rockSnare', b + 3.5, 0.82, 0.2);
      for (let q = 0; q < 4; q++) pb.hit1('rideCymbal', b + q, q % 2 === 0 ? 0.78 : 0.66, 0.24);
    } else if (isA) {
      pb.hit1('rockKick', b + 0, 0.88, 0.25);
      pb.hit1('rockKick', b + 2, 0.84, 0.25);
      if (bar === 5 || bar === 7) pb.hit1('rockKick', b + 2.5, 0.76, 0.22);

      pb.hit1('sideStick', b + 1, 0.78, 0.22);
      pb.hit1('sideStick', b + 3, 0.8, 0.22);
      if (bar === 7) {
        // Turnaround into Chorus Snare!
        pb.hit1('rockSnare', b + 3, 0.86, 0.22);
        pb.hit1('rockSnare', b + 3.5, 0.92, 0.2);
      }

      for (let q = 0; q < 4; q++) pb.hit1('rideCymbal', b + q, q % 2 === 0 ? 0.8 : 0.68, 0.24);
    } else if (isB) {
      // Chorus opens up with warm Rock Snare on 2 & 4 + 8th-note ride shimmer
      pb.hit1('rockKick', b + 0, 0.92, 0.26);
      pb.hit1('rockKick', b + 2, 0.88, 0.26);
      pb.hit1('rockKick', b + 2.5, 0.8, 0.22);

      pb.hit1('rockSnare', b + 1, 0.9, 0.24);
      pb.hit1('rockSnare', b + 3, 0.94, 0.24);
      if (bar === 11) pb.hit1('rockSnare', b + 3.5, 0.88, 0.2);

      for (let s = 0; s < 8; s++) {
        pb.hit1('rideCymbal', b + s * 0.5, s % 2 === 0 ? 0.84 : 0.62, 0.2);
      }
    } else if (isC) {
      pb.hit1('rockKick', b + 0, 0.9, 0.25);
      pb.hit1('rockKick', b + 2, 0.86, 0.25);
      if (bar % 2 === 1) pb.hit1('rockKick', b + 2.5, 0.78, 0.22);

      if (bar < 15) {
        // Calm side-stick verse return
        pb.hit1('sideStick', b + 1, 0.78, 0.22);
        pb.hit1('sideStick', b + 3, 0.8, 0.22);
      } else {
        // Final chorus lift with Rock Snare
        pb.hit1('rockSnare', b + 1, 0.9, 0.24);
        pb.hit1('rockSnare', b + 3, 0.94, 0.24);
      }
      for (let q = 0; q < 4; q++) {
        pb.hit1('rideCymbal', b + q, q % 2 === 0 ? 0.82 : 0.7, 0.24);
        if (bar >= 15) pb.hit1('rideCymbal', b + q + 0.5, 0.6, 0.18);
      }
    } else if (isEnding) {
      pb.hit1('rockKick', b + 0, 0.86, 0.25);
      pb.hit1('rockKick', b + 2, 0.82, 0.25);
      pb.hit1('sideStick', b + 1, 0.76, 0.22);
      pb.hit1('sideStick', b + 3, 0.78, 0.22);
      for (let q = 0; q < 4; q++) pb.hit1('rideCymbal', b + q, 0.74, 0.24);
    }

    // === KANAL 2: SECTION-AWARE BONGO, SURDO & VINTAGE CRASH ===
    if (bar === 0 || bar === 4 || bar === 8 || bar === 12 || bar === 15) {
      pb.hit2('rockCrash', 49, b, bar === 8 || bar === 15 ? 0.74 : 0.64, 1.2);
    }

    if (isIntro) {
      if (bar === 0 || bar === 2) pb.hit2('surdoPerc', 86, b, 0.58, 0.45);
      pb.hit2('bongoPerc', 60, b + 3.5, 0.56, 0.22);
    } else if (isA) {
      pb.hit2('surdoPerc', 86, b, 0.62, 0.45);
      pb.hit2('bongoPerc', 60, b + 1.5, 0.56, 0.22);
      pb.hit2('bongoPerc', 60, b + 3.5, 0.68, 0.22);
    } else if (isB) {
      pb.hit2('surdoPerc', 86, b, 0.68, 0.45);
      pb.hit2('surdoPerc', 86, b + 2.5, 0.58, 0.35);
      pb.hit2('bongoPerc', 60, b + 1.5, 0.62, 0.2);
      pb.hit2('bongoPerc', 60, b + 2.0, 0.54, 0.2);
      pb.hit2('bongoPerc', 60, b + 3.5, 0.72, 0.2);
    } else if (isC) {
      if (bar % 2 === 0) pb.hit2('surdoPerc', 86, b, 0.64, 0.45);
      pb.hit2('bongoPerc', 60, b + 1.5, 0.58, 0.2);
      pb.hit2('bongoPerc', 60, b + 3.5, 0.68, 0.2);
    } else if (isEnding) {
      pb.hit2('surdoPerc', 86, b, 0.6, 0.45);
      pb.hit2('bongoPerc', 60, b + 3.5, 0.58, 0.2);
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

  const addRH = (bar: number, off: number, midi: number, dur: number, vel = 0.86) => {
    rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };
  const addLH = (bar: number, off: number, midi: number, dur: number, vel = 0.78) => {
    lhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };

  // Easy keyboard Left Hand: root + 5th (E2/B2, A2/E3, G2/D3, D2/A2) — zero clutter!
  const addLhPair = (bar: number, beat: number, root: number, fifth: number) => {
    addLH(bar, beat, root, 1.85, 0.8);
    addLH(bar, beat + 1.0, fifth, 0.88, 0.66);
  };

  const lhChords: ([number, number] | 'FINAL')[][] = [
    // Giris (1-4): Em
    [[40, 47], [40, 47]],
    [[40, 47], [40, 47]],
    [[40, 47], [40, 47]],
    [[40, 47], [40, 47]],
    // A (5-8): Em | Em->Am | Am->G | Em
    [[40, 47], [40, 47]],
    [[40, 47], [45, 52]],
    [[45, 52], [43, 50]],
    [[40, 47], [40, 47]],
    // B (9-12): Em | Am | Am->G | Em
    [[40, 47], [40, 47]],
    [[45, 52], [45, 52]],
    [[45, 52], [43, 50]],
    [[40, 47], [40, 47]],
    // C (13-18): Em | Em->Am | Am->G | Em | Am->G | D->Em
    [[40, 47], [40, 47]],
    [[40, 47], [45, 52]],
    [[45, 52], [43, 50]],
    [[40, 47], [40, 47]],
    [[45, 52], [43, 50]],
    [[38, 45], [40, 47]],
    // Bar 19: Am -> G turnaround
    [[45, 52], [43, 50]],
  ];

  lhChords.forEach(([h1, h2], bar) => {
    if (h1 !== 'FINAL') addLhPair(bar, 0.0, h1[0], h1[1]);
    if (h2 !== 'FINAL') addLhPair(bar, 2.0, h2[0], h2[1]);
  });

  // Bar 20: Final Em sustained keyboard chord
  addLH(19, 0.0, 40, 3.8, 0.84);
  addLH(19, 0.0, 47, 3.8, 0.72);
  addLH(19, 0.0, 52, 3.8, 0.7);

  // === RIGHT HAND (KANAL 4 — ANADOLU KLAVYE ORG, E4–D5 Rahat Tek Oktav) ===
  // Bar 1: Gentle Em keyboard intro motif (E4 - G4 - B4 - G4)
  addRH(0, 0.0, 64, 0.9, 0.78);
  addRH(0, 1.0, 67, 0.9, 0.78);
  addRH(0, 2.0, 71, 0.9, 0.82);
  addRH(0, 3.0, 67, 0.9, 0.76);

  // Bar 2: G4 - A4 - B4 - A4 - B4
  addRH(1, 0.5, 67, 0.95, 0.84);
  addRH(1, 1.5, 69, 0.48, 0.82);
  addRH(1, 2.0, 71, 0.48, 0.86);
  addRH(1, 2.5, 69, 0.48, 0.82);
  addRH(1, 3.0, 71, 0.95, 0.88);

  // Bar 3: Singing held B4
  addRH(2, 0.0, 71, 2.9, 0.86);
  addRH(2, 3.0, 71, 0.9, 0.84);

  // Bar 4: Iconic rising phrase (A4 - B4 - D5 - C5)
  addRH(3, 0.0, 69, 0.95, 0.86);
  addRH(3, 1.0, 71, 1.9, 0.9);
  addRH(3, 3.0, 74, 0.48, 0.9);
  addRH(3, 3.5, 72, 0.48, 0.86);

  // Bar 5: B4 - C5 - B4 - G4
  addRH(4, 0.0, 71, 1.45, 0.88);
  addRH(4, 1.5, 72, 0.48, 0.86);
  addRH(4, 2.0, 71, 1.45, 0.88);
  addRH(4, 3.5, 67, 0.48, 0.82);

  // Bar 6: Expressive held A4 over Em -> Am
  addRH(5, 0.0, 69, 3.6, 0.88);

  // Bar 7: A4 - G4 - F#4 - E4
  addRH(6, 0.5, 69, 0.95, 0.86);
  addRH(6, 1.5, 67, 0.95, 0.84);
  addRH(6, 2.5, 66, 0.48, 0.82);
  addRH(6, 3.0, 64, 0.95, 0.86);

  // Bar 8: E4 - F#4 - G4 - F#4 - G4 - F#4
  addRH(7, 0.0, 64, 0.95, 0.86);
  addRH(7, 1.0, 66, 0.48, 0.82);
  addRH(7, 1.5, 67, 0.95, 0.86);
  addRH(7, 2.5, 66, 0.48, 0.82);
  addRH(7, 3.0, 67, 0.48, 0.84);
  addRH(7, 3.5, 66, 0.48, 0.82);

  // === SECTION B (Bars 9-12: Chorus) ===
  // Bar 9: E4 - F#4 - G4
  addRH(8, 0.0, 64, 1.9, 0.88);
  addRH(8, 2.0, 66, 0.95, 0.84);
  addRH(8, 3.0, 67, 0.95, 0.86);

  // Bar 10: A4 - G4 - A4 - G4 - A4
  addRH(9, 0.0, 69, 0.95, 0.88);
  addRH(9, 1.0, 67, 0.48, 0.82);
  addRH(9, 1.5, 69, 0.95, 0.86);
  addRH(9, 2.5, 67, 0.48, 0.82);
  addRH(9, 3.0, 69, 0.95, 0.88);

  // Bar 11: A4 - G4 - F#4 - G4 - F#4
  addRH(10, 0.5, 69, 0.95, 0.86);
  addRH(10, 1.5, 67, 0.95, 0.84);
  addRH(10, 2.5, 66, 0.48, 0.82);
  addRH(10, 3.0, 67, 0.48, 0.84);
  addRH(10, 3.5, 66, 0.48, 0.82);

  // Bar 12: E4 (2) - G4 (1) - B4 (1) leading into Verse 2
  addRH(11, 0.0, 64, 1.9, 0.88);
  addRH(11, 2.0, 67, 0.95, 0.84);
  addRH(11, 3.0, 71, 0.95, 0.86);

  // === SECTION C (Bars 13-18: Verse 2 & Chorus Lift) ===
  // Bar 13: B4 - C5 - D5 - C5
  addRH(12, 0.0, 71, 1.45, 0.88);
  addRH(12, 1.5, 72, 0.48, 0.86);
  addRH(12, 2.0, 74, 1.45, 0.9);
  addRH(12, 3.5, 72, 0.48, 0.84);

  // Bar 14: B4 - A4 (held over Am)
  addRH(13, 0.0, 71, 1.9, 0.88);
  addRH(13, 2.0, 69, 1.9, 0.88);

  // Bar 15: A4 - G4 - F#4 - E4
  addRH(14, 0.5, 69, 0.95, 0.86);
  addRH(14, 1.5, 67, 0.95, 0.84);
  addRH(14, 2.5, 66, 0.48, 0.82);
  addRH(14, 3.0, 64, 0.95, 0.86);

  // Bar 16: Singing Em phrase (E4 - G4 - B4 - A4)
  addRH(15, 0.0, 64, 0.95, 0.86);
  addRH(15, 1.0, 67, 0.95, 0.86);
  addRH(15, 2.0, 71, 0.95, 0.9);
  addRH(15, 3.0, 69, 0.95, 0.86);

  // Bar 17: A4 - B4 - C5 - B4 - G4
  addRH(16, 0.0, 69, 0.95, 0.88);
  addRH(16, 1.0, 71, 0.48, 0.86);
  addRH(16, 1.5, 72, 0.95, 0.9);
  addRH(16, 2.5, 71, 0.48, 0.86);
  addRH(16, 3.0, 67, 0.95, 0.84);

  // Bar 18: F#4 - G4 - A4 - G4
  addRH(17, 0.0, 66, 0.95, 0.86);
  addRH(17, 1.0, 67, 0.95, 0.86);
  addRH(17, 2.0, 69, 0.95, 0.88);
  addRH(17, 3.0, 67, 0.95, 0.84);

  // === FINAL SECTION (Bars 19-20) ===
  // Bar 19: A4 - G4 - F#4 - G4 - F#4
  addRH(18, 0.5, 69, 0.95, 0.86);
  addRH(18, 1.5, 67, 0.95, 0.84);
  addRH(18, 2.5, 66, 0.48, 0.82);
  addRH(18, 3.0, 67, 0.48, 0.84);
  addRH(18, 3.5, 66, 0.48, 0.82);

  // Bar 20: Final Mi Minör keyboard resolution
  addRH(19, 0.0, 64, 0.95, 0.86);
  addRH(19, 1.0, 66, 0.48, 0.82);
  addRH(19, 1.5, 67, 0.48, 0.84);
  addRH(19, 2.0, 64, 1.9, 0.9);
  addRH(19, 2.0, 71, 1.9, 0.78);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'dn9_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'anatolianOrgan', 'dn9_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 38, 56);
const rhBounds = computeHandMidiBounds(ch4Events, 64, 76);

export const DONENCE_EASY_COMPOSITION: CompositionData = {
  id: 'donence-easy-96',
  shortTabLabel: 'Ders 9 · Dönence — Kolay Klavye (96 BPM)',
  title: 'Dönence — Kolay Klavye Ritim Dersi (96 BPM)',
  description:
    'dönence.mid temel alınarak tamamen klavye eğitimine uygun, kolay düzende genişletilmiş 50.00 saniyelik 4 kanallı ders. Ud/gitar arpeji olmadan Kanal 3 kolay Sol El piyano eşliği, Kanal 4 tek oktav Sağ El Anadolu klavye org melodisi ve Kanal 1 4-pad Anadolu Rock davulundan oluşur.',
  referenceNote:
    'Zorluk: Kolay · Sadece Klavye Düzeni (E4–D5 Sağ El Org + Kolay Sol El Piyano · 96 BPM · Mi Minör)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Anadolu Rock · Kolay Klavye',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Mi Minör (E – F# – G – A – B – C – D)',
  scaleShortLabel: 'Mi Minör (Kolay)',
  scalePitchClasses: E_MINOR_PCS,
  tonicPitchClass: 4,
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
      title: 'Anadolu Rock 4-Pad Davul',
      instruments: 'Rock Kick (Sol 1) · Side Stick (Sol 2) · Rock Snare (Sağ 1) · Ride Zil (Sağ 2)',
      roleDescription:
        'Sakin girişte Side Stick, nakaratta sıcak Rock Snare ile bölümlere göre açılan 4 pad’li kolay Anadolu Rock davulu.',
      wavFilename: '01_donence9_4pad_perkusyon_96bpm.wav',
      midiFilename: '01_donence9_4pad_perkusyon_96bpm.mid',
      midiTrackTitle: 'Kanal 1 - Donence Kolay Klavye 4-Pad Perkusyon (96 BPM)',
    },
    ch2: {
      title: 'Bongo, Surdo & Vintage Crash',
      instruments: 'Bongo · Surdo · Vintage Crash',
      roleDescription:
        'Giriş, kıta ve nakarat geçişlerinde Latin/Anadolu perküsyon dokusu ekleyen dinamik arka fon kanalı.',
      wavFilename: '02_donence9_arka_fon_bongo_surdo_96bpm.wav',
      midiTrackName: 'Ch5 - Bongo, Surdo & Vintage Crash',
    },
    ch3: {
      title: 'Sol El — Kolay Klavye Piyano Bas',
      instruments: 'Klavye Piyano Sol El (Em – Am – G · 1-5 Parmak)',
      roleDescription:
        'Ud/gitar karmaşası olmadan sade kök-beşli yürüyüşlü kolay sol el klavye eşliği.',
      instrumentLabel: 'Klavye Sol El (Piyano)',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Donence Klavye Sol El (Piyano)',
      wavFilename: '03_donence9_sol_el_klavye_96bpm.wav',
      midiFilename: '03_donence9_sol_el_klavye_96bpm.mid',
      midiTrackTitle: 'Kanal 3 - Donence Sol El Klavye MIDI',
    },
    ch4: {
      title: 'Sağ El — Anadolu Klavye Org',
      instruments: 'Anadolu Klavye Org (E4–D5 Tek Oktav · 1-5 Parmak)',
      roleDescription:
        'Başlangıç dostu tek oktavlık kolay klavye sağ el melodisi — 1-5 parmak numaralı.',
      instrumentLabel: 'Klavye Sağ El (Org)',
      instrument: 'anatolianOrgan',
      midiProgram: 16,
      midiTrackName: 'Ch7 - Donence Klavye Sag El (Anadolu Org)',
      wavFilename: '04_donence9_sag_el_org_96bpm.wav',
      midiFilename: '04_donence9_sag_el_org_96bpm.mid',
      midiTrackTitle: 'Kanal 4 - Donence Sag El Org Melodi MIDI',
    },
    mixWavFilename: '00_donence9_kolay_klavye_tam_miks_96bpm.wav',
    fullMidiFilename: '00_donence9_kolay_klavye_tum_parca_96bpm.mid',
    fullMidiTitle: 'Donence Kolay Klavye - 96 BPM 4/4 Birlesik 4 Kanal',
    zipFilename: 'donence_kolay_klavye_96bpm_ders9_4kanal_paket.zip',
  },
};
