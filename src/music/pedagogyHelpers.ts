import {
  Ch1Event,
  Ch1PercussionVoice,
  Ch1VoiceMeta,
  Ch2Event,
  Ch2PercussionVoice,
  FingerNumber,
  HAND_SLOT_META,
  HandSide,
  HandSlot,
  MelodicEvent,
  MelodicInstrument,
  midiNoteToName,
  TrackSection,
} from './types';

export interface RawMelodicNote {
  timeBeat: number;
  durationBeat: number;
  midiNote: number;
  velocity: number;
  instrument?: MelodicInstrument;
  finger?: FingerNumber;
}

/**
 * Ergonomic piano fingering assigner for both Left Hand (Kanal 3) and Right Hand (Kanal 4).
 *
 * Pedagogical rules:
 * - Preserves any explicit hand-crafted `finger` override (1..5).
 * - For simultaneous chords (notes within 0.04 beats), assigns ordered chord fingers:
 *   - Right hand: bottom -> top gets 1, 2/3, 4/5 (e.g., triad = 1-3-5, dyad = 1-3 or 1-5)
 *   - Left hand : bottom -> top gets 5, 3/2, 1   (e.g., triad = 5-3-1, fifth/octave = 5-1)
 * - For melodic lines, maintains a sliding 5-finger hand anchor (`anchorMidi`) so adjacent
 *   scale steps naturally use neighboring fingers (RH: low->high = 1->5; LH: low->high = 5->1),
 *   and re-anchors smoothly on leaps (> 7 semitones) or phrase rests (> 1.5 beats).
 */
