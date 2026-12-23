// src/components/practice/PracticeVoicingsTab.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play, Volume2 } from "lucide-react";
import {
  CHORD_PRESETS,
  NOTE_NAMES,
  NOTE_NAMES_ES,
  SCALE_PRESETS,
  STOP_ALL_AUDIO_EVENT,
  playBassNote,
  playChord,
  playPianoNote,
  stopAllAudio,
} from "../../lib/audio";
import type { PracticeConfig as LegacyPracticeConfig } from "../../lib/data";
import type { InstrumentProfile } from "../../context/InstrumentContext";
import type { PracticeConfig } from "../../context/PracticeContext";
import {
  generatePianoSequence,
  type PatternType,
  type PianoStep,
} from "../../lib/pianoEngine";
import {
  generateFretboardPattern,
  type BassFingeringStyle,
  type BassHarmonyPreset,
  type FingeringSystem,
  type GuitarStringSet,
  type GuitarVoicingFamily,
  type InstrumentPreset,
} from "../../lib/fretboardEngine";
import { downloadSequenceAsMidi } from "../../lib/midiExporter";
import { Piano88, type HandDisplay, type PianoLabelMode } from "../Piano88";
import FretboardVisualizer from "../FretboardVisualizer";
import { UniversalVoicingLab } from "../UniversalVoicingLab";
import { PitchConstellationSVG } from "../PitchConstellationSVG";
import { PianoFingeringPanel } from "../PianoFingeringPanel";
import { GoodrickCyclesPanel } from "../GoodrickCyclesPanel";
import { ChordFlashcardGym } from "../ChordFlashcardGym";
import { DropVoicingLab } from "../DropVoicingLab";
import { PedagogicalHeader } from "../PedagogicalHeader";
import { AdaptiveInstrumentScore } from "../AdaptiveInstrumentScore";

export type VoicingToolId =
  | "universal"
  | "piano88"
  | "diapason"
  | "goodrick"
  | "fingering"
  | "flashcards"
  | "drop_legacy";

export type PianoVoicingMode = NonNullable<LegacyPracticeConfig["pianoVoicingMode"]>;
export type PianoScaleApproach = NonNullable<LegacyPracticeConfig["pianoScaleApproach"]>;

const MOVEMENT_PATTERN_OPTIONS: Array<{ id: PatternType; label: string }> = [
  { id: "linear_up_down", label: "Lineal (sube y baja)" },
  { id: "thirds_step_up_down", label: "Terceras paso a paso" },
  { id: "thirds_all_up_then_down", label: "Terceras en bloque" },
  { id: "broken_chords_up_down", label: "Acordes quebrados" },
];

const FRET_INSTRUMENT_OPTIONS: Array<{ id: InstrumentPreset; label: string }> = [
  { id: "guitar_6", label: "Guitarra 6 cuerdas" },
  { id: "guitar_7", label: "Guitarra 7 cuerdas" },
  { id: "drop_d", label: "Guitarra Drop D" },
  { id: "bass_4", label: "Bajo 4 cuerdas" },
  { id: "bass_5", label: "Bajo 5 cuerdas" },
];

const FRET_SYSTEM_OPTIONS: Array<{ id: FingeringSystem; label: string }> = [
  { id: "all_neck", label: "Todo el mástil" },
  { id: "pos_1", label: "Posición 1 (Vertical)" },
  { id: "pos_2", label: "Posición 2 (Vertical)" },
  { id: "pos_3", label: "Posición 3 (Vertical)" },
  { id: "pos_4", label: "Posición 4 (Vertical)" },
  { id: "pos_5", label: "Posición 5 (Vertical)" },
  { id: "pos_6", label: "Posición 6 (Vertical)" },
  { id: "pos_7", label: "Posición 7 (Vertical)" },
  { id: "horiz_1", label: "Horizontal (1 cuerda)" },
  { id: "horiz_2", label: "Horizontal (2 cuerdas)" },
  { id: "set_1234", label: "Set cuerdas 1-2-3-4" },
  { id: "set_2345", label: "Set cuerdas 2-3-4-5" },
  { id: "set_3456", label: "Set cuerdas 3-4-5-6" },
  { id: "diag_tl_br", label: "Diagonal ↘ (Arriba-izq → Abajo-der)" },
  { id: "diag_tr_bl", label: "Diagonal ↙ (Arriba-der → Abajo-izq)" },
  { id: "bass_low_pos", label: "Bajo · Posición grave" },
  { id: "bass_octaves", label: "Bajo · Conexión de octavas" },
];

