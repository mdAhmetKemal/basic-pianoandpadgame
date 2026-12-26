import React, { useMemo } from 'react';
import { Download, Headphones, Layers, Loader2, Volume2, VolumeX } from 'lucide-react';
import { computeStemPreviewBars } from '../music/audioEngine';
import {
  Ch1PercussionVoice,
  CompositionData,
  formatDurationSec,
  MixerState,
  StemId,
} from '../music/types';

export type MixerPreset = 'full' | 'rhythm' | 'keyboard' | 'left' | 'right';

interface StemMixerProps {
  composition: CompositionData;
  mixer: MixerState;
  levels: Record<StemId, number>;
  currentTimeSec: number;
  enabledCh1Voices: Ch1PercussionVoice[];
  busyExportId: string | null;
  onVolumeChange: (stem: StemId, volume: number) => void;
  onToggleMute: (stem: StemId) => void;
  onToggleSolo: (stem: StemId) => void;
  onApplyPreset: (preset: MixerPreset) => void;
  onSeek: (sec: number) => void;
  onDownloadStemWav: (stem: StemId) => void;
  onDownloadFullMixWav: () => void;
  onDownloadCh1Midi: () => void;
  onDownloadCh3Midi: () => void;
  onDownloadCh4Midi: () => void;
}

interface StemConfig {
  id: StemId;
  indexLabel: string;
  handTag: string;
  accentColor: string;
  midiButtonLabel?: string;
}

const STEM_CONFIGS: StemConfig[] = [
  {
    id: 'ch1',
    indexLabel: 'Kanal 01',
    handTag: 'Sol 1–2 · Sağ 1–2',
    accentColor: '#E59A2E',
    midiButtonLabel: 'MIDI',
  },
  {
    id: 'ch2',
    indexLabel: 'Kanal 02',
    handTag: 'Dinamik Eşlik',
    accentColor: '#34D399',
  },
  {
    id: 'ch3',
    indexLabel: 'Kanal 03',
    handTag: 'Sol El · Bas',
    accentColor: '#38BDF8',
    midiButtonLabel: 'Sol El MIDI',
  },
  {
    id: 'ch4',
    indexLabel: 'Kanal 04',
    handTag: 'Sağ El · Melodi',
    accentColor: '#F59E0B',
    midiButtonLabel: 'Sağ El MIDI',
  },
];