export function assignErgonomicFingers(
  rawNotes: RawMelodicNote[],
  hand: HandSide,
  defaultInstrument: MelodicInstrument,
  idPrefix: string
): MelodicEvent[] {
  if (rawNotes.length === 0) return [];

  const sorted = [...rawNotes].sort(
    (a, b) => a.timeBeat - b.timeBeat || a.midiNote - b.midiNote
  );

  // Group simultaneous notes (chords)
  const groups: RawMelodicNote[][] = [];
  for (const note of sorted) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(last[0].timeBeat - note.timeBeat) < 0.03) {
      last.push(note);
    } else {
      groups.push([note]);
    }
  }

  const midiChannel: 6 | 7 = hand === 'left' ? 6 : 7;
  const result: MelodicEvent[] = [];

  // Initialize 5-finger anchor from opening phrase range
  const initialWindow = sorted.slice(0, Math.min(8, sorted.length)).map((n) => n.midiNote);
  const initMin = Math.min(...initialWindow);
  const initMax = Math.max(...initialWindow);
  // Anchor represents the lowest note of the current 5-finger hand span (~7 semitones wide)
  let anchorLow = Math.round((initMin + Math.max(initMin, initMax - 7)) / 2);
  let lastEndBeat = -10;
  let prevMidi: number | null = null;
  let prevFinger: FingerNumber = hand === 'right' ? 3 : 3;

  const clampFinger = (n: number): FingerNumber =>
    Math.max(1, Math.min(5, Math.round(n))) as FingerNumber;

  const mapStepToFinger = (midi: number, lowAnchor: number): FingerNumber => {
    const semi = midi - lowAnchor;
    // Map 0..8 semitones across 5 fingers (approx diatonic 5-finger position)
    let pos: number;
    if (semi <= 0) pos = 1;
    else if (semi <= 2) pos = 2;
    else if (semi <= 4) pos = 3;
    else if (semi <= 6) pos = 4;
    else pos = 5;

    return hand === 'right' ? clampFinger(pos) : clampFinger(6 - pos);
  };

  let seq = 0;

  for (let gIdx = 0; gIdx < groups.length; gIdx++) {
    const group = groups[gIdx];
    const beat = group[0].timeBeat;

    if (group.length >= 2) {
      // Simultaneous chord fingering
      const chord = [...group].sort((a, b) => a.midiNote - b.midiNote);
      const span = chord[chord.length - 1].midiNote - chord[0].midiNote;
      const chordFingers: FingerNumber[] = (() => {
        if (chord.length === 2) {
          if (hand === 'right') {
            if (span >= 7) return [1, 5];
            if (span >= 5) return [1, 4];
            if (span >= 3) return [1, 3];
            return [1, 2];
          } else {
            if (span >= 7) return [5, 1];
            if (span >= 5) return [4, 1];
            if (span >= 3) return [3, 1];
            return [2, 1];
          }
        }
        if (chord.length === 3) {
          return hand === 'right' ? [1, 3, 5] : [5, 3, 1];
        }
        // 4+ notes
        return chord.map((_, i) => {
          const frac = i / Math.max(1, chord.length - 1);
          const f = 1 + Math.round(frac * 4);
          return hand === 'right' ? clampFinger(f) : clampFinger(6 - f);
        });
      })();

      anchorLow = chord[0].midiNote;
      chord.forEach((n, idx) => {
        const finger = n.finger ?? chordFingers[idx] ?? (hand === 'right' ? 1 : 5);
        result.push({
          id: `${idPrefix}-${seq++}`,
          timeBeat: Number(n.timeBeat.toFixed(4)),
          durationBeat: Number(Math.max(0.08, n.durationBeat).toFixed(4)),
          instrument: n.instrument ?? defaultInstrument,
          hand,
          finger,
          midiChannel,
          midiNote: n.midiNote,
          velocity: Math.max(0.1, Math.min(1, n.velocity)),
        });
      });
      prevMidi = chord[hand === 'right' ? chord.length - 1 : 0].midiNote;
      prevFinger = chordFingers[hand === 'right' ? chord.length - 1 : 0];
      lastEndBeat = Math.max(...chord.map((n) => n.timeBeat + n.durationBeat));
      continue;
    }

    const note = group[0];

    if (note.finger) {
      // Explicit pedagogical fingering override
      const f = note.finger;
      // Gently adjust hand anchor to follow explicit fingering
      const expectedOffset = hand === 'right' ? (f - 1) * 1.75 : (5 - f) * 1.75;
      anchorLow = Math.round(note.midiNote - expectedOffset);
      result.push({
        id: `${idPrefix}-${seq++}`,
        timeBeat: Number(note.timeBeat.toFixed(4)),
        durationBeat: Number(Math.max(0.08, note.durationBeat).toFixed(4)),
        instrument: note.instrument ?? defaultInstrument,
        hand,
        finger: f,
        midiChannel,
        midiNote: note.midiNote,
        velocity: Math.max(0.1, Math.min(1, note.velocity)),
      });
      prevMidi = note.midiNote;
      prevFinger = f;
      lastEndBeat = note.timeBeat + note.durationBeat;
      continue;
    }

    // Re-anchor on phrase gap or large jump outside current 5-finger reach
    const isPhraseBreak = beat - lastEndBeat > 1.25;
    if (isPhraseBreak || note.midiNote < anchorLow - 2 || note.midiNote > anchorLow + 9) {
      // Look ahead up to 4 notes to place the 5-finger hand comfortably
      const lookahead: number[] = [note.midiNote];
      for (let k = gIdx + 1; k < Math.min(groups.length, gIdx + 5); k++) {
        lookahead.push(groups[k][0].midiNote);
      }
      const lo = Math.min(...lookahead);
      const hi = Math.max(...lookahead);
      if (hi - lo <= 8) {
        anchorLow = lo;
      } else {
        anchorLow = Math.max(lo, note.midiNote - (hand === 'right' ? 2 : 5));
      }
    }

    let finger: FingerNumber;
    if (prevMidi !== null && note.midiNote === prevMidi && !isPhraseBreak) {
      // Repeated note keeps same ergonomic finger
      finger = prevFinger;
    } else if (prevMidi !== null && !isPhraseBreak) {
      const diff = note.midiNote - prevMidi;
      const mapped = mapStepToFinger(note.midiNote, anchorLow);
      // Avoid using the exact same finger on two different adjacent pitches
      if (mapped === prevFinger && diff !== 0) {
        if (hand === 'right') {
          finger = diff > 0 ? clampFinger(prevFinger + 1) : clampFinger(prevFinger - 1);
          if (finger === prevFinger) {
            // Thumb-under or crossover
            finger = diff > 0 ? 1 : 3;
            anchorLow = diff > 0 ? note.midiNote : note.midiNote - 4;
          }
        } else {
          finger = diff > 0 ? clampFinger(prevFinger - 1) : clampFinger(prevFinger + 1);
          if (finger === prevFinger) {
            finger = diff > 0 ? 3 : 5;
            anchorLow = diff > 0 ? note.midiNote - 4 : note.midiNote;
          }
        }
      } else {
        finger = mapped;
      }
    } else {
      finger = mapStepToFinger(note.midiNote, anchorLow);
    }

    result.push({
      id: `${idPrefix}-${seq++}`,
      timeBeat: Number(note.timeBeat.toFixed(4)),
      durationBeat: Number(Math.max(0.08, note.durationBeat).toFixed(4)),
      instrument: note.instrument ?? defaultInstrument,
      hand,
      finger,
      midiChannel,
      midiNote: note.midiNote,
      velocity: Math.max(0.1, Math.min(1, note.velocity)),
    });

    prevMidi = note.midiNote;
    prevFinger = finger;
    lastEndBeat = note.timeBeat + note.durationBeat;
  }

  return result;
}

