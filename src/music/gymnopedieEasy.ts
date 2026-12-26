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
 * Ders 12 — Erik Satie: Gymnopédie No. 1 — 4 Kanallı Kolay Yavaş Piyano Dersi (84 BPM, 3/4)
 * 24 ölçü x 3 vuruş = 72 vuruş @ 84 BPM = 51.43 saniye.
 * Kamu Malı (Erik Satie, 1888).
 */
const BPM = 84;
const BEATS_PER_BAR = 3;
const TOTAL_BARS = 24;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 72
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 51.43 sn

const D_MAJOR_PCS = [2, 4, 6, 7, 9, 11, 1];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'woodblock',
    label: 'Tahta Blok',
    shortLabel: 'BLOK',
    midiChannel: 1,
    midiNote: 36,
    role: '1. vuruş sakin 3/4 ölçü başı kılavuzu (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'softRim',
    label: 'Yumuşak Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Köprü ve ikinci temada 3. vuruş dingin kasnak nefesi (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'softShaker',
    label: 'Yumuşak Shaker',
    shortLabel: 'SHAKER',
    midiChannel: 3,
    midiNote: 38,
    role: '2. vuruş akor vuruşunu işaret eden yumuşak nefes (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'triangleBell',
    label: 'Üçgen Zil',
    shortLabel: 'ÜÇGEN',
    midiChannel: 4,
    midiNote: 42,
    role: 'Bölüm başları ve finalde kristal tını (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Sakin Vals (Gmaj7 – Dmaj7)',
    subtitle: 'Ünlü 4 ölçülük yavaş sol el vals sallanması',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'A',
    label: 'Bölüm A — Ana Melodi (1. Cümle)',
    subtitle: 'F#5–A5–G5–F#5–C#5–B4 akıcı legato melodi',
    startBar: 5,
    endBar: 12,
  },
  {
    id: 'B',
    label: 'Bölüm B — Lirik Köprü (F#m – Bm – Em)',
    subtitle: 'Melodik renk değişimi, hafif Rim ve oda müziği tınısı',
    startBar: 13,
    endBar: 18,
  },
  {
    id: 'C',
    label: 'Bölüm C — Ana Tema Dönüşü & Final',
    subtitle: 'Huzurlu tekrar ve Dmaj7 (D–F#–A–C#) düşsel kapanış',
    startBar: 19,
    endBar: 24,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * BEATS_PER_BAR;
    const isLast = bar === TOTAL_BARS - 1;

    if (isLast) {
      pb.hit1('woodblock', b, 0.76, 0.35);
      pb.hit1('triangleBell', b, 0.86, 2.0);
      pb.hit2('softTimpani', 38, b, 0.66, 1.6);
      pb.hit2('chimeBell', 74, b, 0.78, 2.2);
      continue;
    }

    pb.hit1('woodblock', b, 0.72, 0.25);
    pb.hit1('softShaker', b + 1, 0.54, 0.25);

    if (bar >= 12 && bar < 18) {
      // Gentle breath on beat 3 during lyrical bridge
      pb.hit1('softRim', b + 2, 0.48, 0.18);
    } else if (bar >= 18 && bar % 2 === 1) {
      pb.hit1('softRim', b + 2, 0.44, 0.18);
    }

    if (bar === 0 || bar === 4 || bar === 12 || bar === 18) {
      pb.hit1('triangleBell', b, 0.74, 0.9);
    }

    // Section-aware whisper-quiet chamber support (Ch 2)
    if (bar < 4) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 43, b, 0.48, 0.9);
    } else if (bar < 12) {
      if (bar % 2 === 0) pb.hit2('softTimpani', 43, b, 0.54, 0.9);
      if (bar === 4 || bar === 8) pb.hit2('chimeBell', 74, b, 0.56, 1.1);
    } else if (bar < 18) {
      pb.hit2('softTimpani', 42, b, 0.56, 0.85);
      pb.hit2('pizzTick', 56, b + 1, 0.4, 0.22);
      if (bar === 12) pb.hit2('chimeBell', 74, b, 0.62, 1.1);
    } else {
      if (bar % 2 === 0) pb.hit2('softTimpani', 38, b, 0.56, 0.9);
      if (bar === 18) pb.hit2('chimeBell', 74, b, 0.64, 1.2);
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

  const addRH = (bar: number, off: number, midi: number, dur: number, vel = 0.8) => {
    rhRaw.push({ timeBeat: bar * BEATS_PER_BAR + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };
  const addLH = (bar: number, off: number, midi: number, dur: number, vel = 0.66) => {
    lhRaw.push({ timeBeat: bar * BEATS_PER_BAR + off, durationBeat: dur, midiNote: midi, velocity: vel });
  };

  // Satie's iconic rocking LH chord: Beat 1 bass note -> Beat 2 gentle dyad
  const addSatieChord = (bar: number, bass: number, mid1: number, mid2: number) => {
    addLH(bar, 0.0, bass, 2.8, 0.7);
    addLH(bar, 1.0, mid1, 1.8, 0.58);
    addLH(bar, 1.0, mid2, 1.8, 0.56);
  };

  const Gmaj7 = (b: number) => addSatieChord(b, 43, 59, 66);
  const Dmaj7 = (b: number) => addSatieChord(b, 38, 57, 61);
  const Fsm = (b: number) => addSatieChord(b, 42, 57, 61);
  const Bm = (b: number) => addSatieChord(b, 47, 54, 62);
  const Em7 = (b: number) => addSatieChord(b, 40, 55, 62);
  const A7 = (b: number) => addSatieChord(b, 45, 55, 61);

  // === GIRIS (Bars 1-4) ===
  Gmaj7(0); Dmaj7(1); Gmaj7(2); Dmaj7(3);

  // === SECTION A (Bars 5-12: Iconic First Theme) ===
  Gmaj7(4); addRH(4, 1, 78, 0.95, 0.82); addRH(4, 2, 81, 0.95, 0.86); // F#5 A5
  Dmaj7(5); addRH(5, 0, 79, 0.95, 0.84); addRH(5, 1, 78, 0.95, 0.8); addRH(5, 2, 73, 0.95, 0.78); // G5 F#5 C#5
  Gmaj7(6); addRH(6, 0, 71, 0.95, 0.78); addRH(6, 1, 73, 0.95, 0.8); addRH(6, 2, 74, 0.95, 0.82); // B4 C#5 D5
  Dmaj7(7); addRH(7, 0, 69, 2.8, 0.8); // A4 held

  Gmaj7(8); addRH(8, 0, 66, 2.8, 0.76); // F#4 held
  Dmaj7(9); addRH(9, 0, 66, 2.8, 0.74); // F#4 breath
  Gmaj7(10); addRH(10, 0, 66, 2.8, 0.76); // F#4
  Dmaj7(11); addRH(11, 0, 66, 1.9, 0.76); addRH(11, 2, 69, 0.95, 0.78); // F#4 -> A4

  // === SECTION B (Bars 13-18: Authentic Satie Modal Bridge) ===
  Fsm(12); addRH(12, 0, 73, 0.95, 0.82); addRH(12, 1, 74, 0.95, 0.82); addRH(12, 2, 76, 0.95, 0.84); // C#5 D5 E5
  Bm(13); addRH(13, 0, 78, 1.9, 0.86); addRH(13, 2, 74, 0.95, 0.82); // F#5 D5
  Em7(14); addRH(14, 0, 76, 0.95, 0.84); addRH(14, 1, 74, 0.95, 0.8); addRH(14, 2, 71, 0.95, 0.78); // E5 D5 B4
  A7(15); addRH(15, 0, 73, 2.8, 0.82); // C#5 held
  Gmaj7(16); addRH(16, 0, 74, 0.95, 0.82); addRH(16, 1, 73, 0.95, 0.8); addRH(16, 2, 71, 0.95, 0.78); // D5 C#5 B4
  A7(17); addRH(17, 0, 69, 2.8, 0.8); // A4 -> returns softly to Theme!

  // === SECTION C (Bars 19-24: Dreamy Return & Final Resolution) ===
  Gmaj7(18); addRH(18, 1, 78, 0.95, 0.82); addRH(18, 2, 81, 0.95, 0.86);
  Dmaj7(19); addRH(19, 0, 79, 0.95, 0.84); addRH(19, 1, 78, 0.95, 0.8); addRH(19, 2, 73, 0.95, 0.78);
  Gmaj7(20); addRH(20, 0, 71, 0.95, 0.78); addRH(20, 1, 73, 0.95, 0.8); addRH(20, 2, 74, 0.95, 0.82);
  Dmaj7(21); addRH(21, 0, 69, 2.8, 0.8);
  Gmaj7(22); addRH(22, 0, 69, 1.9, 0.78); addRH(22, 2, 66, 0.95, 0.76);

  // Bar 24: Dreamy Dmaj7 resolution
  addLH(23, 0, 38, 2.85, 0.76);
  addLH(23, 0, 50, 2.85, 0.64);
  addLH(23, 0, 57, 2.85, 0.6);
  addRH(23, 0, 66, 2.85, 0.82);
  addRH(23, 0, 73, 2.85, 0.74);
  addRH(23, 0, 74, 2.85, 0.84);

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'pianoBass', 'gy12_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'grandPiano', 'gy12_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 38, 66);
const rhBounds = computeHandMidiBounds(ch4Events, 66, 81);

export const GYMNOPEDIE_EASY_COMPOSITION: CompositionData = {
  id: 'gymnopedie-easy-84',
  shortTabLabel: 'Ders 12 · Gymnopédie No. 1 — Kolay (84 BPM)',
  title: 'Gymnopédie No. 1 — Kolay Yavaş Piyano Dersi (84 BPM)',
  description:
    'Erik Satie’nin 1888 tarihli huzurlu başyapıtının 51.43 saniyelik 4 kanallı başlangıç düzenlemesi: ünlü Gmaj7–Dmaj7 girişi, ana tema, F#m–Bm–Em lirik köprü ve sakin 4 pad’li 3/4 kılavuz ritmiyle legato piyano çalışması.',
  referenceNote:
    'Kamu Malı · Zorluk: Kolay · Erik Satie — Gymnopédie No. 1 (Re Majör · 3/4 Yavaş Vals · 1-5 Parmak)',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '3/4 Klasik · Yavaş & Kolay',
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
      title: 'Sakin 3/4 Kılavuz 4-Pad Perküsyon',
      instruments: 'Tahta Blok (Sol 1) · Yumuşak Rim (Sol 2) · Shaker (Sağ 1) · Üçgen Zil (Sağ 2)',
      roleDescription:
        'Yavaş 84 BPM 3/4 ritmi hissedebilmek için dingin 4 pad’li perküsyon kılavuzu.',
      wavFilename: '01_gymnopedie_4pad_perkusyon_84bpm.wav',
      midiFilename: '01_gymnopedie_4pad_perkusyon_84bpm.mid',
      midiTrackTitle: 'Kanal 1 - Gymnopedie 4-Pad Perkusyon (84 BPM)',
    },
    ch2: {
      title: 'Hafif Oda Müziği Eşlik',
      instruments: 'Yumuşak Timpani · Pizzicato · Çan',
      roleDescription: 'Giriş, Ana Tema ve Köprü geçişlerini bozmayan çok hafif oda müziği tınıları.',
      wavFilename: '02_gymnopedie_arka_fon_oda_84bpm.wav',
      midiTrackName: 'Ch5 - Hafif Oda Muzigi Eslik',
    },
    ch3: {
      title: 'Sol El — Gmaj7 / Dmaj7 Vals Eşlik',
      instruments: 'Konser Piyanosu Sol El (1-5 Parmak Numaralı)',
      roleDescription:
        'Satie’nin imzası olan 1. vuruş bas + 2. vuruş akor sallanması — Sol El Piano Roll’da 1-5 parmak numaralı.',
      instrumentLabel: 'Piyano Sol El',
      instrument: 'pianoBass',
      midiProgram: 0,
      midiTrackName: 'Ch6 - Gymnopedie Sol El Akorlar',
      wavFilename: '03_gymnopedie_sol_el_piyano_84bpm.wav',
      midiFilename: '03_gymnopedie_sol_el_piyano_84bpm.mid',
      midiTrackTitle: 'Kanal 3 - Gymnopedie Sol El MIDI',
    },
    ch4: {
      title: 'Sağ El — Düşsel Legato Melodi',
      instruments: 'Konser Piyanosu Sağ El (1-5 Parmak Numaralı)',
      roleDescription:
        'Yalnızca dörtlük ve noktalı ikilik notalardan oluşan akıcı Satie melodisi ve köprüsü.',
      instrumentLabel: 'Piyano Sağ El',
      instrument: 'grandPiano',
      midiProgram: 0,
      midiTrackName: 'Ch7 - Gymnopedie Sag El Melodi',
      wavFilename: '04_gymnopedie_sag_el_piyano_84bpm.wav',
      midiFilename: '04_gymnopedie_sag_el_piyano_84bpm.mid',
      midiTrackTitle: 'Kanal 4 - Gymnopedie Sag El MIDI',
    },
    mixWavFilename: '00_gymnopedie_tam_miks_84bpm.wav',
    fullMidiFilename: '00_gymnopedie_tum_parca_84bpm.mid',
    fullMidiTitle: 'Gymnopedie No. 1 Kolay - 84 BPM 3/4 Birlesik 4 Kanal',
    zipFilename: 'gymnopedie_84bpm_ders12_4kanal_paket.zip',
  },
};
