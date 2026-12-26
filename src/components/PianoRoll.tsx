import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Hand, ZoomIn, ZoomOut } from 'lucide-react';
import {
  CompositionData,
  FINGER_LABELS_TR,
  FingerNumber,
  getSecondsPerBeat,
  isBlackKey,
  isInScale,
  MelodicEvent,
  MelodicInstrument,
  midiNoteToName,
} from '../music/types';

interface PianoRollProps {
  composition: CompositionData;
  currentTimeSec: number;
  isPlaying: boolean;
  onAuditionMelodic: (stem: 'ch3' | 'ch4', instrument: MelodicInstrument, midiNote: number) => void;
  onSeek: (sec: number) => void;
  onDownloadCh3Midi: () => void;
  onDownloadCh4Midi: () => void;
}

type RollViewMode = 'split' | 'right' | 'left';

const ROW_HEIGHT = 24;
const KEYBOARD_WIDTH = 74;

interface SingleHandRollProps {
  stem: 'ch3' | 'ch4';
  title: string;
  subtitle: string;
  accentColor: string;
  handBadgeLabel: string;
  composition: CompositionData;
  events: MelodicEvent[];
  minMidi: number;
  maxMidi: number;
  defaultInstrument: MelodicInstrument;
  zoomPxPerBeat: number;
  showFingers: boolean;
  currentBeat: number;
  isPlaying: boolean;
  selectedNoteId: string | null;
  onSelectNote: (ev: MelodicEvent) => void;
  onAudition: (stem: 'ch3' | 'ch4', instrument: MelodicInstrument, midiNote: number) => void;
  onSeek: (sec: number) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onSyncScroll: (scrollLeft: number) => void;
  onDownloadMidi: () => void;
  downloadLabel: string;
}

