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
 * Ders 10 — Beethoven: Ode to Joy (9. Senfoni) — 4 Kanallı Çok Kolay Klavye Dersi (128 BPM, 4/4)
 * 24 ölçü x 4 vuruş = 96 vuruş @ 128 BPM = 45.00 saniye TAM!
 * 5 parmak Do Majör pozisyonu: Sağ El C5(1)-D5(2)-E5(3)-F5(4)-G5(5)
 */
const BPM = 128;
const BEATS_PER_BAR = 4;
const TOTAL_BARS = 24;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 96
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 45.00 sn

const C_MAJOR_PCS = [0, 2, 4, 5, 7, 9, 11];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'woodblock',
    label: 'Tahta Blok',
    shortLabel: 'BLOK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. ve 3. vuruş temel yürüyüş nabzı (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'softRim',
    label: 'Yumuşak Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Köprü ve final tekrarında 2–4 hafif kasnak vurgusu (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'softShaker',
    label: 'Yumuşak Shaker',
    shortLabel: 'SHAKER',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 4. vuruş akıcı denge ritmi (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'triangleBell',
    label: 'Üçgen Zil',
    shortLabel: 'ÜÇGEN',
    midiChannel: 4,
    midiNote: 42,
    role: '4 ölçülük cümle başı ve finalde parlak vurgu (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'A1',
    label: 'Bölüm A — 1. Cümle (E–E–F–G)',
    subtitle: '5 parmak Do Majör pozisyonu (3–3–4–5–5–4–3–2–1) ve yarım karar',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A2',
    label: 'Bölüm A’ — 2. Cümle (Tam Karar)',
    subtitle: 'Do kararlı ilk tema tamamlanışı ve sıcak timpani eşliği',
    startBar: 5,
    endBar: 8,
  },
  {
    id: 'B',
    label: 'Bölüm B — Re–Mi–Do Köprüsü',
    subtitle: 'Yumuşak Rim ve Pizzicato eşlikli klasik köprü cümlesi',
    startBar: 9,
    endBar: 12,
  },
  {
    id: 'A3',
    label: 'Bölüm A’’ — Zengin Tema Dönüşü',
    subtitle: 'Dörtlük sol el yürüyüşüyle canlanan ana tema',
    startBar: 13,
    endBar: 16,
  },
  {
    id: 'KODA',
    label: 'Senfonik Tekrar & Final',
    subtitle: 'Köprü yankısı ve görkemli Do Majör (C–E–G) final kapanışı',
    startBar: 17,
    endBar: 24,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isFinalBar = bar === 23;

    if (isFinalBar) {
      pb.hit1('woodblock', b + 0, 0.88, 0.3);
      pb.hit1('woodblock', b + 2, 0.92, 0.4);
      pb.hit1('triangleBell', b + 2, 0.94, 1.8);
      pb.hit2('softTimpani', 48, b + 0, 0.72, 0.7);
      pb.hit2('softTimpani', 48, b + 2, 0.88, 1.6);
      pb.hit2('chimeBell', 72, b + 2, 0.88, 1.8);
      continue;
    }

    // === KANAL 1: 4-PAD CLASSICAL MARCH ===
    pb.hit1('woodblock', b + 0, 0.86, 0.25);
    pb.hit1('woodblock', b + 2, 0.78, 0.25);
    pb.hit1('softShaker', b + 1, 0.62, 0.2);
    pb.hit1('softShaker', b + 3, 0.62, 0.2);

    // Sol 2 (Soft Rim) adds crisp march lift in Bridge (9-12) and Symphonic Finale (17-23)
    if (bar >= 8 && bar < 12) {
      pb.hit1('softRim', b + 3, 0.66, 0.18);
    } else if (bar >= 16) {
      pb.hit1('softRim', b + 1, 0.64, 0.18);
      pb.hit1('softRim', b + 3, 0.7, 0.18);
    }

    if (bar % 4 === 0) {
      pb.hit1('triangleBell', b + 0, 0.84, 0.65);
    }

    // === KANAL 2: SECTION-AWARE SYMPHONIC ACCOMPANIMENT ===
    if (bar < 8) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 48, b, 0.62, 0.7);
      if (bar === 0 || bar === 4) pb.hit2('chimeBell', 72, b, 0.64, 0.9);
    } else if (bar < 12) {
      pb.hit2('softTimpani', 43, b, 0.66, 0.65);
      pb.hit2('pizzTick', 56, b + 1, 0.5, 0.2);
      pb.hit2('pizzTick', 56, b + 3, 0.5, 0.2);
      if (bar === 8) pb.hit2('chimeBell', 72, b, 0.68, 0.9);
    } else if (bar < 16) {
      pb.hit2('softTimpani', 48, b, 0.7, 0.65);
      pb.hit2('softTimpani', 48, b + 2, 0.6, 0.5);
      pb.hit2('pizzTick', 56, b + 1, 0.52, 0.2);
      pb.hit2('pizzTick', 56, b + 3, 0.52, 0.2);
      if (bar === 12) pb.hit2('chimeBell', 72, b, 0.74, 0.9);
    } else {
      // Symphonic finale bars 17-23
      pb.hit2('softTimpani', 48, b, 0.76, 0.65);
      pb.hit2('softTimpani', 43, b + 2, 0.66, 0.55);
      pb.hit2('pizzTick', 56, b + 1, 0.54, 0.2);
      pb.hit2('pizzTick', 56, b + 3, 0.54, 0.2);
      if (bar === 16 || bar === 20) pb.hit2('chimeBell', 72, b, 0.78, 1.0);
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
    rhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel, finger });
  };
  const addLH = (bar: number, off: number, midi: number, dur: number, vel: number, finger?: FingerNumber) => {
    lhRaw.push({ timeBeat: bar * 4 + off, durationBeat: dur, midiNote: midi, velocity: vel, finger });
  };

  // Explicit 5-finger Ode to Joy RH mapping: C5(1) D5(2) E5(3) F5(4) G5(5)
  const f5 = (midi: number): FingerNumber => {
    if (midi <= 72) return 1;
    if (midi === 74) return 2;
    if (midi === 76) return 3;
    if (midi === 77) return 4;
    return 5;
  };

  const addPhraseA = (startBar: number, mode: 'half' | 'full' | 'final', richLH = false) => {
    // Bar +0: E5-E5-F5-G5
    [76, 76, 77, 79].forEach((n, i) => addRH(startBar, i, n, 0.92, 0.85, f5(n)));
    if (richLH) {
      addLH(startBar, 0, 48, 0.92, 0.76, 5);
      addLH(startBar, 1, 52, 0.92, 0.68, 3);
      addLH(startBar, 2, 55, 0.92, 0.72, 1);
      addLH(startBar, 3, 52, 0.92, 0.68, 3);
    } else {
      addLH(startBar, 0, 48, 1.9, 0.74, 5);
      addLH(startBar, 2, 55, 1.9, 0.68, 1);
    }

    // Bar +1: G5-F5-E5-D5
    [79, 77, 76, 74].forEach((n, i) => addRH(startBar + 1, i, n, 0.92, 0.85, f5(n)));
    if (richLH) {
      addLH(startBar + 1, 0, 55, 0.92, 0.74, 1);
      addLH(startBar + 1, 1, 50, 0.92, 0.68, 3);
      addLH(startBar + 1, 2, 43, 0.92, 0.74, 5);
      addLH(startBar + 1, 3, 50, 0.92, 0.68, 2);
    } else {
      addLH(startBar + 1, 0, 55, 1.9, 0.72, 1);
      addLH(startBar + 1, 2, 43, 1.9, 0.7, 5);
    }

    // Bar +2: C5-C5-D5-E5
    [72, 72, 74, 76].forEach((n, i) => addRH(startBar + 2, i, n, 0.92, 0.85, f5(n)));
    addLH(startBar + 2, 0, 48, 1.9, 0.74, 5);
    addLH(startBar + 2, 2, 55, 1.9, 0.68, 1);

    if (mode === 'half') {
      addRH(startBar + 3, 0, 76, 1.42, 0.86, 3);
      addRH(startBar + 3, 1.5, 74, 0.46, 0.8, 2);
      addRH(startBar + 3, 2, 74, 1.85, 0.84, 2);
      addLH(startBar + 3, 0, 43, 1.9, 0.74, 5);
      addLH(startBar + 3, 2, 55, 1.85, 0.7, 1);
    } else if (mode === 'full') {
      addRH(startBar + 3, 0, 74, 1.42, 0.86, 2);
      addRH(startBar + 3, 1.5, 72, 0.46, 0.82, 1);
      addRH(startBar + 3, 2, 72, 1.85, 0.88, 1);
      addLH(startBar + 3, 0, 43, 1.9, 0.74, 5);
      addLH(startBar + 3, 2, 48, 1.85, 0.78, 3);
    } else {
      // Final Bar 24
      addRH(startBar + 3, 0, 74, 0.92, 0.86, 2);
      addRH(startBar + 3, 1, 72, 0.92, 0.86, 1);
      addRH(startBar + 3, 2, 72, 1.9, 0.9, 1);
      addRH(startBar + 3, 2, 76, 1.9, 0.84, 3);
      addRH(startBar + 3, 2, 79, 1.9, 0.88, 5);
      addLH(startBar + 3, 0, 43, 1.9, 0.76, 5);
      addLH(startBar + 3, 2, 48, 1.9, 0.84, 5);
      addLH(startBar + 3, 2, 55, 1.9, 0.74, 1);
    }
  };

  const addPhraseB = (startBar: number) => {
    // Bar +0: D5 - D5 - E5 - C5
    [74, 74, 76, 72].forEach((n, i) => addRH(startBar, i, n, 0.92, 0.84, f5(n)));
    addLH(startBar, 0, 43, 1.9, 0.74, 5);
    addLH(startBar, 2, 48, 1.9, 0.7, 2);

    // Bar +1: D5 - E5/F5 - E5 - C5
    addRH(startBar + 1, 0, 74, 0.92, 0.84, 2);
    addRH(startBar + 1, 1, 76, 0.46, 0.82, 3);
    addRH(startBar + 1, 1.5, 77, 0.46, 0.84, 4);
    addRH(startBar + 1, 2, 76, 0.92, 0.86, 3);
    addRH(startBar + 1, 3, 72, 0.92, 0.84, 1);
    addLH(startBar + 1, 0, 43, 1.9, 0.74, 5);
    addLH(startBar + 1, 2, 48, 1.9, 0.72, 2);

    // Bar +2: D5 - E5/F5 - E5 - D5
    addRH(startBar + 2, 0, 74, 0.92, 0.84, 2);
    addRH(startBar + 2, 1, 76, 0.46, 0.82, 3);
    addRH(startBar + 2, 1.5, 77, 0.46, 0.84, 4);
    addRH(startBar + 2, 2, 76, 0.92, 0.86, 3);
    addRH(startBar + 2, 3, 74, 0.92, 0.84, 2);
    addLH(startBar + 2, 0, 43, 1.9, 0.74, 5);
    addLH(startBar + 2, 2, 45, 1.9, 0.72, 4);

    // Bar +3: C5 - D5 - G4 (half)
    addRH(startBar + 3, 0, 72, 0.92, 0.84, 2);
    addRH(startBar + 3, 1, 74, 0.92, 0.84, 3);
    addRH(startBar + 3, 2, 67, 1.85, 0.82, 1);
    addLH(startBar + 3, 0, 48, 0.95, 0.72, 2);
    addLH(startBar + 3, 1, 50, 0.95, 0.72, 1);
    addLH(startBar + 3, 2, 43, 1.85, 0.76, 5);
  };

  addPhraseA(0, 'half', false);  // Bars 1-4
  addPhraseA(4, 'full', false);  // Bars 5-8
  addPhraseB(8);                 // Bars 9-12
  addPhraseA(12, 'full', true);  // Bars 13-16 (richer LH)
  addPhraseB(16);                // Bars 17-20 (authentic B repeat!)
  addPhraseA(20, 'final', true); // Bars 21-24 (grand symphonic finish!)

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'oj10_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'grandPiano', 'oj10_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 43, 57);
const rhBounds = computeHandMidiBounds(ch4Events, 67, 79);

