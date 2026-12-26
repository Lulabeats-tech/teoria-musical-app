import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Repeat, Square } from "lucide-react";
import {
  Accidental,
  Beam,
  Formatter,
  GhostNote,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  Stem,
  TabNote,
  TabStave,
  TextBracket,
  Voice,
} from "vexflow";
import {
  useInstrument,
  type InstrumentProfile,
  type TranspositionKey,
} from "../context/InstrumentContext";
import { getWrittenKeyInfo, type VexScoreEvent } from "./VexFlowScore";
import { Piano88 } from "./Piano88";
import FretboardVisualizer from "./FretboardVisualizer";
import {
  playBassNote,
  playChord,
  playGuitarNote,
  playPercRim,
  playPianoNote,
  playVibraphoneNote,
  playWindNote,
  stopAllAudio,
} from "../lib/audio";
import { useScorePlayback } from "../hooks/useScorePlayback";
import type { ScoreDurationCode, ScoreTimemapEvent } from "../lib/musicXmlCodec";
import {
  getOctaveShiftForClef,
  sanitizeMidisForProfile,
  type ReadingClefMode,
} from "../lib/InstrumentRangeValidator";
import {
  computeHalfBarBeamGroups,
  detectOctaveBracket,
  durationToBeats as editorialDurationToBeats,
  generateRegisterBridgeEvents,
  getRegisterOctaveShift,
  getUniformStemDirection,
  isValidRegisterId,
  middleLineMidiForClef,
  padBarEventsToExactBeats,
  readSavedRegisterMode,
  REGISTER_OPTIONS,
  REGISTER_SYNC_EVENT,
  type RegisterId,
  writeSavedRegisterMode,
} from "../lib/vexEditorialRules";
import {
  getWholePhraseShiftForInstrument,
  mapMidisToRealTabPositions,
  TUNINGS,
  type InstrumentPreset,
} from "../lib/fretboardEngine";

const READING_CLEF_STORAGE_KEY = "cuaderno_score_reading_clef_v1";
const READING_CLEF_SYNC_EVENT = "cuaderno:reading-clef-change";

const READING_CLEF_OPTIONS: Array<{ id: ReadingClefMode; label: string; title: string }> = [
  { id: "treble", label: "𝄞 Sol", title: "Clave de Sol (un solo pentagrama)" },
  { id: "bass", label: "𝄢 Fa", title: "Clave de Fa (ajuste automático de octava)" },
  { id: "alto", label: "𝄡 Do 3ª", title: "Clave de Do en 3ª / Alto" },
  { id: "tenor", label: "𝄡 Do 4ª", title: "Clave de Do en 4ª / Tenor" },
  { id: "grand_staff", label: "{ Sol+Fa", title: "Gran Pentagrama (Sol + Fa)" },
];

function isValidReadingClef(value: unknown): value is ReadingClefMode {
  return (
    value === "treble" ||
    value === "bass" ||
    value === "alto" ||
    value === "tenor" ||
    value === "grand_staff"
  );
}