export const StemMixer: React.FC<StemMixerProps> = ({
  composition,
  mixer,
  levels,
  currentTimeSec,
  enabledCh1Voices,
  busyExportId,
  onVolumeChange,
  onToggleMute,
  onToggleSolo,
  onApplyPreset,
  onSeek,
  onDownloadStemWav,
  onDownloadFullMixWav,
  onDownloadCh1Midi,
  onDownloadCh3Midi,
  onDownloadCh4Midi,
}) => {
  const anySolo =
    mixer.ch1.soloed || mixer.ch2.soloed || mixer.ch3.soloed || mixer.ch4.soloed;

  const waveformBars = useMemo<Record<StemId, number[]>>(
    () => ({
      ch1: computeStemPreviewBars(composition, 'ch1', 56, enabledCh1Voices),
      ch2: computeStemPreviewBars(composition, 'ch2', 56),
      ch3: computeStemPreviewBars(composition, 'ch3', 56),
      ch4: computeStemPreviewBars(composition, 'ch4', 56),
    }),
    [composition, enabledCh1Voices]
  );

  const activePreset = useMemo<MixerPreset | null>(() => {
    const isAudible = (s: StemId) => !mixer[s].muted && (!anySolo || mixer[s].soloed);
    const a1 = isAudible('ch1');
    const a2 = isAudible('ch2');
    const a3 = isAudible('ch3');
    const a4 = isAudible('ch4');
    if (a1 && a2 && a3 && a4) return 'full';
    if (a1 && a2 && !a3 && !a4) return 'rhythm';
    if (!a1 && !a2 && a3 && a4) return 'keyboard';
    if (!a1 && !a2 && a3 && !a4) return 'left';
    if (!a1 && !a2 && !a3 && a4) return 'right';
    return null;
  }, [mixer, anySolo]);

  const progressRatio = Math.max(0, Math.min(1, currentTimeSec / composition.durationSec));
  const durationLabel = formatDurationSec(composition.durationSec);

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * composition.durationSec);
  };

  const handleMidiDownload = (stem: StemId) => {
    if (stem === 'ch1') onDownloadCh1Midi();
    else if (stem === 'ch3') onDownloadCh3Midi();
    else if (stem === 'ch4') onDownloadCh4Midi();
  };

  return (
    <section id="mikser" className="scroll-mt-32 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#F1F5F9] tracking-tight">
            01. Dört Kanallı Stüdyo Mikseri + Birleşik Dinleme
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Kanal 1 (4-Pad Perküsyon), Kanal 2 (Arka Fon Perküsyonu), Kanal 3 (Sol El / Bas) ve Kanal 4 (Sağ El / Melodi) bağımsız ses yollarında çalışır veya tek tıkla birleşik çalınır.
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-[#64748B]">
          44.1 kHz · 16-bit Stereo WAV · {durationLabel} · {composition.totalBars} Ölçü
        </div>
      </div>

      {/* Combined Mix & Quick Focus Listening Bar */}
      <div className="rounded-lg bg-[#141922] border border-[#232A37] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] mr-1">
            <Headphones className="w-3.5 h-3.5 text-[#E59A2E]" />
            <span>Dinleme Modu:</span>
          </span>

          {(
            [
              { id: 'full', label: 'Birleşik Tam Miks (K1–K4)' },
              { id: 'rhythm', label: 'Sadece Ritim (K1+K2)' },
              { id: 'keyboard', label: 'Sadece Klavye (K3+K4)' },
              { id: 'left', label: 'Sadece Sol El (K3)' },
              { id: 'right', label: 'Sadece Sağ El (K4)' },
            ] as const
          ).map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#E59A2E] text-[#0D1015] font-semibold'
                    : 'bg-[#1C2330] text-[#CBD5E1] border border-[#2A3343] hover:bg-[#252F40]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={busyExportId !== null}
          onClick={onDownloadFullMixWav}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#1C2330] text-[#F1F5F9] border border-[#2A3343] hover:bg-[#252F40] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          {busyExportId === 'wav-mix' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E59A2E]" />
          ) : (
            <Layers className="w-3.5 h-3.5 text-[#E59A2E]" />
          )}
          <span>Birleşik Tam Miks WAV</span>
        </button>
      </div>

      {/* 4 Independent Channel Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {STEM_CONFIGS.map((cfg) => {
          const stemMeta = composition.stems[cfg.id];
          const state = mixer[cfg.id];
          const audible = !state.muted && (!anySolo || state.soloed);
          const rms = audible ? Math.min(1, levels[cfg.id] * 2.4) : 0;
          const bars = waveformBars[cfg.id];
          const isBusyWav = busyExportId === `wav-${cfg.id}`;

          return (
            <div
              key={cfg.id}
              className={`rounded-lg bg-[#141922] border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                audible ? 'border-[#232A37]' : 'border-[#1C222E] opacity-75'
              }`}
            >
              {/* Header */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="font-mono text-[11px] font-bold uppercase tracking-wider shrink-0"
                      style={{ color: cfg.accentColor }}
                    >
                      {cfg.indexLabel}
                    </span>
                    <span className="font-mono text-[10px] text-[#64748B] truncate">
                      {cfg.id === 'ch1'
                        ? `${enabledCh1Voices.length}/4 Pad · ${cfg.handTag}`
                        : cfg.handTag}
                    </span>
                  </div>

                  {/* Mute & Solo */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleMute(cfg.id)}
                      aria-label={`${stemMeta.title} sustur`}
                      aria-pressed={state.muted}
                      className={`h-7 w-7 rounded text-xs font-mono font-semibold transition-colors cursor-pointer ${
                        state.muted
                          ? 'bg-[#F87171]/20 text-[#F87171] border border-[#F87171]/50'
                          : 'bg-[#1C2330] text-[#94A3B8] border border-[#2A3343] hover:text-[#F1F5F9]'
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSolo(cfg.id)}
                      aria-label={`${stemMeta.title} solo`}
                      aria-pressed={state.soloed}
                      className={`h-7 w-7 rounded text-xs font-mono font-semibold transition-colors cursor-pointer ${
                        state.soloed
                          ? 'bg-[#E59A2E] text-[#0D1015] border border-[#E59A2E]'
                          : 'bg-[#1C2330] text-[#94A3B8] border border-[#2A3343] hover:text-[#F1F5F9]'
                      }`}
                    >
                      S
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-semibold text-[#F1F5F9] leading-snug">
                  {stemMeta.title}
                </h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-2">
                  {stemMeta.roleDescription}
                </p>
              </div>

              {/* Interactive Waveform Timeline */}
              <div
                onClick={handleWaveformClick}
                title="Zaman çizelgesinde konuma gitmek için tıkla"
                className="relative h-14 rounded-md bg-[#0E1219] border border-[#232A37] px-2 py-1.5 flex items-end gap-[2px] cursor-pointer overflow-hidden"
              >
                {bars.map((amp, idx) => {
                  const barRatio = idx / bars.length;
                  const isPassed = barRatio <= progressRatio;
                  return (
                    <div
                      key={idx}
                      className="flex-1 rounded-[1px] transition-colors duration-75"
                      style={{
                        height: `${Math.max(10, Math.round(amp * 100))}%`,
                        backgroundColor: isPassed ? cfg.accentColor : '#2B3445',
                        opacity: audible ? (isPassed ? 0.95 : 0.72) : 0.3,
                      }}
                    />
                  );
                })}
                <div
                  className="absolute top-0 bottom-0 w-[2px] bg-[#F1F5F9] pointer-events-none"
                  style={{ left: `${progressRatio * 100}%` }}
                />
              </div>

              {/* Volume Fader + Live RMS Meter */}
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleMute(cfg.id)}
                    aria-label={state.muted ? 'Sesi aç' : 'Sesi kapat'}
                    className="text-[#94A3B8] hover:text-[#F1F5F9] transition-colors cursor-pointer"
                  >
                    {state.muted ? (
                      <VolumeX className="w-4 h-4 text-[#F87171]" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={state.volume}
                    onChange={(e) => onVolumeChange(cfg.id, Number(e.target.value))}
                    aria-label={`${stemMeta.title} ses seviyesi`}
                    className="flex-1 h-1.5 accent-[#E59A2E] bg-[#232A37] rounded-lg cursor-pointer"
                  />
                  <span className="w-9 text-right font-mono tabular-nums text-xs text-[#CBD5E1]">
                    {Math.round(state.volume * 100)}%
                  </span>
                </div>

                {/* Live Output Meter Bar */}
                <div className="h-1.5 w-full rounded-full bg-[#0E1219] overflow-hidden border border-[#1E2533]">
                  <div
                    className="h-full rounded-full transition-all duration-75"
                    style={{
                      width: `${Math.round(rms * 100)}%`,
                      backgroundColor: cfg.accentColor,
                    }}
                  />
                </div>
              </div>

              {/* Instruments & Export Actions */}
              <div className="pt-2.5 border-t border-[#232A37] space-y-2.5">
                <div className="text-[11px] text-[#64748B] truncate" title={stemMeta.instruments}>
                  {stemMeta.instruments}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyExportId !== null}
                    onClick={() => onDownloadStemWav(cfg.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md bg-[#1C2330] text-[#F1F5F9] border border-[#2A3343] hover:bg-[#252F40] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {isBusyWav ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" style={{ color: cfg.accentColor }} />
                    )}
                    <span>{isBusyWav ? 'Hazırlanıyor...' : 'WAV İndir'}</span>
                  </button>

                  {cfg.midiButtonLabel && (
                    <button
                      type="button"
                      onClick={() => handleMidiDownload(cfg.id)}
                      className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md bg-[#10141C] text-[#CBD5E1] border border-[#2A3343] hover:bg-[#1C2330] hover:text-[#F1F5F9] text-xs font-mono font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#34D399]" />
                      <span>{cfg.midiButtonLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
