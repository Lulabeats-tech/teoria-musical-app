import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Plus, Repeat, Sparkles, Square, Trash2, TrendingUp } from "lucide-react";
import {
  NOTE_NAMES,
  NOTE_NAMES_ES,
  PROGRESSION_PRESETS,
  STOP_ALL_AUDIO_EVENT,
  playChord,
  playPianoNote
} from "../lib/audio";
import type { CustomCell } from "../lib/storage";
import { getWrittenKeyInfo } from "./VexFlowScore";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import { usePractice } from "../context/PracticeContext";
import {
  GLOBAL_TRANSPOSITION_OPTIONS,
  useInstrument,
  type ScoreClef
} from "../context/InstrumentContext";

export type MelodicTransposition = "C" | "Bb" | "Eb" | "F";
export type MelodicApproach =
  | "arpeggios"
  | "permutations"
  | "guide_tones"
  | "bergonzi"
  | "barry_harris"
  | "lefkowitz";

export const TRANSPOSITION_OPTIONS: Array<{
  id: MelodicTransposition;
  label: string;
  instruments: string;
  semitonesUp: number;
}> = [
  { id: "C", label: "Do (Concert)", instruments: "Flauta, Violín, Cello, Voz, Piano", semitonesUp: 0 },
  { id: "Bb", label: "Si♭", instruments: "Trompeta, Saxo Tenor, Clarinete", semitonesUp: 2 },
  { id: "Eb", label: "Mi♭", instruments: "Saxo Alto, Saxo Barítono", semitonesUp: 9 },
  { id: "F", label: "Fa", instruments: "Corno Francés / Corno Inglés", semitonesUp: 7 }
];

const VALVE_HINTS: Record<number, string> = {
  0: "0", 1: "1-2-3", 2: "1-3", 3: "2-3", 4: "1-2", 5: "1", 6: "2", 7: "0", 8: "2-3", 9: "1-2", 10: "1", 11: "2"
};

export interface MelodicCellPreset {
  id: string;
  label: string;
  source: string;
  formula: string;
  semitones: number[]; // relative to key root C4 (60) + rootPc
  desc: string;
  isCustom?: boolean;
}