/**
 * Helper to construct a Ch1VoiceMeta with consistent Sol 1 / Sol 2 / Sağ 1 / Sağ 2 metadata.
 */
export function makeCh1VoiceMeta(params: {
  voice: Ch1PercussionVoice;
  label: string;
  shortLabel: string;
  midiChannel: 1 | 2 | 3 | 4;
  midiNote: number;
  role: string;
  handSlot: HandSlot;
}): Ch1VoiceMeta {
  const slotMeta = HAND_SLOT_META[params.handSlot];
  return {
    voice: params.voice,
    label: params.label,
    shortLabel: params.shortLabel,
    midiChannel: params.midiChannel,
    midiNote: params.midiNote,
    noteName: midiNoteToName(params.midiNote),
    role: params.role,
    color: slotMeta.color,
    handSlot: params.handSlot,
    handLabel: slotMeta.label,
    handSide: slotMeta.handSide,
  };
}

/**
 * Compute comfortable piano roll bounds for a hand's events (minimum 13 semitones span).
 */
export function computeHandMidiBounds(
  events: MelodicEvent[],
  fallbackMin: number,
  fallbackMax: number
): { minMidi: number; maxMidi: number } {
  if (events.length === 0) {
    return { minMidi: fallbackMin, maxMidi: fallbackMax };
  }
  let lo = 127;
  let hi = 0;
  for (const ev of events) {
    if (ev.midiNote < lo) lo = ev.midiNote;
    if (ev.midiNote > hi) hi = ev.midiNote;
  }
  let minMidi = Math.max(24, lo - 2);
  let maxMidi = Math.min(108, hi + 2);
  if (maxMidi - minMidi < 14) {
    const pad = Math.ceil((14 - (maxMidi - minMidi)) / 2);
    minMidi = Math.max(24, minMidi - pad);
    maxMidi = Math.min(108, maxMidi + pad);
  }
  return { minMidi, maxMidi };
}

/**
 * Clean builder helper for 4-pad Ch1 and dynamic Ch2 percussion events.
 */
export class PercussionBuilder {
  public ch1: Ch1Event[] = [];
  public ch2: Ch2Event[] = [];
  private ch1Seq = 0;
  private ch2Seq = 0;
  private voiceLookup: Map<Ch1PercussionVoice, Ch1VoiceMeta>;
  private totalBeats: number;

  constructor(meta: Ch1VoiceMeta[], totalBeats: number) {
    this.voiceLookup = new Map(meta.map((m) => [m.voice, m]));
    this.totalBeats = totalBeats;
  }

  public hit1(
    voice: Ch1PercussionVoice,
    timeBeat: number,
    velocity: number,
    durationBeat = 0.25
  ): void {
    if (timeBeat < -0.0001 || timeBeat >= this.totalBeats - 0.001) return;
    const m = this.voiceLookup.get(voice);
    if (!m) return;
    this.ch1.push({
      id: `c1-${this.ch1Seq++}`,
      timeBeat: Number(timeBeat.toFixed(4)),
      durationBeat: Number(durationBeat.toFixed(4)),
      voice,
      midiChannel: m.midiChannel,
      midiNote: m.midiNote,
      velocity: Math.max(0.08, Math.min(1, velocity)),
      handSlot: m.handSlot,
    });
  }

  public hit2(
    voice: Ch2PercussionVoice,
    midiNote: number,
    timeBeat: number,
    velocity: number,
    durationBeat = 0.25
  ): void {
    if (timeBeat < -0.0001 || timeBeat >= this.totalBeats - 0.001) return;
    this.ch2.push({
      id: `c2-${this.ch2Seq++}`,
      timeBeat: Number(timeBeat.toFixed(4)),
      durationBeat: Number(durationBeat.toFixed(4)),
      voice,
      midiChannel: 5,
      midiNote,
      velocity: Math.max(0.08, Math.min(1, velocity)),
    });
  }
}

/**
 * Helper to create TrackSections cleanly from bar definitions.
 */
export function buildSections(
  beatsPerBar: number,
  defs: { id: string; label: string; subtitle: string; startBar: number; endBar: number }[]
): TrackSection[] {
  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    subtitle: d.subtitle,
    startBar: d.startBar,
    endBar: d.endBar,
    startBeat: (d.startBar - 1) * beatsPerBar,
    endBeat: d.endBar * beatsPerBar,
  }));
}
