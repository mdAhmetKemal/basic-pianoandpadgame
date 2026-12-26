import React from 'react';
import { Pause, Play, Repeat, Square } from 'lucide-react';
import {
  CompositionData,
  formatDurationSec,
  formatTimecodeDynamic,
  getSecondsPerBeat,
} from '../music/types';

interface TransportBarProps {
  composition: CompositionData;
  isPlaying: boolean;
  isLooping: boolean;
  currentTimeSec: number;
  onTogglePlay: () => void;
  onStop: () => void;
  onToggleLoop: () => void;
  onSeek: (sec: number) => void;
}

export const TransportBar: React.FC<TransportBarProps> = ({
  composition,
  isPlaying,
  isLooping,
  currentTimeSec,
  onTogglePlay,
  onStop,
  onToggleLoop,
  onSeek,
}) => {
  const secPerBeat = getSecondsPerBeat(composition.bpm);
  const beatsPerBar = composition.timeSignatureNum;
  const currentBeat = Math.min(composition.totalBeats, currentTimeSec / secPerBeat);
  const currentBar = Math.min(composition.totalBars, Math.floor(currentBeat / beatsPerBar) + 1);
  const currentBeatInBar = Math.floor(currentBeat % beatsPerBar) + 1;
  const progressPct = Math.max(0, Math.min(100, (currentTimeSec / composition.durationSec) * 100));

  const activeSection =
    composition.sections.find(
      (sec) => currentBeat >= sec.startBeat && currentBeat < sec.endBeat
    ) ?? composition.sections[composition.sections.length - 1];

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * composition.durationSec);
  };

  return (
    <div className="sticky top-0 z-30 border-b border-[#232A37] bg-[#10141C]/95 backdrop-blur-md">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Playback Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-[#E59A2E] text-[#0D1015] font-semibold text-sm hover:bg-[#F0AB46] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Duraklat' : 'Oynat'}</span>
            </button>

            <button
              type="button"
              onClick={onStop}
              aria-label="Başa sar ve durdur"
              title="Başa sar ve durdur"
              className="inline-flex items-center justify-center h-9 w-9 rounded-md bg-[#1C2330] text-[#CBD5E1] border border-[#2A3343] hover:bg-[#252F40] hover:text-[#F1F5F9] transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={onToggleLoop}
              aria-label="Döngüyü aç veya kapat"
              aria-pressed={isLooping}
              title="Döngü"
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E] ${
                isLooping
                  ? 'bg-[#1F2937] text-[#E59A2E] border-[#E59A2E]/40'
                  : 'bg-[#1C2330] text-[#94A3B8] border-[#2A3343] hover:text-[#F1F5F9]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Döngü</span>
            </button>
          </div>

          {/* Timecode & Bar/Beat Readout */}
          <div className="flex items-center gap-5 font-mono tabular-nums text-xs sm:text-sm">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[#F1F5F9] font-semibold">
                {formatTimecodeDynamic(currentTimeSec, composition.durationSec)}
              </span>
              <span className="text-[#64748B]">/</span>
              <span className="text-[#94A3B8]">
                {formatTimecodeDynamic(composition.durationSec, composition.durationSec)}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[#94A3B8]">
              <span>
                Ölçü <strong className="text-[#F1F5F9]">{currentBar}</strong>/{composition.totalBars}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Vuruş <strong className="text-[#F1F5F9]">{currentBeatInBar}</strong>/{beatsPerBar}
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs font-sans text-[#94A3B8]">
              <span className="text-[#64748B]">Bölüm:</span>
              <span className="text-[#F1F5F9] font-medium">{activeSection?.label}</span>
            </div>
          </div>

          {/* Technical Spec Line */}
          <div className="hidden xl:flex items-center gap-2.5 text-xs font-mono tabular-nums text-[#94A3B8]">
            <span>{composition.bpm} BPM</span>
            <span aria-hidden="true">·</span>
            <span>{composition.styleLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDurationSec(composition.durationSec)}</span>
            <span aria-hidden="true">·</span>
            <span>4 Ses Kanalı + Birleşik</span>
          </div>
        </div>

        {/* Interactive Scrubbing Timeline + Section Jumpers */}
        <div className="space-y-1.5">
          <div
            onClick={handleScrub}
            role="slider"
            aria-label="Parça zaman çizelgesi"
            aria-valuemin={0}
            aria-valuemax={composition.durationSec}
            aria-valuenow={Number(currentTimeSec.toFixed(2))}
            tabIndex={0}
            className="relative h-2.5 rounded-full bg-[#1C2330] border border-[#2A3343] cursor-pointer overflow-hidden"
          >
            {/* Barlines (supports both 4/4 and 3/4 meters accurately) */}
            {Array.from({ length: composition.totalBars - 1 }).map((_, idx) => {
              const leftPct = (((idx + 1) * beatsPerBar) / composition.totalBeats) * 100;
              return (
                <div
                  key={idx}
                  className="absolute top-0 bottom-0 w-px bg-[#2C3648] pointer-events-none"
                  style={{ left: `${leftPct}%` }}
                />
              );
            })}

            {/* Progress fill */}
            <div
              className="absolute top-0 bottom-0 left-0 bg-[#E59A2E] pointer-events-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Section Jump Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {composition.sections.map((sec) => {
                const isCurrent = activeSection?.id === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => onSeek(sec.startBeat * secPerBeat)}
                    className={`transition-colors cursor-pointer ${
                      isCurrent
                        ? 'text-[#E59A2E] font-medium'
                        : 'text-[#64748B] hover:text-[#CBD5E1]'
                    }`}
                  >
                    {sec.label}{' '}
                    <span className="font-mono tabular-nums opacity-75">
                      (Ö{sec.startBar}–{sec.endBar})
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="hidden md:inline font-mono tabular-nums text-[#64748B]">
              {composition.scaleShortLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
