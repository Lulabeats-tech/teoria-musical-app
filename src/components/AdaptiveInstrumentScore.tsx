import { useEffect, useMemo, useRef, useState } from "react";
import {
  Accidental,
  Beam,
  Formatter,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  TabNote,
  TabStave,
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
  playPianoNote,
  playVibraphoneNote,
  playWindNote,
} from "../lib/audio";
import { sanitizeMidisForProfile } from "../lib/InstrumentRangeValidator";

export interface AdaptiveScoreEvent extends VexScoreEvent {
  percussionKeys?: string[];
  articulation?: string;
}

export type ResolvedScoreMode =
  | "grand_staff"
  | "guitar_tab"
  | "bass_tab"
  | "single_staff"
  | "percussion";

export interface ResolvedScoreConfig {
  mode: ResolvedScoreMode;
  clef: "treble" | "bass" | "alto" | "percussion";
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
  const bars: Array<ScoreBarChunk<T>> = [];
  let cur: Array<{ event: T; globalIndex: number }> = [];
  let curBeats = 0;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const b = durationToBeats(ev.duration ?? "8");
    if (cur.length > 0 && curBeats + b > safeCap + 1e-6) {
      bars.push({ barIndex: bars.length, events: cur, totalBeats: curBeats });
      cur = [];
      curBeats = 0;
    }
    cur.push({ event: ev, globalIndex: i });
    curBeats += b;
  }

  if (cur.length > 0) {
    bars.push({ barIndex: bars.length, events: cur, totalBeats: curBeats });
  }
  return bars;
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
  preferredClef: "treble" | "bass" | "alto",
  bassStrings: 4 | 5 = 4,
  allowPercussion = false,
  guitarStrings: 6 | 7 = 6,
  singleHandOnly?: "RH" | "LH"
): ResolvedScoreConfig {
  const hasExplicitPercussion = events.some(
    (ev) => Array.isArray(ev.percussionKeys) && ev.percussionKeys.length > 0
  );
  const hasTonalPitches = events.some(
    (ev) =>
      (!ev.percussionKeys || ev.percussionKeys.length === 0) &&
      Array.isArray(ev.midis) &&
      ev.midis.some((m) => Number.isFinite(m))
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

  if (activeInstrument === "melodic") {
    const semi = Number.isFinite(transpositionMeta.semitonesUp)
      ? transpositionMeta.semitonesUp
      : 0;
    const isTransposing = semi !== 0;
    const resolvedClef: "treble" | "bass" | "alto" = isTransposing ? "treble" : preferredClef;
    const clefText =
      resolvedClef === "alto"
        ? "Clave de Do en 3ª (Viola)"
        : resolvedClef === "bass"
        ? "Clave de Fa"
        : "Clave de Sol";
    return {
      mode: "single_staff",
      clef: resolvedClef,
      transposeSemitones: semi,
      badgeLabel: `Melódico / Viento · ${clefText} · ${transpositionMeta.shortLabel}`,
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
  title?: string;
  subtitle?: string;
  concertRootPc?: number;
  timeSignature?: string;
  keySignature?: string;
  activeIndex?: number;
  preferFlats?: boolean;
  beamSize?: number;
  instrumentOverride?: InstrumentProfile;
  guitarStringsOverride?: 6 | 7;
  bassStringsOverride?: 4 | 5;
  singleHandOnly?: "RH" | "LH";
  preferredClefOverride?: "treble" | "bass" | "alto";
  allowPercussion?: boolean;
  showInteractiveInstrument?: boolean;
  allowVisualToggle?: boolean;
  scaleIntervals?: number[];
  scaleName?: string;
  barsPerSystem?: number;
  onNoteClick?: (index: number, midis: number[]) => void;
  className?: string;
}

const GUITAR_6_TUNING = [64, 59, 55, 50, 45, 40];      // String 1 (E4) .. String 6 (E2)
const GUITAR_7_TUNING = [64, 59, 55, 50, 45, 40, 35];  // String 1 (E4) .. String 7 (B1)
const BASS_4_TUNING = [43, 38, 33, 28];                // String 1 (G2) .. String 4 (E1)
const BASS_5_TUNING = [43, 38, 33, 28, 23];            // String 1 (G2) .. String 5 (B0)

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

function fitToRange(midi: number, minMidi: number, maxMidi: number): number {
  let m = Number.isFinite(midi) ? Math.round(midi) : Math.round((minMidi + maxMidi) / 2);
  let guard = 0;
  while (m < minMidi && guard < 12) { m += 12; guard++; }
  guard = 0;
  while (m > maxMidi && guard < 12) { m -= 12; guard++; }
  return Math.max(minMidi, Math.min(maxMidi, m));
}

function mapMidisToTabPositions(
  midis: number[],
  tuning: number[],
  preferredFretCenter: number
): { positions: Array<{ str: number; fret: string }>; nextCenter: number } {
  const minOpen = tuning[tuning.length - 1];
  const maxNote = tuning[0] + 17;
  const sorted = [...midis].map((m) => fitToRange(m, minOpen, maxNote)).sort((a, b) => b - a);
  const usedStrings = new Set<number>();
  const positions: Array<{ str: number; fret: string }> = [];
  let sumFret = 0;
  let countFret = 0;

  for (const m of sorted) {
    let best: { str: number; fret: number; cost: number } | null = null;
    for (let sIdx = 0; sIdx < tuning.length; sIdx++) {
      const strNum = sIdx + 1;
      if (usedStrings.has(strNum)) continue;
      const fret = m - tuning[sIdx];
      if (fret < 0 || fret > 17) continue;
      const dist = Math.abs(fret - preferredFretCenter);
      const lowBias = fret === 0 ? 0.5 : fret > 12 ? 3 : 0;
      const cost = dist + lowBias;
      if (!best || cost < best.cost) best = { str: strNum, fret, cost };
    }
    if (best) {
      usedStrings.add(best.str);
      positions.push({ str: best.str, fret: String(best.fret) });
      sumFret += best.fret;
      countFret += 1;
    }
  }
  if (positions.length === 0) positions.push({ str: Math.min(3, tuning.length), fret: "0" });
  const nextCenter = countFret > 0 ? sumFret / countFret : preferredFretCenter;
  return { positions, nextCenter };
}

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
  title,
  subtitle,
  concertRootPc,
  timeSignature = "4/4",
  keySignature,
  activeIndex = -1,
  preferFlats = true,
  beamSize = 0,
  instrumentOverride,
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
  const [guitarStrings, setGuitarStrings] = useState<6 | 7>(guitarStringsOverride ?? 6);
  const [localAltoClef, setLocalAltoClef] = useState<boolean>(preferredClefOverride === "alto");
  const [showVisualizer, setShowVisualizer] = useState<boolean>(showInteractiveInstrument);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  useEffect(() => { setShowVisualizer(showInteractiveInstrument); }, [showInteractiveInstrument]);
  useEffect(() => { if (bassStringsOverride) setBassStrings(bassStringsOverride); }, [bassStringsOverride]);
  useEffect(() => { if (guitarStringsOverride) setGuitarStrings(guitarStringsOverride); }, [guitarStringsOverride]);
  useEffect(() => { setLocalAltoClef(preferredClefOverride === "alto"); }, [preferredClefOverride]);

  const effectiveClef: "treble" | "bass" | "alto" =
    localAltoClef ? "alto" : preferredClefOverride ?? clef;

  const effectiveEvents = useMemo(() => {
    const fallback = activeInstrument === "bass" ? 36 : activeInstrument === "guitar" ? 52 : 60;
    const raw = events && events.length > 0 ? events : [{ midis: [60, 64, 67, 71], duration: "h" as const }];
    return raw.map((ev) => ({
      ...ev,
      midis: sanitizeMidisForProfile(ev.midis, activeInstrument, fallback),
    }));
  }, [events, activeInstrument]);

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
        singleHandOnly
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
    ]
  );

  const transposeSemitones = scoreConfig.transposeSemitones;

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

    const beatsPerBar = timeSignature.startsWith("3/") ? 3 : timeSignature.startsWith("6/") ? 3 : 4;
    const bars = partitionIntoBars(effectiveEvents, beatsPerBar);
    const numSystems = Math.max(1, Math.ceil(bars.length / Math.max(1, barsPerSystem)));

    const isGrandStaff = scoreConfig.mode === "grand_staff";
    const isGuitar = scoreConfig.mode === "guitar_tab";
    const isBass = scoreConfig.mode === "bass_tab";
    const isPercussion = scoreConfig.mode === "percussion";

    const rowHeight = isGrandStaff
      ? 238
      : isGuitar
      ? guitarStrings === 7
        ? 276
        : 262
      : isBass
      ? bassStrings === 5
        ? 262
        : 248
      : 150;

    const svgWidth = Math.max(660, Math.min(980, measuredWidth - 8));
    const svgHeight = numSystems * rowHeight + 18;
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

      const makeNoteFromMidis = (
        noteMidis: number[],
        targetClef: "treble" | "bass" | "alto",
        dur: "w" | "h" | "q" | "8" | "16",
        isActive: boolean,
        fallbackRestKey?: string
      ): StaveNote => {
        if (noteMidis.length === 0 && fallbackRestKey) {
          const rest = new StaveNote({ clef: targetClef, keys: [fallbackRestKey], duration: `${dur}r` });
          if (isActive) rest.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          return rest;
        }
        const safeMidis = noteMidis.length > 0 ? noteMidis : [targetClef === "bass" ? 48 : 60];
        const converted = safeMidis.map((m) => midiToVexKeyWithKeySig(m, useFlats, keyAccByLetter));
        const sn = new StaveNote({
          clef: targetClef,
          keys: converted.map((c) => c.key),
          duration: dur,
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
        barEvents: Array<{ event: AdaptiveScoreEvent; globalIndex: number }>
      ): Beam[] => {
        const beams: Beam[] = [];
        const beamable = notes.filter((n, i) => {
          const d = barEvents[i]?.event.duration ?? "8";
          return !n.isRest() && (d === "8" || d === "16");
        });
        if (beamable.length < 2) return beams;
        if (beamSize >= 2) {
          for (let i = 0; i < notes.length; i += beamSize) {
            const chunk = notes.slice(i, i + beamSize);
            const allBeamable = chunk.every((n, ci) => {
              const d = barEvents[i + ci]?.event.duration ?? "8";
              return !n.isRest() && (d === "8" || d === "16");
            });
            if (chunk.length >= 2 && allBeamable) beams.push(new Beam(chunk));
          }
        } else {
          try {
            beams.push(...Beam.generateBeams(notes));
          } catch {
            // ignore mixed rest/note beam errors
          }
        }
        return beams;
      };

      const noteMetaByGlobalIndex: Map<
        number,
        { note: StaveNote; labelY: number; sysTop: number; sysHeight: number }
      > = new Map();

      let fretCenter = isGuitar ? 5 : 4;

      for (let sysIdx = 0; sysIdx < numSystems; sysIdx++) {
        const sysBars = bars.slice(sysIdx * barsPerSystem, (sysIdx + 1) * barsPerSystem);
        const sysTop = sysIdx * rowHeight + 12;
        // Allocate slightly extra width to bar 0 of each system for clef/key/time sig
        const firstExtra = sysBars.length > 1 ? 66 : 0;
        const barBaseW = (usableW - firstExtra) / sysBars.length;

        let cursorX = marginX;

        sysBars.forEach((bar, colIdx) => {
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

          const barVoiceBeats = Math.max(beatsPerBar, Math.ceil(bar.totalBeats));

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
            bar.events.forEach(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              const midis = ev.midis.length > 0 ? ev.midis : [60];
              const isAct = globalIndex === activeIndex;
              const rh = midis.filter((m) => m >= 60);
              const lh = midis.filter((m) => m < 60);
              const tn = makeNoteFromMidis(rh, "treble", dur, isAct, "b/4");
              const bn = makeNoteFromMidis(lh, "bass", dur, isAct, "d/3");
              tNotes.push(tn);
              bNotes.push(bn);
              noteMetaByGlobalIndex.set(globalIndex, {
                note: rh.length > 0 ? tn : bn,
                labelY: sysTop + rowHeight - 16,
                sysTop,
                sysHeight: rowHeight - 28,
              });
            });

            const vt = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(tNotes);
            const vb = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(bNotes);
            const formatW = Math.max(80, barW - (maxStart - cursorX) - 18);
            new Formatter().joinVoices([vt]).joinVoices([vb]).format([vt, vb], formatW);
            vt.draw(context, trebleStave);
            vb.draw(context, bassStave);
            buildBeamsForBar(tNotes, bar.events).forEach((b) => b.setContext(context).draw());
            buildBeamsForBar(bNotes, bar.events).forEach((b) => b.setContext(context).draw());
          } else if (isGuitar || isBass) {
            const tuning = isGuitar
              ? guitarStrings === 7
                ? GUITAR_7_TUNING
                : GUITAR_6_TUNING
              : bassStrings === 5
              ? BASS_5_TUNING
              : BASS_4_TUNING;
            const staffClef: "treble" | "bass" = isGuitar ? "treble" : "bass";

            const notationStave = new Stave(cursorX, sysTop + 6, barW);
            applyHeader(notationStave, false);
            const tabStave = new TabStave(cursorX, sysTop + 106, barW, {
              numLines: tuning.length,
            });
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

            const staffNotes: StaveNote[] = [];
            const tabNotes: TabNote[] = [];
            bar.events.forEach(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              const isAct = globalIndex === activeIndex;
              const baseMidis = ev.midis.length > 0 ? ev.midis : [isGuitar ? 52 : 36];
              const writtenMidis = baseMidis.map((m) =>
                isGuitar
                  ? fitToRange(m, 35, 84) + 12
                  : fitToRange(m, tuning[tuning.length - 1], tuning[0] + 15) + 12
              );
              const sn = makeNoteFromMidis(writtenMidis, staffClef, dur, isAct);
              staffNotes.push(sn);

              const mapped = mapMidisToTabPositions(baseMidis, tuning, fretCenter);
              fretCenter = mapped.nextCenter;
              const tn = new TabNote({ positions: mapped.positions, duration: dur });
              if (isAct) tn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
              tabNotes.push(tn);

              noteMetaByGlobalIndex.set(globalIndex, {
                note: sn,
                // Generous clearance BELOW lowest TAB line so fret numbers never overlap!
                labelY: sysTop + rowHeight - 10,
                sysTop,
                sysHeight: rowHeight - 24,
              });
            });

            const vStaff = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(staffNotes);
            const vTab = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(tabNotes);
            const formatW = Math.max(80, barW - (maxStart - cursorX) - 18);
            new Formatter().joinVoices([vStaff]).joinVoices([vTab]).format([vStaff, vTab], formatW);
            vStaff.draw(context, notationStave);
            vTab.draw(context, tabStave);
            buildBeamsForBar(staffNotes, bar.events).forEach((b) => b.setContext(context).draw());
          } else if (isPercussion) {
            const stave = new Stave(cursorX, sysTop + 14, barW);
            applyHeader(stave, false);
            stave.setContext(context).draw();

            const percNotes = bar.events.map(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              const sn = new StaveNote({ clef: "percussion", keys: buildPercussionKeys(ev, globalIndex), duration: dur });
              if (globalIndex === activeIndex) {
                sn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
                sn.setStemStyle({ strokeStyle: "#1E3A8A" });
              }
              noteMetaByGlobalIndex.set(globalIndex, {
                note: sn,
                labelY: sysTop + rowHeight - 12,
                sysTop,
                sysHeight: rowHeight - 24,
              });
              return sn;
            });

            const v = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(percNotes);
            new Formatter().joinVoices([v]).format([v], Math.max(80, barW - (stave.getNoteStartX() - cursorX) - 18));
            v.draw(context, stave);
            buildBeamsForBar(percNotes, bar.events).forEach((b) => b.setContext(context).draw());
          } else {
            // Single clean staff: melodic, winds, viola (alto clef), 1-hand piano, or tonal percussion reference
            const singleClef: "treble" | "bass" | "alto" =
              scoreConfig.clef === "bass" || scoreConfig.clef === "alto" ? scoreConfig.clef : "treble";
            const stave = new Stave(cursorX, sysTop + 14, barW);
            applyHeader(stave, false);
            stave.setContext(context).draw();

            const staveNotes = bar.events.map(({ event: ev, globalIndex }) => {
              const dur = ev.duration ?? "8";
              const baseMidis = ev.midis.length > 0 ? ev.midis : [60];
              const displayMidis =
                transposeSemitones !== 0 ? baseMidis.map((m) => m + transposeSemitones) : baseMidis;
              const sn = makeNoteFromMidis(displayMidis, singleClef, dur, globalIndex === activeIndex);
              noteMetaByGlobalIndex.set(globalIndex, {
                note: sn,
                labelY: sysTop + rowHeight - 12,
                sysTop,
                sysHeight: rowHeight - 24,
              });
              return sn;
            });

            const v = new Voice({ numBeats: barVoiceBeats, beatValue: 4 }).setStrict(false).addTickables(staveNotes);
            new Formatter().joinVoices([v]).format([v], Math.max(80, barW - (stave.getNoteStartX() - cursorX) - 18));
            v.draw(context, stave);
            buildBeamsForBar(staveNotes, bar.events).forEach((b) => b.setContext(context).draw());
          }

          cursorX += barW;
        });
      }

      // Live synchronized highlight cursor behind active note on its exact row
      const svg = el.querySelector("svg");
      if (svg && activeIndex >= 0) {
        const meta = noteMetaByGlobalIndex.get(activeIndex);
        if (meta) {
          const centerX = meta.note.getAbsoluteX() + 5;
          const rectW = 24;
          const svgNS = "http://www.w3.org/2000/svg";
          const rect = document.createElementNS(svgNS, "rect");
          rect.setAttribute("x", String(centerX - rectW / 2));
          rect.setAttribute("y", String(meta.sysTop));
          rect.setAttribute("width", String(rectW));
          rect.setAttribute("height", String(Math.max(58, meta.sysHeight)));
          rect.setAttribute("rx", "6");
          rect.setAttribute("fill", "rgba(30, 58, 138, 0.11)");
          rect.setAttribute("stroke", "rgba(30, 58, 138, 0.36)");
          rect.setAttribute("stroke-width", "1");
          svg.insertBefore(rect, svg.firstChild);
        }
      }

      // Labels / articulation marks neatly placed below each bar row (zero TAB overlap!)
      context.save();
      context.setFont("Inter, sans-serif", 10, "600");
      noteMetaByGlobalIndex.forEach((meta, idx) => {
        const ev = effectiveEvents[idx];
        const label = ev?.label ?? ev?.articulation;
        if (!label) return;
        const x = meta.note.getAbsoluteX() + 4;
        context.setFillStyle(idx === activeIndex ? "#1E3A8A" : "#64748B");
        context.fillText(label, x - label.length * 2.5, meta.labelY);
      });
      context.restore();

      // Click handlers on SVG note groups using differentiated family timbres
      if (svg) {
        const noteEls = svg.querySelectorAll(".vf-stavenote");
        noteEls.forEach((node, idx) => {
          const evIdx = idx % effectiveEvents.length;
          const ev = effectiveEvents[evIdx];
          if (!ev) return;
          const g = node as SVGGElement;
          g.style.cursor = "pointer";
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
          g.addEventListener("click", fn);
          cleanupHandlers.push({ el: g, fn });
        });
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
    activeInstrument,
    scoreConfig,
    bassStrings,
    guitarStrings,
    transposeSemitones,
    concertRootPc,
    timeSignature,
    keySignature,
    activeIndex,
    preferFlats,
    beamSize,
    barsPerSystem,
    onNoteClick,
    containerWidth,
  ]);

  const visualSelectedMidis = useMemo(() => {
    const idx = activeIndex >= 0 && activeIndex < effectiveEvents.length ? activeIndex : 0;
    return effectiveEvents[idx]?.midis ?? [];
  }, [effectiveEvents, activeIndex]);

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
            <span className="text-[11px] font-medium text-accent">{scoreConfig.badgeLabel}</span>
          </div>
          {subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeInstrument === "guitar" && (
            <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-md" role="group" aria-label="Cuerdas de guitarra">
              {([6, 7] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setGuitarStrings(n)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                    guitarStrings === n ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {n} cdas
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
            <>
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
              <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md" role="group" aria-label="Clave del pentagrama">
                <button
                  type="button"
                  onClick={() => { setLocalAltoClef(false); setClef("treble"); }}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                    !localAltoClef && clef === "treble" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  𝄞 Sol
                </button>
                <button
                  type="button"
                  onClick={() => { setLocalAltoClef(true); }}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                    localAltoClef ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  𝄡 Do 3ª
                </button>
                <button
                  type="button"
                  onClick={() => { setLocalAltoClef(false); setClef("bass"); }}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                    !localAltoClef && clef === "bass" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  𝄢 Fa
                </button>
              </div>
            </>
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
              instrument={guitarStrings === 7 ? "guitar_7" : "guitar_6"}
              rootPitchClass={visualRootPc}
              scaleIntervals={scaleIntervals ?? [0, 2, 4, 5, 7, 9, 11]}
              scaleName={scaleName ?? "Patrón"}
              onPlayNote={(m, d) => playGuitarNote(m, d ?? 0.65)}
            />
          ) : activeInstrument === "bass" ? (
            <FretboardVisualizer
              instrument={bassStrings === 5 ? "bass_5" : "bass_4"}
              rootPitchClass={visualRootPc}
              scaleIntervals={scaleIntervals ?? [0, 2, 4, 5, 7, 9, 11]}
              scaleName={scaleName ?? "Patrón"}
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