const PIANO_VOICING_OPTIONS: Array<{ id: PianoVoicingMode; label: string; tip: string }> = [
  { id: "standard", label: "Bloque cerrado", tip: "Posición fundamental compacta en mano derecha." },
  { id: "drop2", label: "Drop 2 (LH/RH)", tip: "2ª voz desde arriba baja 1 octava a la mano izquierda." },
  { id: "drop3", label: "Drop 3", tip: "3ª voz desde arriba baja 1 octava ampliando el rango." },
  { id: "lh_rh_split", label: "Reparto LH + RH", tip: "Fundamental y 5ª en LH, tétrada/tensiones en RH." },
  { id: "shell", label: "Shell (1–3–7)", tip: "Esqueleto armónico esencial en mano izquierda (LH)." },
  { id: "rootless_a", label: "Rootless Pos. A", tip: "Sin fundamental (3–5–7–9) en registro medio (Bill Evans)." },
  { id: "rootless_b", label: "Rootless Pos. B", tip: "Sin fundamental invertida (7–9–3–5) en registro medio." },
  { id: "moody", label: "Paleta de Moody", tip: "Armonización amplia sobre el bajo con conducción mínima." },
];

const PIANO_SCALE_APPROACH_OPTIONS: Array<{ id: PianoScaleApproach; label: string; tip: string }> = [
  { id: "one_hand", label: "1 mano", tip: "Foco en paso de pulgar 1-2-3 / 1-2-3-4 en una octava." },
  { id: "two_hands_parallel", label: "2 manos paralelo", tip: "Ambas manos a distancia de octava vigilando cruce de dedos." },
  { id: "two_hands_contrary", label: "2 manos contrario", tip: "Movimiento simétrico opuesto desde la tónica central." },
  { id: "thirds_sixths_tenths", label: "3ªs / 6ªs / 10ªs", tip: "Escala armonizada por intervalos paralelos entre LH y RH." },
];

export interface PracticeVoicingsTabProps {
  instrumentProfile: InstrumentProfile;
  voicingTool: VoicingToolId;
  onChangeVoicingTool: (tool: VoicingToolId) => void;
  rootPc: number;
  onChangeRootPc: (pc: number) => void;
  explorerMode: "acorde" | "escala";
  onSwitchMode: (mode: "acorde" | "escala") => void;
  presetId: string;
  onChangePresetId: (id: string) => void;
  pianoOctaves: 1 | 2;
  onChangePianoOctaves: (octaves: 1 | 2) => void;
  movementPattern: PatternType;
  onChangeMovementPattern: (pattern: PatternType) => void;
  pianoHand: HandDisplay;
  onChangePianoHand: (hand: HandDisplay) => void;
  pianoVoicingMode: PianoVoicingMode;
  onChangePianoVoicingMode: (mode: PianoVoicingMode) => void;
  pianoScaleApproach: PianoScaleApproach;
  onChangePianoScaleApproach: (approach: PianoScaleApproach) => void;
  fretInstrument: InstrumentPreset;
  onChangeFretInstrument: (inst: InstrumentPreset) => void;
  fretSystem: FingeringSystem;
  onChangeFretSystem: (sys: FingeringSystem) => void;
  fretBpm: number;
  guitarVoicingFamily: GuitarVoicingFamily;
  guitarStringSet: GuitarStringSet;
  bassStyle: BassFingeringStyle;
  bassHarmonyPreset: BassHarmonyPreset;
  onOpenInAtril: (instrument: PracticeConfig["instrument"]) => void;
}