export const MELODIC_CELL_PRESETS: MelodicCellPreset[] = [
  {
    id: "diat_3rds_maj",
    label: "Terceras diatónicas (Escala mayor)",
    source: "Técnica · Escalas por intervalos",
    formula: "1–3 · 2–4 · 3–5 · 4–6 · 5–7 · 6–8 · 7–9 · 8–10",
    semitones: [0, 4, 2, 5, 4, 7, 5, 9, 7, 11, 9, 12, 11, 14, 12, 16],
    desc: "Recorrido completo ascendente en terceras diatónicas. Subí de tempo solo cuando suene ligado y parejo en las 3 tonalidades del día."
  },
  {
    id: "diat_3rds_min",
    label: "Terceras diatónicas (Menor natural / Eólica)",
    source: "Técnica · Escalas por intervalos",
    formula: "1–♭3 · 2–4 · ♭3–5 · 4–♭6 · 5–♭7 · ♭6–8 · ♭7–9 · 8–♭10",
    semitones: [0, 3, 2, 5, 3, 7, 5, 8, 7, 10, 8, 12, 10, 14, 12, 15],
    desc: "Terceras diatónicas en escala menor natural. Ideal para oír el contraste entre terceras mayores y menores."
  },
  {
    id: "diat_3rds_dorian",
    label: "Terceras diatónicas (Modo Dórico)",
    source: "Técnica · Escalas modales",
    formula: "1–♭3 · 2–4 · ♭3–5 · 4–6 · 5–♭7 · 6–8 · ♭7–9 · 8–♭10",
    semitones: [0, 3, 2, 5, 3, 7, 5, 9, 7, 10, 9, 12, 10, 14, 12, 15],
    desc: "Terceras sobre dórico destacando el color de la 6ª mayor en el par 4–6."
  },
  {
    id: "diat_3rds_melmin",
    label: "Terceras diatónicas (Menor melódica)",
    source: "Técnica · Escala menor melódica",
    formula: "1–♭3 · 2–4 · ♭3–5 · 4–6 · 5–7 · 6–8 · 7–9 · 8–♭10",
    semitones: [0, 3, 2, 5, 3, 7, 5, 9, 7, 11, 9, 12, 11, 14, 12, 15],
    desc: "Terceras diatónicas sobre menor melódica jazz (♭3 con 6ª y 7ª mayores)."
  },
  {
    id: "diat_groups4_maj",
    label: "Grupos de 4 notas (1-2-3-4 · 2-3-4-5...)",
    source: "Técnica · Secuencias diatónicas",
    formula: "1234 · 2345 · 3456 · 4567",
    semitones: [0, 2, 4, 5, 2, 4, 5, 7, 4, 5, 7, 9, 5, 7, 9, 11],
    desc: "Secuencia escalar de cuatro notas con acento firme en la primera nota de cada grupo."
  },
  {
    id: "diat_6ths_maj",
    label: "Sextas diatónicas (1–6 · 2–7 · 3–8...)",
    source: "Técnica · Intervalos amplios",
    formula: "1–6 · 2–7 · 3–8 · 4–9 · 5–10 · 6–11",
    semitones: [0, 9, 2, 11, 4, 12, 5, 14, 7, 16, 9, 17],
    desc: "Saltos abiertos en sextas diatónicas para soltar mano derecha y ampliar el oído."
  },
  {
    id: "mel_arp_maj7",
    label: "Arpegio desplegado Maj7–9 (1-3-5-7-9)",
    source: "Armonía lineal · Vientos / Cuerdas",
    formula: "1 · 3 · 5 · 7 · 9 · 7 · 5 · 3",
    semitones: [0, 4, 7, 11, 14, 11, 7, 4],
    desc: "Despliega la tétrada con novena en instrumento monofónico cuidando homogeneidad tímbrica y afinación."
  },
  {
    id: "mel_guide_251",
    label: "Conducción de notas guía 3ª → 7ª (II–V–I)",
    source: "Armonía lineal · Enlace horizontal",
    formula: "♭3(ii) → 7(V) → 3(V) → 7(I) → 3(I)",
    semitones: [5, 12, 11, 5, 11, 4, 2, 0],
    desc: "Enlace horizontal puro entre 3ª y 7ª sobre II–V–I para delinear la armonía sin acompañamiento."
  },
  {
    id: "lef_chord_scale",
    label: "Lefkowitz-Brown: Escala-acorde + válvulas",
    source: "Lefkowitz-Brown · Vientos / Metales",
    formula: "1 · 2 · 3 · ♯4 · 5 · 6 · 7 · 8",
    semitones: [0, 2, 4, 6, 7, 9, 11, 12],
    desc: "Escala lidia sobre Maj7 mostrando digitación de válvulas transpuesta y flujo continuo de aire."
  },
  {
    id: "bh_6dim_cell",
    label: "Barry Harris: 6ª disminuida (Mayor)",
    source: "Barry Harris · Sistema armónico",
    formula: "1 · 2 · 3 · 4 · 5 · ♭6 · 6 · 7",
    semitones: [0, 2, 4, 5, 7, 8, 9, 11],
    desc: "Escala mayor de 8 notas con semitono cromático entre 5ª y 6ª (alterna acorde 6 y °7)."
  },
  {
    id: "b1_1235",
    label: "1 – 2 – 3 – 5 (Mayor)",
    source: "Bergonzi Vol. 1 · Cap. I",
    formula: "1 · 2 · 3 · 5",
    semitones: [0, 2, 4, 7, 12, 14, 16, 19],
    desc: "Célula digital fundamental (tipo Coltrane / Giant Steps) en dos octavas."
  },
  {
    id: "b1_2351",
    label: "2 – 3 – 5 – 1 (Permutación)",
    source: "Bergonzi Vol. 1 · Cap. II",
    formula: "2 · 3 · 5 · 8",
    semitones: [2, 4, 7, 12, 14, 16, 19, 12],
    desc: "Permutación ascendente con resolución a la octava."
  },
  {
    id: "b1_3579",
    label: "3 – 5 – 7 – 9 (Upper Structure)",
    source: "Bergonzi Vol. 1 · Cap. XI",
    formula: "3 · 5 · 7 · 9",
    semitones: [4, 7, 11, 14, 16, 14, 11, 7],
    desc: "Estructura superior sobre Maj7 resaltando el color de la 9ª mayor."
  },
  {
    id: "b1_1b345",
    label: "1 – ♭3 – 4 – 5 (Menor)",
    source: "Bergonzi Vol. 1 / Vol. 2",
    formula: "1 · ♭3 · 4 · 5",
    semitones: [0, 3, 5, 7, 10, 12, 10, 7],
    desc: "Célula pentatónica menor de 4 notas ascendente y vuelta por ♭7."
  },
  {
    id: "b5_int1",
    label: "Interválica #1 (-2M, +2M, -3m, +3m)",
    source: "Bergonzi Vol. 5 · Melodía #1",
    formula: "A=-2 · B=+2 · C=-3 · D=+3",
    semitones: [7, 5, 7, 4, 8, 6, 8, 5],
    desc: "Patrón simétrico de cuatro intervalos inspirado en el Thesaurus de Vol. 5."
  },
  {
    id: "b7_dc",
    label: "Hexatónica D/C (Lidia)",
    source: "Bergonzi Vol. 7 · Cap. 1",
    formula: "C–E–G + D–F♯–A",
    semitones: [0, 4, 7, 2, 6, 9, 12, 9],
    desc: "Superposición de tríada mayor un tono arriba (9, ♯11, 13) sobre Maj7."
  },
  {
    id: "b7_bbcm",
    label: "Hexatónica B♭/Cm (Dórica)",
    source: "Bergonzi Vol. 7 · Cap. 7",
    formula: "C–E♭–G + B♭–D–F",
    semitones: [0, 3, 7, 10, 2, 5, 7, 3],
    desc: "Color dórico moderno combinando tríada menor y mayor un tono abajo."
  },
  {
    id: "b7_fsc",
    label: "Hexatónica F♯/C (Tritono)",
    source: "Bergonzi Vol. 7 · Cap. 5",
    formula: "C–E–G + F♯–A♯–C♯",
    semitones: [0, 4, 7, 6, 10, 13, 12, 7],
    desc: "Sonoridad tensa de tritono (♭9, ♯11) ideal para dominantes alterados."
  }
];

