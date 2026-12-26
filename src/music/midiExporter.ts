import { Ch1PercussionVoice, CompositionData } from './types';

const PPQ = 480; // Standard 480 ticks per quarter note

interface RawMidiEvent {
  tick: number;
  order: number;
  bytes: number[];
}

function writeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const bytes: number[] = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function uint16BE(v: number): number[] {
  return [(v >> 8) & 0xff, v & 0xff];
}

function uint32BE(v: number): number[] {
  return [(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff];
}

function textMetaEvent(metaType: number, text: string): number[] {
  const clean = text
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C');
  const chars = Array.from(clean).map((c) => c.charCodeAt(0) & 0x7f);
  return [0xff, metaType, ...writeVarLen(chars.length), ...chars];
}

function buildTrackChunk(events: RawMidiEvent[], endTick: number): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick || a.order - b.order);

  const trackBytes: number[] = [];
  let lastTick = 0;

  for (const ev of sorted) {
    const tick = Math.max(lastTick, Math.round(ev.tick));
    const delta = tick - lastTick;
    trackBytes.push(...writeVarLen(delta), ...ev.bytes);
    lastTick = tick;
  }

  const finalTick = Math.max(lastTick, Math.round(endTick));
  trackBytes.push(...writeVarLen(finalTick - lastTick), 0xff, 0x2f, 0x00);

  return [0x4d, 0x54, 0x72, 0x6b, ...uint32BE(trackBytes.length), ...trackBytes];
}

function buildTempoTrack(comp: CompositionData, trackTitle: string): number[] {
  const mpqn = Math.round(60_000_000 / comp.bpm);
  const endTick = Math.round(comp.totalBeats * PPQ);

  const events: RawMidiEvent[] = [
    { tick: 0, order: 0, bytes: textMetaEvent(0x03, trackTitle) },
    {
      tick: 0,
      order: 1,
      bytes: [0xff, 0x58, 0x04, comp.timeSignatureNum, 0x02, 0x18, 0x08],
    },
    {
      tick: 0,
      order: 2,
      bytes: [0xff, 0x51, 0x03, (mpqn >> 16) & 0xff, (mpqn >> 8) & 0xff, mpqn & 0xff],
    },
  ];

  // Add MIDI section markers
  for (const sec of comp.sections) {
    events.push({
      tick: Math.round(sec.startBeat * PPQ),
      order: 3,
      bytes: textMetaEvent(0x06, `${sec.label} - ${sec.subtitle}`),
    });
  }

  return buildTrackChunk(events, endTick);
}

function buildCh1VoiceTrack(comp: CompositionData, voiceIndex: number): number[] {
  const meta = comp.ch1VoiceMeta[voiceIndex];
  const ch0 = meta.midiChannel - 1; // MIDI Ch 1..4 -> 0..3
  const endTick = Math.round(comp.totalBeats * PPQ);

  const events: RawMidiEvent[] = [
    {
      tick: 0,
      order: 0,
      bytes: textMetaEvent(
        0x03,
        `Ch${meta.midiChannel} [${meta.handLabel}] - ${meta.label} (${meta.noteName})`
      ),
    },
  ];

  for (const ev of comp.ch1Events) {
    if (ev.voice !== meta.voice) continue;
    const startTick = Math.round(ev.timeBeat * PPQ);
    const stopTick = Math.min(endTick, Math.round((ev.timeBeat + ev.durationBeat) * PPQ));
    const vel = Math.max(1, Math.min(127, Math.round(ev.velocity * 127)));

    events.push({
      tick: startTick,
      order: 20,
      bytes: [0x90 | ch0, ev.midiNote & 0x7f, vel],
    });
    events.push({
      tick: Math.max(startTick + 1, stopTick),
      order: 10,
      bytes: [0x80 | ch0, ev.midiNote & 0x7f, 0x00],
    });
  }

  return buildTrackChunk(events, endTick);
}

function buildCh2Track(comp: CompositionData): number[] {
  const ch0 = 4; // MIDI Channel 5 (Arka Fon Perküsyon)
  const endTick = Math.round(comp.totalBeats * PPQ);

  const events: RawMidiEvent[] = [
    {
      tick: 0,
      order: 0,
      bytes: textMetaEvent(0x03, comp.stems.ch2.midiTrackName),
    },
  ];

  for (const ev of comp.ch2Events) {
    const startTick = Math.round(ev.timeBeat * PPQ);
    const stopTick = Math.min(endTick, Math.round((ev.timeBeat + ev.durationBeat) * PPQ));
    const vel = Math.max(1, Math.min(127, Math.round(ev.velocity * 127)));

    events.push({
      tick: startTick,
      order: 20,
      bytes: [0x90 | ch0, ev.midiNote & 0x7f, vel],
    });
    events.push({
      tick: Math.max(startTick + 1, stopTick),
      order: 10,
      bytes: [0x80 | ch0, ev.midiNote & 0x7f, 0x00],
    });
  }

  return buildTrackChunk(events, endTick);
}

