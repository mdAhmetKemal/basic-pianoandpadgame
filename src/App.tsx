import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Archive, Loader2 } from 'lucide-react';
import { ExportCenter } from './components/ExportCenter';
import { PercussionMidiGrid } from './components/PercussionMidiGrid';
import { PianoRoll } from './components/PianoRoll';
import { MixerPreset, StemMixer } from './components/StemMixer';
import { TransportBar } from './components/TransportBar';
import { AnatolianStudioEngine, renderStemsToWav } from './music/audioEngine';
import { ANATOLIAN_COMPOSITION } from './music/composition';
import { CANON_IN_D_EASY_COMPOSITION } from './music/canonInDEasy';
import { DONENCE_EASY_COMPOSITION } from './music/donenceEasy';
import { createZipArchive, triggerBinaryDownload } from './music/fileExporter';
import { FLOWER_IN_HURRICANE_COMPOSITION } from './music/flowerInHurricane';
import { FUR_ELISE_EASY_COMPOSITION } from './music/furEliseEasy';
import { GYMNOPEDIE_EASY_COMPOSITION } from './music/gymnopedieEasy';
import { HURRICANE_ELECTRO_COMPOSITION } from './music/hurricaneElectro';
import { KOMBAT_ARENA_COMPOSITION } from './music/kombatArena';
import { KOMBAT_SYNDROME_COMPOSITION } from './music/kombatSyndrome';
import { MINUET_IN_G_EASY_COMPOSITION } from './music/minuetInGEasy';
import { ODE_TO_JOY_EASY_COMPOSITION } from './music/odeToJoyEasy';
import { PRELUDE_IN_C_EASY_COMPOSITION } from './music/preludeInCEasy';
import { REPTILE_CONTROL_COMPOSITION } from './music/reptileControl';
import { REPTILE_TECHNO_COMPOSITION } from './music/reptileTechno';
import { TOWER_ENCOUNTER_COMPOSITION } from './music/towerEncounter';
import {
  buildCh1PercussionMidi,
  buildCh3LeftHandMidi,
  buildCh4RightHandMidi,
  buildFullSongMidi,
} from './music/midiExporter';
import {
  buildSf2PresetMapGuide,
  renderAllLessonsSoundFontSf2,
  SF2_FILENAME,
} from './music/sf2Exporter';
import {
  Ch1PercussionVoice,
  CompositionData,
  formatDurationSec,
  getSecondsPerBeat,
  MelodicInstrument,
  MixerState,
  StemId,
} from './music/types';

const COMPOSITIONS: CompositionData[] = [
  ANATOLIAN_COMPOSITION,
  HURRICANE_ELECTRO_COMPOSITION,
  REPTILE_TECHNO_COMPOSITION,
  KOMBAT_ARENA_COMPOSITION,
  KOMBAT_SYNDROME_COMPOSITION,
  REPTILE_CONTROL_COMPOSITION,
  TOWER_ENCOUNTER_COMPOSITION,
  FUR_ELISE_EASY_COMPOSITION,
  DONENCE_EASY_COMPOSITION,
  ODE_TO_JOY_EASY_COMPOSITION,
  MINUET_IN_G_EASY_COMPOSITION,
  GYMNOPEDIE_EASY_COMPOSITION,
  CANON_IN_D_EASY_COMPOSITION,
  PRELUDE_IN_C_EASY_COMPOSITION,
  FLOWER_IN_HURRICANE_COMPOSITION,
];

const INITIAL_MIXER: MixerState = {
  ch1: { volume: 0.92, muted: false, soloed: false },
  ch2: { volume: 0.78, muted: false, soloed: false },
  ch3: { volume: 0.86, muted: false, soloed: false },
  ch4: { volume: 0.90, muted: false, soloed: false },
};

const ZERO_LEVELS: Record<StemId, number> = {
  ch1: 0,
  ch2: 0,
  ch3: 0,
  ch4: 0,
};

