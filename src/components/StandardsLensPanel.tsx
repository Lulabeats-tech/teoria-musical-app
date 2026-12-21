import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  Layers,
  Music2,
  GitCompareArrows,
  Search,
  Lock,
  Unlock,
  Eye,
  Radio,
} from "lucide-react";
import { analyzeGuideToneTransition, extractGuideTones } from "../lib/guideToneLens";
import { useWebMidi } from "../hooks/useWebMidi";
import {
  STANDARDS_CORPUS,
  type ReharmonizationLayerId,
  type StandardChord,
  type StandardSong,
} from "../data/standardsCorpus";
import { NOTE_NAMES_ES_SHARP } from "../data/htmlArchive";
import {
  AudioPrecisionScheduler,
  playBassNote,
  playChord,
  STOP_ALL_AUDIO_EVENT,
  type MetroSoundType,
} from "../lib/audio";
import type { PracticeConfig } from "../lib/data";
import { useInstrument, type InstrumentFocus } from "../context/InstrumentContext";

interface StandardsLensPanelProps {
  rootPc: number;
  onChangeRootPc: (pc: number) => void;
  onStartPractice: (config: PracticeConfig) => void;
}

const JAZZ_NAMES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const JAZZ_NAMES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_PREFERRED_KEYS = new Set([0, 1, 3, 5, 7, 8, 10]); // C, Db, Eb, F, G (Gm), Ab, Bb

const LAYER_ORDER: Array<{
  id: ReharmonizationLayerId;
  shortLabel: string;
  badge: string;
}> = [
  { id: "original", shortLabel: "Original / Real Book", badge: "Canónica" },
  { id: "levine", shortLabel: "Mark Levine", badge: "Tritono & Sec." },
  { id: "barry_harris", shortLabel: "Barry Harris", badge: "6ª & °7" },
  { id: "voice_leading", shortLabel: "Ted Greene / Voice Leading", badge: "Drops & A/B" },
];

const STYLE_FILTERS: Array<"Todos" | StandardSong["style"]> = [
  "Todos",
  "Swing",
  "Bossa Nova",
  "Bebop",
  "Ballad",
  "Blues",
];

const INSTRUMENT_LABEL_MAP: Record<InstrumentFocus, string> = {
  piano: "Piano",
  guitar: "Guitarra",
  bass: "Bajo",
  melodic: "Melódicos",
  theory: "Teoría General",
};

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function formatJazzChord(
  rootOffset: number,
  keyRootPc: number,
  suffix: string,
  bassOffset?: number
): string {
  const palette = FLAT_PREFERRED_KEYS.has(mod12(keyRootPc))
    ? JAZZ_NAMES_FLAT
    : JAZZ_NAMES_SHARP;
  const rootName = palette[mod12(keyRootPc + rootOffset)];
  if (typeof bassOffset === "number") {
    const bassName = palette[mod12(keyRootPc + bassOffset)];
    return `${rootName}${suffix}/${bassName}`;
  }
  return `${rootName}${suffix}`;
}

