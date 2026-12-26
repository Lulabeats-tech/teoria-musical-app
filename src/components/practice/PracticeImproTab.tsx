// src/components/practice/PracticeImproTab.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import {
  AudioPrecisionScheduler,
  MetroSoundType,
  NOTE_NAMES,
  NOTE_NAMES_ES,
  PROGRESSION_PRESETS,
  STOP_ALL_AUDIO_EVENT,
  playBassNote,
  playChord,
  playPianoNote,
  stopAllAudio,
} from "../../lib/audio";
import {
  STANDARDS_CORPUS,
  STANDARDS_PROGRESSION_PRESETS,
  type ReharmonizationLayerId,
} from "../../data/standardsCorpus";
import type { CustomCell, CustomProgression } from "../../lib/storage";
import type { InstrumentProfile } from "../../context/InstrumentContext";
import { Piano88 } from "../Piano88";
import {
  MelodicCellPlayer,
  type MelodicApproach,
  type MelodicTransposition,
} from "../MelodicCellPlayer";
import { VoiceLeadingPanel } from "../VoiceLeadingPanel";
import { PhraseGeneratorPanel } from "../PhraseGeneratorPanel";
import { BackingTrackPanel } from "../BackingTrackPanel";
import { AbcQuickNotationPanel } from "../AbcQuickNotationPanel";
import { SongbookPanel } from "../SongbookPanel";
import { PedagogicalHeader } from "../PedagogicalHeader";
import { BergonziLibraryPanel } from "../BergonziLibraryPanel";

export type ImproToolId = "celulas" | "progresiones" | "backing" | "cancionero";
export type MelodicViewMode = "celulas" | "generador" | "abc";

export interface PracticeImproTabProps {
  instrumentProfile: InstrumentProfile;
  improTool: ImproToolId;
  onChangeImproTool: (tool: ImproToolId) => void;
  rootPc: number;
  onChangeRootPc: (pc: number) => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  progressionId: string;
  onChangeProgressionId: (id: string) => void;
  customProgressions: CustomProgression[];
  cellId: string;
  onChangeCellId: (id: string) => void;
  customCells: CustomCell[];
  onAddCustomCell?: (cell: CustomCell) => void;
  onDeleteCustomCell?: (id: string) => void;
  melodicTransposition: MelodicTransposition;
  onChangeMelodicTransposition: (next: MelodicTransposition) => void;
  melodicApproach: MelodicApproach;
  melodicViewMode: MelodicViewMode;
  onChangeMelodicViewMode: (mode: MelodicViewMode) => void;
  transpositionLabel: string;
  clef: "treble" | "bass";
}

