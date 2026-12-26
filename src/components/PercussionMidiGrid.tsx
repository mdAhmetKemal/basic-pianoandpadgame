import React, { useEffect, useMemo, useState } from 'react';
import { Download, Hand, Power, Volume2 } from 'lucide-react';
import {
  Ch1PercussionVoice,
  CompositionData,
  getSecondsPerBeat,
  HAND_SLOT_META,
} from '../music/types';

interface PercussionMidiGridProps {
  composition: CompositionData;
  currentTimeSec: number;
  isPlaying: boolean;
  enabledVoices: Ch1PercussionVoice[];
  onToggleVoice: (voice: Ch1PercussionVoice) => void;
  onSetVoiceCount: (count: 2 | 3 | 4) => void;
  onAuditionVoice: (voice: Ch1PercussionVoice) => void;
  onSeek: (sec: number) => void;
  onDownloadCh1Midi: () => void;
}

export const PercussionMidiGrid: React.FC<PercussionMidiGridProps> = ({
  composition,
  currentTimeSec,
  isPlaying,
  enabledVoices,
  onToggleVoice,
  onSetVoiceCount,
  onAuditionVoice,
  onSeek,
  onDownloadCh1Midi,
}) => {
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [flashedPad, setFlashedPad] = useState<Ch1PercussionVoice | null>(null);

  // Reset section filter when switching songs
  useEffect(() => {
    setSectionFilter('all');
  }, [composition.id]);

  const secPerBeat = getSecondsPerBeat(composition.bpm);
  const currentBeat = currentTimeSec / secPerBeat;
  const beatsPerBar = composition.timeSignatureNum;

  const activeRange = useMemo(() => {
    if (sectionFilter === 'all') {
      return {
        startBeat: 0,
        endBeat: composition.totalBeats,
        startBar: 1,
        endBar: composition.totalBars,
      };
    }
    const found = composition.sections.find((s) => s.id === sectionFilter);
    if (!found) {
      return {
        startBeat: 0,
        endBeat: composition.totalBeats,
        startBar: 1,
        endBar: composition.totalBars,
      };
    }
    return {
      startBeat: found.startBeat,
      endBeat: found.endBeat,
      startBar: found.startBar,
      endBar: found.endBar,
    };
  }, [composition, sectionFilter]);

  const visibleSpanBeats = Math.max(1, activeRange.endBeat - activeRange.startBeat);
  const visibleBarsCount = Math.max(1, Math.round(visibleSpanBeats / beatsPerBar));

  const visibleEvents = useMemo(
    () =>
      composition.ch1Events.filter(
        (ev) => ev.timeBeat >= activeRange.startBeat - 0.001 && ev.timeBeat < activeRange.endBeat
      ),
    [composition.ch1Events, activeRange]
  );

  const enabledSet = useMemo(() => new Set<Ch1PercussionVoice>(enabledVoices), [enabledVoices]);

  const totalHitsByVoice = useMemo(() => {
    const counts = new Map<Ch1PercussionVoice, number>();
    for (const meta of composition.ch1VoiceMeta) {
      counts.set(meta.voice, 0);
    }
    for (const ev of composition.ch1Events) {
      counts.set(ev.voice, (counts.get(ev.voice) ?? 0) + 1);
    }
    return counts;
  }, [composition.ch1Events, composition.ch1VoiceMeta]);

  const activePlaybackVoices = useMemo(() => {
    const active = new Set<Ch1PercussionVoice>();
    if (!isPlaying) return active;
    for (const ev of composition.ch1Events) {
      if (!enabledSet.has(ev.voice)) continue;
      if (currentBeat >= ev.timeBeat - 0.04 && currentBeat <= ev.timeBeat + 0.24) {
        active.add(ev.voice);
      }
    }
    return active;
  }, [composition.ch1Events, currentBeat, isPlaying, enabledSet]);

  const handlePadClick = (voice: Ch1PercussionVoice) => {
    onAuditionVoice(voice);
    setFlashedPad(voice);
    window.setTimeout(() => {
      setFlashedPad((prev) => (prev === voice ? null : prev));
    }, 180);
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const beat = activeRange.startBeat + ratio * visibleSpanBeats;
    onSeek(beat * secPerBeat);
  };

  const playheadInWindow =
    currentBeat >= activeRange.startBeat && currentBeat <= activeRange.endBeat;
  const playheadPct = ((currentBeat - activeRange.startBeat) / visibleSpanBeats) * 100;

  const activeCount = enabledVoices.length;

  return (
    <section id="perkusyon-midi" className="scroll-mt-32 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#F1F5F9] tracking-tight">
            02. Kanal 1 — Melodics 4-Pad Perküsyon & MIDI Haritası
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Sol El (<span className="text-[#38BDF8] font-medium">Sol 1 · Sol 2</span>) ve Sağ El (
            <span className="text-[#E59A2E] font-medium">Sağ 1 · Sağ 2</span>) işaretli 4 öğretici pad. Enstrüman sayısını 1–4 arasında açıp kapatabilir, padlere tıklayıp sesini test edebilirsin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Aktif pad sayısı seçimi"
            className="inline-flex items-center p-0.5 rounded-md bg-[#141922] border border-[#232A37]"
          >
            {([2, 3, 4] as const).map((count) => {
              const isSelected = activeCount === count;
              const label =
                count === 2 ? '2 Pad (Temel)' : count === 3 ? '3 Pad (Orta)' : '4 Pad (Tam)';
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onSetVoiceCount(count)}
                  className={`h-8 px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#E59A2E] text-[#0D1015] font-semibold'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onDownloadCh1Midi}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md bg-[#1C2330] text-[#F1F5F9] border border-[#2A3343] hover:bg-[#252F40] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
          >
            <Download className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Kanal 1 MIDI İndir ({activeCount} Pad)</span>
          </button>
        </div>
      </div>

      {/* Melodics-Inspired 4-Pad Interactive Hand Deck */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {composition.ch1VoiceMeta.map((meta) => {
          const isEnabled = enabledSet.has(meta.voice);
          const isLeft = meta.handSide === 'left';
          const handColor = isLeft ? '#38BDF8' : '#E59A2E';
          const slotInfo = HAND_SLOT_META[meta.handSlot];
          const isLit = flashedPad === meta.voice || activePlaybackVoices.has(meta.voice);
          const hitCount = totalHitsByVoice.get(meta.voice) ?? 0;

          return (
            <div
              key={meta.voice}
              className={`rounded-lg border transition-all duration-100 p-3.5 flex flex-col justify-between gap-3 ${
                isEnabled
                  ? 'bg-[#141922] border-[#2A3343]'
                  : 'bg-[#10141C] border-[#1F2532] opacity-55'
              }`}
              style={
                isLit && isEnabled
                  ? {
                      borderColor: handColor,
                      boxShadow: `0 0 0 1px ${handColor}80, inset 0 0 24px ${handColor}28`,
                      backgroundColor: '#192231',
                    }
                  : undefined
              }
            >
              {/* Pad Header: Turkish Hand Slot Badge + Enable/Disable Switch */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-bold tracking-wide shrink-0"
                    style={{
                      backgroundColor: isLeft ? 'rgba(56,189,248,0.16)' : 'rgba(229,154,46,0.18)',
                      color: handColor,
                    }}
                  >
                    <Hand className="w-3 h-3" />
                    {meta.handLabel}
                  </span>
                  <span className="text-[11px] text-[#64748B] truncate">{slotInfo.fingerHint}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleVoice(meta.voice)}
                  disabled={isEnabled && activeCount <= 1}
                  title={
                    isEnabled && activeCount <= 1
                      ? 'En az 1 perküsyon kanalı aktif kalmalıdır'
                      : isEnabled
                        ? 'Bu enstrümanı pasif yap'
                        : 'Bu enstrümanı aktif yap'
                  }
                  aria-label={`${meta.label} (${meta.handLabel}) ${isEnabled ? 'pasif yap' : 'aktif yap'}`}
                  aria-pressed={isEnabled}
                  className={`inline-flex items-center gap-1 h-7 px-2 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isEnabled
                      ? 'bg-[#1C2636] text-[#F1F5F9] border border-[#334155] hover:bg-[#243247]'
                      : 'bg-[#141922] text-[#64748B] border border-[#232A37] hover:text-[#CBD5E1]'
                  }`}
                >
                  <Power className="w-3 h-3" />
                  <span>{isEnabled ? 'Açık' : 'Kapalı'}</span>
                </button>
              </div>

              {/* Tactile Audition Pad Button */}
              <button
                type="button"
                onClick={() => handlePadClick(meta.voice)}
                className="w-full text-left rounded-md bg-[#0E1219] border border-[#232A37] hover:border-[#3A465C] active:scale-[0.985] px-3 py-2.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F1F5F9] truncate">
                    {meta.label}
                  </span>
                  <Volume2 className="w-3.5 h-3.5 shrink-0" style={{ color: handColor }} />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-[#94A3B8]">
                  <span>
                    MIDI Ch {meta.midiChannel} · {meta.noteName}
                  </span>
                  <span className="text-[#64748B]">{hitCount} vuruş</span>
                </div>
              </button>

              <p className="text-[11px] text-[#94A3B8] leading-snug">{meta.role}</p>
            </div>
          );
        })}
      </div>

      {/* 4-Lane Percussion MIDI Map */}
      <div className="rounded-lg bg-[#141922] border border-[#232A37] overflow-hidden">
        {/* Section Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#232A37] bg-[#10141C]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSectionFilter('all')}
              className={`h-7 px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                sectionFilter === 'all'
                  ? 'bg-[#E59A2E] text-[#0D1015] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1C2330]'
              }`}
            >
              Tümü (Ölçü 1–{composition.totalBars})
            </button>
            {composition.sections.map((sec) => {
              const active = sectionFilter === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSectionFilter(sec.id)}
                  className={`h-7 px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#E59A2E] text-[#0D1015] font-semibold'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1C2330]'
                  }`}
                >
                  {sec.label} ({sec.startBar}–{sec.endBar})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-[#94A3B8]">
            <span className="text-[#38BDF8]">Sol El: Sol 1 / Sol 2</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#E59A2E]">Sağ El: Sağ 1 / Sağ 2</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#64748B]">{visibleEvents.length} görünür vuruş</span>
          </div>
        </div>

        {/* Bar Ruler */}
        <div className="flex border-b border-[#232A37] bg-[#0F131B]">
          <div className="w-56 sm:w-64 shrink-0 px-4 py-2 text-[11px] font-mono text-[#64748B] border-r border-[#232A37]">
            El İşareti · Enstrüman · Ch
          </div>
          <div className="relative flex-1 h-7">
            {Array.from({ length: visibleBarsCount }).map((_, idx) => {
              const barNum = activeRange.startBar + idx;
              const leftPct = ((idx * beatsPerBar) / visibleSpanBeats) * 100;
              return (
                <div
                  key={barNum}
                  className="absolute top-0 bottom-0 border-l border-[#232A37] pl-1.5 flex items-center text-[10px] font-mono tabular-nums text-[#64748B]"
                  style={{ left: `${leftPct}%` }}
                >
                  Ö{barNum}
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 Percussion Lanes */}
        <div className="divide-y divide-[#232A37]">
          {composition.ch1VoiceMeta.map((meta) => {
            const laneEvents = visibleEvents.filter((ev) => ev.voice === meta.voice);
            const isEnabled = enabledSet.has(meta.voice);
            const isLeft = meta.handSide === 'left';
            const laneColor = isLeft ? '#38BDF8' : '#E59A2E';

            return (
              <div
                key={meta.voice}
                className={`flex items-stretch transition-opacity ${
                  isEnabled ? 'opacity-100' : 'opacity-40'
                }`}
              >
                {/* Left Lane Header */}
                <div className="w-56 sm:w-64 shrink-0 px-3.5 py-2.5 border-r border-[#232A37] bg-[#121720] flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className="inline-flex items-center justify-center min-w-[46px] px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0"
                      style={{
                        backgroundColor: isLeft
                          ? 'rgba(56,189,248,0.18)'
                          : 'rgba(229,154,46,0.18)',
                        color: laneColor,
                      }}
                    >
                      {meta.handLabel}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F1F5F9] truncate">
                        {meta.label}
                      </div>
                      <div className="font-mono text-[10px] text-[#64748B] truncate">
                        Ch {meta.midiChannel} · {meta.noteName} ({meta.midiNote})
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePadClick(meta.voice)}
                    title={`${meta.label} sesini dinle`}
                    aria-label={`${meta.label} sesini dinle`}
                    className="w-7 h-7 rounded-md bg-[#1C2330] border border-[#2A3343] flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#252F40] transition-colors shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Right Lane Hit Timeline */}
                <div
                  onClick={handleTrackClick}
                  className="relative flex-1 min-h-[54px] bg-[#0F131B] cursor-pointer select-none overflow-hidden"
                >
                  {/* Barlines & Beat Subdivisions */}
                  {Array.from({ length: visibleBarsCount }).map((_, idx) => {
                    const leftPct = ((idx * beatsPerBar) / visibleSpanBeats) * 100;
                    return (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 w-px bg-[#232A37] pointer-events-none"
                        style={{ left: `${leftPct}%` }}
                      />
                    );
                  })}

                  {/* Hit Blocks */}
                  {laneEvents.map((ev) => {
                    const leftPct =
                      ((ev.timeBeat - activeRange.startBeat) / visibleSpanBeats) * 100;
                    const widthPct = Math.max(
                      0.85,
                      (Math.min(ev.durationBeat, 0.48) / visibleSpanBeats) * 100
                    );
                    const isHitActive =
                      isPlaying &&
                      isEnabled &&
                      currentBeat >= ev.timeBeat - 0.03 &&
                      currentBeat <= ev.timeBeat + 0.22;
                    const heightPct = 36 + ev.velocity * 50;

                    return (
                      <div
                        key={ev.id}
                        title={`${meta.handLabel} · ${meta.label} · Ölçü ${
                          Math.floor(ev.timeBeat / beatsPerBar) + 1
                        }, Vuruş ${((ev.timeBeat % beatsPerBar) + 1).toFixed(2)} · Şiddet ${Math.round(
                          ev.velocity * 100
                        )}%`}
                        className="absolute bottom-1.5 rounded-[2px] pointer-events-none transition-transform duration-75"
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          height: `${heightPct}%`,
                          backgroundColor: isHitActive ? '#F8FAFC' : laneColor,
                          opacity: isHitActive ? 1 : 0.45 + ev.velocity * 0.55,
                          transform: isHitActive ? 'scaleY(1.12)' : 'scaleY(1)',
                          transformOrigin: 'bottom',
                        }}
                      />
                    );
                  })}

                  {/* Playhead */}
                  {playheadInWindow && (
                    <div
                      className="absolute top-0 bottom-0 w-[2px] bg-[#F1F5F9] pointer-events-none z-10"
                      style={{ left: `${playheadPct}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
