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
 * Ders 15 — Flower in a Hurricane (125 BPM, 4/4, Do Diyez Minör / C#m, 4 Kanallı)
 * 28 ölçü x 4 vuruş = 112 vuruş @ 125 BPM = 53.76 saniye TAM!
 *
 * Kullanıcının yüklediği "Flower in a Hurricane" videosundaki akan notaların
 * birebir nota ve ritim transkripsiyonudur (125.00 BPM, 8 ölçülük = 32 vuruşluk ana döngü):
 *  - Bölüm 1 (Ölçü 1–4): Videodaki ikonik Elektro Gitar riffi (C#m – B – F#m – E)
 *  - Bölüm 2 (Ölçü 5–12): Videodaki 8 ölçülük "Main Melody" (F#5–G#5–F#5–E5 ... D#5–C#5) + Bas döngüsü
 *  - Bölüm 3 (Ölçü 13–20): Videodaki 8 ölçülük "Harmony" hattı (D#5–E5–D#5–C#5 ... B4–A4) + Synth akor bası
 *  - Bölüm 4 (Ölçü 21–28): "Main Melody + Harmony" çift sesli 3'lü zirve finali + tam rock davulu
 */
const BPM = 125;
const BEATS_PER_BAR = 4;
const TOTAL_BARS = 28;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 112 beats
const DURATION_SEC = Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)); // 53.76 sn

// C# Natural Minor (C#, D#, E, F#, G#, A, B) — plus chromatic passing A# in bass turnaround
const CSHARP_MINOR_PCS = [1, 3, 4, 6, 8, 9, 11];

const CH1_VOICE_META: Ch1VoiceMeta[] = [
  makeCh1VoiceMeta({
    voice: 'rockKick',
    label: 'Rock Kick',
    shortLabel: 'KICK',
    midiChannel: 1,
    midiNote: 36,
    role: 'Videodaki 125 BPM rock-synth bas davul itişi (Sol 1)',
    handSlot: 'L1',
  }),
  makeCh1VoiceMeta({
    voice: 'sideStick',
    label: 'Side Stick / Rim',
    shortLabel: 'RIM',
    midiChannel: 2,
    midiNote: 37,
    role: 'Giriş ve ara geçişlerde senkoplu kasnak vurgusu (Sol 2)',
    handSlot: 'L2',
  }),
  makeCh1VoiceMeta({
    voice: 'rockSnare',
    label: 'Rock Snare',
    shortLabel: 'SNARE',
    midiChannel: 3,
    midiNote: 38,
    role: '2. ve 4. vuruş güçlü trampet + 8 ölçülük geçiş dolguları (Sağ 1)',
    handSlot: 'R1',
  }),
  makeCh1VoiceMeta({
    voice: 'hihat',
    label: 'Hi-Hat (F# / G#)',
    shortLabel: 'HI-HAT',
    midiChannel: 4,
    midiNote: 42,
    role: 'Videodaki Hi-Hats katmanı — 4’lük/8’lik düzenli nabız ve açılış (Sağ 2)',
    handSlot: 'R2',
  }),
];

const SECTIONS = buildSections(BEATS_PER_BAR, [
  {
    id: 'GIRIS',
    label: 'Giriş — Elektro Gitar Riffi',
    subtitle: 'Videonun açılışındaki senkoplu C#m gitar riffi (C#–G#–B–E–F#) ve temel nabız',
    startBar: 1,
    endBar: 4,
  },
  {
    id: 'MELODI',
    label: 'Bölüm A — Main Melody (Ana Melodi)',
    subtitle: 'Videodaki 8 ölçülük ana melodi (G#5–F#5–E5 → D#5–C#5) ve kromatik bas yürüyüşü',
    startBar: 5,
    endBar: 12,
  },
  {
    id: 'ARMONI',
    label: 'Bölüm B — Harmony & Synth Akorlar',
    subtitle: 'Videodaki 3’lü alt armoni hattı (E5–D#5–C#5 → B4–A4) ve C#m–B–A–F#m akorları',
    startBar: 13,
    endBar: 20,
  },
  {
    id: 'FINAL',
    label: 'Final — Çift Sesli Zirve (Melodi + Armoni)',
    subtitle: 'Ana Melodi ile Armoni’nin paralel 3’lü birleşimi ve güçlü rock kapanışı',
    startBar: 21,
    endBar: 28,
  },
]);

function buildPercussion() {
  const pb = new PercussionBuilder(CH1_VOICE_META, TOTAL_BEATS);

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const b = bar * 4;
    const isIntro = bar < 4;
    const isMelody = bar >= 4 && bar < 12;
    const isHarmony = bar >= 12 && bar < 20;
    const isFinal = bar >= 20;
    const isLastBar = bar === TOTAL_BARS - 1;

    if (isLastBar) {
      // Triumphant final bar landing cleanly on beat 1 & 3 then ringing out
      pb.hit1('rockKick', b + 0, 0.96, 0.35);
      pb.hit1('rockSnare', b + 1, 0.88, 0.25);
      pb.hit1('rockKick', b + 2, 0.94, 0.45);
      pb.hit1('hihat', b + 0, 0.86, 0.35);
      pb.hit1('hihat', b + 1, 0.78, 0.25);
      pb.hit1('hihat', b + 2, 0.92, 0.6);
      pb.hit2('rockCrash', 49, b + 0, 0.86, 1.8);
      pb.hit2('rockCrash', 49, b + 2, 0.88, 1.9);
      continue;
    }

    // === KANAL 1: 4-PAD TEACHING PERCUSSION (Dynamic per section) ===
    if (isIntro) {
      // Minimal, crisp rock intro echoing the Guitar + Drums entrance
      pb.hit1('rockKick', b + 0, 0.88, 0.24);
      pb.hit1('rockKick', b + 2, 0.82, 0.24);
      if (bar >= 2) pb.hit1('rockKick', b + 2.5, 0.78, 0.2);

      pb.hit1('sideStick', b + 1, 0.76, 0.2);
      pb.hit1('sideStick', b + 3, 0.8, 0.2);
      if (bar === 3) {
        // Snare pickup launching into Main Melody (Bar 5)
        pb.hit1('rockSnare', b + 3.0, 0.88, 0.22);
        pb.hit1('rockSnare', b + 3.5, 0.92, 0.2);
        pb.hit1('rockSnare', b + 3.75, 0.94, 0.18);
      }

      for (let q = 0; q < 4; q++) {
        pb.hit1('hihat', b + q, q % 2 === 0 ? 0.76 : 0.64, 0.18);
      }
    } else if (isMelody) {
      // Section A: Exact driving video rock beat + quarter/accent hi-hat
      pb.hit1('rockKick', b + 0, 0.92, 0.26);
      pb.hit1('rockKick', b + 2, 0.88, 0.26);
      pb.hit1('rockKick', b + 2.5, 0.82, 0.22);
      if (bar % 2 === 1) pb.hit1('sideStick', b + 1.5, 0.66, 0.18);

      pb.hit1('rockSnare', b + 1, 0.9, 0.24);
      pb.hit1('rockSnare', b + 3, 0.94, 0.24);
      if (bar === 11) {
        // 8-bar turnaround fill into Harmony
        pb.hit1('rockSnare', b + 3.5, 0.9, 0.2);
        pb.hit1('rockSnare', b + 3.75, 0.95, 0.18);
      }

      // Exact Hi-Hats layer from video: steady quarter pulse + beat 7.5 accent every 2 bars
      for (let q = 0; q < 4; q++) {
        pb.hit1('hihat', b + q, q % 2 === 0 ? 0.82 : 0.7, 0.2);
      }
      if (bar % 2 === 1) {
        pb.hit1('hihat', b + 3.5, 0.92, 0.28);
      }
    } else if (isHarmony) {
      // Section B: Energized 8th-note hi-hats + syncopated rock groove
      pb.hit1('rockKick', b + 0, 0.94, 0.26);
      pb.hit1('rockKick', b + 1.5, 0.76, 0.2);
      pb.hit1('rockKick', b + 2.5, 0.88, 0.24);

      pb.hit1('rockSnare', b + 1, 0.92, 0.24);
      pb.hit1('rockSnare', b + 3, 0.95, 0.24);
      pb.hit1('sideStick', b + 0.5, 0.64, 0.16);
      if (bar === 19) {
        pb.hit1('rockSnare', b + 3.25, 0.86, 0.18);
        pb.hit1('rockSnare', b + 3.5, 0.92, 0.18);
        pb.hit1('rockSnare', b + 3.75, 0.96, 0.18);
      }

      for (let e = 0; e < 8; e++) {
        pb.hit1('hihat', b + e * 0.5, e % 2 === 0 ? 0.84 : 0.62, 0.16);
      }
    } else if (isFinal) {
      // Section C (Final): Full climax rock-synth drum groove
      pb.hit1('rockKick', b + 0, 0.96, 0.26);
      pb.hit1('rockKick', b + 0.5, 0.74, 0.18);
      pb.hit1('rockKick', b + 2.0, 0.9, 0.24);
      pb.hit1('rockKick', b + 2.5, 0.86, 0.22);

      pb.hit1('rockSnare', b + 1, 0.94, 0.24);
      pb.hit1('rockSnare', b + 3, 0.96, 0.24);
      if (bar % 2 === 1) pb.hit1('sideStick', b + 3.5, 0.76, 0.18);
      if (bar === 26) {
        pb.hit1('rockSnare', b + 3.5, 0.94, 0.2);
        pb.hit1('rockSnare', b + 3.75, 0.98, 0.18);
      }

      for (let e = 0; e < 8; e++) {
        pb.hit1('hihat', b + e * 0.5, e % 2 === 0 ? 0.88 : 0.66, 0.16);
      }
    }

    // === KANAL 2: SECTION-AWARE BACKGROUND PERCUSSION (Crash, Floor Tom, Clap, Shaker) ===
    if (bar === 0 || bar === 4 || bar === 12 || bar === 20 || bar === 24) {
      pb.hit2('rockCrash', 49, b, bar >= 20 ? 0.8 : 0.7, 1.35);
    }

    if (isIntro) {
      if (bar === 3) {
        pb.hit2('floorTom', 43, b + 2.5, 0.7, 0.3);
        pb.hit2('floorTom', 43, b + 3.0, 0.76, 0.3);
      }
    } else if (isMelody) {
      // Warm pulse shaker on offbeats + tom transition at end of 8-bar loop
      pb.hit2('shaker', 70, b + 0.5, 0.46, 0.14);
      pb.hit2('shaker', 70, b + 1.5, 0.5, 0.14);
      pb.hit2('shaker', 70, b + 2.5, 0.46, 0.14);
      pb.hit2('shaker', 70, b + 3.5, 0.54, 0.14);
      if (bar === 11) {
        pb.hit2('floorTom', 43, b + 2.0, 0.74, 0.28);
        pb.hit2('floorTom', 43, b + 2.5, 0.78, 0.28);
        pb.hit2('floorTom', 43, b + 3.0, 0.84, 0.28);
      }
    } else if (isHarmony) {
      // Backbeat synth-rock clap layer + driving 16th shaker texture
      pb.hit2('clap', 40, b + 1, 0.64, 0.22);
      pb.hit2('clap', 40, b + 3, 0.68, 0.22);
      for (let e = 0; e < 8; e++) {
        pb.hit2('shaker', 70, b + e * 0.5, e % 2 === 0 ? 0.42 : 0.54, 0.12);
      }
      if (bar === 19) {
        pb.hit2('floorTom', 43, b + 2.5, 0.78, 0.26);
        pb.hit2('floorTom', 43, b + 3.0, 0.84, 0.26);
        pb.hit2('floorTom', 43, b + 3.5, 0.88, 0.24);
      }
    } else if (isFinal) {
      // Full energy clap + tom accents + shaker
      pb.hit2('clap', 40, b + 1, 0.72, 0.22);
      pb.hit2('clap', 40, b + 3, 0.76, 0.22);
      if (bar % 2 === 0) pb.hit2('floorTom', 43, b + 0, 0.66, 0.32);
      for (let e = 0; e < 8; e++) {
        pb.hit2('shaker', 70, b + e * 0.5, e % 2 === 0 ? 0.48 : 0.58, 0.12);
      }
      if (bar === 26) {
        pb.hit2('floorTom', 43, b + 2.0, 0.8, 0.25);
        pb.hit2('floorTom', 43, b + 2.5, 0.84, 0.25);
        pb.hit2('floorTom', 43, b + 3.0, 0.88, 0.25);
      }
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

  const addLH = (beat: number, midi: number, dur: number, vel = 0.82) => {
    if (beat < 0 || beat >= TOTAL_BEATS) return;
    lhRaw.push({
      timeBeat: beat,
      durationBeat: Math.min(dur, TOTAL_BEATS - beat - 0.04),
      midiNote: midi,
      velocity: vel,
    });
  };

  const addRH = (beat: number, midi: number, dur: number, vel = 0.88) => {
    if (beat < 0 || beat >= TOTAL_BEATS) return;
    rhRaw.push({
      timeBeat: beat,
      durationBeat: Math.min(dur, TOTAL_BEATS - beat - 0.04),
      midiNote: midi,
      velocity: vel,
    });
  };

  // =========================================================================
  // EXACT VIDEO TRANSCRIPTION HELPERS (8-bar = 32-beat loops)
  // =========================================================================

  /**
   * 1) Video's 8-bar (32-beat) Bass pattern (C#m -> B/A# turnaround x3 -> A -> B -> F#m)
   *    Pitch register: F#2 (42) .. C#3 (49) — ergonomic 5-finger Left Hand keyboard position!
   */
  const addVideoBassLoop = (startBeat: number, withChordStabs: boolean, isFinalLoop: boolean) => {
    // Bars 1-2 (beats 0..8), 3-4 (8..16), 5-6 (16..24): C#3 groove + exact video A#2-B2 turnaround
    for (const pairOff of [0, 8, 16]) {
      const p = startBeat + pairOff;
      // Pulsed rock bass sustaining C#3 across beats 0..6.5
      addLH(p + 0.0, 49, 1.45, 0.88); // C#3
      addLH(p + 1.5, 49, 1.45, 0.82); // C#3
      addLH(p + 3.0, 49, 0.95, 0.84); // C#3
      addLH(p + 4.0, 49, 1.45, 0.86); // C#3
      addLH(p + 5.5, 49, 0.95, 0.8);  // C#3
      if (withChordStabs) {
        addLH(p + 0.0, 52, 0.75, 0.68); // E3 (C#m color from Synth Chords)
        addLH(p + 4.0, 56, 0.75, 0.66); // G#3
      }

      // Exact video chromatic turnaround at beats 6.50..8.00: A#2 -> B2 -> A#2 -> B2 -> A#2 -> B2
      addLH(p + 6.5, 46, 0.45, 0.82); // A#2
      addLH(p + 7.0, 47, 0.45, 0.84); // B2
      addLH(p + 7.5, 46, 0.23, 0.78); // A#2
      addLH(p + 7.75, 47, 0.23, 0.86); // B2
      if (withChordStabs) {
        addLH(p + 6.5, 51, 0.75, 0.66); // D#3 (B major stab)
      }
    }

    // Bars 7-8 (beats 24..32): A2 (1.5b) -> B2 (1.5b) -> F#2 (5.0b)
    const p7 = startBeat + 24;
    addLH(p7 + 0.0, 45, 1.42, 0.88); // A2 (beat 24.0)
    if (withChordStabs) addLH(p7 + 0.0, 49, 0.9, 0.68); // C#3 (A major)

    addLH(p7 + 1.5, 47, 1.42, 0.88); // B2 (beat 25.5)
    if (withChordStabs) addLH(p7 + 1.5, 51, 0.9, 0.68); // D#3 (B major)

    if (isFinalLoop) {
      // Final loop resolves F#2 (27..30) -> G#2 (30..31) -> triumphant C#3 (bar 28)!
      addLH(p7 + 3.0, 42, 1.45, 0.9); // F#2 (beat 27.0)
      addLH(p7 + 4.5, 42, 0.45, 0.82);
      addLH(p7 + 5.0, 44, 0.92, 0.86); // G#2 (dominant lead-in)
      addLH(p7 + 6.0, 49, 1.92, 0.92); // C#3 final root resolution!
      addLH(p7 + 6.0, 56, 1.92, 0.72); // G#3 fifth
    } else {
      addLH(p7 + 3.0, 42, 1.95, 0.9); // F#2 (beats 27..29)
      addLH(p7 + 5.0, 42, 1.45, 0.86); // F#2 (beats 29..30.5)
      addLH(p7 + 6.5, 42, 0.95, 0.84); // F#2
      addLH(p7 + 7.5, 44, 0.45, 0.84); // G#2 pickup into C#3
      if (withChordStabs) addLH(p7 + 3.0, 49, 1.4, 0.68); // C#3 (F#m)
    }
  };

  /**
   * 2) Video's EXACT 8-bar (32-beat) "Main Melody" (Right Hand)
   *    Transcribed directly from the pink falling bars at 01:40–01:55
   */
  const addVideoMainMelody = (startBeat: number, velScale = 1.0) => {
    const notes: [number, number, number][] = [
      // Bars 1-2 (beats 0..8): F#5 grace -> G#5 - G#5 - G#5 - F#5 - F#5 - F#5 - G#5 - F#5 - E5
      [0.25, 78, 0.25], // F#5
      [0.5, 80, 0.9],   // G#5
      [1.5, 80, 0.45],  // G#5
      [2.0, 80, 0.45],  // G#5
      [2.5, 78, 0.45],  // F#5
      [3.0, 78, 0.45],  // F#5
      [3.5, 78, 0.45],  // F#5
      [4.0, 80, 0.25],  // G#5
      [4.25, 78, 0.25], // F#5
      [4.5, 76, 2.5],   // E5 (sustained)

      // Bars 3-4 (beats 8..16): F#5 -> G#5 - G#5 - G#5 - F#5 - F#5 - E5 - D#5 - C#5 - E5
      [8.25, 78, 0.25],  // F#5
      [8.5, 80, 0.9],    // G#5
      [9.5, 80, 0.45],   // G#5
      [10.0, 80, 0.45],  // G#5
      [10.5, 78, 0.45],  // F#5
      [11.0, 78, 0.45],  // F#5
      [11.5, 76, 0.45],  // E5
      [12.0, 75, 0.45],  // D#5
      [12.5, 73, 0.45],  // C#5
      [13.0, 76, 2.3],   // E5 (sustained)

      // Bars 5-6 (beats 16..24): F#5 -> G#5 - G#5 - G#5 - F#5 - F#5 - F#5 - G#5 - F#5 - E5 + pickup G#4-G#4-B4
      [16.25, 78, 0.25], // F#5
      [16.5, 80, 0.9],   // G#5
      [17.5, 80, 0.45],  // G#5
      [18.0, 80, 0.45],  // G#5
      [18.5, 78, 0.45],  // F#5
      [19.0, 78, 0.45],  // F#5
      [19.5, 78, 0.45],  // F#5
      [20.0, 80, 0.25],  // G#5
      [20.25, 78, 0.25], // F#5
      [20.5, 76, 1.6],   // E5
      [22.5, 68, 0.45],  // G#4
      [23.0, 68, 0.45],  // G#4
      [23.5, 71, 0.45],  // B4

      // Bars 7-8 (beats 24..32): D#5 - D#5 - D#5 - E5 - D#5 - C#5 - C#5
      [24.0, 75, 1.4],   // D#5
      [25.5, 75, 1.4],   // D#5
      [27.0, 75, 0.45],  // D#5
      [27.5, 76, 0.45],  // E5
      [28.0, 75, 0.45],  // D#5
      [28.5, 73, 0.45],  // C#5
      [29.0, 73, 2.6],   // C#5 (sustained resolution)
    ];

    for (const [off, midi, dur] of notes) {
      addRH(startBeat + off, midi, dur, Math.min(0.96, 0.9 * velScale));
    }
  };

  /**
   * 3) Video's EXACT 8-bar (32-beat) "Harmony" line (parallel 3rd below Main Melody)
   *    Transcribed directly from the pink falling bars at 01:59–02:14
   */
  const addVideoHarmony = (startBeat: number, velScale = 0.86, resolveToCSharp = false) => {
    const notes: [number, number, number][] = [
      // Bars 1-2 (beats 0..8): D#5 -> E5 - E5 - E5 - D#5 - D#5 - D#5 - E5 - D#5 - C#5
      [0.25, 75, 0.25], // D#5
      [0.5, 76, 0.9],   // E5
      [1.5, 76, 0.45],  // E5
      [2.0, 76, 0.45],  // E5
      [2.5, 75, 0.45],  // D#5
      [3.0, 75, 0.45],  // D#5
      [3.5, 75, 0.45],  // D#5
      [4.0, 76, 0.25],  // E5
      [4.25, 75, 0.25], // D#5
      [4.5, 73, 2.5],   // C#5

      // Bars 3-4 (beats 8..16): D#5 -> E5 - E5 - E5 - D#5 - D#5 - C#5 - B4 - G#4 - C#5
      [8.25, 75, 0.25],  // D#5
      [8.5, 76, 0.9],    // E5
      [9.5, 76, 0.45],   // E5
      [10.0, 76, 0.45],  // E5
      [10.5, 75, 0.45],  // D#5
      [11.0, 75, 0.45],  // D#5
      [11.5, 73, 0.45],  // C#5
      [12.0, 71, 0.45],  // B4
      [12.5, 68, 0.45],  // G#4
      [13.0, 73, 2.3],   // C#5

      // Bars 5-6 (beats 16..24): D#5 -> E5 - E5 - E5 - D#5 - D#5 - D#5 - D#5 - C#5 + pickup E4-E4-G#4
      [16.25, 75, 0.25], // D#5
      [16.5, 76, 0.9],   // E5
      [17.5, 76, 0.45],  // E5
      [18.0, 76, 0.45],  // E5
      [18.5, 75, 0.45],  // D#5
      [19.0, 75, 0.45],  // D#5
      [19.5, 75, 0.45],  // D#5
      [20.0, 75, 0.45],  // D#5
      [20.5, 73, 1.6],   // C#5
      [22.5, 64, 0.45],  // E4
      [23.0, 64, 0.45],  // E4
      [23.5, 68, 0.45],  // G#4

      // Bars 7-8 (beats 24..32): B4 - B4 - B4 - C#5 - B4 - A4 - A4 (or resolve to G#4/E5 in finale)
      [24.0, 71, 1.4],   // B4
      [25.5, 71, 1.4],   // B4
      [27.0, 71, 0.45],  // B4
      [27.5, 73, 0.45],  // C#5
      [28.0, 71, 0.45],  // B4
      [28.5, 69, 0.45],  // A4
      [29.0, resolveToCSharp ? 68 : 69, 2.6], // G#4 (for final C#m triad) or A4 (for F#m)
    ];

    for (const [off, midi, dur] of notes) {
      addRH(startBeat + off, midi, dur, Math.min(0.92, 0.88 * velScale));
    }
  };

  // =========================================================================
  // SECTION 1 (Bars 1–4, Beats 0–16): EXACT VIDEO GUITAR INTRO RIFF
  // =========================================================================
  for (const rep of [0, 8]) {
    // Left Hand: rock root foundation matching the Guitar's low C#3 / F#2 / E2 anchor
    addLH(rep + 0.0, 49, 1.45, 0.86); // C#3
    addLH(rep + 1.5, 47, 1.4, 0.8);   // B2
    addLH(rep + 3.0, 42, 0.9, 0.82);  // F#2
    addLH(rep + 4.0, 49, 1.9, 0.86);  // C#3
    addLH(rep + 6.0, 40, 0.9, 0.8);   // E2
    addLH(rep + 7.0, 42, 0.9, 0.82);  // F#2

    // Right Hand: Exact falling yellow notes from 00:04–00:15 Guitar loop!
    addRH(rep + 0.0, 68, 0.48, 0.86); // G#4
    addRH(rep + 0.0, 73, 0.48, 0.9);  // C#5
    addRH(rep + 0.5, 61, 0.48, 0.8);  // C#4
    addRH(rep + 1.0, 73, 0.45, 0.86); // C#5
    addRH(rep + 1.5, 71, 0.95, 0.88); // B4
    addRH(rep + 1.5, 76, 0.95, 0.9);  // E5
    addRH(rep + 2.5, 61, 0.45, 0.78); // C#4
    addRH(rep + 3.0, 66, 0.7, 0.84);  // F#4
    addRH(rep + 3.0, 71, 0.7, 0.86);  // B4
    addRH(rep + 3.75, 61, 0.23, 0.78); // C#4

    addRH(rep + 4.0, 68, 0.42, 0.86); // G#4
    addRH(rep + 4.0, 73, 0.42, 0.9);  // C#5
    addRH(rep + 4.5, 68, 0.95, 0.88); // G#4
    addRH(rep + 4.5, 73, 0.95, 0.92); // C#5
    addRH(rep + 6.0, 64, 0.48, 0.84); // E4
    addRH(rep + 6.5, 61, 0.48, 0.82); // C#4
    addRH(rep + 7.0, 66, 0.48, 0.86); // F#4
    addRH(rep + 7.5, 64, 0.48, 0.84); // E4
  }

  // =========================================================================
  // SECTION 2 (Bars 5–12, Beats 16–48): EXACT 8-BAR MAIN MELODY + BASS
  // =========================================================================
  addVideoBassLoop(16, false, false);
  addVideoMainMelody(16, 1.0);

  // =========================================================================
  // SECTION 3 (Bars 13–20, Beats 48–80): EXACT 8-BAR HARMONY + SYNTH CHORDS BASS
  // =========================================================================
  addVideoBassLoop(48, true, false);
  addVideoHarmony(48, 0.96, false);

  // =========================================================================
  // SECTION 4 (Bars 21–28, Beats 80–112): GRAND FINALE — MAIN MELODY + HARMONY TOGETHER
  // =========================================================================
  addVideoBassLoop(80, true, true);
  addVideoMainMelody(80, 1.02);
  addVideoHarmony(80, 0.82, true);

  // Add triumphant final C#m chord punch on Beat 110 (Bar 28 Beat 3)
  addRH(110.0, 73, 1.85, 0.92); // C#5
  addRH(110.0, 76, 1.85, 0.88); // E5
  addRH(110.0, 80, 1.85, 0.86); // G#5

  const ch3Events = assignErgonomicFingers(lhRaw, 'left', 'synthBass', 'flw15_lh');
  const ch4Events = assignErgonomicFingers(rhRaw, 'right', 'synthLead', 'flw15_rh');
  return { ch3Events, ch4Events };
}

const { ch1, ch2 } = buildPercussion();
const { ch3Events, ch4Events } = buildMelodicHands();
const lhBounds = computeHandMidiBounds(ch3Events, 40, 56);
const rhBounds = computeHandMidiBounds(ch4Events, 61, 81);

export const FLOWER_IN_HURRICANE_COMPOSITION: CompositionData = {
  id: 'flower-in-hurricane-125',
  shortTabLabel: 'Ders 15 · Flower in a Hurricane (125 BPM)',
  title: 'Flower in a Hurricane — Canlı Döngü Ritim & Klavye Dersi (125 BPM)',
  description:
    'Yüklenen "Flower in a Hurricane" videosundaki akan notaların 125 BPM ve Do Diyez Minör (C#m) tonunda birebir transkripsiyonu. 53.76 saniyelik 4 kanallı yapıda; girişte elektro gitar riffi, Bölüm A’da Ana Melodi, Bölüm B’de 3’lü Armoni hattı ve Final’de çift sesli zirve yer alır.',
  referenceNote:
    'Kaynak: Kullanıcının yüklediği "Flower in a Hurricane" videosu · 125 BPM · Do Diyez Minör (C#m) · 28 Ölçü · 1–5 Parmak Numaralı',
  bpm: BPM,
  timeSignatureNum: BEATS_PER_BAR,
  timeSignatureDen: 4,
  styleLabel: '4/4 Synth-Rock Live Loop',
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: DURATION_SEC,
  scaleName: 'Do Diyez Minör (C# – D# – E – F# – G# – A – B)',
  scaleShortLabel: 'Do Diyez Minör (C#m)',
  scalePitchClasses: CSHARP_MINOR_PCS,
  tonicPitchClass: 1,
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
      title: 'Synth-Rock 4-Pad Davul',
      instruments: 'Rock Kick (Sol 1) · Side Stick (Sol 2) · Rock Snare (Sağ 1) · Hi-Hat (Sağ 2)',
      roleDescription:
        'Videodaki Drums ve Hi-Hats katmanlarından uyarlanan, girişten finale enerji kazanan 4 pad’li öğretici davul.',
      wavFilename: '01_flower15_4pad_perkusyon_125bpm.wav',
      midiFilename: '01_flower15_4pad_perkusyon_125bpm.mid',
      midiTrackTitle: 'Kanal 1 - Flower in a Hurricane 4-Pad Perkusyon (125 BPM)',
    },
    ch2: {
      title: 'Crash, Floor Tom, Clap & Shaker',
      instruments: 'Rock Crash · Floor Tom · Synth Clap · Shaker',
      roleDescription:
        '8 ölçülük bölüm geçişlerinde tom dolguları, nakaratta clap ve shaker dokusu ekleyen dinamik arka fon kanalı.',
      wavFilename: '02_flower15_arka_fon_perkusyon_125bpm.wav',
      midiTrackName: 'Ch5 - Crash, Floor Tom, Clap & Shaker',
    },
    ch3: {
      title: 'Sol El — Synth Bas & Akor Temeli',
      instruments: 'Synth Bas (C#m – B/A# – A – F#m · 1–5 Parmak)',
      roleDescription:
        'Videodaki Bass ve Synth Chords katmanlarının birebir sol el klavye transkripsiyonu — kromatik A#–B dönüşü dahil.',
      instrumentLabel: 'Sol El (Synth Bas)',
      instrument: 'synthBass',
      midiProgram: 38,
      midiTrackName: 'Ch6 - Flower in a Hurricane Sol El (Synth Bas)',
      wavFilename: '03_flower15_sol_el_bas_125bpm.wav',
      midiFilename: '03_flower15_sol_el_bas_125bpm.mid',
      midiTrackTitle: 'Kanal 3 - Flower in a Hurricane Sol El Bas MIDI',
    },
    ch4: {
      title: 'Sağ El — Gitar Riffi, Ana Melodi & Armoni',
      instruments: 'Synth Lead (Gitar Riffi + Main Melody + Harmony · 1–5 Parmak)',
      roleDescription:
        'Videodaki tüm akan üst notalar: Giriş gitar riffi, 8 ölçülük Ana Melodi, 3’lü Armoni hattı ve çift sesli final.',
      instrumentLabel: 'Sağ El (Synth Lead)',
      instrument: 'synthLead',
      midiProgram: 81,
      midiTrackName: 'Ch7 - Flower in a Hurricane Sag El (Synth Lead)',
      wavFilename: '04_flower15_sag_el_melodi_125bpm.wav',
      midiFilename: '04_flower15_sag_el_melodi_125bpm.mid',
      midiTrackTitle: 'Kanal 4 - Flower in a Hurricane Sag El Melodi MIDI',
    },
    mixWavFilename: '00_flower15_in_hurricane_tam_miks_125bpm.wav',
    fullMidiFilename: '00_flower15_in_hurricane_tum_parca_125bpm.mid',
    fullMidiTitle: 'Flower in a Hurricane - 125 BPM 4/4 Birlesik 4 Kanal',
    zipFilename: 'flower_in_a_hurricane_125bpm_ders15_4kanal_paket.zip',
  },
};