export function StandardsLensPanel({
  rootPc,
  onChangeRootPc,
  onStartPractice,
}: StandardsLensPanelProps) {
  const { focus } = useInstrument();
  const [selectedStdId, setSelectedStdId] = useState<string>(STANDARDS_CORPUS[0].id);
  const [layerId, setLayerId] = useState<ReharmonizationLayerId>("original");
  const [styleFilter, setStyleFilter] = useState<"Todos" | StandardSong["style"]>("Todos");
  const [stdQuery, setStdQuery] = useState("");
  const [compareWithOriginal, setCompareWithOriginal] = useState(true);
  const [showGuideTones, setShowGuideTones] = useState(true);
  const [frozenChords, setFrozenChords] = useState<Record<number, StandardChord>>({});
  const midi = useWebMidi({ enabled: true });

  // Audio scheduler controls (P1 engine)
  const [bpm, setBpm] = useState<number>(STANDARDS_CORPUS[0].defaultBpm);
  const [swingFactor, setSwingFactor] = useState<number>(0.62);
  const [metroSound, setMetroSound] = useState<MetroSoundType>("ride");
  const [bpmLadder, setBpmLadder] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeChordIdx, setActiveChordIdx] = useState<number | null>(null);
  const [loopCount, setLoopCount] = useState<number>(0);

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const initializedStdKeyRef = useRef(false);

  const activeStd = useMemo(
    () => STANDARDS_CORPUS.find((s) => s.id === selectedStdId) ?? STANDARDS_CORPUS[0],
    [selectedStdId]
  );

  const activeLayer = activeStd.layers[layerId] ?? activeStd.layers.original;
  const originalLayer = activeStd.layers.original;
  const effectiveChords = useMemo(
    () => activeLayer.chords.map((ch, idx) => frozenChords[idx] ?? ch),
    [activeLayer.chords, frozenChords]
  );

  const filteredStandards = useMemo(() => {
    const q = stdQuery
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");
    return STANDARDS_CORPUS.filter((std) => {
      if (styleFilter !== "Todos" && std.style !== styleFilter) return false;
      if (!q) return true;
      const hay = `${std.title} ${std.composer} ${std.style} ${std.defaultKeyName} ${std.form}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "");
      return hay.includes(q);
    });
  }, [styleFilter, stdQuery]);

  const stopPlayback = useCallback(() => {
    if (schedulerRef.current) {
      schedulerRef.current.stop();
      schedulerRef.current = null;
    }
    setIsPlaying(false);
    setActiveChordIdx(null);
  }, []);

  // Initialize tonic to Autumn Leaves default key once on mount
  useEffect(() => {
    if (!initializedStdKeyRef.current) {
      initializedStdKeyRef.current = true;
      onChangeRootPc(activeStd.defaultKeyRoot);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup scheduler on unmount or when switching standard/layer/key/tempo
  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
      stopPlayback();
    };
  }, [stopPlayback]);

  useEffect(() => {
    stopPlayback();
    setLoopCount(0);
  }, [selectedStdId, layerId, rootPc, stopPlayback]);

  const handleSelectStandard = (std: StandardSong) => {
    stopPlayback();
    setSelectedStdId(std.id);
    setBpm(std.defaultBpm);
    onChangeRootPc(std.defaultKeyRoot);
    setActiveChordIdx(null);
    setFrozenChords({});
  };

  const toggleFreezeChord = (idx: number, ch: StandardChord) => {
    setFrozenChords((prev) => {
      if (prev[idx]) {
        const next = { ...prev };
        delete next[idx];
        return next;
      }
      return { ...prev, [idx]: ch };
    });
  };

  const handlePlaySingleChord = (ch: StandardChord, idx: number) => {
    setActiveChordIdx(idx);
    const midis = ch.voicing.map((v) => 60 + rootPc + v);
    const dur = Math.max(0.75, ((ch.durationBeats * 60) / bpm) * 0.55);
    playChord(midis, dur, 0.02);
    if (midi.midiOutEnabled) midi.sendChord(midis, 84, Math.round(dur * 900));
  };

  const handleTogglePlayback = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const chords = effectiveChords;
    if (chords.length === 0) return;

    const totalBeats = Math.max(1, chords.reduce((acc, c) => acc + c.durationBeats, 0));
    const totalSteps = totalBeats * 2; // 8th-note subdivisions for true ride swing
    const startIdx = activeChordIdx !== null ? activeChordIdx : 0;
    const startBeat = chords
      .slice(0, startIdx)
      .reduce((acc, c) => acc + c.durationBeats, 0);

    setIsPlaying(true);
    setActiveChordIdx(startIdx);

    const sched = new AudioPrecisionScheduler({
      bpm,
      swingFactor,
      metroSound,
      bpmLadder,
      subdivisionsPerBeat: 2,
      beatsPerBar: activeStd.timeSignature === "3/4" ? 3 : 4,
      onStep: ({ stepIndex, audioTime, isOffBeat }) => {
        if (isOffBeat) return;
        const beatInCycle = Math.floor(stepIndex / 2) % totalBeats;
        let acc = 0;
        let chordIdx = 0;
        let chordStartBeat = 0;

        for (let i = 0; i < chords.length; i++) {
          if (beatInCycle >= acc && beatInCycle < acc + chords[i].durationBeats) {
            chordIdx = i;
            chordStartBeat = acc;
            break;
          }
          acc += chords[i].durationBeats;
        }

        setActiveChordIdx(chordIdx);
        const ch = chords[chordIdx];
        if (!ch) return;

        if (beatInCycle === chordStartBeat) {
          const midis = ch.voicing.map((v) => 60 + rootPc + v);
          const durSec = Math.max(0.55, (ch.durationBeats * 60) / bpm);
          playChord(midis, durSec * 0.9, 0.02);
          if (midi.midiOutEnabled) midi.sendChord(midis, 80, Math.round(durSec * 850));
        } else if ((beatInCycle - chordStartBeat) % 2 === 0) {
          // Subtle bass pulse on beat 3 for jazz groove anchoring
          playBassNote(36 + mod12(rootPc + ch.rootOffset), 0.35, 0.14, audioTime);
        }
      },
      onBpmChange: (nextBpm) => {
        setBpm(nextBpm);
      },
      onLoopComplete: (count, nextBpm) => {
        setLoopCount(count);
        if (bpmLadder && nextBpm !== bpm) {
          setBpm(nextBpm);
        }
      },
    });

    schedulerRef.current = sched;
    sched.start(totalSteps, startBeat * 2);
  };

  // Live update of scheduler parameters without jarring interruption when possible
  useEffect(() => {
    if (isPlaying && schedulerRef.current) {
      stopPlayback();
    }
    // Only stop when user changes swing/metro/bpmLadder mid-playback so new config applies cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swingFactor, metroSound, bpmLadder]);

  const handleSendToStudio = () => {
    stopPlayback();
    const progressionId = `std_${activeStd.id}_${layerId}`;
    onStartPractice({
      tab: "progresiones",
      progressionId,
      rootPc,
      bpm,
      focusInstrument: focus,
      label: `${activeStd.title} · ${activeLayer.author}`,
      sourceTitle: `${activeStd.title} (${activeLayer.name})`,
      practiceGuide: `${activeLayer.keyPedagogy} Enfoque ${INSTRUMENT_LABEL_MAP[focus]}: ${
        focus === "guitar"
          ? activeLayer.instrumentTips.guitar
          : focus === "bass"
          ? activeLayer.instrumentTips.bass
          : focus === "melodic"
          ? activeLayer.instrumentTips.melodic
          : activeLayer.instrumentTips.piano
      }`,
    } as PracticeConfig);
  };

  const transposedKeyLabel = `${NOTE_NAMES_ES_SHARP[mod12(rootPc)]} (${JAZZ_NAMES_FLAT[mod12(rootPc)]})`;
  const isTransposed = mod12(rootPc) !== mod12(activeStd.defaultKeyRoot);

  return (
    <div className="mt-6 space-y-6">
      {/* Top filter + standards strip */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STYLE_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStyleFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  styleFilter === st
                    ? "bg-accent text-white"
                    : "bg-subtle text-ink hover:bg-line"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={stdQuery}
              onChange={(e) => setStdQuery(e.target.value)}
              placeholder="Buscar estándar o compositor…"
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {filteredStandards.map((std) => {
            const selected = std.id === activeStd.id;
            return (
              <button
                key={std.id}
                type="button"
                onClick={() => handleSelectStandard(std)}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? "bg-accent-soft border-accent text-ink shadow-xs"
                    : "bg-surface border-line hover:border-accent/60 text-ink"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-accent">
                    {std.style}
                  </span>
                  <span className="text-[10px] font-mono text-muted">
                    {std.defaultBpm} BPM
                  </span>
                </div>
                <p className="mt-1 font-display text-sm font-semibold text-ink leading-tight line-clamp-1">
                  {std.title}
                </p>
                <p className="mt-0.5 text-[11px] text-muted truncate">
                  {std.composer}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Active Standard Card */}
      <section className="bg-surface border border-line rounded-2xl p-5 md:p-6 space-y-5">
        {/* Header & CTA */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-line">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold uppercase tracking-wide text-accent">
                {activeStd.style} · {activeStd.year}
              </span>
              <span className="text-muted">•</span>
              <span className="font-mono text-muted">{activeStd.form}</span>
              <span className="text-muted">•</span>
              <span className="font-mono text-muted">{activeStd.timeSignature}</span>
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">
              {activeStd.title}
            </h2>
            <p className="text-xs font-medium text-muted">
              {activeStd.composer} — Tonalidad original: <strong className="text-ink">{activeStd.defaultKeyName}</strong>
            </p>
            <p className="text-xs text-ink/90 leading-relaxed pt-1">
              {activeStd.historicalContext}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSendToStudio}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-xl cursor-pointer transition-colors shadow-xs whitespace-nowrap"
            >
              <Music2 className="w-4 h-4 shrink-0" />
              <span>Practicar este estándar en la Cabina</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
            <span className="text-[11px] text-muted text-right">
              Instrumento activo: <strong className="text-ink">{INSTRUMENT_LABEL_MAP[focus]}</strong>
            </span>
          </div>
        </div>

        {/* Transposition quick bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas border border-line rounded-xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">
              Tonalidad activa:
            </span>
            <span className="px-2.5 py-1 text-xs font-mono font-semibold bg-accent-soft text-accent rounded-md">
              {transposedKeyLabel}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeRootPc(mod12(rootPc - 1))}
                className="px-2 py-1 text-xs font-mono font-semibold bg-surface border border-line hover:border-accent rounded-md cursor-pointer"
                title="Bajar un semitono"
              >
                −1 st
              </button>
              <button
                type="button"
                onClick={() => onChangeRootPc(mod12(rootPc + 1))}
                className="px-2 py-1 text-xs font-mono font-semibold bg-surface border border-line hover:border-accent rounded-md cursor-pointer"
                title="Subir un semitono"
              >
                +1 st
              </button>
              {isTransposed && (
                <button
                  type="button"
                  onClick={() => onChangeRootPc(activeStd.defaultKeyRoot)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-surface border border-line hover:border-accent text-accent rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Original</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-muted">
            También podés cambiar cualquiera de las 12 tonalidades arriba en <strong className="text-ink">Tónica activa</strong>.
          </p>
        </div>

        {/* Lente Armónica (4 Reharmonization Layers) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-accent" />
              <span>Lente Armónica — Compará rearmonizaciones por autor</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGuideTones((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                  showGuideTones
                    ? "bg-accent-soft border-accent/50 text-accent"
                    : "bg-surface border-line text-muted hover:text-ink"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lente de Tonos Guía (3ª y 7ª)</span>
              </button>
              {Object.keys(frozenChords).length > 0 && (
                <button
                  type="button"
                  onClick={() => setFrozenChords({})}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 cursor-pointer"
                >
                  <Unlock className="w-3 h-3" />
                  <span>Soltar fijados ({Object.keys(frozenChords).length})</span>
                </button>
              )}
              {midi.outputs.length > 0 && (
                <button
                  type="button"
                  onClick={() => midi.setMidiOutEnabled(!midi.midiOutEnabled)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                    midi.midiOutEnabled
                      ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                      : "bg-surface border-line text-muted hover:text-ink"
                  }`}
                >
                  <Radio className="w-3 h-3" />
                  <span>{midi.midiOutEnabled ? "MIDI Out ON" : "MIDI Out"}</span>
                </button>
              )}
              {layerId !== "original" && (
                <button
                  type="button"
                  onClick={() => setCompareWithOriginal((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                    compareWithOriginal
                      ? "bg-accent-soft border-accent/50 text-accent"
                      : "bg-surface border-line text-muted hover:text-ink"
                  }`}
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  <span>Comparar con Real Book</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {LAYER_ORDER.map((l) => {
              const active = layerId === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLayerId(l.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-accent text-white border-accent shadow-xs"
                      : "bg-canvas text-ink border-line hover:border-accent/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold leading-tight">{l.shortLabel}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                        active ? "bg-white/20 text-white" : "bg-subtle text-muted"
                      }`}
                    >
                      {l.badge}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-[11px] leading-snug line-clamp-2 ${
                      active ? "text-white/90" : "text-muted"
                    }`}
                  >
                    {activeStd.layers[l.id].tagline}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Layer Pedagogy Banner */}
          <div className="bg-canvas border border-line rounded-xl p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink">
                {activeLayer.name}{" "}
                <span className="text-muted font-normal">· {activeLayer.author}</span>
              </p>
              <span className="text-[11px] font-mono text-accent">{activeLayer.tagline}</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">{activeLayer.description}</p>
            <p className="text-xs text-ink/90 leading-relaxed pt-0.5">
              <strong className="text-accent">Clave pedagógica:</strong> {activeLayer.keyPedagogy}
            </p>
          </div>
        </div>

        {/* Swing Playback Toolbar (P1 AudioPrecisionScheduler) */}
        <div className="bg-canvas border border-line rounded-xl p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlayback}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  isPlaying
                    ? "bg-ink text-white hover:bg-ink/90"
                    : "bg-accent text-white hover:bg-accent-hover"
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? "Detener" : "Reproducir con Swing"}</span>
              </button>

              {loopCount > 0 && (
                <span className="text-[11px] font-mono px-2 py-1 rounded bg-subtle text-muted">
                  Vueltas: {loopCount}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {/* BPM */}
              <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-2.5 py-1.5">
                <span className="text-muted">Tempo</span>
                <input
                  type="range"
                  min={55}
                  max={230}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  aria-label="Tempo del estándar"
                  className="w-20 accent-accent cursor-pointer"
                />
                <span className="font-mono font-semibold text-ink tabular-nums w-14 text-right">
                  {bpm} BPM
                </span>
              </div>

              {/* Swing */}
              <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-2.5 py-1.5">
                <span className="text-muted">Swing</span>
                <input
                  type="range"
                  min={50}
                  max={67}
                  step={1}
                  value={Math.round(swingFactor * 100)}
                  onChange={(e) => setSwingFactor(Number(e.target.value) / 100)}
                  aria-label="Ajuste de swing del estándar"
                  className="w-20 accent-accent cursor-pointer"
                />
                <span className="font-mono font-semibold text-accent tabular-nums w-10 text-right">
                  {Math.round(swingFactor * 100)}%
                </span>
              </div>

              {/* Metro sound */}
              <div className="flex items-center gap-1 bg-surface border border-line rounded-lg p-1">
                {(["ride", "click", "silent"] as const).map((snd) => (
                  <button
                    key={snd}
                    type="button"
                    onClick={() => setMetroSound(snd)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                      metroSound === snd
                        ? "bg-accent text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {snd === "ride" ? "Ride Jazz" : snd === "click" ? "Click" : "Silencio"}
                  </button>
                ))}
              </div>

              {/* BPM Ladder */}
              <button
                type="button"
                onClick={() => setBpmLadder((v) => !v)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                  bpmLadder
                    ? "bg-accent-soft border-accent/50 text-accent"
                    : "bg-surface border-line text-muted hover:text-ink"
                }`}
                title="Sube +5 BPM cada 2 vueltas completas"
              >
                {bpmLadder ? "Escalera +5 BPM: Activa" : "Escalera +5 BPM"}
              </button>
            </div>
          </div>
        </div>

        {/* Chord Grid with Real-time Active Illumination + Harmony Lens */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {effectiveChords.map((ch, idx) => {
            const isActive = idx === activeChordIdx;
            const isFrozen = Boolean(frozenChords[idx]);
            const chordLabel = formatJazzChord(ch.rootOffset, rootPc, ch.suffix, ch.bassOffset);
            const prevCh = idx > 0 ? effectiveChords[idx - 1] : null;
            const prevLabel = prevCh
              ? formatJazzChord(prevCh.rootOffset, rootPc, prevCh.suffix, prevCh.bassOffset)
              : null;
            const useFlats = FLAT_PREFERRED_KEYS.has(mod12(rootPc));
            const guideInfo = showGuideTones ? extractGuideTones(chordLabel, useFlats) : null;
            const transition =
              showGuideTones && prevLabel
                ? analyzeGuideToneTransition(prevLabel, chordLabel, useFlats)
                : null;
            const origChord = originalLayer.chords[idx];
            const origLabel = origChord
              ? formatJazzChord(origChord.rootOffset, rootPc, origChord.suffix, origChord.bassOffset)
              : null;
            const changedFromOrig =
              layerId !== "original" && origLabel !== null && origLabel !== chordLabel;

            return (
              <div
                key={`${activeStd.id}-${layerId}-${ch.measure}-${idx}`}
                role="button"
                tabIndex={0}
                onClick={() => handlePlaySingleChord(ch, idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handlePlaySingleChord(ch, idx);
                  }
                }}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isActive
                    ? "bg-accent-soft border-accent ring-2 ring-accent/30 shadow-xs"
                    : isFrozen
                    ? "bg-amber-500/5 border-amber-500/50"
                    : changedFromOrig && compareWithOriginal
                    ? "bg-canvas border-accent/40 hover:border-accent"
                    : "bg-canvas border-line hover:border-accent/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-accent">
                    c.{ch.measure} · {ch.degree}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-muted tabular-nums">
                      {ch.durationBeats} t
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFreezeChord(idx, ch);
                      }}
                      title={isFrozen ? "Desbloquear acorde" : "Fijar acorde al cambiar rearmonización"}
                      aria-label={isFrozen ? `Desbloquear ${chordLabel}` : `Fijar ${chordLabel}`}
                      className={`p-1 rounded border cursor-pointer transition ${
                        isFrozen
                          ? "bg-amber-500 border-amber-500 text-slate-950"
                          : "bg-surface border-line text-muted hover:text-ink"
                      }`}
                    >
                      {isFrozen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-display text-xl font-semibold text-ink tracking-tight">
                    {chordLabel}
                  </p>
                  {isActive && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-accent">
                      Sonando
                    </span>
                  )}
                </div>

                {/* Guide Tones (3rd & 7th) Highlight */}
                {showGuideTones && guideInfo && (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      {guideInfo.thirdLabel}: {guideInfo.thirdName}
                    </span>
                    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                      {guideInfo.seventhLabel}: {guideInfo.seventhName}
                    </span>
                  </div>
                )}

                {showGuideTones && transition && (
                  <p className="text-[10px] text-ink/85 leading-snug bg-surface border border-line/70 rounded-md px-2 py-1">
                    {transition.summary}
                  </p>
                )}

                {compareWithOriginal && changedFromOrig && origLabel && (
                  <p className="text-[11px] font-mono text-muted">
                    Orig: <span className="line-through">{origLabel}</span>
                  </p>
                )}

                <p className="text-[11px] font-medium text-ink/85 leading-snug">
                  {ch.harmonicAnalysis}
                </p>
                <p className="text-[10px] text-muted leading-snug">
                  Escala: {ch.scaleSuggestion}
                </p>
                {ch.authorNote && (
                  <p className="mt-0.5 text-[10px] text-accent leading-snug italic">
                    {ch.authorNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Instrument-Specific Tips */}
        <div className="space-y-2.5 pt-2 border-t border-line">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Aplicación por instrumento — {activeLayer.author}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              [
                { id: "piano" as const, title: "Piano (Voicings A/B)", text: activeLayer.instrumentTips.piano },
                { id: "guitar" as const, title: "Guitarra (Drops / Sets)", text: activeLayer.instrumentTips.guitar },
                { id: "bass" as const, title: "Bajo (Walking / Guía)", text: activeLayer.instrumentTips.bass },
                { id: "melodic" as const, title: "Melódicos (Líneas / Celdas)", text: activeLayer.instrumentTips.melodic },
              ]
            ).map((tip) => {
              const isFocused = focus === tip.id;
              return (
                <div
                  key={tip.id}
                  className={`p-3.5 rounded-xl border space-y-1 ${
                    isFocused
                      ? "bg-accent-soft/70 border-accent/60"
                      : "bg-canvas border-line"
                  }`}
                >
                  <p
                    className={`text-[11px] font-semibold ${
                      isFocused ? "text-accent" : "text-ink"
                    }`}
                  >
                    {tip.title} {isFocused ? "• Activo" : ""}
                  </p>
                  <p className="text-xs text-muted leading-relaxed">{tip.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