function readSavedReadingClef(): ReadingClefMode {
  try {
    const raw = window.localStorage.getItem(READING_CLEF_STORAGE_KEY);
    if (isValidReadingClef(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return "treble";
}

function writeSavedReadingClef(mode: ReadingClefMode): void {
  try {
    window.localStorage.setItem(READING_CLEF_STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent<ReadingClefMode>(READING_CLEF_SYNC_EVENT, { detail: mode }));
  } catch {
    // ignore storage errors
  }
}

export interface AdaptiveScoreEvent extends VexScoreEvent {
  percussionKeys?: string[];
  articulation?: string;
  isRest?: boolean;
  /** Explicit right-hand MIDI pitches for Grand Staff (overrides default >= 60 split) */
  rhMidis?: number[];
  /** Explicit left-hand MIDI pitches for Grand Staff (overrides default < 60 split) */
  lhMidis?: number[];
  /** Exact fretboard TAB positions (VexFlow 1-indexed str, fret 0..22) verified against TUNINGS */
  tabPositions?: Array<{ str: number; fret: number }>;
}

export type ResolvedScoreMode =
  | "grand_staff"
  | "guitar_tab"
  | "bass_tab"
  | "single_staff"
  | "percussion";

export interface ResolvedScoreConfig {
  mode: ResolvedScoreMode;
  clef: "treble" | "bass" | "alto" | "tenor" | "percussion";
  transposeSemitones: number;
  badgeLabel: string;
}

export interface ScoreBarChunk<T extends AdaptiveScoreEvent = AdaptiveScoreEvent> {
  barIndex: number;
  events: Array<{ event: T; globalIndex: number }>;
  totalBeats: number;
}

function durationToBeats(dur: string): number {
  if (dur === "w") return 4;
  if (dur === "h") return 2;
  if (dur === "8") return 0.5;
  if (dur === "16") return 0.25;
  return 1;
}

/**
 * Strictly partitions a flat event sequence into fixed-beat bars (default 4/4 = 4 beats per bar).
 * Never stuffs 15, 17, or 29 notes into a single infinite measure.
 */
export function partitionIntoBars<T extends AdaptiveScoreEvent>(
  events: T[],
  beatsPerBar = 4
): Array<ScoreBarChunk<T>> {
  const safeCap = Math.max(1, beatsPerBar);
  const capEighths = Math.round(safeCap * 2 * 2) / 2;
  const bars: Array<ScoreBarChunk<T>> = [];
  let cur: Array<{ event: T; globalIndex: number }> = [];
  let curEighths = 0;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const dur = ev.duration ?? "8";
    const u = dur === "w" ? 8 : dur === "h" ? 4 : dur === "q" ? 2 : dur === "16" ? 0.5 : 1;
    if (cur.length > 0 && curEighths + u > capEighths + 1e-6) {
      bars.push({ barIndex: bars.length, events: cur, totalBeats: curEighths / 2 });
      cur = [];
      curEighths = 0;
    }
    cur.push({ event: ev, globalIndex: i });
    curEighths += u;
  }

  if (cur.length > 0) {
    bars.push({ barIndex: bars.length, events: cur, totalBeats: curEighths / 2 });
  }
  return bars;
}

/**
 * Pads every bar whose duration is shorter than `beatsPerBar` with trailing rests
 * so EVERY measure sums exactly to the target meter (4.0 beats = 8 eighths in 4/4).
 */
export function padBarsToExactMeter<T extends AdaptiveScoreEvent>(
  bars: Array<ScoreBarChunk<T>>,
  beatsPerBar = 4
): Array<ScoreBarChunk<T>> {
  return bars.map((bar) => {
    const flatEvents = bar.events.map((entry) => entry.event);
    const padded = padBarEventsToExactBeats<AdaptiveScoreEvent>(
      flatEvents,
      beatsPerBar,
      (dur) => ({ midis: [], duration: dur, isRest: true })
    );
    if (padded.length === flatEvents.length) return bar;
    const nextEvents: Array<{ event: T; globalIndex: number }> = [
      ...bar.events,
      ...padded.slice(flatEvents.length).map((restEv) => ({
        event: restEv as T,
        globalIndex: -1,
      })),
    ];
    const totalBeats = nextEvents.reduce(
      (sum, entry) => sum + editorialDurationToBeats(entry.event.duration ?? "8"),
      0
    );
    return {
      ...bar,
      events: nextEvents,
      totalBeats,
    };
  });
}

/**
 * Resolves the exact VexFlow score mode, clef, and written transposition.
 * Strictly forbids percussion clef (X noteheads) whenever the exercise has
 * tonal pitches or the caller does not explicitly allow unpitched percussion.
 */
export function resolveScoreMode(
  activeInstrument: InstrumentProfile,
  events: AdaptiveScoreEvent[],
  transpositionMeta: { shortLabel: string; semitonesUp: number },
  preferredClef: "treble" | "bass" | "alto" | "tenor",
  bassStrings: 4 | 5 = 4,
  allowPercussion = false,
  guitarStrings: 6 | 7 = 6,
  singleHandOnly?: "RH" | "LH",
  hasLhNotes = false,
  readingClefOverride?: ReadingClefMode | null
): ResolvedScoreConfig {
  if (hasLhNotes) {
    return {
      mode: "grand_staff",
      clef: "treble",
      transposeSemitones: 0,
      badgeLabel: "Piano · Grand Staff (Sol + Fa)",
    };
  }
  const hasExplicitPercussion = events.some(
    (ev) => Array.isArray(ev.percussionKeys) && ev.percussionKeys.length > 0
  );
  const hasTonalPitches = events.some(
    (ev) =>
      !ev.isRest &&
      (!ev.percussionKeys || ev.percussionKeys.length === 0) &&
      ((Array.isArray(ev.midis) && ev.midis.some((m) => Number.isFinite(m))) ||
        (Array.isArray(ev.rhMidis) && ev.rhMidis.some((m) => Number.isFinite(m))) ||
        (Array.isArray(ev.lhMidis) && ev.lhMidis.some((m) => Number.isFinite(m))))
  );

  // Percussion clef ONLY when unpitched percussion is explicitly allowed AND there are no tonal pitches
  if (
    activeInstrument === "percussion" &&
    !hasTonalPitches &&
    (allowPercussion || hasExplicitPercussion)
  ) {
    return {
      mode: "percussion",
      clef: "percussion",
      transposeSemitones: 0,
      badgeLabel: "Percusión · Pentagrama Rítmico",
    };
  }

  if (activeInstrument === "guitar") {
    return {
      mode: "guitar_tab",
      clef: "treble",
      transposeSemitones: 0,
      badgeLabel: `Guitarra · Pentagrama + TAB ${guitarStrings} cuerdas`,
    };
  }

  if (activeInstrument === "bass") {
    return {
      mode: "bass_tab",
      clef: "bass",
      transposeSemitones: 0,
      badgeLabel: `Bajo · Clave de Fa + TAB ${bassStrings} cuerdas`,
    };
  }

  const clefLabelMap: Record<"treble" | "bass" | "alto" | "tenor", string> = {
    treble: "Clave de Sol",
    bass: "Clave de Fa",
    alto: "Clave de Do en 3ª (Alto)",
    tenor: "Clave de Do en 4ª (Tenor)",
  };

  if (activeInstrument === "melodic") {
    const semi = Number.isFinite(transpositionMeta.semitonesUp)
      ? transpositionMeta.semitonesUp
      : 0;
    const isTransposing = semi !== 0;
    if (readingClefOverride === "grand_staff") {
      return {
        mode: "grand_staff",
        clef: "treble",
        transposeSemitones: semi,
        badgeLabel: `Melódico · Gran Pentagrama (Sol + Fa) · ${transpositionMeta.shortLabel}`,
      };
    }
    const resolvedClef: "treble" | "bass" | "alto" | "tenor" =
      readingClefOverride ?? (isTransposing ? "treble" : preferredClef);
    return {
      mode: "single_staff",
      clef: resolvedClef,
      transposeSemitones: semi,
      badgeLabel: `Melódico / Viento · ${clefLabelMap[resolvedClef]} · ${transpositionMeta.shortLabel}`,
    };
  }

  // Explicit reading clef override (Teoría General & tonal scores)
  if (readingClefOverride) {
    if (readingClefOverride === "grand_staff") {
      return {
        mode: "grand_staff",
        clef: "treble",
        transposeSemitones: 0,
        badgeLabel: `${activeInstrument === "theory" ? "Teoría" : "Piano"} · Gran Pentagrama (Sol + Fa)`,
      };
    }
    return {
      mode: "single_staff",
      clef: readingClefOverride,
      transposeSemitones: 0,
      badgeLabel: `${activeInstrument === "theory" ? "Teoría" : "Lectura"} · ${clefLabelMap[readingClefOverride]}`,
    };
  }

  // Tonal exercise while global selector is on Percussion -> Treble clef vibraphone reference (no X noteheads!)
  if (activeInstrument === "percussion") {
    return {
      mode: "single_staff",
      clef: "treble",
      transposeSemitones: 0,
      badgeLabel: "Ejercicio tonal · Clave de Sol (ref. Vibráfono)",
    };
  }

  // Monophonic 1-hand Piano exercise -> single clean staff (no empty bass clef full of eighth rests!)
  if (singleHandOnly) {
    return {
      mode: "single_staff",
      clef: singleHandOnly === "LH" ? "bass" : "treble",
      transposeSemitones: 0,
      badgeLabel:
        singleHandOnly === "LH"
          ? "Piano · Mano Izquierda (Clave de Fa)"
          : "Piano · Mano Derecha (Clave de Sol)",
    };
  }

  return {
    mode: "grand_staff",
    clef: "treble",
    transposeSemitones: 0,
    badgeLabel: "Piano · Grand Staff (Sol + Fa)",
  };
}

export interface AdaptiveInstrumentScoreProps {
  events: AdaptiveScoreEvent[];
  /** Optional independent right-hand (Treble) stream for Grand Staff (Canon, 2:1 cross-speed, etc.) */
  rhEvents?: AdaptiveScoreEvent[];
  /** Optional independent left-hand (Bass) stream for Grand Staff */
  lhEvents?: AdaptiveScoreEvent[];
  activeRhIndex?: number;
  activeLhIndex?: number;
  title?: string;
  subtitle?: string;
  concertRootPc?: number;
  timeSignature?: string;
  keySignature?: string;
  activeIndex?: number;
  preferFlats?: boolean;
  beamSize?: number;
  instrumentOverride?: InstrumentProfile;
  guitarPresetOverride?: "guitar_6" | "guitar_7" | "drop_d";
  guitarStringsOverride?: 6 | 7;
  bassStringsOverride?: 4 | 5;
  singleHandOnly?: "RH" | "LH";
  preferredClefOverride?: "treble" | "bass" | "alto" | "tenor";
  allowPercussion?: boolean;
  showInteractiveInstrument?: boolean;
  allowVisualToggle?: boolean;
  scaleIntervals?: number[];
  scaleName?: string;
  barsPerSystem?: number;
  onNoteClick?: (index: number, midis: number[]) => void;
  /** Hide the native playback bar (Play/Stop, BPM, Loop) when explicitly suppressed */
  hideControls?: boolean;
  /** Initial tempo in BPM for native playback controls (default 100) */
  defaultBpm?: number;
  /** Initial loop state for native playback controls (default false) */
  defaultLoop?: boolean;
  className?: string;
}

// Tunings live strictly in src/lib/fretboardEngine.ts (TUNINGS single source of truth).

const SHARP_SPELLING: Array<{ letter: string; acc: "#" | "" }> = [
  { letter: "c", acc: "" },
  { letter: "c", acc: "#" },
  { letter: "d", acc: "" },
  { letter: "d", acc: "#" },
  { letter: "e", acc: "" },
  { letter: "f", acc: "" },
  { letter: "f", acc: "#" },
  { letter: "g", acc: "" },
  { letter: "g", acc: "#" },
  { letter: "a", acc: "" },
  { letter: "a", acc: "#" },
  { letter: "b", acc: "" },
];

const FLAT_SPELLING: Array<{ letter: string; acc: "b" | "" }> = [
  { letter: "c", acc: "" },
  { letter: "d", acc: "b" },
  { letter: "d", acc: "" },
  { letter: "e", acc: "b" },
  { letter: "e", acc: "" },
  { letter: "f", acc: "" },
  { letter: "g", acc: "b" },
  { letter: "g", acc: "" },
  { letter: "a", acc: "b" },
  { letter: "a", acc: "" },
  { letter: "b", acc: "b" },
  { letter: "b", acc: "" },
];

const KEY_SIG_ACCIDENTALS: Record<string, Record<string, "#" | "b">> = {
  C: {},
  G: { f: "#" },
  D: { f: "#", c: "#" },
  A: { f: "#", c: "#", g: "#" },
  E: { f: "#", c: "#", g: "#", d: "#" },
  B: { f: "#", c: "#", g: "#", d: "#", a: "#" },
  "F#": { f: "#", c: "#", g: "#", d: "#", a: "#", e: "#" },
  F: { b: "b" },
  Bb: { b: "b", e: "b" },
  Eb: { b: "b", e: "b", a: "b" },
  Ab: { b: "b", e: "b", a: "b", d: "b" },
  Db: { b: "b", e: "b", a: "b", d: "b", g: "b" },
  Gb: { b: "b", e: "b", a: "b", d: "b", g: "b", c: "b" },
};

const NATURAL_PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

function midiToVexKeyWithKeySig(
  midi: number,
  useFlats: boolean,
  keyAccByLetter: Record<string, "#" | "b">
): { key: string; accidental: string | null } {
  const safeMidi = Number.isFinite(midi) ? midi : 60;
  const clamped = Math.max(24, Math.min(96, Math.round(safeMidi)));
  const pc = ((clamped % 12) + 12) % 12;
  const octave = Math.floor(clamped / 12) - 1;
  const spelling = (useFlats ? FLAT_SPELLING : SHARP_SPELLING)[pc];
  const keyName = `${spelling.letter}${spelling.acc}/${octave}`;

  const sigAcc = keyAccByLetter[spelling.letter];
  let accidental: string | null = null;
  if (Object.keys(keyAccByLetter).length === 0) {
    accidental = spelling.acc || null;
  } else if (spelling.acc === "") {
    if (sigAcc && NATURAL_PC[spelling.letter] === pc) accidental = "n";
  } else if (spelling.acc !== sigAcc) {
    accidental = spelling.acc;
  }
  return { key: keyName, accidental };
}

function resolveKeySignatureAccidentals(
  keySignature?: string,
  preferFlats = true
): { keyAccByLetter: Record<string, "#" | "b">; useFlats: boolean } {
  if (!keySignature) return { keyAccByLetter: {}, useFlats: preferFlats };
  const normalized = keySignature.trim();
  const keyAccByLetter = KEY_SIG_ACCIDENTALS[normalized] ?? {};
  const hasSharps = Object.values(keyAccByLetter).includes("#");
  const hasFlats = Object.values(keyAccByLetter).includes("b");
  const useFlats = hasFlats ? true : hasSharps ? false : preferFlats;
  return { keyAccByLetter, useFlats };
}

// Exact fretboard (str, fret) calculation lives in src/lib/fretboardEngine.ts (mapMidisToRealTabPositions).

function buildPercussionKeys(ev: AdaptiveScoreEvent, idx: number): string[] {
  if (ev.percussionKeys && ev.percussionKeys.length > 0) return ev.percussionKeys;
  const pos = idx % 4;
  if (pos === 0) return ["f/4", "b/4/x2"];
  if (pos === 1) return ["b/4/x2"];
  if (pos === 2) return ["c/5", "b/4/x2"];
  return ["b/4/x2"];
}

export function AdaptiveInstrumentScore({
  events,
  rhEvents,
  lhEvents,
  activeRhIndex = -1,
  activeLhIndex = -1,
  title,
  subtitle,
  concertRootPc,
  timeSignature = "4/4",
  keySignature,
  activeIndex = -1,
  preferFlats = true,
  beamSize = 0,
  instrumentOverride,
  guitarPresetOverride,
  guitarStringsOverride,
  bassStringsOverride,
  singleHandOnly,
  preferredClefOverride,
  allowPercussion = false,
  showInteractiveInstrument = false,
  allowVisualToggle = true,
  scaleIntervals,
  scaleName,
  barsPerSystem = 2,
  onNoteClick,
  hideControls = false,
  defaultBpm = 100,
  defaultLoop = false,
  className = "",
}: AdaptiveInstrumentScoreProps) {
  const {
    instrumentProfile,
    transpositionMeta,
    transpositionKey,
    setTranspositionKey,
    clef,
    setClef,
  } = useInstrument();

  const activeInstrument: InstrumentProfile = instrumentOverride ?? instrumentProfile;
  const [bassStrings, setBassStrings] = useState<4 | 5>(bassStringsOverride ?? 4);
  const [guitarPreset, setGuitarPreset] = useState<"guitar_6" | "guitar_7" | "drop_d">(
    guitarPresetOverride ?? (guitarStringsOverride === 7 ? "guitar_7" : "guitar_6")
  );
  const guitarStrings: 6 | 7 = guitarPreset === "guitar_7" ? 7 : 6;
  const activeFretPreset: InstrumentPreset =
    activeInstrument === "bass" ? (bassStrings === 5 ? "bass_5" : "bass_4") : guitarPreset;
  const [readingClef, setReadingClef] = useState<ReadingClefMode>(() => readSavedReadingClef());
  const [registerMode, setRegisterMode] = useState<RegisterId>(() => readSavedRegisterMode());
  const [showVisualizer, setShowVisualizer] = useState<boolean>(showInteractiveInstrument);
  const [playbackBpm, setPlaybackBpm] = useState<number>(() =>
    Math.max(40, Math.min(220, Math.round(defaultBpm)))
  );
  const [playbackLoop, setPlaybackLoop] = useState<boolean>(defaultLoop);
  const [internalActiveIndex, setInternalActiveIndex] = useState<number>(-1);
  const [internalActiveRhIndex, setInternalActiveRhIndex] = useState<number>(-1);
  const [internalActiveLhIndex, setInternalActiveLhIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  useEffect(() => { setShowVisualizer(showInteractiveInstrument); }, [showInteractiveInstrument]);
  useEffect(() => { if (bassStringsOverride) setBassStrings(bassStringsOverride); }, [bassStringsOverride]);
  useEffect(() => {
    if (guitarPresetOverride) setGuitarPreset(guitarPresetOverride);
    else if (guitarStringsOverride) setGuitarPreset(guitarStringsOverride === 7 ? "guitar_7" : "guitar_6");
  }, [guitarPresetOverride, guitarStringsOverride]);

  useEffect(() => {
    const onSync = (e: Event) => {
      const custom = e as CustomEvent<ReadingClefMode>;
      if (isValidReadingClef(custom.detail)) {
        setReadingClef(custom.detail);
      }
    };
    window.addEventListener(READING_CLEF_SYNC_EVENT, onSync);
    return () => window.removeEventListener(READING_CLEF_SYNC_EVENT, onSync);
  }, []);

  useEffect(() => {
    const onRegSync = (e: Event) => {
      const custom = e as CustomEvent<RegisterId>;
      if (isValidRegisterId(custom.detail)) {
        setRegisterMode(custom.detail);
      }
    };
    window.addEventListener(REGISTER_SYNC_EVENT, onRegSync);
    return () => window.removeEventListener(REGISTER_SYNC_EVENT, onRegSync);
  }, []);

  const handleSelectReadingClef = (mode: ReadingClefMode) => {
    setReadingClef(mode);
    writeSavedReadingClef(mode);
    if (mode === "treble" || mode === "bass") {
      setClef(mode);
    }
  };

  const handleSelectRegisterMode = (mode: RegisterId) => {
    setRegisterMode(mode);
    writeSavedRegisterMode(mode);
  };

  const effectiveClef: "treble" | "bass" | "alto" | "tenor" =
    preferredClefOverride ?? (readingClef === "grand_staff" ? clef : readingClef);

  const hasExplicitLhNotes = useMemo(() => {
    if (Array.isArray(lhEvents) && lhEvents.some((ev) => !ev.isRest && ev.midis.length > 0)) {
      return true;
    }
    return false;
  }, [lhEvents]);

  const inputHasTonalPitches = useMemo(
    () =>
      (events ?? []).some(
        (ev) =>
          !ev.isRest &&
          (!ev.percussionKeys || ev.percussionKeys.length === 0) &&
          ((Array.isArray(ev.midis) && ev.midis.some((m) => Number.isFinite(m))) ||
            (Array.isArray(ev.rhMidis) && ev.rhMidis.some((m) => Number.isFinite(m))) ||
            (Array.isArray(ev.lhMidis) && ev.lhMidis.some((m) => Number.isFinite(m))))
      ),
    [events]
  );

  const canUseRegisterSelector =
    !hasExplicitLhNotes &&
    !allowPercussion &&
    (activeInstrument !== "percussion" || inputHasTonalPitches);

  const bridgeResult = useMemo(() => {
    if (!canUseRegisterSelector || registerMode !== "bridge") return null;
    const pc =
      typeof concertRootPc === "number"
        ? concertRootPc
        : events?.[0]?.midis?.[0] !== undefined
        ? ((events[0].midis[0] % 12) + 12) % 12
        : 0;
    return generateRegisterBridgeEvents(pc, activeInstrument, scaleIntervals, events);
  }, [canUseRegisterSelector, registerMode, concertRootPc, events, activeInstrument, scaleIntervals]);

  const hasBridgeGrandStaff = Boolean(bridgeResult?.rhEvents && bridgeResult?.lhEvents);

  const rawPhraseMidis = useMemo(
    () =>
      (events ?? [])
        .filter((ev) => !ev.isRest)
        .flatMap((ev) => ev.midis)
        .filter((m) => Number.isFinite(m)),
    [events]
  );

  const registerShift = useMemo(() => {
    if (
      !canUseRegisterSelector ||
      registerMode === "mid" ||
      registerMode === "full" ||
      registerMode === "bridge"
    ) {
      return 0;
    }
    return getRegisterOctaveShift(registerMode, activeInstrument, rawPhraseMidis);
  }, [canUseRegisterSelector, registerMode, activeInstrument, rawPhraseMidis]);

  const effectiveEvents = useMemo<AdaptiveScoreEvent[]>(() => {
    if (bridgeResult) {
      return bridgeResult.events.map((ev) => ({
        midis: ev.midis,
        duration: ev.duration,
        label: ev.label,
        isRest: ev.isRest,
      }));
    }
    const fallback = activeInstrument === "bass" ? 36 : activeInstrument === "guitar" ? 52 : 60;
    const raw: AdaptiveScoreEvent[] =
      events && events.length > 0 ? events : [{ midis: [60, 64, 67, 71], duration: "h" }];
    const shiftMidi = (m: number) => m + registerShift;
    return raw.map((ev) => ({
      ...ev,
      midis: ev.isRest
        ? []
        : sanitizeMidisForProfile(ev.midis.map(shiftMidi), activeInstrument, fallback),
      rhMidis: ev.rhMidis
        ? sanitizeMidisForProfile(ev.rhMidis.map(shiftMidi), activeInstrument, fallback)
        : undefined,
      lhMidis: ev.lhMidis
        ? sanitizeMidisForProfile(ev.lhMidis.map(shiftMidi), activeInstrument, fallback)
        : undefined,
    }));
  }, [bridgeResult, events, activeInstrument, registerShift]);

  const effectiveRhEvents = useMemo<AdaptiveScoreEvent[] | null>(() => {
    if (hasBridgeGrandStaff && bridgeResult?.rhEvents) {
      return bridgeResult.rhEvents.map((ev) => ({
        midis: ev.midis,
        duration: ev.duration,
        label: ev.label,
        isRest: ev.isRest,
      }));
    }
    if (!hasExplicitLhNotes || !Array.isArray(rhEvents)) return null;
    return rhEvents.map((ev) => ({
      ...ev,
      midis: ev.isRest ? [] : sanitizeMidisForProfile(ev.midis, "piano", 60),
    }));
  }, [hasBridgeGrandStaff, bridgeResult, hasExplicitLhNotes, rhEvents]);

  const effectiveLhEvents = useMemo<AdaptiveScoreEvent[] | null>(() => {
    if (hasBridgeGrandStaff && bridgeResult?.lhEvents) {
      return bridgeResult.lhEvents.map((ev) => ({
        midis: ev.midis,
        duration: ev.duration,
        label: ev.label,
        isRest: ev.isRest,
      }));
    }
    if (!hasExplicitLhNotes || !Array.isArray(lhEvents)) return null;
    return lhEvents.map((ev) => ({
      ...ev,
      midis: ev.isRest ? [] : sanitizeMidisForProfile(ev.midis, "piano", 48),
    }));
  }, [hasBridgeGrandStaff, bridgeResult, hasExplicitLhNotes, lhEvents]);

  const eventsHaveBassHandNotes = useMemo(
    () =>
      effectiveEvents.some(
        (ev) => !ev.isRest && ((ev.lhMidis && ev.lhMidis.length > 0) || ev.midis.some((m) => m < 60))
      ),
    [effectiveEvents]
  );

  const canUseReadingClefSelector =
    !hasExplicitLhNotes &&
    !hasBridgeGrandStaff &&
    activeInstrument !== "guitar" &&
    activeInstrument !== "bass" &&
    !allowPercussion;

  const activeReadingClefOverride: ReadingClefMode | null =
    activeInstrument === "theory"
      ? readingClef
      : canUseReadingClefSelector && !preferredClefOverride && activeInstrument === "melodic"
      ? readingClef
      : canUseReadingClefSelector && !preferredClefOverride && (!eventsHaveBassHandNotes || readingClef !== "grand_staff")
      ? activeInstrument === "piano" && eventsHaveBassHandNotes
        ? null
        : readingClef
      : null;

  const scoreConfig = useMemo(
    () =>
      resolveScoreMode(
        activeInstrument,
        events && events.length > 0 ? events : effectiveEvents,
        transpositionMeta,
        effectiveClef,
        bassStrings,
        allowPercussion,
        guitarStrings,
        singleHandOnly,
        hasExplicitLhNotes || hasBridgeGrandStaff,
        activeReadingClefOverride
      ),
    [
      activeInstrument,
      events,
      effectiveEvents,
      transpositionMeta,
      effectiveClef,
      bassStrings,
      allowPercussion,
      guitarStrings,
      singleHandOnly,
      hasExplicitLhNotes,
      hasBridgeGrandStaff,
      activeReadingClefOverride,
    ]
  );

  const transposeSemitones = scoreConfig.transposeSemitones;

  const parsedBeatsPerBar = useMemo(() => {
    const [tsNumRaw, tsDenRaw] = timeSignature.split("/");
    const tsNum = Number(tsNumRaw) || 4;
    const tsDen = Number(tsDenRaw) || 4;
    return Math.max(1, (tsNum * 4) / tsDen);
  }, [timeSignature]);

  const isSplitGrandStaffMode =
    scoreConfig.mode === "grand_staff" && effectiveRhEvents !== null && effectiveLhEvents !== null;

  const scoreContentFingerprint = useMemo(() => {
    const mainSig = effectiveEvents
      .map((ev) => {
        const pitches =
          ev.rhMidis !== undefined || ev.lhMidis !== undefined
            ? [...(ev.lhMidis ?? []), ...(ev.rhMidis ?? [])].join(",")
            : ev.midis.join(",");
        return `${ev.isRest ? "r" : pitches}:${ev.duration ?? "8"}`;
      })
      .join("|");
    const rhSig = effectiveRhEvents
      ? effectiveRhEvents
          .map((ev) => `${ev.isRest ? "r" : ev.midis.join(",")}:${ev.duration ?? "8"}`)
          .join("|")
      : "";
    const lhSig = effectiveLhEvents
      ? effectiveLhEvents
          .map((ev) => `${ev.isRest ? "r" : ev.midis.join(",")}:${ev.duration ?? "8"}`)
          .join("|")
      : "";
    return `${timeSignature}::${isSplitGrandStaffMode ? "sp" : "s"}::${mainSig}::${rhSig}::${lhSig}`;
  }, [effectiveEvents, effectiveRhEvents, effectiveLhEvents, timeSignature, isSplitGrandStaffMode]);

  const playbackTimemap = useMemo<ScoreTimemapEvent[]>(() => {
    const toCode = (dur?: string): ScoreDurationCode =>
      dur === "w" || dur === "h" || dur === "q" || dur === "8" ? dur : "8";

    if (isSplitGrandStaffMode && effectiveRhEvents && effectiveLhEvents) {
      const rhBars = padBarsToExactMeter(
        partitionIntoBars(effectiveRhEvents, parsedBeatsPerBar),
        parsedBeatsPerBar
      );
      const lhBars = padBarsToExactMeter(
        partitionIntoBars(effectiveLhEvents, parsedBeatsPerBar),
        parsedBeatsPerBar
      );

      interface HandSpan {
        start: number;
        end: number;
        globalIndex: number;
        midis: number[];
        isRest: boolean;
      }

      const flattenSpans = (barsList: Array<ScoreBarChunk<AdaptiveScoreEvent>>): HandSpan[] => {
        const spans: HandSpan[] = [];
        let cursor = 0;
        for (const bar of barsList) {
          for (const entry of bar.events) {
            const dBeats = durationToBeats(entry.event.duration ?? "8");
            const pitches = entry.event.isRest
              ? []
              : entry.event.midis.filter((m) => Number.isFinite(m));
            spans.push({
              start: cursor,
              end: cursor + dBeats,
              globalIndex: entry.globalIndex,
              midis: pitches,
              isRest: Boolean(entry.event.isRest || pitches.length === 0),
            });
            cursor += dBeats;
          }
        }
        return spans;
      };

      const rhSpans = flattenSpans(rhBars);
      const lhSpans = flattenSpans(lhBars);
      const timeSet = new Set<number>([0]);
      for (const s of rhSpans) {
        timeSet.add(Math.round(s.start * 1000) / 1000);
        timeSet.add(Math.round(s.end * 1000) / 1000);
      }
      for (const s of lhSpans) {
        timeSet.add(Math.round(s.start * 1000) / 1000);
        timeSet.add(Math.round(s.end * 1000) / 1000);
      }
      const sortedTimes = Array.from(timeSet).sort((a, b) => a - b);
      const slices: ScoreTimemapEvent[] = [];

      for (let i = 0; i < sortedTimes.length - 1; i++) {
        const t0 = sortedTimes[i];
        const t1 = sortedTimes[i + 1];
        const durBeats = t1 - t0;
        if (durBeats <= 1e-4) continue;

        const rhActive = rhSpans.find((s) => t0 >= s.start - 1e-4 && t0 < s.end - 1e-4);
        const lhActive = lhSpans.find((s) => t0 >= s.start - 1e-4 && t0 < s.end - 1e-4);
        const rhOnset = rhSpans.find((s) => Math.abs(s.start - t0) < 1e-4);
        const lhOnset = lhSpans.find((s) => Math.abs(s.start - t0) < 1e-4);

        const triggerMidis = Array.from(
          new Set([
            ...(lhOnset && !lhOnset.isRest ? lhOnset.midis : []),
            ...(rhOnset && !rhOnset.isRest ? rhOnset.midis : []),
          ])
        ).sort((a, b) => a - b);

        const rhIdx = rhActive && !rhActive.isRest ? rhActive.globalIndex : -1;
        const lhIdx = lhActive && !lhActive.isRest ? lhActive.globalIndex : -1;

        slices.push({
          id: `sp:${i}:${rhIdx}:${lhIdx}`,
          barIndex: Math.floor(t0 / parsedBeatsPerBar),
          beatStart: t0,
          durationCode: durBeats >= 4 ? "w" : durBeats >= 2 ? "h" : durBeats >= 1 ? "q" : "8",
          durationBeats: durBeats,
          isRest: triggerMidis.length === 0,
          concertMidis: triggerMidis,
        });
      }
      return slices;
    }

    const paddedBars = padBarsToExactMeter(
      partitionIntoBars(effectiveEvents, parsedBeatsPerBar),
      parsedBeatsPerBar
    );
    const out: ScoreTimemapEvent[] = [];
    let cursorBeat = 0;
    paddedBars.forEach((bar, bIdx) => {
      bar.events.forEach(({ event: ev, globalIndex }, eIdx) => {
        const dBeats = durationToBeats(ev.duration ?? "8");
        const hasExplicitSplit = ev.rhMidis !== undefined || ev.lhMidis !== undefined;
        const rawMidis = ev.isRest
          ? []
          : hasExplicitSplit
          ? Array.from(new Set([...(ev.lhMidis ?? []), ...(ev.rhMidis ?? [])])).sort((a, b) => a - b)
          : ev.midis.filter((m) => Number.isFinite(m));
        const hasPercTrigger =
          scoreConfig.mode === "percussion" && !ev.isRest && rawMidis.length === 0;
        out.push({
          id: `s:${bIdx}:${eIdx}:${globalIndex}`,
          barIndex: bIdx,
          beatStart: cursorBeat,
          durationCode: toCode(ev.duration),
          durationBeats: dBeats,
          isRest: Boolean(ev.isRest || (!hasPercTrigger && rawMidis.length === 0)),
          concertMidis: rawMidis,
        });
        cursorBeat += dBeats;
      });
    });
    return out;
  }, [effectiveEvents, effectiveRhEvents, effectiveLhEvents, isSplitGrandStaffMode, parsedBeatsPerBar, scoreConfig.mode]);

  const handlePlayTimemapEvent = useCallback(
    (ev: ScoreTimemapEvent, durSec: number) => {
      if (ev.isRest) return;
      const midis = ev.concertMidis;
      if (midis.length === 0) {
        if (scoreConfig.mode === "percussion") {
          playPercRim(ev.beatStart % parsedBeatsPerBar < 0.05, 0.24);
        }
        return;
      }
      if (activeInstrument === "bass") {
        midis.forEach((m) => playBassNote(m, Math.max(0.22, durSec)));
      } else if (activeInstrument === "guitar") {
        if (midis.length > 1) {
          midis.forEach((m, mi) => playGuitarNote(m, Math.max(0.28, durSec), mi * 0.018, 0.16));
        } else {
          playGuitarNote(midis[0], Math.max(0.24, durSec));
        }
      } else if (activeInstrument === "melodic") {
        midis.forEach((m) => playWindNote(m, Math.max(0.22, durSec)));
      } else if (activeInstrument === "percussion") {
        midis.forEach((m) => playVibraphoneNote(m, Math.max(0.26, durSec)));
      } else if (midis.length > 1) {
        playChord(midis, Math.max(0.28, durSec), 0.012);
      } else {
        playPianoNote(midis[0], Math.max(0.24, durSec));
      }
    },
    [activeInstrument, scoreConfig.mode, parsedBeatsPerBar]
  );

  const handlePlaybackActiveChange = useCallback((ev: ScoreTimemapEvent | null) => {
    if (!ev) {
      setInternalActiveIndex(-1);
      setInternalActiveRhIndex(-1);
      setInternalActiveLhIndex(-1);
      return;
    }
    const parts = ev.id.split(":");
    if (parts[0] === "sp") {
      const rh = Number(parts[2]);
      const lh = Number(parts[3]);
      setInternalActiveRhIndex(Number.isFinite(rh) ? rh : -1);
      setInternalActiveLhIndex(Number.isFinite(lh) ? lh : -1);
      setInternalActiveIndex(-1);
    } else {
      const gIdx = Number(parts[3]);
      setInternalActiveIndex(Number.isFinite(gIdx) && gIdx >= 0 ? gIdx : -1);
      setInternalActiveRhIndex(-1);
      setInternalActiveLhIndex(-1);
    }
  }, []);

  const scorePlayback = useScorePlayback({
    events: playbackTimemap,
    bpm: playbackBpm,
    loop: playbackLoop,
    onActiveEventChange: handlePlaybackActiveChange,
    onPlayEvent: handlePlayTimemapEvent,
  });

  // Stop native playback cleanly when the score musical content changes (new topic, key, or exercise)
  const prevFingerprintRef = useRef<string>(scoreContentFingerprint);
  useEffect(() => {
    if (prevFingerprintRef.current !== scoreContentFingerprint) {
      prevFingerprintRef.current = scoreContentFingerprint;
      if (scorePlayback.isPlaying) {
        scorePlayback.stop();
      }
    }
  }, [scoreContentFingerprint, scorePlayback]);

  // If a parent component drives external playback cursor, yield gracefully
  useEffect(() => {
    if ((activeIndex >= 0 || activeRhIndex >= 0 || activeLhIndex >= 0) && scorePlayback.isPlaying) {
      scorePlayback.stop();
    }
  }, [activeIndex, activeRhIndex, activeLhIndex, scorePlayback]);

  const handleToggleNativePlayback = useCallback(() => {
    if (scorePlayback.isPlaying) {
      scorePlayback.stop();
      return;
    }
    // Silence any other playing scores/drones/metronomes without halting our own start
    scorePlayback.ignoreNextGlobalStopRef.current = true;
    stopAllAudio();
    scorePlayback.ignoreNextGlobalStopRef.current = false;
    scorePlayback.start();
  }, [scorePlayback]);

  const resolvedActiveIndex = scorePlayback.isPlaying ? internalActiveIndex : activeIndex;
  const resolvedActiveRhIndex = scorePlayback.isPlaying ? internalActiveRhIndex : activeRhIndex;
  const resolvedActiveLhIndex = scorePlayback.isPlaying ? internalActiveLhIndex : activeLhIndex;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.floor(el.parentElement?.clientWidth ?? el.clientWidth ?? 0);
      if (w > 50) setContainerWidth((prev) => (prev === w ? prev : w));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el.parentElement ?? el);
    return () => ro.disconnect();
  }, [effectiveEvents.length, activeInstrument]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = "";
    if (!effectiveEvents || effectiveEvents.length === 0) return;

    const measuredWidth = Math.floor(el.parentElement?.clientWidth ?? el.clientWidth ?? containerWidth);
    if (measuredWidth <= 50) return;

    const cleanupHandlers: Array<{ el: SVGGElement; fn: () => void }> = [];

    const [tsNumRaw, tsDenRaw] = timeSignature.split("/");
    const tsNum = Number(tsNumRaw) || 4;
    const tsDen = Number(tsDenRaw) || 4;
    const beatsPerBar = Math.max(1, (tsNum * 4) / tsDen);
    const useSplitGrandStaff =
      scoreConfig.mode === "grand_staff" && effectiveRhEvents !== null && effectiveLhEvents !== null;
    const rhBars = useSplitGrandStaff
      ? padBarsToExactMeter(partitionIntoBars(effectiveRhEvents, beatsPerBar), beatsPerBar)
      : [];
    const lhBars = useSplitGrandStaff
      ? padBarsToExactMeter(partitionIntoBars(effectiveLhEvents, beatsPerBar), beatsPerBar)
      : [];
    const bars = padBarsToExactMeter(partitionIntoBars(effectiveEvents, beatsPerBar), beatsPerBar);
    const totalBarCount = useSplitGrandStaff ? Math.max(rhBars.length, lhBars.length) : bars.length;
    const numSystems = Math.max(1, Math.ceil(totalBarCount / Math.max(1, barsPerSystem)));

    const isGrandStaff = scoreConfig.mode === "grand_staff";
    const isGuitar = scoreConfig.mode === "guitar_tab";
    const isBass = scoreConfig.mode === "bass_tab";
    const isPercussion = scoreConfig.mode === "percussion";

    const rowHeight = isGrandStaff
      ? 294
      : isGuitar
      ? guitarStrings === 7
        ? 308
        : 292
      : isBass
      ? bassStrings === 5
        ? 294
        : 278
      : 192;

    const svgWidth = Math.max(660, Math.min(980, measuredWidth - 8));
    const svgHeight = numSystems * rowHeight + 40;
    const marginX = 20;
    const usableW = svgWidth - marginX * 2;

    const derivedKeyInfo =
      typeof concertRootPc === "number" ? getWrittenKeyInfo(concertRootPc, transposeSemitones) : null;
    const effectiveKeySignature = keySignature ?? derivedKeyInfo?.keySignature;
    const { keyAccByLetter, useFlats } = resolveKeySignatureAccidentals(
      effectiveKeySignature,
      derivedKeyInfo ? derivedKeyInfo.preferFlats : preferFlats
    );

    try {
      const renderer = new Renderer(el, Renderer.Backends.SVG);
      renderer.resize(svgWidth, svgHeight);
      const context = renderer.getContext();
      context.setFillStyle("#1F2421");
      context.setStrokeStyle("#1F2421");

      const drawOctaveBracketIfNeeded = (
        notes: StaveNote[],
        midisPerNote: number[][],
        targetClef: "treble" | "bass" | "alto" | "tenor" | "percussion"
      ) => {
        if (targetClef === "percussion" || notes.length === 0) return;
        const flatMidis = midisPerNote.flat();
        const octBracket = detectOctaveBracket(flatMidis, targetClef);
        if (!octBracket) return;
        try {
          const bracket = new TextBracket({
            start: notes[0],
            stop: notes[notes.length - 1],
            text: octBracket,
            superscript: "",
            position: octBracket === "8va" ? TextBracket.Position.TOP : TextBracket.Position.BOTTOM,
          });
          bracket.setFont({ family: "Inter, sans-serif", size: 10, weight: "700" });
          bracket.setContext(context).draw();
        } catch {
          // ignore layout errors on edge brackets
        }
      };

      const makeNoteFromMidis = (
        noteMidis: number[],
        targetClef: "treble" | "bass" | "alto" | "tenor",
        dur: "w" | "h" | "q" | "8" | "16",
        isActive: boolean,
        fallbackRestKey?: string,
        forceRest = false
      ): StaveNote => {
        if (forceRest || (noteMidis.length === 0 && fallbackRestKey)) {
          const restKey =
            fallbackRestKey ??
            (targetClef === "bass"
              ? "d/3"
              : targetClef === "tenor"
              ? "a/3"
              : targetClef === "alto"
              ? "c/4"
              : "b/4");
          const rest = new StaveNote({ clef: targetClef, keys: [restKey], duration: `${dur}r` });
          if (dur === "w") rest.setCenterAlignment(true);
          if (isActive) rest.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          return rest;
        }
        const safeMidis = noteMidis.length > 0 ? noteMidis : [targetClef === "bass" ? 48 : 60];
        const converted = safeMidis.map((m) => midiToVexKeyWithKeySig(m, useFlats, keyAccByLetter));
        const avgMidi = safeMidis.reduce((s, m) => s + m, 0) / safeMidis.length;
        const defaultStemDir = avgMidi >= middleLineMidiForClef(targetClef) ? Stem.DOWN : Stem.UP;
        const sn = new StaveNote({
          clef: targetClef,
          keys: converted.map((c) => c.key),
          duration: dur,
          autoStem: false,
          ...(dur !== "w" ? { stemDirection: defaultStemDir } : {}),
        });
        converted.forEach((c, ki) => {
          if (c.accidental) sn.addModifier(new Accidental(c.accidental), ki);
        });
        if (isActive) {
          sn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          sn.setStemStyle({ strokeStyle: "#1E3A8A" });
        }
        return sn;
      };

      const buildBeamsForBar = (
        notes: StaveNote[],
        barEvents: Array<{ event: AdaptiveScoreEvent; globalIndex: number }>,
        targetClef: "treble" | "bass" | "alto" | "tenor" | "percussion" = "treble",
        explicitMidisByIndex?: number[][]
      ): Beam[] => {
        const beams: Beam[] = [];
        const durations = barEvents.map((be) => be.event.duration ?? "8");
        const isRestFlags = barEvents.map((be, i) => Boolean(be.event.isRest || notes[i]?.isRest()));
        const groups = computeHalfBarBeamGroups(durations, isRestFlags, beatsPerBar, beamSize);

        for (const indices of groups) {
          const chunkNotes = indices.map((idx) => notes[idx]).filter(Boolean);
          if (chunkNotes.length < 2) continue;
          if (targetClef !== "percussion") {
            const groupMidis: number[] = [];
            for (const idx of indices) {
              const ev = barEvents[idx]?.event;
              const pitches =
                explicitMidisByIndex?.[idx] && explicitMidisByIndex[idx].length > 0
                  ? explicitMidisByIndex[idx]
                  : targetClef === "treble" && ev?.rhMidis && ev.rhMidis.length > 0
                  ? ev.rhMidis
                  : targetClef === "bass" && ev?.lhMidis && ev.lhMidis.length > 0
                  ? ev.lhMidis
                  : ev?.midis ?? [];
              for (const m of pitches) {
                if (Number.isFinite(m)) groupMidis.push(m);
              }
            }
            const stemDir = getUniformStemDirection(groupMidis, targetClef) === -1 ? Stem.DOWN : Stem.UP;
            for (const n of chunkNotes) {
              n.setStemDirection(stemDir);
            }
          }
          beams.push(new Beam(chunkNotes, false));
        }
        return beams;
      };

      const noteMetaByGlobalIndex: Map<
        number,
        { note: StaveNote; labelY: number; sysTop: number; sysHeight: number }
      > = new Map();
      const rhMetaByIndex: Map<
        number,
        { note: StaveNote; labelY: number; sysTop: number; sysHeight: number }
      > = new Map();
      const lhMetaByIndex: Map<
        number,
        { note: StaveNote; labelY: number; sysTop: number; sysHeight: number }
      > = new Map();

      let fretCenter = isGuitar ? 5 : 4;

      for (let sysIdx = 0; sysIdx < numSystems; sysIdx++) {
        const startBarIdx = sysIdx * barsPerSystem;
        const sysBarCount = Math.min(barsPerSystem, totalBarCount - startBarIdx);
        const sysTop = sysIdx * rowHeight + 12;
        // Allocate slightly extra width to bar 0 of each system for clef/key/time sig
        const firstExtra = sysBarCount > 1 ? 66 : 0;
        const barBaseW = (usableW - firstExtra) / Math.max(1, sysBarCount);

        let cursorX = marginX;

        for (let colIdx = 0; colIdx < sysBarCount; colIdx++) {
          const barIdx = startBarIdx + colIdx;
          const bar = bars[barIdx];
          const isSystemStart = colIdx === 0;
          const isVeryFirst = sysIdx === 0 && colIdx === 0;
          const barW = barBaseW + (isSystemStart ? firstExtra : 0);

          const applyHeader = (stave: Stave, addTabGlyph = false) => {
            if (isSystemStart) {
              if (addTabGlyph) {
                (stave as TabStave).addTabGlyph();
              } else {
                stave.addClef(scoreConfig.clef === "percussion" ? "percussion" : scoreConfig.clef);
                if (scoreConfig.clef !== "percussion" && effectiveKeySignature && effectiveKeySignature !== "C") {
                  try { stave.addKeySignature(effectiveKeySignature); } catch { /* noop */ }
                }
              }
            }
            if (isVeryFirst && timeSignature && !addTabGlyph) {
              try { stave.addTimeSignature(timeSignature); } catch { /* noop */ }
            }
          };

          const barVoiceBeats = useSplitGrandStaff
            ? Math.max(
                beatsPerBar,
                Math.ceil(rhBars[barIdx]?.totalBeats ?? 0),
                Math.ceil(lhBars[barIdx]?.totalBeats ?? 0)
              )
            : Math.max(beatsPerBar, Math.ceil(bar?.totalBeats ?? beatsPerBar));

          if (isGrandStaff) {
            const trebleStave = new Stave(cursorX, sysTop + 8, barW);
            const bassStave = new Stave(cursorX, sysTop + 108, barW);
            if (isSystemStart) {
              trebleStave.addClef("treble");
              bassStave.addClef("bass");
              if (effectiveKeySignature && effectiveKeySignature !== "C") {
                try { trebleStave.addKeySignature(effectiveKeySignature); } catch { /* noop */ }
                try { bassStave.addKeySignature(effectiveKeySignature); } catch { /* noop */ }
              }
            }
            if (isVeryFirst && timeSignature) {
              try { trebleStave.addTimeSignature(timeSignature); } catch { /* noop */ }
              try { bassStave.addTimeSignature(timeSignature); } catch { /* noop */ }
            }
            const maxStart = Math.max(trebleStave.getNoteStartX(), bassStave.getNoteStartX());
            trebleStave.setNoteStartX(maxStart);
            bassStave.setNoteStartX(maxStart);
            trebleStave.setContext(context).draw();
            bassStave.setContext(context).draw();

            if (isSystemStart) {
              new StaveConnector(trebleStave, bassStave).setType(StaveConnector.type.BRACE).setContext(context).draw();
              new StaveConnector(trebleStave, bassStave).setType(StaveConnector.type.SINGLE_LEFT).setContext(context).draw();
            }
            new StaveConnector(trebleStave, bassStave).setType(StaveConnector.type.SINGLE_RIGHT).setContext(context).draw();

            const tNotes: StaveNote[] = [];
            const bNotes: StaveNote[] = [];

            if (useSplitGrandStaff) {
              const rhBarEvents = rhBars[barIdx]?.events ?? [
                { event: { midis: [], duration: "w" as const, isRest: true }, globalIndex: -1 },
              ];
              const lhBarEvents = lhBars[barIdx]?.events ?? [
                { event: { midis: [], duration: "w" as const, isRest: true }, globalIndex: -1 },
              ];

              const tMidisForBeam: number[][] = [];
              const bMidisForBeam: number[][] = [];

              rhBarEvents.forEach(({ event: ev, globalIndex }) => {
                const dur = ev.duration ?? "8";
                const isAct = globalIndex >= 0 && globalIndex === resolvedActiveRhIndex;
                const tn = ev.isRest
                  ? makeNoteFromMidis([], "treble", dur, false, "b/4", true)
                  : makeNoteFromMidis(ev.midis, "treble", dur, isAct, "b/4");
                tNotes.push(tn);
                tMidisForBeam.push(ev.isRest ? [] : ev.midis);
                if (globalIndex >= 0) {
                  rhMetaByIndex.set(globalIndex, {
                    note: tn,
                    labelY: sysTop + rowHeight - 18,
                    sysTop,
                    sysHeight: rowHeight - 32,
                  });
                }
              });

              lhBarEvents.forEach(({ event: ev, globalIndex }) => {
                const dur = ev.duration ?? "8";
                const isAct = globalIndex >= 0 && globalIndex === resolvedActiveLhIndex;
                const bn = ev.isRest
                  ? makeNoteFromMidis([], "bass", dur, false, "d/3", true)
                  : makeNoteFromMidis(ev.midis, "bass", dur, isAct, "d/3");
                bNotes.push(bn);
                bMidisForBeam.push(ev.isRest ? [] : ev.midis);
                if (globalIndex >= 0) {
                  lhMetaByIndex.set(globalIndex, {
                    note: bn,
                    labelY: sysTop + rowHeight - 6,
                    sysTop,
                    sysHeight: rowHeight - 32,
                  });
                }
              });

              const tBeams = buildBeamsForBar(tNotes, rhBarEvents, "treble", tMidisForBeam);
              const bBeams = buildBeamsForBar(bNotes, lhBarEvents, "bass", bMidisForBeam);

              const vt = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(tNotes);
              const vb = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(bNotes);
              const formatW = Math.max(80, barW - (maxStart - cursorX) - 18);
              new Formatter().joinVoices([vt]).joinVoices([vb]).format([vt, vb], formatW);
              vt.draw(context, trebleStave);
              vb.draw(context, bassStave);
              tBeams.forEach((b) => b.setContext(context).draw());
              bBeams.forEach((b) => b.setContext(context).draw());
              drawOctaveBracketIfNeeded(tNotes, tMidisForBeam, "treble");
              drawOctaveBracketIfNeeded(bNotes, bMidisForBeam, "bass");
            } else if (bar) {
              const allBassEmpty = bar.events.every(({ event: ev }) => {
                if (ev.isRest) return true;
                const hasExplicitSplit = ev.rhMidis !== undefined || ev.lhMidis !== undefined;
                const lh = hasExplicitSplit ? (ev.lhMidis ?? []) : ev.midis.filter((m) => m < 60);
                return lh.length === 0;
              });
              const allTrebleEmpty = bar.events.every(({ event: ev }) => {
                if (ev.isRest) return true;
                const hasExplicitSplit = ev.rhMidis !== undefined || ev.lhMidis !== undefined;
                const rh = hasExplicitSplit ? (ev.rhMidis ?? []) : ev.midis.filter((m) => m >= 60);
                return rh.length === 0;
              });

              const tMidisForBeam: number[][] = [];
              const bMidisForBeam: number[][] = [];
              bar.events.forEach(({ event: ev, globalIndex }) => {
                const dur = ev.duration ?? "8";
                const isAct = globalIndex >= 0 && globalIndex === resolvedActiveIndex;
                if (ev.isRest) {
                  if (!allTrebleEmpty) {
                    const tn = makeNoteFromMidis([], "treble", dur, false, "b/4", true);
                    tNotes.push(tn);
                    tMidisForBeam.push([]);
                    if (globalIndex >= 0) {
                      noteMetaByGlobalIndex.set(globalIndex, {
                        note: tn,
                        labelY: sysTop + rowHeight - 16,
                        sysTop,
                        sysHeight: rowHeight - 30,
                      });
                    }
                  }
                  if (!allBassEmpty) {
                    const bn = makeNoteFromMidis([], "bass", dur, false, "d/3", true);
                    bNotes.push(bn);
                    bMidisForBeam.push([]);
                    if (allTrebleEmpty && globalIndex >= 0) {
                      noteMetaByGlobalIndex.set(globalIndex, {
                        note: bn,
                        labelY: sysTop + rowHeight - 16,
                        sysTop,
                        sysHeight: rowHeight - 30,
                      });
                    }
                  }
                  return;
                }
                const midis = ev.midis.length > 0 ? ev.midis : [60];
                const hasExplicitSplit = ev.rhMidis !== undefined || ev.lhMidis !== undefined;
                const rh = hasExplicitSplit ? (ev.rhMidis ?? []) : midis.filter((m) => m >= 60);
                const lh = hasExplicitSplit ? (ev.lhMidis ?? []) : midis.filter((m) => m < 60);
                let primaryNote: StaveNote | null = null;
                if (!allTrebleEmpty) {
                  const tn = makeNoteFromMidis(rh, "treble", dur, isAct, "b/4");
                  tNotes.push(tn);
                  tMidisForBeam.push(rh);
                  if (rh.length > 0) primaryNote = tn;
                }
                if (!allBassEmpty) {
                  const bn = makeNoteFromMidis(lh, "bass", dur, isAct, "d/3");
                  bNotes.push(bn);
                  bMidisForBeam.push(lh);
                  if (!primaryNote) primaryNote = bn;
                }
                if (primaryNote && globalIndex >= 0) {
                  noteMetaByGlobalIndex.set(globalIndex, {
                    note: primaryNote,
                    labelY: sysTop + rowHeight - 16,
                    sysTop,
                    sysHeight: rowHeight - 30,
                  });
                }
              });

              const formatW = Math.max(80, barW - (maxStart - cursorX) - 18);

              if (allTrebleEmpty) {
                const wr = new StaveNote({ clef: "treble", keys: ["b/4"], duration: "wr" });
                wr.setCenterAlignment(true);
                tNotes.push(wr);
              }
              if (allBassEmpty) {
                const wr = new StaveNote({ clef: "bass", keys: ["d/3"], duration: "wr" });
                wr.setCenterAlignment(true);
                bNotes.push(wr);
              }

              const tBeams = allTrebleEmpty ? [] : buildBeamsForBar(tNotes, bar.events, "treble", tMidisForBeam);
              const bBeams = allBassEmpty ? [] : buildBeamsForBar(bNotes, bar.events, "bass", bMidisForBeam);

              const vt = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(tNotes);
              const vb = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(bNotes);

              if (allBassEmpty || allTrebleEmpty) {
                new Formatter().joinVoices([vt]).format([vt], formatW);
                new Formatter().joinVoices([vb]).format([vb], formatW);
              } else {
                new Formatter().joinVoices([vt]).joinVoices([vb]).format([vt, vb], formatW);
              }

              vt.draw(context, trebleStave);
              vb.draw(context, bassStave);
              tBeams.forEach((b) => b.setContext(context).draw());
              bBeams.forEach((b) => b.setContext(context).draw());
              if (!allTrebleEmpty) drawOctaveBracketIfNeeded(tNotes, tMidisForBeam, "treble");
              if (!allBassEmpty) drawOctaveBracketIfNeeded(bNotes, bMidisForBeam, "bass");
            }
          } else if (bar && (isGuitar || isBass)) {
            const presetDef = TUNINGS[activeFretPreset];
            const openMidis = presetDef.openMidis;
            const numStrings = openMidis.length;
            const staffClef: "treble" | "bass" = isGuitar ? "treble" : "bass";

            const notationStave = new Stave(cursorX, sysTop + 6, barW);
            applyHeader(notationStave, false);
            const tabStave = new TabStave(cursorX, sysTop + 106, barW, {
              numLines: numStrings,
            });
            tabStave.setNumLines(numStrings);
            applyHeader(tabStave, true);

            const maxStart = Math.max(notationStave.getNoteStartX(), tabStave.getNoteStartX());
            notationStave.setNoteStartX(maxStart);
            tabStave.setNoteStartX(maxStart);
            notationStave.setContext(context).draw();
            tabStave.setContext(context).draw();

            if (isSystemStart) {
              new StaveConnector(notationStave, tabStave).setType(StaveConnector.type.BRACKET).setContext(context).draw();
              new StaveConnector(notationStave, tabStave).setType(StaveConnector.type.SINGLE_LEFT).setContext(context).draw();
            }
            new StaveConnector(notationStave, tabStave).setType(StaveConnector.type.SINGLE_RIGHT).setContext(context).draw();

            // Compute ONE uniform whole-phrase octave shift for sounding pitches when caller didn't supply explicit TAB coordinates
            const hasExplicitTabCoords = effectiveEvents.some(
              (ev) => !ev.isRest && Array.isArray(ev.tabPositions) && ev.tabPositions.length > 0
            );
            const allPhraseMidis = effectiveEvents
              .filter((ev) => !ev.isRest)
              .flatMap((ev) => ev.midis)
              .filter((m) => Number.isFinite(m));
            const phraseShift =
              hasExplicitTabCoords || (canUseRegisterSelector && registerMode === "bridge")
                ? 0
                : getWholePhraseShiftForInstrument(allPhraseMidis, activeFretPreset);

            const staffNotes: StaveNote[] = [];
            const tabNotes: Array<TabNote | GhostNote> = [];
            const writtenMidisForBeam: number[][] = [];

            bar.events.forEach(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              const isAct = globalIndex >= 0 && globalIndex === resolvedActiveIndex;
              if (ev.isRest) {
                const restSn = makeNoteFromMidis([], staffClef, dur, false, undefined, true);
                staffNotes.push(restSn);
                tabNotes.push(new GhostNote(dur));
                writtenMidisForBeam.push([]);
                return;
              }

              // Validate explicit tabPositions from fretboardEngine against exact tuning invariant
              const validExplicitPositions =
                Array.isArray(ev.tabPositions) && ev.tabPositions.length > 0
                  ? ev.tabPositions.filter((p) => {
                      const sIdx = numStrings - p.str;
                      return (
                        sIdx >= 0 &&
                        sIdx < numStrings &&
                        Number.isInteger(p.fret) &&
                        p.fret >= 0 &&
                        p.fret <= 22
                      );
                    })
                  : [];

              let tabPositionsToDraw: Array<{ str: number; fret: string }>;
              let soundingMidis: number[];

              if (validExplicitPositions.length > 0) {
                tabPositionsToDraw = validExplicitPositions.map((p) => ({
                  str: p.str,
                  fret: String(p.fret),
                }));
                soundingMidis = validExplicitPositions
                  .map((p) => openMidis[numStrings - p.str] + p.fret)
                  .sort((a, b) => a - b);
              } else {
                const rawMidis = ev.midis.length > 0 ? ev.midis : [isBass ? 36 : 48];
                const shiftedConcert = rawMidis.map((m) => m + phraseShift);
                const mapped = mapMidisToRealTabPositions(shiftedConcert, activeFretPreset, fretCenter, 22);
                fretCenter = mapped.nextCenter;
                tabPositionsToDraw = mapped.positions.map((p) => ({
                  str: p.str,
                  fret: String(p.fret),
                }));
                soundingMidis = mapped.soundingMidis;
              }

              // Both Guitar (Treble) and Bass (Bass clef) are written exactly 1 octave above sounding pitch
              const writtenMidis = soundingMidis.map((m) => m + 12);
              writtenMidisForBeam.push(writtenMidis);

              const sn = makeNoteFromMidis(writtenMidis, staffClef, dur, isAct);
              staffNotes.push(sn);

              const tn = new TabNote({ positions: tabPositionsToDraw, duration: dur });
              if (isAct) tn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
              tabNotes.push(tn);

              if (globalIndex >= 0) {
                noteMetaByGlobalIndex.set(globalIndex, {
                  note: sn,
                  // Generous clearance BELOW lowest TAB line so fret numbers never overlap!
                  labelY: sysTop + rowHeight - 16,
                  sysTop,
                  sysHeight: rowHeight - 28,
                });
              }
            });

            const vStaff = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(staffNotes);
            const vTab = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(tabNotes);
            const formatW = Math.max(80, barW - (maxStart - cursorX) - 18);
            new Formatter().joinVoices([vStaff]).joinVoices([vTab]).format([vStaff, vTab], formatW);
            vStaff.draw(context, notationStave);
            vTab.draw(context, tabStave);
            buildBeamsForBar(staffNotes, bar.events, staffClef, writtenMidisForBeam).forEach((b) =>
              b.setContext(context).draw()
            );
          } else if (bar && isPercussion) {
            const stave = new Stave(cursorX, sysTop + 14, barW);
            applyHeader(stave, false);
            stave.setContext(context).draw();

            const percNotes = bar.events.map(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              if (ev.isRest) {
                return new StaveNote({ clef: "percussion", keys: ["b/4"], duration: `${dur}r` });
              }
              const sn = new StaveNote({ clef: "percussion", keys: buildPercussionKeys(ev, Math.max(0, globalIndex)), duration: dur });
              if (globalIndex >= 0 && globalIndex === resolvedActiveIndex) {
                sn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
                sn.setStemStyle({ strokeStyle: "#1E3A8A" });
              }
              if (globalIndex >= 0) {
                noteMetaByGlobalIndex.set(globalIndex, {
                  note: sn,
                  labelY: sysTop + rowHeight - 12,
                  sysTop,
                  sysHeight: rowHeight - 24,
                });
              }
              return sn;
            });

            const v = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(percNotes);
            new Formatter().joinVoices([v]).format([v], Math.max(80, barW - (stave.getNoteStartX() - cursorX) - 18));
            v.draw(context, stave);
            buildBeamsForBar(percNotes, bar.events, "percussion").forEach((b) => b.setContext(context).draw());
          } else if (bar) {
            // Single clean staff: Sol, Fa, Do en 3ª (Alto), Do en 4ª (Tenor), 1-hand piano, or winds
            const singleClef: "treble" | "bass" | "alto" | "tenor" =
              scoreConfig.clef === "bass" ||
              scoreConfig.clef === "alto" ||
              scoreConfig.clef === "tenor"
                ? scoreConfig.clef
                : "treble";
            const stave = new Stave(cursorX, sysTop + 14, barW);
            applyHeader(stave, false);
            stave.setContext(context).draw();

            // Compute ONE uniform whole-phrase octave shift when centered in Medio/Todo so contour stays exact.
            // Preserve explicit Grave/Agudo shifts when the user picks them in the 5-register selector.
            const phraseMidis = effectiveEvents
              .filter((ev) => !ev.isRest)
              .flatMap((ev) => ev.midis)
              .map((m) => m + transposeSemitones);
            const preserveExplicitRegister =
              canUseRegisterSelector && (registerMode === "low" || registerMode === "high" || registerMode === "bridge");
            const clefOctaveShift = preserveExplicitRegister ? 0 : getOctaveShiftForClef(phraseMidis, singleClef);

            const shiftedMidisForBeam: number[][] = [];
            const staveNotes = bar.events.map(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              if (ev.isRest) {
                shiftedMidisForBeam.push([]);
                const sn = makeNoteFromMidis([], singleClef, dur, globalIndex >= 0 && globalIndex === resolvedActiveIndex, undefined, true);
                if (globalIndex >= 0) {
                  noteMetaByGlobalIndex.set(globalIndex, {
                    note: sn,
                    labelY: sysTop + rowHeight - 12,
                    sysTop,
                    sysHeight: rowHeight - 24,
                  });
                }
                return sn;
              }
              const baseMidis = ev.midis.length > 0 ? ev.midis : [60];
              const displayMidis = baseMidis.map((m) => m + transposeSemitones + clefOctaveShift);
              shiftedMidisForBeam.push(displayMidis);
              const sn = makeNoteFromMidis(displayMidis, singleClef, dur, globalIndex >= 0 && globalIndex === resolvedActiveIndex);
              if (globalIndex >= 0) {
                noteMetaByGlobalIndex.set(globalIndex, {
                  note: sn,
                  labelY: sysTop + rowHeight - 16,
                  sysTop,
                  sysHeight: rowHeight - 28,
                });
              }
              return sn;
            });

            const singleBeams = buildBeamsForBar(staveNotes, bar.events, singleClef, shiftedMidisForBeam);
            const v = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(staveNotes);
            new Formatter().joinVoices([v]).format([v], Math.max(80, barW - (stave.getNoteStartX() - cursorX) - 18));
            v.draw(context, stave);
            singleBeams.forEach((b) => b.setContext(context).draw());
            drawOctaveBracketIfNeeded(staveNotes, shiftedMidisForBeam, singleClef);
          }

          cursorX += barW;
        }
      }

      // Live synchronized highlight cursor behind active note on its exact row
      const svg = el.querySelector("svg");
      const drawHighlightRect = (
        meta: { note: StaveNote; sysTop: number; sysHeight: number },
        fill: string,
        stroke: string,
        customY?: number,
        customH?: number
      ) => {
        if (!svg) return;
        const centerX = meta.note.getAbsoluteX() + 5;
        const rectW = 24;
        const svgNS = "http://www.w3.org/2000/svg";
        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", String(centerX - rectW / 2));
        rect.setAttribute("y", String(customY ?? meta.sysTop));
        rect.setAttribute("width", String(rectW));
        rect.setAttribute("height", String(Math.max(58, customH ?? meta.sysHeight)));
        rect.setAttribute("rx", "6");
        rect.setAttribute("fill", fill);
        rect.setAttribute("stroke", stroke);
        rect.setAttribute("stroke-width", "1");
        svg.insertBefore(rect, svg.firstChild);
      };

      if (useSplitGrandStaff) {
        if (resolvedActiveRhIndex >= 0) {
          const rhMeta = rhMetaByIndex.get(resolvedActiveRhIndex);
          if (rhMeta) {
            drawHighlightRect(rhMeta, "rgba(37, 99, 235, 0.13)", "rgba(37, 99, 235, 0.4)", rhMeta.sysTop + 2, 102);
          }
        }
        if (resolvedActiveLhIndex >= 0) {
          const lhMeta = lhMetaByIndex.get(resolvedActiveLhIndex);
          if (lhMeta) {
            drawHighlightRect(lhMeta, "rgba(124, 58, 237, 0.13)", "rgba(124, 58, 237, 0.4)", lhMeta.sysTop + 104, 106);
          }
        }
      } else if (resolvedActiveIndex >= 0) {
        const meta = noteMetaByGlobalIndex.get(resolvedActiveIndex);
        if (meta) {
          drawHighlightRect(meta, "rgba(30, 58, 138, 0.11)", "rgba(30, 58, 138, 0.36)");
        }
      }

      // Labels / articulation marks neatly placed below each bar row (zero TAB / low-note / horizontal overlap!)
      context.save();
      context.setFont("Inter, sans-serif", 10, "600");
      const lastLabelRightByRow = new Map<number, number>();
      const lastStaggeredByRow = new Map<number, boolean>();
      const drawLabelEntry = (
        meta: { note: StaveNote; labelY: number; sysTop: number },
        ev: AdaptiveScoreEvent | undefined,
        isAct: boolean
      ) => {
        if (!ev || ev.isRest) return;
        const rawLabel = (ev?.label ?? ev?.articulation ?? "").trim();
        if (!rawLabel) return;
        const label = rawLabel.length > 14 ? `${rawLabel.slice(0, 13)}…` : rawLabel;
        const centerX = meta.note.getAbsoluteX() + 4;
        const estW = Math.max(14, label.length * 6.0);
        const startX = Math.max(marginX, centerX - estW / 2);
        const rowKey = Math.round(meta.sysTop);
        const prevRight = lastLabelRightByRow.get(rowKey) ?? -Infinity;
        const prevStaggered = lastStaggeredByRow.get(rowKey) ?? false;
        const collides = startX < prevRight + 4;
        const useStagger = collides && !prevStaggered;
        const drawY = useStagger ? meta.labelY + 12 : meta.labelY;
        context.setFillStyle(isAct ? "#1E3A8A" : "#475569");
        context.fillText(label, startX, drawY);
        lastLabelRightByRow.set(rowKey, startX + estW);
        lastStaggeredByRow.set(rowKey, useStagger);
      };

      if (useSplitGrandStaff && effectiveRhEvents) {
        rhMetaByIndex.forEach((meta, idx) => {
          drawLabelEntry(meta, effectiveRhEvents[idx], idx === resolvedActiveRhIndex);
        });
        if (effectiveLhEvents) {
          lhMetaByIndex.forEach((meta, idx) => {
            const rhEv = effectiveRhEvents[idx];
            const rhHasLabel = Boolean(rhEv && !rhEv.isRest && (rhEv.label ?? rhEv.articulation ?? "").trim());
            if (!rhHasLabel) {
              drawLabelEntry(meta, effectiveLhEvents[idx], idx === resolvedActiveLhIndex);
            }
          });
        }
      } else {
        noteMetaByGlobalIndex.forEach((meta, idx) => {
          drawLabelEntry(meta, effectiveEvents[idx], idx === resolvedActiveIndex);
        });
      }
      context.restore();

      // Click handlers on SVG note groups using differentiated family timbres
      if (svg) {
        const bindNoteClick = (g: Element | null | undefined, evIdx: number, ev: AdaptiveScoreEvent | undefined) => {
          if (!g || !ev || ev.isRest) return;
          const elG = g as SVGGElement;
          elG.style.cursor = "pointer";
          const fn = () => {
            if (onNoteClick) {
              onNoteClick(evIdx, ev.midis);
            } else if (ev.midis.length > 1) {
              if (activeInstrument === "guitar") {
                ev.midis.forEach((m, mi) => playGuitarNote(m, 0.9, mi * 0.03, 0.16));
              } else {
                playChord(ev.midis, 0.85, 0.04);
              }
            } else if (ev.midis.length === 1) {
              const m = ev.midis[0];
              if (activeInstrument === "bass") playBassNote(m, 0.65);
              else if (activeInstrument === "guitar") playGuitarNote(m, 0.72);
              else if (activeInstrument === "melodic") playWindNote(m, 0.7);
              else if (activeInstrument === "percussion") playVibraphoneNote(m, 0.85);
              else playPianoNote(m, 0.65);
            }
          };
          elG.addEventListener("click", fn);
          cleanupHandlers.push({ el: elG, fn });
        };

        if (useSplitGrandStaff && effectiveRhEvents && effectiveLhEvents) {
          rhMetaByIndex.forEach((meta, idx) => bindNoteClick(meta.note.getSVGElement(), idx, effectiveRhEvents[idx]));
          lhMetaByIndex.forEach((meta, idx) => bindNoteClick(meta.note.getSVGElement(), idx, effectiveLhEvents[idx]));
        } else {
          noteMetaByGlobalIndex.forEach((meta, idx) => bindNoteClick(meta.note.getSVGElement(), idx, effectiveEvents[idx]));
        }
      }
    } catch {
      // Fail gracefully without breaking surrounding layout
    }

    return () => {
      for (const h of cleanupHandlers) h.el.removeEventListener("click", h.fn);
      el.innerHTML = "";
    };
  }, [
    effectiveEvents,
    effectiveRhEvents,
    effectiveLhEvents,
    activeInstrument,
    scoreConfig,
    bassStrings,
    guitarStrings,
    activeFretPreset,
    transposeSemitones,
    concertRootPc,
    timeSignature,
    keySignature,
    resolvedActiveIndex,
    resolvedActiveRhIndex,
    resolvedActiveLhIndex,
    preferFlats,
    beamSize,
    barsPerSystem,
    onNoteClick,
    containerWidth,
    canUseRegisterSelector,
    registerMode,
  ]);

  const visualSelectedMidis = useMemo(() => {
    if (isSplitGrandStaffMode && effectiveRhEvents && effectiveLhEvents) {
      const rhMidis =
        resolvedActiveRhIndex >= 0 && resolvedActiveRhIndex < effectiveRhEvents.length
          ? effectiveRhEvents[resolvedActiveRhIndex]?.midis ?? []
          : effectiveRhEvents[0]?.midis ?? [];
      const lhMidis =
        resolvedActiveLhIndex >= 0 && resolvedActiveLhIndex < effectiveLhEvents.length
          ? effectiveLhEvents[resolvedActiveLhIndex]?.midis ?? []
          : effectiveLhEvents[0]?.midis ?? [];
      return Array.from(new Set([...lhMidis, ...rhMidis])).sort((a, b) => a - b);
    }
    const idx =
      resolvedActiveIndex >= 0 && resolvedActiveIndex < effectiveEvents.length
        ? resolvedActiveIndex
        : 0;
    const ev = effectiveEvents[idx];
    if (!ev) return [];
    if (ev.rhMidis !== undefined || ev.lhMidis !== undefined) {
      return Array.from(new Set([...(ev.lhMidis ?? []), ...(ev.rhMidis ?? [])])).sort(
        (a, b) => a - b
      );
    }
    return ev.midis ?? [];
  }, [
    effectiveEvents,
    effectiveRhEvents,
    effectiveLhEvents,
    isSplitGrandStaffMode,
    resolvedActiveIndex,
    resolvedActiveRhIndex,
    resolvedActiveLhIndex,
  ]);

  const hasLiveActiveCursor =
    scorePlayback.isPlaying ||
    resolvedActiveIndex >= 0 ||
    resolvedActiveRhIndex >= 0 ||
    resolvedActiveLhIndex >= 0;

  const visualRootPc = useMemo(() => {
    if (typeof concertRootPc === "number") return concertRootPc;
    const first = visualSelectedMidis[0];
    return typeof first === "number" ? ((first % 12) + 12) % 12 : 0;
  }, [concertRootPc, visualSelectedMidis]);

  return (
    <div
      className={`bg-surface border border-line rounded-xl p-3 space-y-2.5 w-full max-w-full overflow-x-hidden ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {title && <p className="text-xs font-semibold text-ink">{title}</p>}
            <span className="text-[11px] font-medium text-accent">
              {bridgeResult
                ? bridgeResult.title
                : scoreConfig.mode === "guitar_tab"
                ? `Guitarra · Pentagrama + TAB ${guitarStrings} cdas (${TUNINGS[guitarPreset].shortLabel})`
                : scoreConfig.mode === "bass_tab"
                ? `Bajo · Clave de Fa + TAB ${bassStrings} cdas (${TUNINGS[activeFretPreset].shortLabel})`
                : scoreConfig.badgeLabel}
            </span>
          </div>
          {subtitle && !bridgeResult && <p className="text-[11px] text-muted">{subtitle}</p>}
          {bridgeResult && (
            <p className="text-[11px] text-muted">
              Enlace de Octavas (Grave ↔ Agudo) en 2 compases de 4/4 exactos para {activeInstrument === "melodic" ? "vientos / voz" : activeInstrument === "guitar" ? `guitarra (${TUNINGS[guitarPreset].shortLabel})` : activeInstrument === "bass" ? `bajo (${TUNINGS[activeFretPreset].shortLabel})` : "piano / teoría"}.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeInstrument === "guitar" && (
            <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md" role="group" aria-label="Afinación y cuerdas de guitarra">
              {(
                [
                  { id: "guitar_6", label: "6 cdas" },
                  { id: "drop_d", label: "Drop D" },
                  { id: "guitar_7", label: "7 cdas" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGuitarPreset(opt.id)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors whitespace-nowrap ${
                    guitarPreset === opt.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {activeInstrument === "bass" && (
            <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md" role="group" aria-label="Cuerdas de bajo">
              {([4, 5] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setBassStrings(n)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                    bassStrings === n ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {n} cdas
                </button>
              ))}
            </div>
          )}

          {activeInstrument === "melodic" && (
            <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md" role="group" aria-label="Transposición rápida">
              {(
                [
                  { key: "C" as TranspositionKey, label: "Do" },
                  { key: "Bb" as TranspositionKey, label: "Si♭" },
                  { key: "Eb" as TranspositionKey, label: "Mi♭" },
                  { key: "F" as TranspositionKey, label: "Fa" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTranspositionKey(t.key)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                    transpositionKey === t.key ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {canUseReadingClefSelector && (
            <div
              className="flex flex-wrap items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-line/60"
              role="group"
              aria-label="Clave de lectura"
            >
              {READING_CLEF_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  onClick={() => handleSelectReadingClef(opt.id)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors whitespace-nowrap ${
                    (activeReadingClefOverride ?? (scoreConfig.mode === "grand_staff" ? "grand_staff" : scoreConfig.clef)) === opt.id
                      ? "bg-surface text-accent shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {canUseRegisterSelector && (
            <div
              className="flex flex-wrap items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-line/60"
              role="group"
              aria-label="Registro de estudio"
            >
              {REGISTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.tip}
                  onClick={() => handleSelectRegisterMode(opt.id)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors whitespace-nowrap ${
                    registerMode === opt.id
                      ? "bg-surface text-accent shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          )}

          {allowVisualToggle &&
            scoreConfig.mode !== "percussion" &&
            activeInstrument !== "percussion" &&
            activeInstrument !== "melodic" && (
              <button
                type="button"
                onClick={() => setShowVisualizer((v) => !v)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                  showVisualizer ? "bg-accent text-white border-accent" : "bg-subtle/70 border-line text-muted hover:text-ink"
                }`}
              >
                {showVisualizer
                  ? "Ocultar visualizador"
                  : activeInstrument === "guitar" || activeInstrument === "bass"
                  ? "Ver Diapasón"
                  : "Ver Teclado 88"}
              </button>
            )}
        </div>
      </div>

      {!hideControls && effectiveEvents.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-canvas border border-line/80"
          role="toolbar"
          aria-label="Controles de reproducción de la partitura"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleNativePlayback}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                scorePlayback.isPlaying
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-accent text-white hover:bg-accent-hover"
              }`}
              aria-pressed={scorePlayback.isPlaying}
            >
              {scorePlayback.isPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Escuchar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPlaybackLoop((v) => !v)}
              aria-pressed={playbackLoop}
              title="Repetir el ejemplo en bucle continuo"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                playbackLoop
                  ? "bg-accent-soft text-accent border-accent/40"
                  : "bg-surface text-muted border-line hover:text-ink"
              }`}
            >
              <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Loop</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md border border-line/60"
              role="group"
              aria-label="Tempo rápido en BPM"
            >
              {([60, 80, 100, 120, 140] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPlaybackBpm(preset)}
                  className={`px-2 py-1 text-[11px] font-mono font-semibold rounded cursor-pointer transition-colors tabular-nums ${
                    playbackBpm === preset
                      ? "bg-surface text-accent shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1 text-[11px] font-mono text-muted">
              <input
                type="number"
                min={40}
                max={220}
                step={2}
                value={playbackBpm}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    setPlaybackBpm(Math.max(40, Math.min(220, Math.round(val))));
                  }
                }}
                aria-label="Tempo en BPM"
                className="w-14 px-2 py-1 rounded-md border border-line bg-surface text-xs font-mono font-semibold text-ink text-center tabular-nums focus:outline-none focus:border-accent"
              />
              <span>BPM</span>
            </label>
          </div>
        </div>
      )}

      <div className="max-w-full overflow-x-auto">
        {effectiveEvents.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted">Sin notas para graficar en este ejercicio.</div>
        ) : (
          <div ref={containerRef} className="w-full min-w-[340px]" />
        )}
      </div>

      {showVisualizer && scoreConfig.mode !== "percussion" && (
        <div className="pt-2 border-t border-line/70 w-full max-w-full overflow-x-auto">
          {activeInstrument === "guitar" ? (
            <FretboardVisualizer
              instrument={guitarPreset}
              rootPitchClass={visualRootPc}
              scaleIntervals={scaleIntervals ?? [0, 2, 4, 5, 7, 9, 11]}
              scaleName={scaleName ?? "Patrón"}
              activeMidis={hasLiveActiveCursor ? visualSelectedMidis : undefined}
              onPlayNote={(m, d) => playGuitarNote(m, d ?? 0.65)}
            />
          ) : activeInstrument === "bass" ? (
            <FretboardVisualizer
              instrument={bassStrings === 5 ? "bass_5" : "bass_4"}
              rootPitchClass={visualRootPc}
              scaleIntervals={scaleIntervals ?? [0, 2, 4, 5, 7, 9, 11]}
              scaleName={scaleName ?? "Patrón"}
              activeMidis={hasLiveActiveCursor ? visualSelectedMidis : undefined}
              onPlayNote={(m, d) => playBassNote(m, d ?? 0.65)}
            />
          ) : activeInstrument === "piano" || activeInstrument === "theory" ? (
            <Piano88
              selectedMidis={visualSelectedMidis}
              lhMidis={visualSelectedMidis.filter((m) => m < 60)}
              rhMidis={visualSelectedMidis.filter((m) => m >= 60)}
              onKeyClick={(m) => playPianoNote(m, 0.5)}
              defaultFocused
              showFocusToggle
              showMinimap={false}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