export const ODE_TO_JOY_EASY_COMPOSITION: CompositionData = {
  id: 'ode-to-joy-easy-128',
  shortTabLabel: 'Ders 10 · Ode to Joy — Kolay (128 BPM)',
  title: 'Ode to Joy (9. Senfoni) — Kolay Klavye Dersi (128 BPM)',
  description:
    'Ludwig van Beethoven’ın 9. Senfoni finalinden (Neşeye Övgü) başlangıç seviyesi 5 parmak Do Majör pozisyonuna uyarlanmış 45.00 saniyelik 4 kanallı kamu malı piyano dersi. Sağ El 1–5 parmak pozisyonu, Sol El bas yürüyüşü ve 4 pad’li klasik yürüyüş ritmiyle ilk eser çalışması için idealdir.',
  referenceNote:
    'Kamu Malı · Zorluk: Çok Kolay · Ludwig van Beethoven — 9. Senfoni (Do Majör · 5 Parmak Pozisyonu)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Klasik · Çok Kolay',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Do Majör (C – D – E – F – G – A – B)',
  scaleShortLabel: 'Do Majör (Çok Kolay)',
  scalePitchClasses: C_MAJOR_PCS,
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
      title: 'Klasik Yürüyüş 4-Pad Perküsyon',
      instruments: 'Tahta Blok (Sol 1) · Yumuşak Rim (Sol 2) · Shaker (Sağ 1) · Üçgen Zil (Sağ 2)',
      roleDescription:
        'Başlangıç seviyesi 4/4 nabız kılavuzu: 1–3 Tahta Blok, 2–4 Shaker, köprü ve finalde Rim ve cümle başında Üçgen Zil.',
      wavFilename: '01_ode_to_joy_4pad_perkusyon_128bpm.wav',
      midiFilename: '01_ode_to_joy_4pad_perkusyon_128bpm.mid',
      midiTrackTitle: 'Kanal 1 - Ode to Joy 4-Pad Perkusyon (128 BPM)',
    },
    ch2: {
      title: 'Senfonik Orkestra Eşlik',
      instruments: 'Yumuşak Timpani · Pizzicato · Çan',
      roleDescription: 'Cümle ve senfonik tekrar bölümlerine göre dinamik açılan orkestra perküsyonu.',
      wavFilename: '02_ode_to_joy_arka_fon_orkestra_128bpm.wav',
      midiTrackName: 'Ch5 - Senfonik Orkestra Eslik',
    },
    ch3: {
      title: 'Sol El — Do Majör Bas Eşlik',
      instruments: 'Konser Piyanosu Sol El (1-5 Parmak Numaralı)',
      roleDescription:
        'İlk bölümde ikilik Do–Sol bas, ikinci dönüşte akıcı dörtlük yürüyüşle sol el çalışması.',
      instrumentLabel: 'Piyano Sol El',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Ode to Joy Sol El Bas',
      wavFilename: '03_ode_to_joy_sol_el_bas_128bpm.wav',
      midiFilename: '03_ode_to_joy_sol_el_bas_128bpm.mid',
      midiTrackTitle: 'Kanal 3 - Ode to Joy Sol El Bas MIDI',
    },
    ch4: {
      title: 'Sağ El — 5 Parmak Ana Melodi',
      instruments: 'Konser Piyanosu Sağ El (C5=1 .. G5=5 Parmak)',
      roleDescription:
        'Tam A–A’–B–A’’–B–A’’’ Neşeye Övgü melodisi, net 1-5 parmak numaralarıyla.',
      instrumentLabel: 'Piyano Sağ El',
      instrument: 'grandPiano',
      midiProgram: 0,
      midiTrackName: 'Ch7 - Ode to Joy Sag El Melodi',
      wavFilename: '04_ode_to_joy_sag_el_melodi_128bpm.wav',
      midiFilename: '04_ode_to_joy_sag_el_melodi_128bpm.mid',
      midiTrackTitle: 'Kanal 4 - Ode to Joy Sag El Melodi MIDI',
    },
    mixWavFilename: '00_ode_to_joy_kolay_tam_miks_128bpm.wav',
    fullMidiFilename: '00_ode_to_joy_kolay_tum_parca_128bpm.mid',
    fullMidiTitle: 'Ode to Joy Kolay - 128 BPM 4/4 Birlesik 4 Kanal',
    zipFilename: 'ode_to_joy_kolay_128bpm_ders10_4kanal_paket.zip',
  },
};