const SingleHandRoll: React.FC<SingleHandRollProps> = ({
  stem,
  title,
  subtitle,
  accentColor,
  handBadgeLabel,
  composition,
  events,
  minMidi,
  maxMidi,
  defaultInstrument,
  zoomPxPerBeat,
  showFingers,
  currentBeat,
  isPlaying,
  selectedNoteId,
  onSelectNote,
  onAudition,
  onSeek,
  scrollRef,
  onSyncScroll,
  onDownloadMidi,
  downloadLabel,
}) => {
  const secPerBeat = getSecondsPerBeat(composition.bpm);
  const beatsPerBar = composition.timeSignatureNum;
  const useFlatBb = composition.scalePitchClasses.includes(10);

  const pitchRows = useMemo(() => {
    const rows: number[] = [];
    for (let m = maxMidi; m >= minMidi; m--) {
      rows.push(m);
    }
    return rows;
  }, [minMidi, maxMidi]);

  const activeMidiSet = useMemo(() => {
    const active = new Set<number>();
    if (!isPlaying) return active;
    for (const ev of events) {
      if (currentBeat >= ev.timeBeat && currentBeat <= ev.timeBeat + ev.durationBeat) {
        active.add(ev.midiNote);
      }
    }
    return active;
  }, [events, currentBeat, isPlaying]);

  const gridWidth = Math.ceil(composition.totalBeats * zoomPxPerBeat);
  const gridHeight = pitchRows.length * ROW_HEIGHT;
  const playheadX = currentBeat * zoomPxPerBeat;
  const isLeft = stem === 'ch3';

  const handleGridClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const beat = Math.max(0, Math.min(composition.totalBeats, x / zoomPxPerBeat));
    onSeek(beat * secPerBeat);
  };

  return (
    <div className="rounded-lg bg-[#141922] border border-[#232A37] overflow-hidden">
      {/* Hand Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#10141C] border-b border-[#232A37]">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-bold shrink-0"
            style={{
              backgroundColor: isLeft ? 'rgba(56,189,248,0.16)' : 'rgba(229,154,46,0.18)',
              color: accentColor,
            }}
          >
            <Hand className="w-3 h-3" />
            {handBadgeLabel}
          </span>
          <h3 className="text-sm font-semibold text-[#F1F5F9] truncate">{title}</h3>
          <span className="font-mono text-[11px] text-[#94A3B8] truncate">{subtitle}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono tabular-nums text-[11px] text-[#64748B]">
            {events.length} nota · {midiNoteToName(minMidi, useFlatBb)}–
            {midiNoteToName(maxMidi, useFlatBb)}
          </span>
          <button
            type="button"
            onClick={onDownloadMidi}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded bg-[#1C2330] text-[#F1F5F9] border border-[#2A3343] hover:bg-[#252F40] text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3 h-3" style={{ color: accentColor }} />
            <span>{downloadLabel}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Keyboard + Note Canvas */}
      <div className="flex">
        {/* Sticky Left Piano Keyboard */}
        <div
          className="shrink-0 bg-[#10141C] border-r border-[#232A37] select-none"
          style={{ width: KEYBOARD_WIDTH }}
        >
          {/* Ruler corner spacer */}
          <div className="h-7 border-b border-[#232A37] px-2 flex items-center justify-between text-[10px] font-mono text-[#64748B]">
            <span>Tuş</span>
            <span>{isLeft ? 'Ch 6' : 'Ch 7'}</span>
          </div>

          <div style={{ height: gridHeight }} className="relative">
            {pitchRows.map((midi) => {
              const black = isBlackKey(midi);
              const inScale = isInScale(midi, composition.scalePitchClasses);
              const isTonic = ((midi % 12) + 12) % 12 === composition.tonicPitchClass;
              const isLit = activeMidiSet.has(midi);
              const noteName = midiNoteToName(midi, useFlatBb);

              return (
                <button
                  key={midi}
                  type="button"
                  onClick={() => onAudition(stem, defaultInstrument, midi)}
                  title={`${noteName} (MIDI ${midi}) — Tıkla ve dinle`}
                  style={{ height: ROW_HEIGHT }}
                  className={`w-full px-2 flex items-center justify-between text-[10px] font-mono border-b border-[#1D2330] transition-colors cursor-pointer ${
                    isLit
                      ? isLeft
                        ? 'bg-[#38BDF8] text-[#0D1015] font-bold'
                        : 'bg-[#E59A2E] text-[#0D1015] font-bold'
                      : black
                        ? 'bg-[#0C0F14] text-[#64748B] hover:bg-[#19202D]'
                        : 'bg-[#171D28] text-[#CBD5E1] hover:bg-[#202938]'
                  }`}
                >
                  <span className={isTonic && !isLit ? 'font-bold' : ''} style={isTonic && !isLit ? { color: accentColor } : undefined}>
                    {noteName}
                  </span>
                  {inScale && !isLit && (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: isTonic ? accentColor : '#475569' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Horizontally Scrollable Note Grid */}
        <div
          ref={scrollRef}
          onScroll={(e) => onSyncScroll(e.currentTarget.scrollLeft)}
          className="flex-1 overflow-x-auto bg-[#0D1015]"
        >
          <div style={{ width: gridWidth }}>
            {/* Bar Ruler with Section Markers */}
            <div className="relative h-7 border-b border-[#232A37] bg-[#10141C] select-none">
              {Array.from({ length: composition.totalBars }).map((_, barIdx) => {
                const startBeat = barIdx * beatsPerBar;
                const leftPx = startBeat * zoomPxPerBeat;
                const secStart = composition.sections.find((s) => s.startBar === barIdx + 1);
                return (
                  <div
                    key={barIdx}
                    className="absolute top-0 bottom-0 border-l border-[#263042] pl-1.5 flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-[#64748B] whitespace-nowrap"
                    style={{ left: leftPx }}
                  >
                    <span>Ö{barIdx + 1}</span>
                    {secStart && (
                      <span className="font-sans text-[10px] text-[#94A3B8]">
                        · {secStart.label}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Ruler playhead tip */}
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-[#F1F5F9] pointer-events-none z-20"
                style={{ left: playheadX }}
              />
            </div>

            {/* Pitch Rows + Notes */}
            <div
              onClick={handleGridClick}
              className="relative cursor-crosshair select-none"
              style={{ width: gridWidth, height: gridHeight }}
            >
              {/* Horizontal pitch lanes */}
              {pitchRows.map((midi, rowIdx) => {
                const black = isBlackKey(midi);
                const isTonic = ((midi % 12) + 12) % 12 === composition.tonicPitchClass;
                return (
                  <div
                    key={midi}
                    className="absolute left-0 right-0 border-b border-[#19202D] pointer-events-none"
                    style={{
                      top: rowIdx * ROW_HEIGHT,
                      height: ROW_HEIGHT,
                      backgroundColor: isTonic
                        ? isLeft
                          ? 'rgba(56,189,248,0.055)'
                          : 'rgba(229,154,46,0.055)'
                        : black
                          ? 'rgba(9,12,17,0.55)'
                          : 'transparent',
                    }}
                  />
                );
              })}

              {/* Vertical beat & bar lines */}
              {Array.from({ length: Math.ceil(composition.totalBeats) }).map((_, beatIdx) => {
                const isBarLine = beatIdx % beatsPerBar === 0;
                return (
                  <div
                    key={beatIdx}
                    className="absolute top-0 bottom-0 pointer-events-none"
                    style={{
                      left: beatIdx * zoomPxPerBeat,
                      width: 1,
                      backgroundColor: isBarLine ? '#283244' : '#161C27',
                    }}
                  />
                );
              })}

              {/* Note Blocks with Clear 1–5 Finger Badges */}
              {events.map((ev) => {
                const rowIdx = maxMidi - ev.midiNote;
                if (rowIdx < 0 || rowIdx >= pitchRows.length) return null;

                const leftPx = ev.timeBeat * zoomPxPerBeat;
                const widthPx = Math.max(20, ev.durationBeat * zoomPxPerBeat - 2);
                const topPx = rowIdx * ROW_HEIGHT + 2;
                const heightPx = ROW_HEIGHT - 4;
                const noteName = midiNoteToName(ev.midiNote, useFlatBb);
                const isActive =
                  isPlaying &&
                  currentBeat >= ev.timeBeat &&
                  currentBeat <= ev.timeBeat + ev.durationBeat;
                const isSelected = selectedNoteId === ev.id;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNote(ev);
                      onAudition(stem, ev.instrument, ev.midiNote);
                    }}
                    title={`${isLeft ? 'Sol El' : 'Sağ El'} · ${noteName} · Parmak ${
                      FINGER_LABELS_TR[ev.finger]
                    } · Ölçü ${Math.floor(ev.timeBeat / beatsPerBar) + 1}`}
                    className="absolute rounded-[3px] flex items-center gap-1 px-1 overflow-hidden text-left transition-colors cursor-pointer"
                    style={{
                      left: leftPx,
                      top: topPx,
                      width: widthPx,
                      height: heightPx,
                      backgroundColor: isActive ? '#F8FAFC' : accentColor,
                      color: '#0D1015',
                      boxShadow: isSelected
                        ? '0 0 0 2px #F8FAFC'
                        : isActive
                          ? `0 0 10px ${accentColor}`
                          : 'none',
                      opacity: isActive ? 1 : 0.88 + ev.velocity * 0.12,
                    }}
                  >
                    {showFingers && (
                      <span
                        className="inline-flex items-center justify-center min-w-[16px] h-[16px] rounded-[2px] bg-[#0D1015]/85 text-[#F8FAFC] font-mono text-[11px] font-bold leading-none shrink-0"
                        aria-label={`Parmak ${ev.finger}`}
                      >
                        {ev.finger}
                      </span>
                    )}
                    {widthPx >= (showFingers ? 44 : 26) && (
                      <span className="font-mono text-[10px] font-bold leading-none truncate">
                        {noteName}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Playhead Line */}
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-[#F1F5F9] pointer-events-none z-20"
                style={{ left: playheadX }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PianoRoll: React.FC<PianoRollProps> = ({
  composition,
  currentTimeSec,
  isPlaying,
  onAuditionMelodic,
  onSeek,
  onDownloadCh3Midi,
  onDownloadCh4Midi,
}) => {
  const [viewMode, setViewMode] = useState<RollViewMode>('split');
  const [showFingers, setShowFingers] = useState<boolean>(true);
  const [zoomPxPerBeat, setZoomPxPerBeat] = useState<number>(44);
  const [selectedNote, setSelectedNote] = useState<MelodicEvent | null>(null);

  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const isSyncingRef = useRef<boolean>(false);

  // Reset selection & scroll when switching songs
  useEffect(() => {
    setSelectedNote(null);
    if (rightScrollRef.current) rightScrollRef.current.scrollLeft = 0;
    if (leftScrollRef.current) leftScrollRef.current.scrollLeft = 0;
  }, [composition.id]);

  const secPerBeat = getSecondsPerBeat(composition.bpm);
  const currentBeat = currentTimeSec / secPerBeat;
  const beatsPerBar = composition.timeSignatureNum;
  const useFlatBb = composition.scalePitchClasses.includes(10);

  // Auto-follow playhead smoothly during playback
  useEffect(() => {
    if (!isPlaying) return;
    const playheadX = currentBeat * zoomPxPerBeat;
    const primary = rightScrollRef.current ?? leftScrollRef.current;
    if (!primary) return;

    const viewLeft = primary.scrollLeft;
    const viewRight = viewLeft + primary.clientWidth;
    if (playheadX > viewRight - 96 || playheadX < viewLeft) {
      const nextScroll = Math.max(0, playheadX - 110);
      isSyncingRef.current = true;
      if (rightScrollRef.current) rightScrollRef.current.scrollLeft = nextScroll;
      if (leftScrollRef.current) leftScrollRef.current.scrollLeft = nextScroll;
      window.requestAnimationFrame(() => {
        isSyncingRef.current = false;
      });
    }
  }, [currentBeat, isPlaying, zoomPxPerBeat]);

  const syncScrollFromRight = (scrollLeft: number) => {
    if (isSyncingRef.current) return;
    if (leftScrollRef.current && Math.abs(leftScrollRef.current.scrollLeft - scrollLeft) > 1) {
      isSyncingRef.current = true;
      leftScrollRef.current.scrollLeft = scrollLeft;
      window.requestAnimationFrame(() => {
        isSyncingRef.current = false;
      });
    }
  };

  const syncScrollFromLeft = (scrollLeft: number) => {
    if (isSyncingRef.current) return;
    if (rightScrollRef.current && Math.abs(rightScrollRef.current.scrollLeft - scrollLeft) > 1) {
      isSyncingRef.current = true;
      rightScrollRef.current.scrollLeft = scrollLeft;
      window.requestAnimationFrame(() => {
        isSyncingRef.current = false;
      });
    }
  };

  const fingerEntries: FingerNumber[] = [1, 2, 3, 4, 5];

  return (
    <section id="piano-roll" className="scroll-mt-32 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#F1F5F9] tracking-tight">
            03. Ayrı Sol El & Sağ El Key Piano Roll (1–5 Parmak Numaralı)
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Kanal 4 (<span className="text-[#E59A2E] font-medium">Sağ El · Melodi</span>) ve Kanal 3 (
            <span className="text-[#38BDF8] font-medium">Sol El · Bas / Eşlik</span>) ayrı klavye rulolarında senkronize kayar. Her notanın yanında önerilen 1–5 parmak numarası yer alır.
          </p>
        </div>

        {/* Toolbar: View Switcher + Finger Toggle + Zoom */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Piano Roll görünüm modu"
            className="inline-flex items-center p-0.5 rounded-md bg-[#141922] border border-[#232A37]"
          >
            {(
              [
                { id: 'split', label: 'İki El Alt Alta' },
                { id: 'right', label: 'Sadece Sağ El (K4)' },
                { id: 'left', label: 'Sadece Sol El (K3)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`h-8 px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-[#E59A2E] text-[#0D1015] font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowFingers((prev) => !prev)}
            aria-pressed={showFingers}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              showFingers
                ? 'bg-[#1C2636] text-[#F1F5F9] border-[#38BDF8]/50'
                : 'bg-[#141922] text-[#94A3B8] border-[#232A37] hover:text-[#F1F5F9]'
            }`}
          >
            <Hand className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Parmak No: {showFingers ? 'Açık' : 'Kapalı'}</span>
          </button>

          <div className="inline-flex items-center rounded-md bg-[#141922] border border-[#232A37] overflow-hidden">
            <button
              type="button"
              onClick={() => setZoomPxPerBeat((z) => Math.max(24, z - 8))}
              title="Uzaklaştır"
              aria-label="Piano Roll uzaklaştır"
              className="h-9 w-8 flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1C2330] transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-mono tabular-nums text-[11px] text-[#94A3B8] border-x border-[#232A37]">
              {Math.round((zoomPxPerBeat / 44) * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomPxPerBeat((z) => Math.min(84, z + 8))}
              title="Yakınlaştır"
              aria-label="Piano Roll yakınlaştır"
              className="h-9 w-8 flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1C2330] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Finger Legend + Selected Note Readout */}
      <div className="rounded-lg bg-[#141922] border border-[#232A37] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#CBD5E1]">
          <span className="text-[#64748B] font-sans font-medium">Parmak Rehberi:</span>
          {fingerEntries.map((num) => (
            <span key={num} className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-[2px] bg-[#0D1015] border border-[#334155] text-[#F8FAFC] font-bold text-[10px]">
                {num}
              </span>
              <span className="text-[#94A3B8]">{FINGER_LABELS_TR[num].slice(4)}</span>
            </span>
          ))}
        </div>

        <div className="font-mono tabular-nums text-[11px] text-[#94A3B8]">
          {selectedNote ? (
            <span>
              Seçili Nota:{' '}
              <strong
                style={{ color: selectedNote.hand === 'left' ? '#38BDF8' : '#E59A2E' }}
              >
                {selectedNote.hand === 'left' ? 'Sol El (K3)' : 'Sağ El (K4)'} ·{' '}
                {midiNoteToName(selectedNote.midiNote, useFlatBb)} · Parmak{' '}
                {FINGER_LABELS_TR[selectedNote.finger]}
              </strong>{' '}
              · Ölçü {Math.floor(selectedNote.timeBeat / beatsPerBar) + 1}, Vuruş{' '}
              {((selectedNote.timeBeat % beatsPerBar) + 1).toFixed(2)}
            </span>
          ) : (
            <span>Bir notaya veya sol piyano tuşuna tıklayarak sesini ve parmak numarasını incele.</span>
          )}
        </div>
      </div>

      {/* Separate Right Hand (Ch 4) and Left Hand (Ch 3) Piano Rolls */}
      <div className="space-y-4">
        {(viewMode === 'split' || viewMode === 'right') && (
          <SingleHandRoll
            stem="ch4"
            title={`Kanal 4 — ${composition.stems.ch4.title}`}
            subtitle={`MIDI Ch 7 · ${composition.stems.ch4.instrumentLabel}`}
            accentColor="#E59A2E"
            handBadgeLabel="Sağ El · Melodi"
            composition={composition}
            events={composition.ch4Events}
            minMidi={composition.rightHandMinMidi}
            maxMidi={composition.rightHandMaxMidi}
            defaultInstrument={composition.stems.ch4.instrument}
            zoomPxPerBeat={zoomPxPerBeat}
            showFingers={showFingers}
            currentBeat={currentBeat}
            isPlaying={isPlaying}
            selectedNoteId={selectedNote?.id ?? null}
            onSelectNote={setSelectedNote}
            onAudition={onAuditionMelodic}
            onSeek={onSeek}
            scrollRef={rightScrollRef}
            onSyncScroll={syncScrollFromRight}
            onDownloadMidi={onDownloadCh4Midi}
            downloadLabel="Sağ El MIDI (.mid)"
          />
        )}

        {(viewMode === 'split' || viewMode === 'left') && (
          <SingleHandRoll
            stem="ch3"
            title={`Kanal 3 — ${composition.stems.ch3.title}`}
            subtitle={`MIDI Ch 6 · ${composition.stems.ch3.instrumentLabel}`}
            accentColor="#38BDF8"
            handBadgeLabel="Sol El · Bas"
            composition={composition}
            events={composition.ch3Events}
            minMidi={composition.leftHandMinMidi}
            maxMidi={composition.leftHandMaxMidi}
            defaultInstrument={composition.stems.ch3.instrument}
            zoomPxPerBeat={zoomPxPerBeat}
            showFingers={showFingers}
            currentBeat={currentBeat}
            isPlaying={isPlaying}
            selectedNoteId={selectedNote?.id ?? null}
            onSelectNote={setSelectedNote}
            onAudition={onAuditionMelodic}
            onSeek={onSeek}
            scrollRef={leftScrollRef}
            onSyncScroll={syncScrollFromLeft}
            onDownloadMidi={onDownloadCh3Midi}
            downloadLabel="Sol El MIDI (.mid)"
          />
        )}
      </div>
    </section>
  );
};