function buildReadmeGuide(
  comp: CompositionData,
  enabledCh1Voices: Ch1PercussionVoice[]
): Uint8Array {
  const secPerBeat = getSecondsPerBeat(comp.bpm).toFixed(6);
  const enabledSet = new Set(enabledCh1Voices);
  const ch1Lines = comp.ch1VoiceMeta.map((v) => {
    const stateTag = enabledSet.has(v.voice) ? 'AKTIF' : 'PASIF';
    return `       - MIDI Kanal ${v.midiChannel} [${v.handLabel} · ${stateTag}] : ${v.label} (Nota ${v.midiNote} / ${v.noteName})`;
  });

  const sectionLines = comp.sections.map(
    (s) => `  - ${s.label} (Olcu ${s.startBar}-${s.endBar}): ${s.subtitle}`
  );

  const text = [
    `ANADOLU RITIM STUDYOSU — ${comp.title.toUpperCase()}`,
    '==================================================================',
    `Tempo       : ${comp.bpm}.0 BPM (Sabit)`,
    `Usul / Tarz : ${comp.styleLabel}`,
    `Ton / Makam : ${comp.scaleName}`,
    `Sure        : ${comp.durationSec.toFixed(2)} saniye (${comp.totalBars} olcu = ${comp.totalBeats} vurus)`,
    'Soz         : Yok (Tamamen enstrumantal · 4 Kanalli Pedagojik Kurgu)',
    ...(comp.referenceNote ? [`Not         : ${comp.referenceNote}`] : []),
    '',
    'BOLUM YAPISI:',
    ...sectionLines,
    '',
    'SES DOSYALARI (44.1 kHz / 16-bit Stereo WAV):',
    `  1. ${comp.stems.ch1.wavFilename} -> Kanal 1: ${comp.stems.ch1.title} (${enabledCh1Voices.length}/4 aktif pad)`,
    `  2. ${comp.stems.ch2.wavFilename} -> Kanal 2: ${comp.stems.ch2.title} (Dinamik Arka Fon Eslik)`,
    `  3. ${comp.stems.ch3.wavFilename} -> Kanal 3: ${comp.stems.ch3.title} (Sol El / Bas)`,
    `  4. ${comp.stems.ch4.wavFilename} -> Kanal 4: ${comp.stems.ch4.title} (Sag El / Melodi)`,
    `  5. ${comp.stems.mixWavFilename} -> Birlesik Tam Miks (Tum 4 Kanal)`,
    '',
    `MIDI DOSYALARI (Standard MIDI File Type 1, 480 PPQ, ${comp.bpm} BPM):`,
    `  1. ${comp.stems.ch1.midiFilename} -> Ogretici 4-Pad Perkusyon MIDI (Sol 1-2, Sag 1-2):`,
    ...ch1Lines,
    `  2. ${comp.stems.ch3.midiFilename} -> Kanal 3 Sol El / Bas Piano Roll (MIDI Ch 6 · LH:1-5 parmak etiketi):`,
    `       - Enstruman: ${comp.stems.ch3.instrumentLabel} (${comp.ch3Events.length} nota)`,
    `  3. ${comp.stems.ch4.midiFilename} -> Kanal 4 Sag El / Melodi Piano Roll (MIDI Ch 7 · RH:1-5 parmak etiketi):`,
    `       - Enstruman: ${comp.stems.ch4.instrumentLabel} (${comp.ch4Events.length} nota)`,
    `  4. ${comp.stems.fullMidiFilename} -> Birlesik Tam Parca Cok Kanalli MIDI (Ch 1-7)`,
    '',
    'OYUN MOTORU SENKRONIZASYON NOTU:',
    `  Tum WAV ve MIDI dosyalari t=0.000 saniyeden baslar. 1 vurus = 60/${comp.bpm} = ${secPerBeat} sn.`,
    '',
  ].join('\r\n');

  return new TextEncoder().encode(text);
}