export function PracticeImproTab({
  instrumentProfile,
  improTool,
  onChangeImproTool,
  rootPc,
  onChangeRootPc,
  bpm,
  onChangeBpm,
  progressionId,
  onChangeProgressionId,
  customProgressions,
  cellId,
  onChangeCellId,
  customCells,
  onAddCustomCell,
  onDeleteCustomCell,
  melodicTransposition,
  onChangeMelodicTransposition,
  melodicApproach,
  melodicViewMode,
  onChangeMelodicViewMode,
  transpositionLabel,
  clef,
}: PracticeImproTabProps) {
  const [progChordIdx, setProgChordIdx] = useState<number>(0);
  const [progPlaying, setProgPlaying] = useState<boolean>(false);
  const progTimerRef = useRef<number | null>(null);
  const progSchedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const [fretSwing, setFretSwing] = useState<number>(0.50);
  const [fretMetroSound, setFretMetroSound] = useState<MetroSoundType>("ride");
  const [fretBpmLadder, setFretBpmLadder] = useState<boolean>(false);
  const [cellActiveMidi, setCellActiveMidi] = useState<number | null>(null);

  const allProgressions = useMemo(() => {
    const customs = customProgressions.map((cp) => ({
      id: cp.id,
      label: `${cp.label} (Propia)`,
      desc: cp.desc,
      chords: cp.chords,
    }));
    return [...STANDARDS_PROGRESSION_PRESETS, ...PROGRESSION_PRESETS, ...customs];
  }, [customProgressions]);

  const activeProgression =
    allProgressions.find((p) => p.id === progressionId) ?? allProgressions[0];

  const stopProgressionLoop = useCallback(() => {
    if (progSchedulerRef.current) {
      progSchedulerRef.current.stop();
      progSchedulerRef.current = null;
    }
    if (progTimerRef.current !== null) {
      window.clearTimeout(progTimerRef.current);
      progTimerRef.current = null;
    }
    setProgPlaying(false);
  }, []);

  useEffect(() => () => stopProgressionLoop(), [stopProgressionLoop]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopProgressionLoop);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopProgressionLoop);
  }, [stopProgressionLoop]);

  useEffect(() => {
    stopProgressionLoop();
    setProgChordIdx(0);
  }, [progressionId, rootPc, improTool, stopProgressionLoop]);

  useEffect(() => {
    progSchedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  const handleToggleProgression = () => {
    if (progPlaying) {
      stopProgressionLoop();
      return;
    }
    if (!activeProgression || activeProgression.chords.length === 0) return;
    setProgPlaying(true);

    const chords = activeProgression.chords;
    const totalBeats = Math.max(1, chords.reduce((sum, c) => sum + c.beats, 0));
    const totalSteps = totalBeats * 2;

    const sched = new AudioPrecisionScheduler({
      bpm,
      swingFactor: fretSwing,
      metroSound: fretMetroSound,
      bpmLadder: fretBpmLadder,
      subdivisionsPerBeat: 2,
      beatsPerBar: 4,
      onStep: ({ stepIndex, audioTime, isOffBeat }) => {
        if (isOffBeat) return;
        const beatInCycle = Math.floor(stepIndex / 2) % totalBeats;
        let accumulatedBeats = 0;
        let targetChordIdx = 0;
        let chordStartBeat = 0;

        for (let i = 0; i < chords.length; i++) {
          if (beatInCycle >= accumulatedBeats && beatInCycle < accumulatedBeats + chords[i].beats) {
            targetChordIdx = i;
            chordStartBeat = accumulatedBeats;
            break;
          }
          accumulatedBeats += chords[i].beats;
        }

        setProgChordIdx(targetChordIdx);

        const ch = chords[targetChordIdx];
        if (ch && beatInCycle === chordStartBeat) {
          const midis = ch.voicing.map((s) => 60 + rootPc + s);
          const durSec = Math.max(0.6, (ch.beats * 60) / bpm);
          playChord(midis, durSec * 0.92, 0.02);
        } else if (ch && (beatInCycle - chordStartBeat) % 2 === 0) {
          playBassNote(36 + ((rootPc + ch.rootOffset) % 12), 0.35, 0.14, audioTime);
        }
      },
      onLoopComplete: (_count, nextBpm) => {
        if (fretBpmLadder && nextBpm !== bpm) {
          onChangeBpm(nextBpm);
        }
      },
      onBpmChange: (nextBpm) => {
        onChangeBpm(nextBpm);
      },
    });

    progSchedulerRef.current = sched;
    sched.start(totalSteps, 0);
  };

  const orderedImproTools = useMemo(() => {
    const all = [
      { id: "celulas" as const, label: "Células de Bergonzi y Frases" },
      { id: "progresiones" as const, label: "Progresiones y Enlace de Voces" },
      { id: "backing" as const, label: "Backing Tracks" },
      { id: "cancionero" as const, label: "Cancionero (ChordPro)" },
    ];
    const orderByInst: Record<string, Array<(typeof all)[number]["id"]>> = {
      bass: ["backing", "progresiones", "celulas", "cancionero"],
      melodic: ["celulas", "backing", "progresiones", "cancionero"],
      piano: ["progresiones", "celulas", "backing", "cancionero"],
      guitar: ["progresiones", "backing", "celulas", "cancionero"],
      percussion: ["backing", "progresiones", "celulas", "cancionero"],
      theory: ["celulas", "progresiones", "backing", "cancionero"],
    };
    const order = orderByInst[instrumentProfile] ?? orderByInst.theory;
    return order.map((id) => all.find((t) => t.id === id)!);
  }, [instrumentProfile]);

  return (
    <div className="mt-4 space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {orderedImproTools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.id !== improTool) stopAllAudio();
              onChangeImproTool(t.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              improTool === t.id
                ? "bg-accent text-white border-accent"
                : "bg-surface border-line text-ink hover:border-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {improTool === "backing" ? (
        <section>
          <PedagogicalHeader
            title="Backing Tracks y Acompañamiento Real"
            goal="Practica escalas, celdas melódicas y voicings sobre una base rítmico-armónica con bajo y batería en tiempo real."
            steps={[
              "Elige la progresión y ajusta el tempo en BPM.",
              "Activa la reproducción y sigue los cambios de acorde en pantalla.",
              "Improvisa usando tus tonalidades del día y grábate arriba con la grabadora.",
            ]}
          />
          <BackingTrackPanel />
        </section>
      ) : improTool === "cancionero" ? (
        <section>
          <PedagogicalHeader
            title="Cancionero Interactivo (ChordPro)"
            goal="Importa o edita temas con letra y cifrado, transpón a tu tonalidad cómoda y repasa repertorio completo."
            steps={[
              "Selecciona una canción del cancionero o pega tu propio tema en formato ChordPro.",
              "Usa el transpositor para adaptarlo a tu registro vocal o instrumento.",
              "Haz clic en los cifrados para escuchar el acorde mientras estudias la forma.",
            ]}
          />
          <SongbookPanel />
        </section>
      ) : improTool === "progresiones" ? (
        <section className="space-y-6">
          <PedagogicalHeader
            title="Progresiones Armónicas, Estándares y Enlace de Voces"
            goal="Practica cadencias II–V–I y estándares con swing real, plato ride y conducción suave de voces entre acordes."
            steps={[
              "Elige un estándar o cadencia y compara su lente original frente a Mark Levine, Barry Harris o Ted Greene.",
              "Ajusta el tempo, el swing y activa opcionalmente la Escalera de BPM (+5 cada 2 vueltas).",
              "Usa el panel inferior de Enlace de Voces para estudiar los movimientos de semitono entre notas guía.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-line">
              <div className="flex flex-wrap items-center gap-3">
                <label className="sr-only" htmlFor="prog-root">Tonalidad</label>
                <select
                  id="prog-root"
                  value={rootPc}
                  onChange={(e) => onChangeRootPc(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Centro tonal: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="prog-select">Progresión</label>
                <select
                  id="prog-select"
                  value={activeProgression.id}
                  onChange={(e) => onChangeProgressionId(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer max-w-xs md:max-w-md truncate"
                >
                  <optgroup label="🎷 Estándares del Repertorio (Real Book)">
                    {allProgressions
                      .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_original"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                  </optgroup>
                  <optgroup label="⚡ Rearmonización Mark Levine (Tritono & Secundarios)">
                    {allProgressions
                      .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_levine"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                  </optgroup>
                  <optgroup label="🔄 Rearmonización Barry Harris (6ª & Disminuidos)">
                    {allProgressions
                      .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_barry_harris"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                  </optgroup>
                  <optgroup label="🎯 Conducción Ted Greene / Voice Leading">
                    {allProgressions
                      .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_voice_leading"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                  </optgroup>
                  <optgroup label="📚 Cadencias y Fórmulas Jazz Clásicas">
                    {PROGRESSION_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </optgroup>
                  {customProgressions.length > 0 && (
                    <optgroup label="⭐ Mis Progresiones Propias">
                      {customProgressions.map((cp) => (
                        <option key={cp.id} value={cp.id}>{cp.label} (Propia)</option>
                      ))}
                    </optgroup>
                  )}
                </select>

                <div className="flex items-center gap-2 px-3 py-1.5 bg-canvas border border-line rounded-lg text-xs">
                  <span className="font-mono font-semibold text-ink tabular-nums">{bpm} BPM</span>
                  <input
                    type="range"
                    min={50}
                    max={190}
                    value={bpm}
                    onChange={(e) => onChangeBpm(Number(e.target.value))}
                    aria-label="Tempo de progresión"
                    className="w-24 accent-[#1E3A8A] cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleProgression}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                >
                  {progPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{progPlaying ? "Detener bucle" : "Reproducir progresión"}</span>
                </button>
              </div>
            </div>

            {/* Precision Swing & Ride Cymbal Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-surface border border-line rounded-xl text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-canvas px-3 py-1.5 rounded-lg border border-line">
                  <span className="text-muted font-medium">Swing:</span>
                  <input
                    type="range"
                    min={50}
                    max={67}
                    step={1}
                    value={Math.round(fretSwing * 100)}
                    onChange={(e) => setFretSwing(Number(e.target.value) / 100)}
                    aria-label="Ajuste de swing"
                    className="w-20 accent-accent cursor-pointer"
                  />
                  <span className="font-mono text-accent font-semibold tabular-nums w-20">
                    {Math.round(fretSwing * 100)}% {fretSwing <= 0.52 ? "(Recto)" : fretSwing >= 0.65 ? "(Swing)" : "(Medio)"}
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-canvas p-1 rounded-lg border border-line">
                  <span className="text-muted px-1.5">Metrónomo:</span>
                  {(["ride", "click", "silent"] as const).map((snd) => (
                    <button
                      key={snd}
                      type="button"
                      onClick={() => setFretMetroSound(snd)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                        fretMetroSound === snd
                          ? "bg-accent text-white shadow-xs"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {snd === "ride" ? "🥁 Ride Jazz" : snd === "click" ? "⏱️ Click" : "Silencio"}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setFretBpmLadder((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    fretBpmLadder
                      ? "bg-accent-soft text-accent border-accent/40 shadow-xs"
                      : "bg-canvas text-muted border-line hover:text-ink"
                  }`}
                  title="Aumenta automáticamente +5 BPM cada 2 vueltas de la progresión"
                >
                  {fretBpmLadder ? "⚡ Escalera BPM (+5/2 vueltas): ACTIVA" : "Escalera BPM (+5): Inactiva"}
                </button>
              </div>

              <p className="text-[11px] text-muted italic">
                Planificador determinista Web Audio con subdivisión swing y plato ride de jazz.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {activeProgression.label} en {NOTE_NAMES[rootPc]}
              </h2>
              <p className="text-xs text-muted">{activeProgression.desc}</p>
              {(() => {
                const stdMatch = STANDARDS_CORPUS.find((s) =>
                  activeProgression.id.startsWith(`std_${s.id}_`)
                );
                if (!stdMatch) return null;
                const currentLayerId = activeProgression.id.replace(
                  `std_${stdMatch.id}_`,
                  ""
                ) as ReharmonizationLayerId;
                const activeLayer = stdMatch.layers[currentLayerId] ?? stdMatch.layers.original;
                const lensOrder: Array<{ id: ReharmonizationLayerId; shortLabel: string }> = [
                  { id: "original", shortLabel: "Original / Real Book" },
                  { id: "levine", shortLabel: "Mark Levine (Tritono)" },
                  { id: "barry_harris", shortLabel: "Barry Harris (6ª/°7)" },
                  { id: "voice_leading", shortLabel: "Ted Greene / Voice Leading" },
                ];
                return (
                  <div className="mt-2 p-3 bg-canvas border border-line rounded-xl space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                        Lente Armónica — {stdMatch.title}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {lensOrder.map((lens) => (
                          <button
                            key={lens.id}
                            type="button"
                            onClick={() => onChangeProgressionId(`std_${stdMatch.id}_${lens.id}`)}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                              currentLayerId === lens.id
                                ? "bg-accent text-white border-accent"
                                : "bg-surface text-ink border-line hover:border-accent/60"
                            }`}
                          >
                            {lens.shortLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      <strong className="text-ink">{activeLayer.author}:</strong> {activeLayer.keyPedagogy}
                    </p>
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {activeProgression.chords.map((ch, idx) => {
                const cName = NOTE_NAMES[(rootPc + ch.rootOffset) % 12];
                const isCur = idx === progChordIdx;
                const chordMidis = ch.voicing.map((v) => 60 + rootPc + v);
                return (
                  <button
                    key={`${idx}-${ch.degree}`}
                    type="button"
                    onClick={() => {
                      setProgChordIdx(idx);
                      playChord(chordMidis, 1.3, 0.02);
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      isCur
                        ? "bg-accent-soft border-accent text-ink"
                        : "bg-canvas border-line hover:border-accent/50 text-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-accent">{ch.degree}</span>
                      <span className="font-mono text-[11px] text-muted tabular-nums">{ch.beats} pulsos</span>
                    </div>
                    <p className="mt-1 font-display text-xl font-semibold text-ink">
                      {cName}
                      {ch.suffix}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-muted">
                      {chordMidis.map((m) => NOTE_NAMES[(m % 12 + 12) % 12]).join(" · ")}
                    </p>
                  </button>
                );
              })}
            </div>

            {instrumentProfile !== "melodic" && (() => {
              const cur = activeProgression.chords[progChordIdx % activeProgression.chords.length];
              const chordMidis = cur.voicing.map((s) => 60 + rootPc + s);
              const lh = chordMidis.filter((m) => m < 58);
              const rh = chordMidis.filter((m) => m >= 58);
              return (
                <div className="bg-surface rounded-xl p-4 border border-line max-w-full overflow-hidden">
                  <Piano88
                    hand="both"
                    labelMode="note"
                    lhMidis={lh}
                    rhMidis={rh}
                    onKeyClick={(midi) => playPianoNote(midi, 0.8)}
                    defaultFocused
                    showFocusToggle
                    autoScroll
                    showMinimap={false}
                  />
                </div>
              );
            })()}

            <VoiceLeadingPanel />
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <PedagogicalHeader
            title="Células Melódicas, Bergonzi y Fraseo"
            goal="Asimila vocabulario de improvisación (permutaciones de Bergonzi, Barry Harris, notas guía) con transposición automática para vientos."
            steps={[
              "Elige entre Células Clásicas, Generador de Frases o Notación ABC en tu tonalidad activa.",
              "Activa el metrónomo o reproduce la célula para interiorizar el fraseo.",
              "Canta primero la línea y luego transpórtala al resto de tus tonalidades del día.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Células melódicas y Vientos / Cuerdas ({NOTE_NAMES[rootPc]})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Arpegios desplegados, notas guía horizontales 3ª → 7ª, Bergonzi, Barry Harris, Lefkowitz-Brown y transposición transparente Do / Si♭ / Tenor / Mi♭ / Fa.
                </p>
                <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-accent-soft text-accent">
                  <span>Audio: Tono real (Do)</span>
                  <span aria-hidden="true">·</span>
                  <span>Partitura: {transpositionLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Clave de {clef === "bass" ? "Fa" : "Sol"}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => onChangeMelodicViewMode("celulas")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      melodicViewMode === "celulas"
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Células clásicas
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMelodicViewMode("generador")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      melodicViewMode === "generador"
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Generador Bergonzi / Barry Harris
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMelodicViewMode("abc")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      melodicViewMode === "abc"
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Notación ABC
                  </button>
                </div>

                <select
                  aria-label="Centro tonal de célula"
                  value={rootPc}
                  onChange={(e) => onChangeRootPc(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Centro tonal real: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {melodicViewMode === "celulas" ? (
              <div className="space-y-6">
                <MelodicCellPlayer
                  rootPc={rootPc}
                  cellId={cellId}
                  onChangeCellId={onChangeCellId}
                  bpm={bpm}
                  onChangeBpm={onChangeBpm}
                  onActiveMidiChange={setCellActiveMidi}
                  customCells={customCells}
                  onAddCustomCell={onAddCustomCell ?? (() => {})}
                  onDeleteCustomCell={onDeleteCustomCell ?? (() => {})}
                  transposition={melodicTransposition}
                  onChangeTransposition={onChangeMelodicTransposition}
                  melodicApproach={melodicApproach}
                />
                <BergonziLibraryPanel
                  rootPc={rootPc}
                  bpm={bpm}
                  onActiveMidiChange={setCellActiveMidi}
                />
              </div>
            ) : melodicViewMode === "generador" ? (
              <PhraseGeneratorPanel rootPc={rootPc} bpm={bpm} />
            ) : (
              <AbcQuickNotationPanel rootPc={rootPc} bpm={bpm} />
            )}
          </div>

          {(instrumentProfile === "piano" || instrumentProfile === "theory") && (
            <div className="bg-surface rounded-xl p-4 border border-line max-w-full overflow-hidden">
              <Piano88
                hand="RH"
                labelMode="note"
                rhMidis={cellActiveMidi !== null ? [cellActiveMidi] : []}
                onKeyClick={(midi) => playPianoNote(midi, 0.7)}
                defaultFocused
                showFocusToggle
                autoScroll
                showMinimap={false}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