type PermutationMode = "original" | "retrograda" | "espejo";

interface MelodicCellPlayerProps {
  rootPc: number;
  cellId: string;
  onChangeCellId: (id: string) => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  onActiveMidiChange: (midi: number | null) => void;
  customCells: CustomCell[];
  onAddCustomCell: (cell: CustomCell) => void;
  onDeleteCustomCell: (id: string) => void;
  transposition?: MelodicTransposition;
  onChangeTransposition?: (t: MelodicTransposition) => void;
  melodicApproach?: MelodicApproach;
}

const DEGREE_LABELS = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];
const FINGER_HINTS_PIANO = ["1", "2", "3", "5", "1", "2", "3", "5"];

function adaptSemitonesForChord(semitones: number[], suffix: string): number[] {
  const s = suffix.toLowerCase();
  const isMinor = s.startsWith("m") && !s.startsWith("maj");
  const isHalfDim = s.includes("♭5") || s.includes("b5");
  const isDom = s.startsWith("7") || (s.includes("7") && !s.includes("maj") && !isMinor);

  return semitones.map((semi) => {
    const oct = Math.floor(semi / 12) * 12;
    const mod = ((semi % 12) + 12) % 12;
    let adjusted = mod;
    if (isMinor && mod === 4) adjusted = 3; // Major 3rd -> minor 3rd
    if (isMinor && mod === 11) adjusted = 10; // Major 7th -> minor 7th
    if (isHalfDim && mod === 7) adjusted = 6; // Perfect 5th -> b5
    if (isDom && mod === 11) adjusted = 10; // Major 7th -> b7
    return oct + adjusted;
  });
}

function applyPermutation(semitones: number[], mode: PermutationMode): number[] {
  if (mode === "retrograda") return [...semitones].reverse();
  if (mode === "espejo" && semitones.length > 0) {
    const pivot = semitones[0];
    return semitones.map((s) => pivot - (s - pivot));
  }
  return semitones;
}

