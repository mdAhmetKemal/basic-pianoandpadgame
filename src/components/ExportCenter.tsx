import React from 'react';
import { Archive, Download, FileAudio2, Loader2 } from 'lucide-react';
import { getSf2CatalogSummary } from '../music/sf2Exporter';
import {
  Ch1PercussionVoice,
  CompositionData,
  formatDurationSec,
  StemId,
} from '../music/types';

interface ExportCenterProps {
  composition: CompositionData;
  enabledCh1Voices: Ch1PercussionVoice[];
  busyExportId: string | null;
  zipProgressLabel: string | null;
  sf2ProgressLabel: string | null;
  onDownloadStemWav: (stem: StemId) => void;
  onDownloadFullMixWav: () => void;
  onDownloadCh1Midi: () => void;
  onDownloadCh3Midi: () => void;
  onDownloadCh4Midi: () => void;
  onDownloadFullMidi: () => void;
  onDownloadAllZip: () => void;
  onDownloadSf2: () => void;
  onDownloadSf2BundleZip: () => void;
}

interface ExportRow {
  id: string;
  filename: string;
  title: string;
  category: 'Ses (WAV)' | 'MIDI (.mid)';
  spec: string;
  channels: string;
  onDownload: () => void;
}

export const ExportCenter: React.FC<ExportCenterProps> = ({
  composition,
  enabledCh1Voices,
  busyExportId,
  zipProgressLabel,
  sf2ProgressLabel,
  onDownloadStemWav,
  onDownloadFullMixWav,
  onDownloadCh1Midi,
  onDownloadCh3Midi,
  onDownloadCh4Midi,
  onDownloadFullMidi,
  onDownloadAllZip,
  onDownloadSf2,
  onDownloadSf2BundleZip,
}) => {
  const sf2Catalog = getSf2CatalogSummary();
  const durationLabel = formatDurationSec(composition.durationSec);
  const enabledSet = new Set(enabledCh1Voices);
  const activeVoiceMeta = composition.ch1VoiceMeta.filter((v) => enabledSet.has(v.voice));
  const activeCh1Hits = composition.ch1Events.filter((ev) => enabledSet.has(ev.voice)).length;

  const ch1ChannelSummary = activeVoiceMeta
    .map((v) => `${v.handLabel} · Ch ${v.midiChannel}: ${v.shortLabel} (${v.noteName})`)
    .join(' · ');

  const rows: ExportRow[] = [
    {
      id: 'wav-ch1',
      filename: composition.stems.ch1.wavFilename,
      title: `Kanal 1 — ${composition.stems.ch1.title} (4-Pad Öğretici Perküsyon)`,
      category: 'Ses (WAV)',
      spec: `44.1 kHz · 16-bit Stereo · ${durationLabel}`,
      channels: `Aktif ${activeVoiceMeta.length}/4 pad (${activeVoiceMeta
        .map((v) => `${v.handLabel}: ${v.shortLabel}`)
        .join(', ')})`,
      onDownload: () => onDownloadStemWav('ch1'),
    },
    {
      id: 'wav-ch2',
      filename: composition.stems.ch2.wavFilename,
      title: `Kanal 2 — ${composition.stems.ch2.title} (Arka Fon Eşlik)`,
      category: 'Ses (WAV)',
      spec: `44.1 kHz · 16-bit Stereo · ${durationLabel}`,
      channels: composition.stems.ch2.instruments,
      onDownload: () => onDownloadStemWav('ch2'),
    },
    {
      id: 'wav-ch3',
      filename: composition.stems.ch3.wavFilename,
      title: `Kanal 3 — ${composition.stems.ch3.title} (Sol El / Bas)`,
      category: 'Ses (WAV)',
      spec: `44.1 kHz · 16-bit Stereo · ${durationLabel}`,
      channels: `${composition.stems.ch3.instrumentLabel} · ${composition.ch3Events.length} nota`,
      onDownload: () => onDownloadStemWav('ch3'),
    },
    {
      id: 'wav-ch4',
      filename: composition.stems.ch4.wavFilename,
      title: `Kanal 4 — ${composition.stems.ch4.title} (Sağ El / Melodi)`,
      category: 'Ses (WAV)',
      spec: `44.1 kHz · 16-bit Stereo · ${durationLabel}`,
      channels: `${composition.stems.ch4.instrumentLabel} · ${composition.ch4Events.length} nota`,
      onDownload: () => onDownloadStemWav('ch4'),
    },
    {
      id: 'wav-mix',
      filename: composition.stems.mixWavFilename,
      title: 'Birleşik Tam Miks — Tüm 4 Kanal Birleşik',
      category: 'Ses (WAV)',
      spec: `44.1 kHz · 16-bit Stereo · ${durationLabel}`,
      channels: 'Kanal 1 + Kanal 2 + Kanal 3 (Sol El) + Kanal 4 (Sağ El) referans miksi',
      onDownload: onDownloadFullMixWav,
    },
    {
      id: 'midi-ch1',
      filename: composition.stems.ch1.midiFilename,
      title: `Kanal 1 MIDI — ${activeVoiceMeta.length} Aktif Perküsyon Pad Kanalı`,
      category: 'MIDI (.mid)',
      spec: `SMF Type 1 · 480 PPQ · ${composition.bpm} BPM · ${activeCh1Hits} vuruş`,
      channels: ch1ChannelSummary,
      onDownload: onDownloadCh1Midi,
    },
    {
      id: 'midi-ch3',
      filename: composition.stems.ch3.midiFilename,
      title: 'Kanal 3 MIDI — Sol El / Bas Piano Roll (1–5 Parmak Etiketli)',
      category: 'MIDI (.mid)',
      spec: `SMF Type 1 · 480 PPQ · ${composition.bpm} BPM · ${composition.ch3Events.length} nota`,
      channels: `MIDI Ch 6: ${composition.stems.ch3.instrumentLabel} (LH:1–5 parmak verisi dahil)`,
      onDownload: onDownloadCh3Midi,
    },
    {
      id: 'midi-ch4',
      filename: composition.stems.ch4.midiFilename,
      title: 'Kanal 4 MIDI — Sağ El / Melodi Piano Roll (1–5 Parmak Etiketli)',
      category: 'MIDI (.mid)',
      spec: `SMF Type 1 · 480 PPQ · ${composition.bpm} BPM · ${composition.ch4Events.length} nota`,
      channels: `MIDI Ch 7: ${composition.stems.ch4.instrumentLabel} (RH:1–5 parmak verisi dahil)`,
      onDownload: onDownloadCh4Midi,
    },
    {
      id: 'midi-full',
      filename: composition.stems.fullMidiFilename,
      title: 'Birleşik Tam Parça MIDI — Tüm 4 Kanal Çok Kanallı MIDI',
      category: 'MIDI (.mid)',
      spec: `SMF Type 1 · 480 PPQ · ${composition.bpm} BPM · ${durationLabel}`,
      channels: 'MIDI Ch 1–4 (K1 4-Pad) · Ch 5 (K2 Eşlik) · Ch 6 (Sol El) · Ch 7 (Sağ El)',
      onDownload: onDownloadFullMidi,
    },
  ];

  const isZipBusy = busyExportId === 'zip-all';
  const isSf2Busy = busyExportId === 'sf2-single';
  const isSf2ZipBusy = busyExportId === 'sf2-zip';

  return (
    <section id="disa-aktarim" className="scroll-mt-32 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#F1F5F9] tracking-tight">
            04. Ses (WAV), MIDI ve SoundFont (.SF2) Dışa Aktarım Merkezi
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Aktif dersin tüm 4 kanalı + birleşik miksi aynı {composition.bpm} BPM ({durationLabel}) ızgarasından üretilir; Unity, Godot, Unreal veya DAW ortamına sıfır kayma ile aktarılabilir.
          </p>
        </div>

        <button
          type="button"
          disabled={busyExportId !== null}
          onClick={onDownloadAllZip}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[#E59A2E] text-[#0D1015] font-semibold text-sm hover:bg-[#F0AB46] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
        >
          {isZipBusy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Archive className="w-4 h-4" />
          )}
          <span>{zipProgressLabel ?? 'Tüm Paketi İndir (.zip — 5 WAV + 4 MIDI)'}</span>
        </button>
      </div>

      <div className="rounded-lg bg-[#141922] border border-[#232A37] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#10141C] border-b border-[#232A37] text-[11px] font-medium text-[#94A3B8]">
                <th className="py-3 px-4">Dosya & Açıklama</th>
                <th className="py-3 px-4 whitespace-nowrap">Tür</th>
                <th className="py-3 px-4 whitespace-nowrap">Kanal / İçerik</th>
                <th className="py-3 px-4 whitespace-nowrap">Teknik Özellik</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232A37] text-sm">
              {rows.map((row) => {
                const isBusy = busyExportId === row.id;
                const isMidi = row.category === 'MIDI (.mid)';

                return (
                  <tr key={row.id} className="hover:bg-[#19202D] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#F1F5F9]">{row.title}</div>
                      <div className="font-mono text-xs text-[#64748B] mt-0.5">
                        {row.filename}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-mono font-medium ${
                          isMidi ? 'text-[#34D399]' : 'text-[#E59A2E]'
                        }`}
                      >
                        {row.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#CBD5E1] min-w-[230px]">
                      {row.channels}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#94A3B8] whitespace-nowrap">
                      {row.spec}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyExportId !== null}
                        onClick={row.onDownload}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#1C2330] text-[#F1F5F9] border border-[#2A3343] hover:bg-[#252F40] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{isBusy ? 'Hazırlanıyor...' : 'İndir'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unified 15-Lesson SoundFont 2.01 (.sf2) Export Panel */}
      <div className="rounded-lg bg-[#141922] border border-[#232A37] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <FileAudio2 className="w-4 h-4 text-[#E59A2E] shrink-0" />
              <h3 className="text-base font-semibold text-[#F1F5F9]">
                15 Ders Tüm Sesler Paketi — SoundFont 2.01 (.sf2)
              </h3>
              <span className="font-mono text-xs text-[#34D399]">
                SF2 · 44.1 kHz 16-bit PCM
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed max-w-3xl">
              Ders 1’den Ders 15’e kadar tüm Bağlama, Ud, Electro/Rave/Goa synth’ler, TB-303 acid baslar, Fars metal gitarları, klasik konser piyanosu, Dönence Anadolu rock klavye org, Flower in a Hurricane synth-rock seti ve {sf2Catalog.totalPercussionVoices} perküsyon sesini (4-pad genişletilmiş setler dahil) tek bir standart SoundFont dosyasında toplar. FluidSynth, FL Studio, MuseScore, Ableton, Polyphone, Godot ve Unity ile doğrudan uyumludur.
            </p>
            <div className="font-mono tabular-nums text-[11px] text-[#64748B] pt-0.5">
              {sf2Catalog.filename} · {sf2Catalog.totalMelodicInstruments} Melodik Enstrüman +{' '}
              {sf2Catalog.totalPercussionVoices} Perküsyon Sesi · {sf2Catalog.totalPresets} Preset
              (Bank 0 + Bank 128)
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={busyExportId !== null}
              onClick={onDownloadSf2}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-[#E59A2E] text-[#0D1015] font-semibold text-xs hover:bg-[#F0AB46] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
            >
              {isSf2Busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {isSf2Busy && sf2ProgressLabel
                  ? sf2ProgressLabel
                  : '15 Ders SoundFont İndir (.sf2)'}
              </span>
            </button>

            <button
              type="button"
              disabled={busyExportId !== null}
              onClick={onDownloadSf2BundleZip}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md bg-[#1C2330] text-[#F1F5F9] border border-[#2A3343] hover:bg-[#252F40] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
            >
              {isSf2ZipBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
              <span>
                {isSf2ZipBusy && sf2ProgressLabel
                  ? sf2ProgressLabel
                  : 'SF2 + Preset Haritası (.zip)'}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#232A37] text-xs">
          <div className="space-y-1">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Bank 0 · Melodik Enstrümanlar (Prog 0–18 + GM Uyumlu)
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">
              0: Bağlama · 1: Ud · 2: Electro Lead · 3: French Bass · 4: Rave Supersaw · 5: TB-303 Acid · 6: Arcade Brass · 7: EBM Bass · 8: New Beat Lead · 9: Phrygian Bass · 10: Goa Lead · 11: Sweeping 303 · 12: Persian Metal Guitar · 13: Drop-F# Chug · 14: Concert Piano · 15: Piano Left Hand · 16: Acoustic Guitar · 17: Anatolian Organ · 18: Acoustic Bass
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Bank 128 · Davul & Perküsyon Kitleri (Prog 0–10 · Bank 0: 110–120)
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">
              0: Tüm 15 Ders Master Kit ({sf2Catalog.totalPercussionVoices} ses) · 1: Anadolu Darbuka/Slap/Davul · 2: Hurricane Electro + Clap · 3: Reptile 909 + Closed Hat · 4: Kombat Arena + EBM Clap · 5: New Beat Kit · 6: Reptile Goa + Tribal Tom · 7: Tower Metal + Metal Hat · 8: Klasik Piyano Vals + Soft Rim Kit (Ders 8, 10–14) · 9: Dönence Anadolu Rock Kit · 10: Flower in a Hurricane Synth-Rock Kit (Ders 15)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