export default function App() {
  const [activeSongId, setActiveSongId] = useState<string>(COMPOSITIONS[0].id);
  const [mixer, setMixer] = useState<MixerState>(INITIAL_MIXER);
  const [enabledCh1Voices, setEnabledCh1Voices] = useState<Ch1PercussionVoice[]>(() =>
    COMPOSITIONS[0].ch1VoiceMeta.map((m) => m.voice)
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [levels, setLevels] = useState<Record<StemId, number>>(ZERO_LEVELS);
  const [busyExportId, setBusyExportId] = useState<string | null>(null);
  const [zipProgressLabel, setZipProgressLabel] = useState<string | null>(null);
  const [sf2ProgressLabel, setSf2ProgressLabel] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeComposition = useMemo(
    () => COMPOSITIONS.find((c) => c.id === activeSongId) ?? COMPOSITIONS[0],
    [activeSongId]
  );

  const engineRef = useRef<AnatolianStudioEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  useEffect(() => {
    const engine = new AnatolianStudioEngine(COMPOSITIONS[0], INITIAL_MIXER, () => {
      setIsPlaying(false);
      setCurrentTimeSec(0);
      setLevels(ZERO_LEVELS);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateMixer(mixer);
  }, [mixer]);

  useEffect(() => {
    engineRef.current?.setEnabledCh1Voices(enabledCh1Voices);
  }, [enabledCh1Voices]);

  useEffect(() => {
    engineRef.current?.setLooping(isLooping);
  }, [isLooping]);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      if (engineRef.current) {
        setCurrentTimeSec(engineRef.current.getCurrentTimeSec());
        setLevels(engineRef.current.getStemLevels());
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'BUTTON' &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        e.preventDefault();
        if (isPlaying) {
          engineRef.current?.pause();
          setIsPlaying(false);
          setLevels(ZERO_LEVELS);
        } else {
          engineRef.current?.play();
          setIsPlaying(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying]);

  const handleSelectSong = useCallback(
    (nextId: string) => {
      if (nextId === activeSongId) return;
      const nextComp = COMPOSITIONS.find((c) => c.id === nextId);
      if (!nextComp) return;
      const allVoices = nextComp.ch1VoiceMeta.map((m) => m.voice);
      engineRef.current?.loadComposition(nextComp, allVoices);
      setEnabledCh1Voices(allVoices);
      setIsPlaying(false);
      setCurrentTimeSec(0);
      setLevels(ZERO_LEVELS);
      setActiveSongId(nextId);
      showToast(
        `${nextComp.shortTabLabel} yüklendi (${formatDurationSec(nextComp.durationSec)} · 4 Kanal).`
      );
    },
    [activeSongId, showToast]
  );

  const handleTogglePlay = useCallback(() => {
    if (!engineRef.current) return;
    if (isPlaying) {
      engineRef.current.pause();
      setIsPlaying(false);
      setLevels(ZERO_LEVELS);
    } else {
      engineRef.current.play();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const handleStop = useCallback(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setLevels(ZERO_LEVELS);
  }, []);

  const handleSeek = useCallback(
    (sec: number) => {
      engineRef.current?.seek(sec);
      setCurrentTimeSec(Math.max(0, Math.min(activeComposition.durationSec, sec)));
    },
    [activeComposition.durationSec]
  );

  const handleVolumeChange = useCallback((stem: StemId, volume: number) => {
    setMixer((prev) => ({
      ...prev,
      [stem]: { ...prev[stem], volume },
    }));
  }, []);

  const handleToggleMute = useCallback((stem: StemId) => {
    setMixer((prev) => ({
      ...prev,
      [stem]: { ...prev[stem], muted: !prev[stem].muted },
    }));
  }, []);

  const handleToggleSolo = useCallback((stem: StemId) => {
    setMixer((prev) => ({
      ...prev,
      [stem]: { ...prev[stem], soloed: !prev[stem].soloed },
    }));
  }, []);

  const handleApplyMixerPreset = useCallback((preset: MixerPreset) => {
    setMixer((prev) => {
      const makeChannel = (stem: StemId, active: boolean) => ({
        ...prev[stem],
        muted: !active,
        soloed: false,
      });

      switch (preset) {
        case 'full':
          return {
            ch1: makeChannel('ch1', true),
            ch2: makeChannel('ch2', true),
            ch3: makeChannel('ch3', true),
            ch4: makeChannel('ch4', true),
          };
        case 'rhythm':
          return {
            ch1: makeChannel('ch1', true),
            ch2: makeChannel('ch2', true),
            ch3: makeChannel('ch3', false),
            ch4: makeChannel('ch4', false),
          };
        case 'keyboard':
          return {
            ch1: makeChannel('ch1', false),
            ch2: makeChannel('ch2', false),
            ch3: makeChannel('ch3', true),
            ch4: makeChannel('ch4', true),
          };
        case 'left':
          return {
            ch1: makeChannel('ch1', false),
            ch2: makeChannel('ch2', false),
            ch3: makeChannel('ch3', true),
            ch4: makeChannel('ch4', false),
          };
        case 'right':
          return {
            ch1: makeChannel('ch1', false),
            ch2: makeChannel('ch2', false),
            ch3: makeChannel('ch3', false),
            ch4: makeChannel('ch4', true),
          };
      }
    });
  }, []);

  const handleToggleCh1Voice = useCallback((voice: Ch1PercussionVoice) => {
    setEnabledCh1Voices((prev) => {
      if (prev.includes(voice)) {
        if (prev.length <= 1) return prev; // Keep at least 1 teaching percussion pad active
        return prev.filter((v) => v !== voice);
      }
      return [...prev, voice];
    });
  }, []);

  const handleSetCh1VoiceCount = useCallback(
    (count: 2 | 3 | 4) => {
      const voices = activeComposition.ch1VoiceMeta;
      let next: Ch1PercussionVoice[];
      if (count === 2) {
        // Core foundation: Sol 1 (L1) + Sağ 1 (R1)
        next = voices
          .filter((v) => v.handSlot === 'L1' || v.handSlot === 'R1')
          .map((v) => v.voice);
      } else if (count === 3) {
        // Foundation + accent: L1, R1, R2
        next = voices
          .filter((v) => v.handSlot === 'L1' || v.handSlot === 'R1' || v.handSlot === 'R2')
          .map((v) => v.voice);
      } else {
        next = voices.map((v) => v.voice);
      }
      setEnabledCh1Voices(next.length > 0 ? next : voices.map((v) => v.voice));
    },
    [activeComposition.ch1VoiceMeta]
  );

  const handleAuditionCh1 = useCallback((voice: Ch1PercussionVoice) => {
    engineRef.current?.auditionCh1(voice);
  }, []);

  const handleAuditionMelodic = useCallback(
    (stem: 'ch3' | 'ch4', instrument: MelodicInstrument, midiNote: number) => {
      engineRef.current?.auditionMelodic(stem, instrument, midiNote);
    },
    []
  );

  const handleDownloadStemWav = useCallback(
    async (stem: StemId) => {
      if (busyExportId) return;
      setBusyExportId(`wav-${stem}`);
      try {
        const wavBytes = await renderStemsToWav(
          activeComposition,
          [stem],
          undefined,
          stem === 'ch1' ? enabledCh1Voices : undefined
        );
        const filename = activeComposition.stems[stem].wavFilename;
        triggerBinaryDownload(wavBytes, filename, 'audio/wav');
        showToast(
          `${filename} indirildi (${formatDurationSec(activeComposition.durationSec)}, 44.1 kHz WAV).`
        );
      } catch {
        showToast('WAV dışa aktarımında bir sorun oluştu. Lütfen tekrar deneyin.');
      } finally {
        setBusyExportId(null);
      }
    },
    [activeComposition, busyExportId, enabledCh1Voices, showToast]
  );

  const handleDownloadFullMixWav = useCallback(async () => {
    if (busyExportId) return;
    setBusyExportId('wav-mix');
    try {
      const wavBytes = await renderStemsToWav(
        activeComposition,
        ['ch1', 'ch2', 'ch3', 'ch4'],
        {
          ch1: mixer.ch1.volume,
          ch2: mixer.ch2.volume,
          ch3: mixer.ch3.volume,
          ch4: mixer.ch4.volume,
        },
        enabledCh1Voices
      );
      const filename = activeComposition.stems.mixWavFilename;
      triggerBinaryDownload(wavBytes, filename, 'audio/wav');
      showToast(
        `${filename} indirildi (${formatDurationSec(activeComposition.durationSec)} birleşik 4 kanal miks).`
      );
    } catch {
      showToast('Birleşik tam miks WAV oluşturulamadı. Lütfen tekrar deneyin.');
    } finally {
      setBusyExportId(null);
    }
  }, [activeComposition, busyExportId, enabledCh1Voices, mixer, showToast]);

  const handleDownloadCh1Midi = useCallback(() => {
    const bytes = buildCh1PercussionMidi(activeComposition, enabledCh1Voices);
    const filename = activeComposition.stems.ch1.midiFilename;
    triggerBinaryDownload(bytes, filename, 'audio/midi');
    showToast(`${filename} indirildi (${enabledCh1Voices.length} aktif pad · MIDI Ch 1–4).`);
  }, [activeComposition, enabledCh1Voices, showToast]);

  const handleDownloadCh3Midi = useCallback(() => {
    const bytes = buildCh3LeftHandMidi(activeComposition);
    const filename = activeComposition.stems.ch3.midiFilename;
    triggerBinaryDownload(bytes, filename, 'audio/midi');
    showToast(`${filename} indirildi (Kanal 3 Sol El / Bas · 1–5 Parmak MIDI).`);
  }, [activeComposition, showToast]);

  const handleDownloadCh4Midi = useCallback(() => {
    const bytes = buildCh4RightHandMidi(activeComposition);
    const filename = activeComposition.stems.ch4.midiFilename;
    triggerBinaryDownload(bytes, filename, 'audio/midi');
    showToast(`${filename} indirildi (Kanal 4 Sağ El / Melodi · 1–5 Parmak MIDI).`);
  }, [activeComposition, showToast]);

  const handleDownloadFullMidi = useCallback(() => {
    const bytes = buildFullSongMidi(activeComposition);
    const filename = activeComposition.stems.fullMidiFilename;
    triggerBinaryDownload(bytes, filename, 'audio/midi');
    showToast(`${filename} indirildi (Birleşik tüm 4 kanal MIDI · Ch 1–7).`);
  }, [activeComposition, showToast]);

  const handleDownloadAllZip = useCallback(async () => {
    if (busyExportId) return;
    setBusyExportId('zip-all');
    try {
      setZipProgressLabel('1/5 Kanal 1 WAV işleniyor...');
      const wav1 = await renderStemsToWav(activeComposition, ['ch1'], undefined, enabledCh1Voices);

      setZipProgressLabel('2/5 Kanal 2 WAV işleniyor...');
      const wav2 = await renderStemsToWav(activeComposition, ['ch2']);

      setZipProgressLabel('3/5 Kanal 3 (Sol El) WAV işleniyor...');
      const wav3 = await renderStemsToWav(activeComposition, ['ch3']);

      setZipProgressLabel('4/5 Kanal 4 (Sağ El) WAV işleniyor...');
      const wav4 = await renderStemsToWav(activeComposition, ['ch4']);

      setZipProgressLabel('5/5 Birleşik Tam Miks WAV işleniyor...');
      const wavMix = await renderStemsToWav(
        activeComposition,
        ['ch1', 'ch2', 'ch3', 'ch4'],
        {
          ch1: mixer.ch1.volume,
          ch2: mixer.ch2.volume,
          ch3: mixer.ch3.volume,
          ch4: mixer.ch4.volume,
        },
        enabledCh1Voices
      );

      setZipProgressLabel('4 MIDI ve ZIP paketleniyor...');
      const midiCh1 = buildCh1PercussionMidi(activeComposition, enabledCh1Voices);
      const midiCh3 = buildCh3LeftHandMidi(activeComposition);
      const midiCh4 = buildCh4RightHandMidi(activeComposition);
      const midiFull = buildFullSongMidi(activeComposition);
      const readme = buildReadmeGuide(activeComposition, enabledCh1Voices);

      const zipBytes = createZipArchive([
        { name: activeComposition.stems.mixWavFilename, data: wavMix },
        { name: activeComposition.stems.ch1.wavFilename, data: wav1 },
        { name: activeComposition.stems.ch2.wavFilename, data: wav2 },
        { name: activeComposition.stems.ch3.wavFilename, data: wav3 },
        { name: activeComposition.stems.ch4.wavFilename, data: wav4 },
        { name: activeComposition.stems.ch1.midiFilename, data: midiCh1 },
        { name: activeComposition.stems.ch3.midiFilename, data: midiCh3 },
        { name: activeComposition.stems.ch4.midiFilename, data: midiCh4 },
        { name: activeComposition.stems.fullMidiFilename, data: midiFull },
        { name: 'README_Ritim_Haritasi.txt', data: readme },
      ]);

      triggerBinaryDownload(zipBytes, activeComposition.stems.zipFilename, 'application/zip');
      showToast(`${activeComposition.stems.zipFilename} indirildi (5 WAV + 4 MIDI + Rehber).`);
    } catch {
      showToast('Paket oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setBusyExportId(null);
      setZipProgressLabel(null);
    }
  }, [activeComposition, busyExportId, enabledCh1Voices, mixer, showToast]);

  const handleDownloadSf2 = useCallback(async () => {
    if (busyExportId) return;
    setBusyExportId('sf2-single');
    setSf2ProgressLabel('Örnekler hazırlanıyor...');
    try {
      const sf2Bytes = await renderAllLessonsSoundFontSf2((pct) => {
        setSf2ProgressLabel(`SF2 derleniyor %${pct}...`);
      });
      triggerBinaryDownload(sf2Bytes, SF2_FILENAME, 'application/octet-stream');
      const mb = (sf2Bytes.length / (1024 * 1024)).toFixed(1);
      showToast(`${SF2_FILENAME} indirildi (${mb} MB · 15 Ders Tüm Sesler SF2).`);
    } catch {
      showToast('SoundFont (.sf2) oluşturulurken bir sorun oluştu. Lütfen tekrar deneyin.');
    } finally {
      setBusyExportId(null);
      setSf2ProgressLabel(null);
    }
  }, [busyExportId, showToast]);

  const handleDownloadSf2BundleZip = useCallback(async () => {
    if (busyExportId) return;
    setBusyExportId('sf2-zip');
    setSf2ProgressLabel('SF2 örnekleniyor...');
    try {
      const sf2Bytes = await renderAllLessonsSoundFontSf2((pct) => {
        setSf2ProgressLabel(`Paket hazırlanıyor %${pct}...`);
      });
      const guideBytes = new TextEncoder().encode(buildSf2PresetMapGuide());
      const zipBytes = createZipArchive([
        { name: SF2_FILENAME, data: sf2Bytes },
        { name: 'SF2_Preset_Haritasi.txt', data: guideBytes },
      ]);
      const zipName = 'anadolu_ritim_studyosu_15ders_sf2_paket.zip';
      triggerBinaryDownload(zipBytes, zipName, 'application/zip');
      const mb = (zipBytes.length / (1024 * 1024)).toFixed(1);
      showToast(`${zipName} indirildi (${mb} MB · SF2 + Preset Haritası).`);
    } catch {
      showToast('SF2 paketi oluşturulurken bir sorun oluştu. Lütfen tekrar deneyin.');
    } finally {
      setBusyExportId(null);
      setSf2ProgressLabel(null);
    }
  }, [busyExportId, showToast]);

  const durationLabel = formatDurationSec(activeComposition.durationSec);

  return (
    <div className="min-h-screen bg-[#0D1015] text-[#F1F5F9] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#232A37] bg-[#0D1015]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#mikser"
            className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            Anadolu Ritim Stüdyosu
          </a>

          <nav
            aria-label="Çalışma alanı bölümleri"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94A3B8]"
          >
            <a
              href="#mikser"
              className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
            >
              4 Kanal Mikser
            </a>
            <a
              href="#perkusyon-midi"
              className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
            >
              4-Pad Perküsyon
            </a>
            <a
              href="#piano-roll"
              className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
            >
              Sol / Sağ Piano Roll
            </a>
            <a
              href="#disa-aktarim"
              className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
            >
              Dışa Aktarım
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              disabled={busyExportId !== null}
              onClick={handleDownloadAllZip}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-[#E59A2E] text-[#0D1015] text-xs font-semibold hover:bg-[#F0AB46] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E]"
            >
              {busyExportId === 'zip-all' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
              <span>{busyExportId === 'zip-all' ? 'Paketleniyor...' : 'Tüm Paketi İndir'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sticky Studio Transport Bar */}
      <TransportBar
        composition={activeComposition}
        isPlaying={isPlaying}
        isLooping={isLooping}
        currentTimeSec={currentTimeSec}
        onTogglePlay={handleTogglePlay}
        onStop={handleStop}
        onToggleLoop={() => setIsLooping((l) => !l)}
        onSeek={handleSeek}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-8 space-y-12">
        {/* Track Selector & Track Identity Header */}
        <section className="space-y-5 pb-6 border-b border-[#232A37]">
          {/* Interactive Song Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Şarkı Seçimi"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#141922] border border-[#232A37]"
            >
              {COMPOSITIONS.map((song) => {
                const isSelected = song.id === activeComposition.id;
                return (
                  <button
                    key={song.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSong(song.id)}
                    className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E59A2E] ${
                      isSelected
                        ? 'bg-[#E59A2E] text-[#0D1015] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1C2330]'
                    }`}
                  >
                    {song.shortTabLabel}
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-mono tabular-nums text-[#64748B]">
              15 Ders · 43–54 sn · 4 Ses Kanalı + Birleşik + 4 MIDI
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F9]">
                {activeComposition.title}
              </h1>
              <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                {activeComposition.description}
              </p>
              {activeComposition.referenceNote && (
                <p className="text-xs font-mono text-[#64748B] mt-2">
                  {activeComposition.referenceNote}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#94A3B8] shrink-0">
              <span>{activeComposition.bpm} BPM</span>
              <span aria-hidden="true">·</span>
              <span>{activeComposition.styleLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{activeComposition.scaleShortLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{durationLabel}</span>
              <span aria-hidden="true">·</span>
              <span>5 WAV + 4 MIDI</span>
            </div>
          </div>
        </section>

        {/* 01. 4-Channel Stem Mixer + Combined Listening */}
        <StemMixer
          composition={activeComposition}
          mixer={mixer}
          levels={levels}
          currentTimeSec={currentTimeSec}
          enabledCh1Voices={enabledCh1Voices}
          busyExportId={busyExportId}
          onVolumeChange={handleVolumeChange}
          onToggleMute={handleToggleMute}
          onToggleSolo={handleToggleSolo}
          onApplyPreset={handleApplyMixerPreset}
          onSeek={handleSeek}
          onDownloadStemWav={handleDownloadStemWav}
          onDownloadFullMixWav={handleDownloadFullMixWav}
          onDownloadCh1Midi={handleDownloadCh1Midi}
          onDownloadCh3Midi={handleDownloadCh3Midi}
          onDownloadCh4Midi={handleDownloadCh4Midi}
        />

        {/* 02. Channel 1 — Melodics 4-Pad Percussion & MIDI Map */}
        <PercussionMidiGrid
          composition={activeComposition}
          currentTimeSec={currentTimeSec}
          isPlaying={isPlaying}
          enabledVoices={enabledCh1Voices}
          onToggleVoice={handleToggleCh1Voice}
          onSetVoiceCount={handleSetCh1VoiceCount}
          onAuditionVoice={handleAuditionCh1}
          onSeek={handleSeek}
          onDownloadCh1Midi={handleDownloadCh1Midi}
        />

        {/* 03. Separate Left Hand (Ch 3) & Right Hand (Ch 4) Key Piano Rolls */}
        <PianoRoll
          composition={activeComposition}
          currentTimeSec={currentTimeSec}
          isPlaying={isPlaying}
          onAuditionMelodic={handleAuditionMelodic}
          onSeek={handleSeek}
          onDownloadCh3Midi={handleDownloadCh3Midi}
          onDownloadCh4Midi={handleDownloadCh4Midi}
        />

        {/* 04. WAV, MIDI & SoundFont Export Center */}
        <ExportCenter
          composition={activeComposition}
          enabledCh1Voices={enabledCh1Voices}
          busyExportId={busyExportId}
          zipProgressLabel={zipProgressLabel}
          sf2ProgressLabel={sf2ProgressLabel}
          onDownloadStemWav={handleDownloadStemWav}
          onDownloadFullMixWav={handleDownloadFullMixWav}
          onDownloadCh1Midi={handleDownloadCh1Midi}
          onDownloadCh3Midi={handleDownloadCh3Midi}
          onDownloadCh4Midi={handleDownloadCh4Midi}
          onDownloadFullMidi={handleDownloadFullMidi}
          onDownloadAllZip={handleDownloadAllZip}
          onDownloadSf2={handleDownloadSf2}
          onDownloadSf2BundleZip={handleDownloadSf2BundleZip}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#232A37] mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>
            Anadolu Ritim Stüdyosu · {activeComposition.bpm} BPM · {activeComposition.styleLabel} ·{' '}
            {activeComposition.scaleShortLabel} · {durationLabel}
          </span>
          <span className="font-mono tabular-nums">Boşluk tuşu: Oynat / Duraklat</span>
        </div>
      </footer>

      {/* Completion Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-md bg-[#1C2330] border border-[#E59A2E]/50 text-xs text-[#F1F5F9] shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