function buildMelodicChannelTrack(comp: CompositionData, stem: 'ch3' | 'ch4'): number[] {
  const isLeft = stem === 'ch3';
  const ch0 = isLeft ? 5 : 6; // MIDI Ch 6 (Sol El / Bas), Ch 7 (Sağ El / Melodi)
  const meta = isLeft ? comp.stems.ch3 : comp.stems.ch4;
  const noteEvents = isLeft ? comp.ch3Events : comp.ch4Events;
  const endTick = Math.round(comp.totalBeats * PPQ);

  const events: RawMidiEvent[] = [
    { tick: 0, order: 0, bytes: textMetaEvent(0x03, meta.midiTrackName) },
    { tick: 0, order: 5, bytes: [0xc0 | ch0, meta.midiProgram & 0x7f] },
  ];

  for (const ev of noteEvents) {
    const startTick = Math.round(ev.timeBeat * PPQ);
    const stopTick = Math.min(endTick, Math.round((ev.timeBeat + ev.durationBeat) * PPQ));
    const vel = Math.max(1, Math.min(127, Math.round(ev.velocity * 127)));

    // Embed ergonomic finger number as non-intrusive MIDI text meta tag (`LH:5` / `RH:3`)
    events.push({
      tick: startTick,
      order: 15,
      bytes: textMetaEvent(0x01, `${isLeft ? 'LH' : 'RH'}:${ev.finger}`),
    });
    events.push({
      tick: startTick,
      order: 20,
      bytes: [0x90 | ch0, ev.midiNote & 0x7f, vel],
    });
    events.push({
      tick: Math.max(startTick + 1, stopTick),
      order: 10,
      bytes: [0x80 | ch0, ev.midiNote & 0x7f, 0x00],
    });
  }

  return buildTrackChunk(events, endTick);
}

function assembleSmfType1(tracks: number[][]): Uint8Array {
  const header: number[] = [
    0x4d, 0x54, 0x68, 0x64,
    ...uint32BE(6),
    ...uint16BE(1),
    ...uint16BE(tracks.length),
    ...uint16BE(PPQ),
  ];

  const totalLen = header.length + tracks.reduce((sum, t) => sum + t.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;

  out.set(header, offset);
  offset += header.length;

  for (const track of tracks) {
    out.set(track, offset);
    offset += track.length;
  }

  return out;
}

export function buildCh1PercussionMidi(
  comp: CompositionData,
  enabledVoices?: Ch1PercussionVoice[]
): Uint8Array {
  const filterSet = enabledVoices ? new Set(enabledVoices) : null;
  const tracks: number[][] = [buildTempoTrack(comp, comp.stems.ch1.midiTrackTitle)];
  comp.ch1VoiceMeta.forEach((m, idx) => {
    if (!filterSet || filterSet.has(m.voice)) {
      tracks.push(buildCh1VoiceTrack(comp, idx));
    }
  });
  return assembleSmfType1(tracks);
}

export function buildCh3LeftHandMidi(comp: CompositionData): Uint8Array {
  return assembleSmfType1([
    buildTempoTrack(comp, comp.stems.ch3.midiTrackTitle),
    buildMelodicChannelTrack(comp, 'ch3'),
  ]);
}

export function buildCh4RightHandMidi(comp: CompositionData): Uint8Array {
  return assembleSmfType1([
    buildTempoTrack(comp, comp.stems.ch4.midiTrackTitle),
    buildMelodicChannelTrack(comp, 'ch4'),
  ]);
}

export function buildFullSongMidi(comp: CompositionData): Uint8Array {
  const tracks: number[][] = [buildTempoTrack(comp, comp.stems.fullMidiTitle)];
  comp.ch1VoiceMeta.forEach((_, idx) => {
    tracks.push(buildCh1VoiceTrack(comp, idx));
  });
  tracks.push(buildCh2Track(comp));
  tracks.push(buildMelodicChannelTrack(comp, 'ch3'));
  tracks.push(buildMelodicChannelTrack(comp, 'ch4'));
  return assembleSmfType1(tracks);
}