export function MelodicCellPlayer({
  rootPc,
  cellId,
  onChangeCellId,
  bpm,
  onChangeBpm,
  onActiveMidiChange,
  customCells,
  onAddCustomCell,
  onDeleteCustomCell,
  transposition: transpositionProp,
  onChangeTransposition,
  melodicApproach: melodicApproachProp
}: MelodicCellPlayerProps) {
  const { launchPractice } = usePractice();
  const {
    transpositionMeta,
    setTranspositionPreset,
    clef,
    setClef,
    instrumentProfile
  } = useInstrument();

  const allPresets = useMemo<MelodicCellPreset[]>(() => {
    const customs: MelodicCellPreset[] = customCells.map((c) => ({
      ...c,
      source: "Célula propia",
      isCustom: true
    }));
    return [...MELODIC_CELL_PRESETS, ...customs];
  }, [customCells]);

  const preset = allPresets.find((p) => p.id === cellId) ?? allPresets[0];

  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const [permMode, setPermMode] = useState<PermutationMode>("original");
  const [progModeId, setProgModeId] = useState<string>("none");
  const [chordStepIdx, setChordStepIdx] = useState<number>(0);
  const [showFingers, setShowFingers] = useState(true);
  const [approach, setApproach] = useState<MelodicApproach>(melodicApproachProp ?? "bergonzi");

  useEffect(() => {
    if (melodicApproachProp) setApproach(melodicApproachProp);
  }, [melodicApproachProp]);

  const activeTranspMeta = useMemo(() => {
    if (!transpositionProp || transpositionProp === transpositionMeta.key) {
      return transpositionMeta;
    }
    return (
      GLOBAL_TRANSPOSITION_OPTIONS.find((o) => o.key === transpositionProp) ??
      transpositionMeta
    );
  }, [transpositionProp, transpositionMeta]);

  const handleSelectTranspositionPreset = (presetId: (typeof GLOBAL_TRANSPOSITION_OPTIONS)[number]["id"]) => {
    const nextMeta =
      GLOBAL_TRANSPOSITION_OPTIONS.find((o) => o.id === presetId) ??
      GLOBAL_TRANSPOSITION_OPTIONS[0];
    setTranspositionPreset(nextMeta.id);
    onChangeTransposition?.(nextMeta.key);
  };

  // Auto-BPM speed ramp
  const [rampEnabled, setRampEnabled] = useState(false);
  const [rampStep, setRampStep] = useState<2 | 4>(2);
  const [rampCap, setRampCap] = useState(160);
  const [roundCount, setRoundCount] = useState(0);

  // Custom cell creator form
  const [showCreator, setShowCreator] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newSemitonesText, setNewSemitonesText] = useState("0, 3, 5, 7, 10, 12, 10, 7");
  const [newDesc, setNewDesc] = useState("");
  const [creatorError, setCreatorError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;

  const activeProg =
    progModeId === "none" ? null : PROGRESSION_PRESETS.find((p) => p.id === progModeId) ?? null;

  const currentChord = activeProg ? activeProg.chords[chordStepIdx % activeProg.chords.length] : null;
  const effectiveRootPc = currentChord ? (rootPc + currentChord.rootOffset) % 12 : rootPc;

  const transformedSemitones = useMemo(() => {
    const base = preset.semitones.slice(0, 16);
    const adapted = currentChord ? adaptSemitonesForChord(base, currentChord.suffix) : base;
    return applyPermutation(adapted, permMode);
  }, [preset, currentChord, permMode]);

  const midis = useMemo(() => {
    const base = 60 + effectiveRootPc;
    return transformedSemitones.map((s) => base + s);
  }, [transformedSemitones, effectiveRootPc]);

  const clefDisplayShift = clef === "bass" ? -12 : 0;

  const writtenKeyInfo = useMemo(
    () => getWrittenKeyInfo(effectiveRootPc, activeTranspMeta.semitonesUp),
    [effectiveRootPc, activeTranspMeta.semitonesUp]
  );

  const writtenMidis = useMemo(
    () => midis.map((m) => m + activeTranspMeta.semitonesUp + clefDisplayShift),
    [midis, activeTranspMeta.semitonesUp, clefDisplayShift]
  );

  useEffect(() => {
    setChordStepIdx(0);
  }, [progModeId]);

  useEffect(() => {
    const onStopAll = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setPlaying(false);
      setActiveIdx(-1);
      onActiveMidiChange(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      onActiveMidiChange(null);
    };
  }, [onActiveMidiChange]);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!playing) {
      setActiveIdx(-1);
      onActiveMidiChange(null);
      return;
    }

    let cancelled = false;
    let i = 0;
    let localChordIdx = chordStepIdx;

    const getMidisForChord = (cIdx: number) => {
      const ch = activeProg ? activeProg.chords[cIdx % activeProg.chords.length] : null;
      const rPc = ch ? (rootPc + ch.rootOffset) % 12 : rootPc;
      const adapted = ch
        ? adaptSemitonesForChord(preset.semitones.slice(0, 16), ch.suffix)
        : preset.semitones.slice(0, 16);
      const permuted = applyPermutation(adapted, permMode);
      return {
        chord: ch,
        rPc,
        notes: permuted.map((s) => 60 + rPc + s)
      };
    };

    const tick = () => {
      if (cancelled) return;
      const data = getMidisForChord(localChordIdx);
      const midi = data.notes[i];

      // Play subtle harmonic chord on beat 1 of each cell when progression mode is active
      if (i === 0 && data.chord) {
        const keyBase = 60 + rootPc;
        playChord(
          data.chord.voicing.map((v) => keyBase + v),
          Math.max(1.2, (60 / bpmRef.current) * 3.8),
          0.015
        );
      }

      setActiveIdx(i);
      onActiveMidiChange(midi);
      const stepMs = Math.max(170, Math.round((60000 / bpmRef.current) * 0.5));
      playPianoNote(midi, Math.max(0.32, (stepMs / 1000) * 1.15), 0, 0.24);

      timerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        i += 1;
        if (i >= data.notes.length) {
          i = 0;
          if (activeProg) {
            localChordIdx = (localChordIdx + 1) % activeProg.chords.length;
            setChordStepIdx(localChordIdx);
            if (localChordIdx === 0) {
              setRoundCount((c) => c + 1);
              if (rampEnabled && bpmRef.current < rampCap) {
                onChangeBpm(Math.min(rampCap, bpmRef.current + rampStep));
              }
              if (!loop) {
                setPlaying(false);
                setActiveIdx(-1);
                onActiveMidiChange(null);
                return;
              }
            }
          } else {
            setRoundCount((c) => c + 1);
            if (rampEnabled && bpmRef.current < rampCap) {
              onChangeBpm(Math.min(rampCap, bpmRef.current + rampStep));
            }
            if (!loop) {
              setPlaying(false);
              setActiveIdx(-1);
              onActiveMidiChange(null);
              return;
            }
          }
        }
        tick();
      }, stepMs);
    };

    tick();

    return () => {
      cancelled = true;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [playing, rootPc, preset, permMode, activeProg, loop, rampEnabled, rampStep, rampCap, onActiveMidiChange, onChangeBpm]);

  const handleSaveCustomCell = () => {
    const label = newLabel.trim();
    if (!label) {
      setCreatorError("Poné un nombre para la célula.");
      return;
    }
    const nums = newSemitonesText
      .split(/[\s,;]+/)
      .map((t) => Number(t))
      .filter((n) => Number.isFinite(n) && n >= -12 && n <= 24);
    if (nums.length < 3) {
      setCreatorError("Ingresá al menos 3 semitonos separados por coma (ej: 0, 2, 4, 7).");
      return;
    }
    const trimmed = nums.slice(0, 8);
    const id = `custom_${Date.now()}`;
    const formula = trimmed
      .map((s) => DEGREE_LABELS[((s % 12) + 12) % 12])
      .join(" · ");
    onAddCustomCell({
      id,
      label,
      formula,
      semitones: trimmed,
      desc: newDesc.trim() || "Célula personalizada creada por vos."
    });
    onChangeCellId(id);
    setNewLabel("");
    setNewDesc("");
    setCreatorError(null);
    setShowCreator(false);
  };

  const beamGroupSize = preset.id.includes("3rds") || preset.id.includes("6ths") ? 2 : 4;
  const vexEvents = useMemo(
    () =>
      midis.map((concertMidi, i) => {
        const wMidi = writtenMidis[i] ?? concertMidi;
        const relSemi = ((concertMidi - (60 + effectiveRootPc)) % 12 + 12) % 12;
        const writtenPc = ((wMidi % 12) + 12) % 12;
        const displayPc = instrumentProfile === "melodic" ? writtenPc : ((concertMidi % 12) + 12) % 12;
        const noteLbl =
          instrumentProfile === "melodic"
            ? writtenKeyInfo.noteLabels[writtenPc] ?? NOTE_NAMES[writtenPc]
            : NOTE_NAMES[displayPc];
        const degLabel = DEGREE_LABELS[relSemi];
        const fingerHint = FINGER_HINTS_PIANO[i % FINGER_HINTS_PIANO.length];
        const valveHint = VALVE_HINTS[displayPc];
        const suffix =
          approach === "lefkowitz" || preset.id === "lef_chord_scale"
            ? `${degLabel}·v(${valveHint})`
            : `${degLabel}·d${fingerHint}`;
        return {
          midis: [concertMidi],
          duration: "8" as const,
          label: showFingers ? `${noteLbl} (${suffix})` : noteLbl
        };
      }),
    [writtenMidis, midis, effectiveRootPc, writtenKeyInfo, showFingers, approach, preset.id, instrumentProfile]
  );

  const APPROACH_BTNS: Array<{ id: MelodicApproach; label: string; defaultCell: string }> = [
    { id: "bergonzi", label: "Bergonzi", defaultCell: "b1_1235" },
    { id: "arpeggios", label: "Arpegios desplegados", defaultCell: "mel_arp_maj7" },
    { id: "guide_tones", label: "Notas guía 3ª→7ª", defaultCell: "mel_guide_251" },
    { id: "permutations", label: "Permutaciones", defaultCell: "b1_2351" },
    { id: "barry_harris", label: "Barry Harris", defaultCell: "bh_6dim_cell" },
    { id: "lefkowitz", label: "Lefkowitz-Brown", defaultCell: "lef_chord_scale" }
  ];

  return (
    <div className="space-y-4">
      {/* Transposition + Clef + Melodic Approach Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3 bg-canvas border border-line rounded-xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-muted">Transposición escrita:</span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg">
            {GLOBAL_TRANSPOSITION_OPTIONS.map((t) => {
              const active = activeTranspMeta.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.instruments}
                  onClick={() => handleSelectTranspositionPreset(t.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg" role="group" aria-label="Clave de lectura">
            {(["treble", "bass"] as ScoreClef[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={clef === c}
                onClick={() => setClef(c)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  clef === c ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                {c === "treble" ? "𝄞 Sol" : "𝄢 Fa"}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-muted">{activeTranspMeta.instruments}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {APPROACH_BTNS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setApproach(a.id);
                if (a.id === "permutations") setPermMode("espejo");
                else setPermMode("original");
                setPlaying(false);
                onChangeCellId(a.defaultCell);
              }}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                approach === a.id
                  ? "bg-accent text-white border-accent"
                  : "bg-surface text-muted border-line hover:text-ink"
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main controls row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Célula melódica"
            value={preset.id}
            onChange={(e) => {
              setPlaying(false);
              onChangeCellId(e.target.value);
            }}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <optgroup label="Presets Melódicos y Bergonzi">
              {MELODIC_CELL_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            {customCells.length > 0 && (
              <optgroup label="Tus células guardadas">
                {customCells.map((p) => (
                  <option key={p.id} value={p.id}>
                    ★ {p.label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <select
            aria-label="Permutación o dirección"
            value={permMode}
            onChange={(e) => setPermMode(e.target.value as PermutationMode)}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="original">Forma: Original</option>
            <option value="retrograda">Forma: Retrógrada (al revés)</option>
            <option value="espejo">Forma: Inversión (espejo)</option>
          </select>

          <select
            aria-label="Aplicar sobre progresión"
            value={progModeId}
            onChange={(e) => {
              setPlaying(false);
              setProgModeId(e.target.value);
            }}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="none">Armonía: Tonalidad fija ({NOTE_NAMES[rootPc]})</option>
            {PROGRESSION_PRESETS.slice(0, 5).map((p) => (
              <option key={p.id} value={p.id}>
                Adaptar a: {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Crear célula</span>
          </button>

          {preset.isCustom && (
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onDeleteCustomCell(preset.id);
                onChangeCellId(MELODIC_CELL_PRESETS[0].id);
              }}
              aria-label="Eliminar célula propia"
              className="p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
              title="Eliminar célula personalizada"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const uniquePcs = Array.from(
                new Set(transformedSemitones.map((s) => ((s % 12) + 12) % 12))
              ).sort((a, b) => a - b);
              launchPractice({
                title: `Célula: ${preset.label}`,
                rootPitchClass: effectiveRootPc,
                scaleIntervals: uniquePcs.length > 0 ? uniquePcs : [0, 2, 4, 7],
                scaleName: preset.label,
                instrument: "piano_88",
                octaves: 1,
                movementPattern: "linear_up_down",
                bpm,
                atrilMode: true,
                melodicTransposition: activeTranspMeta.key,
                sourceTitle: preset.label
              });
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Llevar a Cabina (Modo Atril)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!playing) setRoundCount(0);
              setPlaying((v) => !v);
            }}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 ${
              playing
                ? "bg-ink text-white hover:bg-ink/90"
                : "bg-accent text-white hover:bg-accent-hover"
            }`}
          >
            {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? "Detener célula" : "Reproducir y sincronizar"}</span>
          </button>
        </div>
      </div>

      {/* Tempo, loop, fingering & Auto-BPM Ramp strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-canvas border border-line rounded-xl text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-ink tabular-nums">{bpm} BPM</span>
            <input
              type="range"
              min={50}
              max={190}
              value={bpm}
              onChange={(e) => onChangeBpm(Number(e.target.value))}
              aria-label="Tempo de la célula"
              className="w-24 accent-[#1E3A8A] cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md border cursor-pointer ${
              loop ? "bg-accent-soft text-accent border-accent/30" : "bg-surface text-muted border-line"
            }`}
          >
            <Repeat className="w-3 h-3" aria-hidden="true" />
            <span>Bucle</span>
          </button>

          <label className="inline-flex items-center gap-1.5 text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={showFingers}
              onChange={(e) => setShowFingers(e.target.checked)}
              className="accent-[#1E3A8A]"
            />
            <span>{approach === "lefkowitz" ? "Grados y válvulas" : "Grados y digitación"}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRampEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md border cursor-pointer ${
              rampEnabled
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-surface text-muted border-line"
            }`}
          >
            <TrendingUp className="w-3 h-3" aria-hidden="true" />
            <span>Auto-BPM {rampEnabled ? "ON" : "OFF"}</span>
          </button>
          {rampEnabled && (
            <>
              <select
                aria-label="Incremento de BPM"
                value={rampStep}
                onChange={(e) => setRampStep(Number(e.target.value) as 2 | 4)}
                className="px-2 py-1 bg-surface border border-line rounded-md text-[11px] font-mono"
              >
                <option value={2}>+2 BPM/vuelta</option>
                <option value={4}>+4 BPM/vuelta</option>
              </select>
              <span className="text-[11px] text-muted">
                Tope:
                <input
                  type="number"
                  min={80}
                  max={220}
                  value={rampCap}
                  onChange={(e) => setRampCap(Math.max(80, Math.min(220, Number(e.target.value) || 160)))}
                  className="ml-1 w-14 px-1.5 py-0.5 bg-surface border border-line rounded font-mono text-ink"
                />
              </span>
              {roundCount > 0 && (
                <span className="font-mono text-[11px] text-emerald-700">
                  Vuelta {roundCount}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Inline Custom Cell Builder */}
      {showCreator && (
        <div className="p-4 bg-accent-soft/50 border border-accent/25 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-accent">Nueva célula melódica propia (se guarda en tu backup .json)</p>
            <button
              type="button"
              onClick={() => setShowCreator(false)}
              className="text-xs text-muted hover:text-ink cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ej: Encloser dórico 1-b3-2"
              className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
            <input
              type="text"
              value={newSemitonesText}
              onChange={(e) => setNewSemitonesText(e.target.value)}
              placeholder="Semitonos: 0, 3, 5, 7, 10, 12"
              className="px-3 py-2 text-xs font-mono bg-surface border border-line rounded-lg text-ink"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Nota o aplicación opcional"
              className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted">
              Referencia: 0=1, 2=2, 3=♭3, 4=3, 5=4, 6=♭5, 7=5, 9=6, 10=♭7, 11=7, 12=8
            </p>
            <button
              type="button"
              onClick={handleSaveCustomCell}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
            >
              Guardar célula
            </button>
          </div>
          {creatorError && <p className="text-xs text-rose-700 font-medium">{creatorError}</p>}
        </div>
      )}

      {/* Header info + progression chord pills */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] text-accent">
            {preset.source}
            {permMode !== "original" ? ` · ${permMode}` : ""}
            {activeTranspMeta.semitonesUp !== 0
              ? ` · Escrito en ${writtenKeyInfo.noteLabels[writtenKeyInfo.writtenRootPc]} (${activeTranspMeta.label})`
              : ""}
          </p>
          <h3 className="font-display text-xl font-semibold text-ink">
            Audio: Tono real {NOTE_NAMES[effectiveRootPc]} ({NOTE_NAMES_ES[effectiveRootPc]})
            {currentChord ? currentChord.suffix : ""}
            {activeTranspMeta.semitonesUp !== 0
              ? ` → Escrito: ${writtenKeyInfo.noteLabels[writtenKeyInfo.writtenRootPc]} (${activeTranspMeta.shortLabel})`
              : ""}{" "}
            · {preset.label}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {preset.desc}
            {clef === "bass" ? " · Mostrado en Clave de Fa (-8ª de lectura); audio sigue en tono real." : ""}
          </p>
        </div>
        <p className="font-mono text-xs text-ink bg-subtle px-3 py-1.5 rounded-md shrink-0">
          {preset.formula}
        </p>
      </div>

      {activeProg && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-muted">Acorde actual:</span>
          {activeProg.chords.map((ch, idx) => {
            const cName = NOTE_NAMES[(rootPc + ch.rootOffset) % 12];
            const active = idx === chordStepIdx;
            return (
              <button
                key={`${idx}-${ch.degree}`}
                type="button"
                onClick={() => {
                  setChordStepIdx(idx);
                  playChord(
                    ch.voicing.map((v) => 60 + rootPc + v),
                    1.2,
                    0.015
                  );
                }}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas text-ink border-line hover:border-accent/40"
                }`}
              >
                {ch.degree}: {cName}
                {ch.suffix}
              </button>
            );
          })}
        </div>
      )}

      {/* Adaptive VexFlow 5.12 Score (Grand Staff / TAB / Wind Transposition / Percussion) */}
      <AdaptiveInstrumentScore
        events={vexEvents}
        concertRootPc={effectiveRootPc}
        timeSignature={midis.length > 8 ? "4/4" : undefined}
        activeIndex={activeIdx}
        beamSize={beamGroupSize}
        showInteractiveInstrument={false}
        scaleIntervals={Array.from(new Set(transformedSemitones.map((s) => ((s % 12) + 12) % 12)))}
        scaleName={preset.label}
        title={`${preset.label} · ${
          instrumentProfile === "melodic" && activeTranspMeta.semitonesUp !== 0
            ? `Escrito: ${writtenKeyInfo.noteLabels[writtenKeyInfo.writtenRootPc]} (${activeTranspMeta.label})`
            : `Tono real: ${NOTE_NAMES[effectiveRootPc]}`
        }`}
        subtitle="Audio: Tono real (Do) · Partitura adaptada al instrumento global · Hacé clic en una nota para oírla"
        onNoteClick={(idx, evMidis) => {
          const concertMidi = evMidis[0] ?? midis[idx];
          setActiveIdx(idx);
          onActiveMidiChange(concertMidi);
          playPianoNote(concertMidi, 0.75);
        }}
      />

      <p className="text-xs text-muted">
        Podés{" "}
        <strong className="font-semibold text-ink">
          transponer la partitura a Do, Si♭, Mi♭ o Fa
        </strong>{" "}
        sin alterar el audio real de referencia, adaptar la célula a un II–V–I o activar{" "}
        <strong className="font-semibold text-ink">Auto-BPM</strong> para ganar fluidez.
      </p>
    </div>
  );
}