export function PracticeVoicingsTab({
  instrumentProfile,
  voicingTool,
  onChangeVoicingTool,
  rootPc,
  onChangeRootPc,
  explorerMode,
  onSwitchMode,
  presetId,
  onChangePresetId,
  pianoOctaves,
  onChangePianoOctaves,
  movementPattern,
  onChangeMovementPattern,
  pianoHand,
  onChangePianoHand,
  pianoVoicingMode,
  onChangePianoVoicingMode,
  pianoScaleApproach,
  onChangePianoScaleApproach,
  fretInstrument,
  onChangeFretInstrument,
  fretSystem,
  onChangeFretSystem,
  fretBpm,
  guitarVoicingFamily,
  guitarStringSet,
  bassStyle,
  bassHarmonyPreset,
  onOpenInAtril,
}: PracticeVoicingsTabProps) {
  const [pianoLabelMode, setPianoLabelMode] = useState<PianoLabelMode>("note");
  const [pianoActiveIdx, setPianoActiveIdx] = useState<number | null>(null);
  const [pianoPlaying, setPianoPlaying] = useState(false);
  const pianoTimerRef = useRef<number | null>(null);

  const presetList = explorerMode === "acorde" ? CHORD_PRESETS : SCALE_PRESETS;
  const activePreset = presetList.find((p) => p.id === presetId) ?? presetList[0];

  const highlightedMidis = useMemo(() => {
    const base = 60 + rootPc;
    return activePreset.intervals.map((semi) => base + semi);
  }, [rootPc, activePreset]);

  const pianoSplitVoicing = useMemo<{
    lhMidis: number[];
    rhMidis: number[];
    guideMidis: number[];
  }>(() => {
    const base = 60 + rootPc;
    const ivs = activePreset.intervals;
    const guideSemis = new Set([3, 4, 10, 11]);
    const gMidis: number[] = [];

    if (explorerMode === "acorde") {
      const m0 = base + (ivs[0] ?? 0);
      const m1 = base + (ivs[1] ?? 4);
      const m2 = base + (ivs[2] ?? 7);
      const m3 = base + (ivs[3] ?? ivs[2] ?? 11);

      if (pianoVoicingMode === "drop2") {
        const lh = [m0 - 12, m2 - 12];
        const rh = [m1, m3];
        [...lh, ...rh].forEach((m) => {
          if (guideSemis.has((m - base + 24) % 12)) gMidis.push(m);
        });
        return { lhMidis: lh, rhMidis: rh, guideMidis: gMidis };
      }
      if (pianoVoicingMode === "drop3") {
        const lh = [m0 - 12, m1 - 12];
        const rh = [m2, m3];
        [...lh, ...rh].forEach((m) => {
          if (guideSemis.has((m - base + 24) % 12)) gMidis.push(m);
        });
        return { lhMidis: lh, rhMidis: rh, guideMidis: gMidis };
      }
      if (pianoVoicingMode === "lh_rh_split") {
        const lh = [m0 - 12, m0 - 12 + (ivs[2] ?? 7)];
        const rh = highlightedMidis;
        rh.forEach((m) => {
          if (guideSemis.has((m - base + 24) % 12)) gMidis.push(m);
        });
        return { lhMidis: lh, rhMidis: rh, guideMidis: gMidis };
      }
      if (pianoVoicingMode === "shell") {
        const third = ivs.find((s) => s === 3 || s === 4) ?? 4;
        const sev = ivs.find((s) => s === 10 || s === 11 || s === 9) ?? 10;
        const lh = [base - 12, base - 12 + third, base - 12 + sev];
        return { lhMidis: lh, rhMidis: [], guideMidis: [base - 12 + third, base - 12 + sev] };
      }
      if (pianoVoicingMode === "rootless_a" || pianoVoicingMode === "rootless_b") {
        const third = ivs.find((s) => s === 3 || s === 4) ?? 4;
        const fifth = ivs.find((s) => s === 6 || s === 7 || s === 8) ?? 7;
        const sev = ivs.find((s) => s === 10 || s === 11) ?? 10;
        const ninth = 14;
        const lh =
          pianoVoicingMode === "rootless_a"
            ? [base - 12 + third, base - 12 + fifth, base - 12 + sev, base - 12 + ninth]
            : [base - 12 + sev - 12, base - 12 + ninth - 12, base - 12 + third, base - 12 + fifth];
        return {
          lhMidis: lh,
          rhMidis: [base + 12],
          guideMidis: lh.filter((m) => guideSemis.has(((m - base) % 12 + 12) % 12)),
        };
      }
      if (pianoVoicingMode === "moody") {
        const lh = [base - 24, base - 12];
        const rh = [m1, m2, m3, base + 14];
        return {
          lhMidis: lh,
          rhMidis: rh,
          guideMidis: rh.filter((m) => guideSemis.has(((m - base) % 12 + 12) % 12)),
        };
      }
      return { lhMidis: [], rhMidis: highlightedMidis, guideMidis: [] };
    }

    // Never show a static ghost chord (e.g. LH C-E-G) during scale, interval, or arpeggio runs.
    return { lhMidis: [], rhMidis: [], guideMidis: [] };
  }, [rootPc, activePreset.intervals, explorerMode, pianoVoicingMode, highlightedMidis]);

  const pianoSequence = useMemo<PianoStep[]>(() => {
    return generatePianoSequence({
      rootMidi: 60 + rootPc,
      scaleIntervals: activePreset.intervals,
      octaves: pianoOctaves,
      pattern: movementPattern,
      stepDuration: 0.45,
    });
  }, [rootPc, activePreset.intervals, pianoOctaves, movementPattern]);

  const stopPianoPlayback = useCallback(() => {
    if (pianoTimerRef.current !== null) {
      window.clearTimeout(pianoTimerRef.current);
      pianoTimerRef.current = null;
    }
    setPianoPlaying(false);
    setPianoActiveIdx(null);
  }, []);

  useEffect(() => () => stopPianoPlayback(), [stopPianoPlayback]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPianoPlayback);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPianoPlayback);
  }, [stopPianoPlayback]);

  useEffect(() => {
    stopPianoPlayback();
  }, [rootPc, activePreset.id, pianoOctaves, movementPattern, voicingTool, stopPianoPlayback]);

  const handlePlayPianoSequence = () => {
    if (pianoPlaying) {
      stopPianoPlayback();
      return;
    }
    if (pianoSequence.length === 0) return;
    setPianoPlaying(true);
    let idx = 0;
    const stepMs = Math.max(160, Math.round((60 / fretBpm) * 1000 * 0.55));
    const tick = () => {
      if (idx >= pianoSequence.length) {
        stopPianoPlayback();
        return;
      }
      const step = pianoSequence[idx];
      setPianoActiveIdx(idx);
      playPianoNote(step.midi, Math.max(0.25, stepMs / 1000));
      idx += 1;
      pianoTimerRef.current = window.setTimeout(tick, stepMs);
    };
    tick();
  };

  const orderedVoicingTools = useMemo(() => {
    const all = [
      { id: "universal" as const, label: "Universal Voicing Lab (Drops)" },
      { id: "fingering" as const, label: "Digitación de Piano (1–5)" },
      { id: "piano88" as const, label: "Piano 88 y Escalas" },
      {
        id: "diapason" as const,
        label: instrumentProfile === "bass" ? "Bajo (Diapasón 4/5c)" : "Guitarra y Bajo (Mástil)",
      },
      { id: "goodrick" as const, label: "Ciclos de Mick Goodrick" },
      { id: "flashcards" as const, label: "Gimnasio de Acordes" },
      { id: "drop_legacy" as const, label: "Drop Lab (Inversiones)" },
    ];
    const orderByInst: Record<string, Array<(typeof all)[number]["id"]>> = {
      piano: ["universal", "fingering", "piano88", "goodrick", "flashcards", "drop_legacy", "diapason"],
      guitar: ["diapason", "universal", "goodrick", "drop_legacy", "flashcards", "piano88", "fingering"],
      bass: ["diapason", "universal", "goodrick", "flashcards", "drop_legacy", "piano88", "fingering"],
      melodic: ["flashcards", "goodrick", "universal", "piano88", "diapason", "fingering", "drop_legacy"],
      percussion: ["universal", "piano88", "diapason", "goodrick", "flashcards", "fingering", "drop_legacy"],
      theory: ["universal", "piano88", "goodrick", "flashcards", "diapason", "fingering", "drop_legacy"],
    };
    const order = orderByInst[instrumentProfile] ?? orderByInst.piano;
    return order.map((id) => all.find((t) => t.id === id)!);
  }, [instrumentProfile]);

  const fretboardPreviewEvents = useMemo(
    () =>
      generateFretboardPattern(rootPc, activePreset.intervals, fretInstrument, fretSystem)
        .slice(0, 32)
        .map((n) => ({
          midis: [n.midi],
          duration: "8" as const,
          label: n.noteName,
        })),
    [rootPc, activePreset.intervals, fretInstrument, fretSystem]
  );

  return (
    <div className="mt-4 space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {orderedVoicingTools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.id !== voicingTool) stopAllAudio();
              onChangeVoicingTool(t.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              voicingTool === t.id
                ? "bg-accent text-white border-accent"
                : "bg-surface border-line text-ink hover:border-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {voicingTool === "universal" ? (
        <section>
          <PedagogicalHeader
            title="Laboratorio Universal de Voicings (Piano · Guitarra · Bajo)"
            goal="Construye tríadas, tétradas e inversiones en posiciones cerradas, abiertas, Drop 2, Drop 3 y Drop 2&4 con física real de cada instrumento."
            steps={[
              "Elige el instrumento y la calidad de acorde en la parte superior.",
              "Alterna entre posición cerrada, Drop 2 o Drop 3 para escuchar cómo se abre el voicing.",
              "Revisa los límites interválicos graves (LIL) y prueba los sets de cuerdas o dos manos.",
            ]}
          />
          <UniversalVoicingLab />
        </section>
      ) : voicingTool === "goodrick" ? (
        <section>
          <PedagogicalHeader
            title="Ciclos de Conducción de Voces (Mick Goodrick)"
            goal="Domina el enlace de acordes manteniendo las notas comunes inmóviles a través de los ciclos diatónicos del Almanac."
            steps={[
              "Selecciona la tónica, la escala (Mayor, Menor Melódica, Armónica) y la estructura.",
              "Elige entre Cycle 2 y Cycle 7 junto a tu set de cuerdas o rango de piano.",
              "Pulsa Escuchar Ciclo (o practica encima de un groove brasileño) observando las notas comunes.",
            ]}
          />
          <GoodrickCyclesPanel />
        </section>
      ) : voicingTool === "fingering" ? (
        <section>
          <PedagogicalHeader
            title="Asistente Biomecánico de Digitación de Piano (1–5)"
            goal="Calcula digitaciones cómodas para escalas del mundo, simétricas y arpegios en las 12 tonalidades evitando choques de pulgar."
            steps={[
              "Elige la escala o modo que vas a mecanizar.",
              "Fija manualmente un dedo (1–5) en cualquier nota si lo prefieres y el solver recalcula el resto.",
              "Practica lento siguiendo los números sobre el teclado y la constelación cromática.",
            ]}
          />
          <PianoFingeringPanel rootPc={rootPc} />
        </section>
      ) : voicingTool === "flashcards" ? (
        <section>
          <PedagogicalHeader
            title="Gimnasio Visual de Acordes (Flashcards)"
            goal="Entrena el reconocimiento instantáneo de estructuras armónicas por lectura de cifrado y sonoridad."
            steps={[
              "Lee el cifrado en pantalla e imagina sus notas antes de escuchar.",
              "Pulsa para verificar en el teclado y escuchar el acorde.",
              "Marca si lo dominaste para acelerar tu agilidad armónica.",
            ]}
          />
          <ChordFlashcardGym />
        </section>
      ) : voicingTool === "drop_legacy" ? (
        <section>
          <PedagogicalHeader
            title="Explorador Clásico de Inversiones Drop en Guitarra"
            goal="Visualiza diagramas de mástil de las 4 inversiones en posiciones Cerrada, Drop 2, Drop 3 y Drop 2&4."
            steps={[
              "Elige la tónica y la especie de tétrada.",
              "Compara las cuatro inversiones lado a lado en el diapasón.",
              "Toca cada diagrama para comprobar el color de la voz superior.",
            ]}
          />
          <DropVoicingLab />
        </section>
      ) : voicingTool === "diapason" ? (
        <section className="space-y-6">
          <PedagogicalHeader
            title="Mástil Interactivo de Guitarra y Bajo"
            goal="Mapea escalas, posiciones CAGED/Sistema V, tríadas por sets de cuerdas y líneas de bajo en 4, 5, 6 o 7 cuerdas."
            steps={[
              "Elige tu instrumento (Guitarra 6/7/Drop D o Bajo 4/5) y el sistema de digitación.",
              "Alterna entre recorridos de escala o voicings/Drops sobre grupos reales de cuerdas.",
              "Escucha cualquier traste o abre la tablatura/partitura en Modo Atril.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-line">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => onSwitchMode("escala")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                      explorerMode === "escala" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Escalas y recorridos
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchMode("acorde")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                      explorerMode === "acorde" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Acordes, Drops y Armonía
                  </button>
                </div>

                <label className="sr-only" htmlFor="fret-inst">Instrumento</label>
                <select
                  id="fret-inst"
                  value={fretInstrument}
                  onChange={(e) => onChangeFretInstrument(e.target.value as InstrumentPreset)}
                  className="px-3 py-2 text-xs font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {FRET_INSTRUMENT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="fret-root">Nota raíz</label>
                <select
                  id="fret-root"
                  value={rootPc}
                  onChange={(e) => onChangeRootPc(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Raíz: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="fret-scale">Escala o acorde</label>
                <select
                  id="fret-scale"
                  value={activePreset.id}
                  onChange={(e) => onChangePresetId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {presetList.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="fret-system">Posición</label>
                <select
                  id="fret-system"
                  value={fretSystem}
                  onChange={(e) => onChangeFretSystem(e.target.value as FingeringSystem)}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {FRET_SYSTEM_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const notes = generateFretboardPattern(
                      rootPc,
                      activePreset.intervals,
                      fretInstrument,
                      fretSystem
                    );
                    downloadSequenceAsMidi(
                      notes.map((n) => ({ midi: n.midi, duration: 60 / fretBpm, velocity: n.isRoot ? 102 : 88 })),
                      `${NOTE_NAMES[rootPc]}_${activePreset.label}_${fretInstrument}_${fretSystem}`,
                      fretBpm
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.MID</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInAtril(fretInstrument)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft border border-accent/25 hover:bg-accent/15 rounded-lg cursor-pointer transition-colors"
                >
                  <span>Modo Atril →</span>
                </button>
              </div>
            </div>

            <AdaptiveInstrumentScore
              events={fretboardPreviewEvents}
              concertRootPc={rootPc}
              instrumentOverride={fretInstrument.startsWith("bass") ? "bass" : "guitar"}
              allowPercussion={false}
              allowVisualToggle={false}
              scaleIntervals={activePreset.intervals}
              scaleName={activePreset.label}
              title={`Partitura + Tablatura · ${NOTE_NAMES[rootPc]} ${activePreset.label}`}
              subtitle="Lectura simultánea en pentagrama y TAB · Clic en cualquier nota para oírla"
              onNoteClick={(_, midis) => {
                if (!midis[0]) return;
                if (fretInstrument.startsWith("bass")) playBassNote(midis[0], 0.6);
                else playPianoNote(midis[0], 0.5);
              }}
            />

            <FretboardVisualizer
              key={`studio-${fretInstrument}-${fretSystem}-${explorerMode}-${guitarVoicingFamily}-${guitarStringSet}-${bassStyle}-${bassHarmonyPreset}-${rootPc}-${activePreset.intervals.join(",")}`}
              rootPitchClass={rootPc}
              scaleIntervals={activePreset.intervals}
              scaleName={activePreset.label}
              instrument={fretInstrument}
              system={fretSystem}
              chordMode={explorerMode === "acorde"}
              chordIntervals={activePreset.intervals}
              voicingFamily={guitarVoicingFamily}
              stringSet={guitarStringSet}
              bassStyle={bassStyle}
              bassHarmonyPreset={bassHarmonyPreset}
              bpm={fretBpm}
              onPlayNote={(midi, dur) =>
                fretInstrument.startsWith("bass")
                  ? playBassNote(midi, dur ?? 0.6)
                  : playPianoNote(midi, dur ?? 0.45)
              }
            />
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <PedagogicalHeader
            title="Piano 88, Escalas y Constelación Armónica"
            goal="Visualiza escalas, acordes y repartos LH/RH en el teclado completo de 88 teclas junto al reloj cromático."
            steps={[
              "Elige si estudiarás Acordes/Voicings o Escalas/Modos en tu tonalidad activa.",
              "Selecciona el reparto pianístico (Drop 2, Shell, Rootless A/B o dos manos).",
              "Pulsa Reproducir secuencia, exporta MIDI o abre la partitura en Modo Atril.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-line">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => onSwitchMode("acorde")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      explorerMode === "acorde" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Acordes y voicings
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchMode("escala")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      explorerMode === "escala" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Escalas y modos
                  </button>
                </div>

                <label className="sr-only" htmlFor="root-note">Nota raíz</label>
                <select
                  id="root-note"
                  value={rootPc}
                  onChange={(e) => onChangeRootPc(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Raíz: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="preset-select">Tipo</label>
                <select
                  id="preset-select"
                  value={activePreset.id}
                  onChange={(e) => onChangePresetId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {presetList.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {explorerMode === "acorde" && (
                  <button
                    type="button"
                    onClick={() => {
                      const chordNotes =
                        pianoSplitVoicing.lhMidis.length > 0 || pianoSplitVoicing.rhMidis.length > 0
                          ? [...pianoSplitVoicing.lhMidis, ...pianoSplitVoicing.rhMidis]
                          : highlightedMidis;
                      playChord(chordNotes, 1.8, 0);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Tocar voicing</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePlayPianoSequence}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                >
                  {pianoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{pianoPlaying ? "Detener" : "Reproducir secuencia"}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSequenceAsMidi(
                      pianoSequence.map((s) => ({
                        midi: s.midi,
                        duration: 60 / fretBpm,
                        velocity: 92,
                      })),
                      `${NOTE_NAMES[rootPc]}_${activePreset.label}_piano`,
                      fretBpm
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.MID</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInAtril("piano_88")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft border border-accent/25 hover:bg-accent/15 rounded-lg cursor-pointer transition-colors"
                >
                  <span>Modo Atril →</span>
                </button>
              </div>
            </div>

            {/* Piano88 Selectors: Octaves, Movement Pattern, Hand, Label Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-canvas border border-line rounded-xl p-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Octavas</p>
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {([1, 2] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => onChangePianoOctaves(o)}
                      className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        pianoOctaves === o ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {o} {o === 1 ? "octava" : "octavas"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="piano-pattern" className="block text-[11px] font-semibold text-muted uppercase tracking-wider">
                  Patrón de movimiento
                </label>
                <select
                  id="piano-pattern"
                  value={movementPattern}
                  onChange={(e) => onChangeMovementPattern(e.target.value as PatternType)}
                  className="w-full px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {MOVEMENT_PATTERN_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Mano</p>
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {(
                    [
                      { id: "RH", label: "RH" },
                      { id: "LH", label: "LH" },
                      { id: "both", label: "Ambas" },
                    ] as Array<{ id: HandDisplay; label: string }>
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onChangePianoHand(h.id)}
                      className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        pianoHand === h.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Etiquetas</p>
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {(
                    [
                      { id: "note", label: "Nota" },
                      { id: "degree", label: "Grado" },
                      { id: "finger", label: "Dedo" },
                    ] as Array<{ id: PianoLabelMode; label: string }>
                  ).map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => setPianoLabelMode(lm.id)}
                      className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        pianoLabelMode === lm.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {lm.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Piano physical mechanics bar: Voicing modes (Acordes) OR Scale pathways (Escalas) */}
            <div className="bg-canvas border border-line rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                  {explorerMode === "acorde"
                    ? "Mecánica pianística de Voicings (LH / RH / Notas guía)"
                    : "Enfoque de digitación en Piano (1 y 2 manos)"}
                </p>
                <span className="text-xs text-muted">
                  {explorerMode === "acorde"
                    ? PIANO_VOICING_OPTIONS.find((v) => v.id === pianoVoicingMode)?.tip
                    : PIANO_SCALE_APPROACH_OPTIONS.find((s) => s.id === pianoScaleApproach)?.tip}
                </span>
              </div>
              {explorerMode === "acorde" ? (
                <div className="flex flex-wrap gap-1.5">
                  {PIANO_VOICING_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        onChangePianoVoicingMode(v.id);
                        if (v.id !== "standard") onChangePianoHand("both");
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        pianoVoicingMode === v.id
                          ? "bg-accent text-white border-accent"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {PIANO_SCALE_APPROACH_OPTIONS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        onChangePianoScaleApproach(sc.id);
                        onChangePianoHand(sc.id === "one_hand" ? "RH" : "both");
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        pianoScaleApproach === sc.id
                          ? "bg-accent text-white border-accent"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {NOTE_NAMES[rootPc]} {activePreset.label}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Estructura: <span className="font-mono text-ink">{activePreset.desc}</span> ·{" "}
                  <span className="font-mono text-xs">{pianoSequence.length} pasos</span>
                </p>
              </div>
              <p className="font-mono text-sm text-accent">
                {highlightedMidis.map((m) => NOTE_NAMES[m % 12]).join(" – ")}
              </p>
            </div>

            <AdaptiveInstrumentScore
              events={
                explorerMode === "acorde"
                  ? [
                      {
                        midis:
                          pianoSplitVoicing.lhMidis.length > 0 || pianoSplitVoicing.rhMidis.length > 0
                            ? [...pianoSplitVoicing.lhMidis, ...pianoSplitVoicing.rhMidis]
                            : highlightedMidis,
                        duration: "w" as const,
                        label: `${NOTE_NAMES[rootPc]} ${activePreset.label}`,
                      },
                    ]
                  : pianoSequence.map((s) => ({
                      midis: [s.midi],
                      duration: "8" as const,
                      label: s.noteName,
                    }))
              }
              concertRootPc={rootPc}
              activeIndex={pianoActiveIdx ?? -1}
              allowPercussion={false}
              allowVisualToggle={false}
              scaleIntervals={activePreset.intervals}
              scaleName={activePreset.label}
              title={`Partitura en vivo · ${NOTE_NAMES[rootPc]} ${activePreset.label}`}
              subtitle={
                instrumentProfile === "melodic"
                  ? "Partitura transportada en tamaño ampliado (sin teclado ni diapasón superpuestos)"
                  : "Adaptada al instrumento activo (Grand Staff / TAB / Transporte real)"
              }
              className={instrumentProfile === "melodic" ? "p-5" : ""}
              onNoteClick={(idx, midis) => {
                setPianoActiveIdx(idx);
                if (midis.length > 1) playChord(midis, 1.1, 0.02);
                else if (midis[0]) playPianoNote(midis[0], 0.65);
              }}
            />

            {instrumentProfile === "guitar" || instrumentProfile === "bass" ? (
              <div className="bg-surface rounded-xl p-4 border border-line w-full max-w-full overflow-x-auto">
                <FretboardVisualizer
                  key={`auto-fret-${instrumentProfile}-${fretSystem}-${explorerMode}-${rootPc}-${activePreset.intervals.join(",")}`}
                  rootPitchClass={rootPc}
                  scaleIntervals={activePreset.intervals}
                  scaleName={activePreset.label}
                  instrument={instrumentProfile === "bass" ? "bass_4" : "guitar_6"}
                  system={
                    instrumentProfile === "bass"
                      ? fretSystem.startsWith("bass_")
                        ? fretSystem
                        : "bass_low_pos"
                      : fretSystem === "all_neck"
                      ? "pos_1"
                      : fretSystem
                  }
                  chordMode={explorerMode === "acorde"}
                  chordIntervals={activePreset.intervals}
                  bpm={fretBpm}
                  onPlayNote={(midi, dur) =>
                    instrumentProfile === "bass"
                      ? playBassNote(midi, dur ?? 0.6)
                      : playPianoNote(midi, dur ?? 0.45)
                  }
                />
              </div>
            ) : instrumentProfile === "melodic" ? (
              <p className="text-xs text-muted bg-subtle/60 border border-line rounded-xl px-4 py-3">
                Modo instrumento melódico / viento activo: la partitura superior muestra la transposición escrita real sin teclados ni diapasones superpuestos.
              </p>
            ) : (
              <>
                <div className="bg-surface rounded-xl p-4 border border-line w-full max-w-full overflow-hidden">
                  <Piano88
                    steps={pianoSequence}
                    hand={pianoHand}
                    labelMode={pianoLabelMode}
                    activeIndex={pianoActiveIdx}
                    lhMidis={explorerMode === "acorde" ? pianoSplitVoicing.lhMidis : []}
                    rhMidis={explorerMode === "acorde" ? pianoSplitVoicing.rhMidis : []}
                    guideMidis={explorerMode === "acorde" ? pianoSplitVoicing.guideMidis : []}
                    onKeyClick={(midi) => playPianoNote(midi, 0.8)}
                    autoScroll
                    showMinimap
                    defaultFocused
                    showFocusToggle
                  />
                </div>
                <p className="text-xs text-muted">
                  Vista focalizada de 3 octavas por defecto para lectura clara. Usá <strong>Ver 88 teclas</strong> para desplegar el teclado completo o <strong>Dedo</strong> para ver digitaciones 1–5.
                </p>
              </>
            )}

            <PitchConstellationSVG
              rootPc={rootPc}
              initialIntervals={activePreset.intervals}
              onRootChange={onChangeRootPc}
            />
          </div>
        </section>
      )}
    </div>
  );
}
