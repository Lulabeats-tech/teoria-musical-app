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
import { playBassNote, playChord, playPianoNote } from "../lib/audio";
import { sanitizeMidisForProfile } from "../lib/InstrumentRangeValidator";

export interface AdaptiveScoreEvent extends VexScoreEvent {
  percussionKeys?: string[];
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
  showInteractiveInstrument?: boolean;
  allowVisualToggle?: boolean;
  scaleIntervals?: number[];
  scaleName?: string;
  onNoteClick?: (index: number, midis: number[]) => void;
  className?: string;
}

const GUITAR_TUNING = [64, 59, 55, 50, 45, 40]; // String 1 (E4) .. String 6 (E2)
const BASS_4_TUNING = [43, 38, 33, 28]; // String 1 (G2) .. String 4 (E1)
const BASS_5_TUNING = [43, 38, 33, 28, 23]; // String 1 (G2) .. String 5 (B0)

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

const NATURAL_PC: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};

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
    if (sigAcc && NATURAL_PC[spelling.letter] === pc) {
      accidental = "n";
    }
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

function durationToBeats(dur: string): number {
  if (dur === "w") return 4;
  if (dur === "h") return 2;
  if (dur === "8") return 0.5;
  if (dur === "16") return 0.25;
  return 1;
}

function fitToRange(midi: number, minMidi: number, maxMidi: number): number {
  let m = Number.isFinite(midi) ? Math.round(midi) : Math.round((minMidi + maxMidi) / 2);
  let guard = 0;
  while (m < minMidi && guard < 12) {
    m += 12;
    guard++;
  }
  guard = 0;
  while (m > maxMidi && guard < 12) {
    m -= 12;
    guard++;
  }
  return Math.max(minMidi, Math.min(maxMidi, m));
}

function mapMidisToTabPositions(
  midis: number[],
  tuning: number[],
  preferredFretCenter: number
): { positions: Array<{ str: number; fret: string }>; nextCenter: number } {
  const minOpen = tuning[tuning.length - 1];
  const maxNote = tuning[0] + 17;
  const sorted = [...midis]
    .map((m) => fitToRange(m, minOpen, maxNote))
    .sort((a, b) => b - a);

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
      if (!best || cost < best.cost) {
        best = { str: strNum, fret, cost };
      }
    }
    if (best) {
      usedStrings.add(best.str);
      positions.push({ str: best.str, fret: String(best.fret) });
      sumFret += best.fret;
      countFret += 1;
    }
  }

  if (positions.length === 0) {
    positions.push({ str: Math.min(3, tuning.length), fret: "0" });
  }

  const nextCenter = countFret > 0 ? sumFret / countFret : preferredFretCenter;
  return { positions, nextCenter };
}

function buildPercussionKeys(ev: AdaptiveScoreEvent, idx: number): string[] {
  if (ev.percussionKeys && ev.percussionKeys.length > 0) return ev.percussionKeys;
  const pos = idx % 4;
  if (pos === 0) return ["f/4", "b/4/x2"]; // Kick + Hi-Hat
  if (pos === 1) return ["b/4/x2"]; // Hi-Hat
  if (pos === 2) return ["c/5", "b/4/x2"]; // Snare + Hi-Hat
  return ["b/4/x2"]; // Hi-Hat
}

export function AdaptiveInstrumentScore({
  events,
  title,
  subtitle,
  concertRootPc,
  timeSignature,
  keySignature,
  activeIndex = -1,
  preferFlats = true,
  beamSize = 0,
  instrumentOverride,
  showInteractiveInstrument = false,
  allowVisualToggle = true,
  scaleIntervals,
  scaleName,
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
  const [bassStrings, setBassStrings] = useState<4 | 5>(4);
  const [showVisualizer, setShowVisualizer] = useState<boolean>(showInteractiveInstrument);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  useEffect(() => {
    setShowVisualizer(showInteractiveInstrument);
  }, [showInteractiveInstrument]);

  const effectiveEvents = useMemo(() => {
    const fallback = activeInstrument === "bass" ? 36 : activeInstrument === "guitar" ? 52 : 60;
    const raw =
      events && events.length > 0
        ? events
        : [{ midis: [60, 64, 67, 71], duration: "h" as const }];
    return raw.map((ev) => ({
      ...ev,
      midis: sanitizeMidisForProfile(ev.midis, activeInstrument, fallback),
    }));
  }, [events, activeInstrument]);

  const transposeSemitones =
    activeInstrument === "melodic" ? transpositionMeta.semitonesUp : 0;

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
    if (measuredWidth <= 50) {
      return;
    }

    const cleanupHandlers: Array<{ el: SVGGElement; fn: () => void }> = [];
    const noteSpacing =
      effectiveEvents.length > 10 ? 50 : effectiveEvents.length > 6 ? 64 : 78;
    const width = Math.max(380, effectiveEvents.length * noteSpacing + 148);

    const derivedKeyInfo =
      typeof concertRootPc === "number"
        ? getWrittenKeyInfo(concertRootPc, transposeSemitones)
        : null;
    const effectiveKeySignature = keySignature ?? derivedKeyInfo?.keySignature;
    const { keyAccByLetter, useFlats } = resolveKeySignatureAccidentals(
      effectiveKeySignature,
      derivedKeyInfo ? derivedKeyInfo.preferFlats : preferFlats
    );

    const totalBeats = effectiveEvents.reduce(
      (sum, ev) => sum + durationToBeats(ev.duration ?? "8"),
      0
    );

    try {
      const renderer = new Renderer(el, Renderer.Backends.SVG);
      const isGrandStaff =
        activeInstrument === "piano" || activeInstrument === "theory";
      const isGuitar = activeInstrument === "guitar";
      const isBass = activeInstrument === "bass";
      const isPercussion = activeInstrument === "percussion";

      const height = isGrandStaff
        ? 236
        : isGuitar
        ? 250
        : isBass
        ? bassStrings === 5
          ? 246
          : 234
        : 146;

      renderer.resize(width, height);
      const context = renderer.getContext();
      context.setFillStyle("#1F2421");
      context.setStrokeStyle("#1F2421");

      const applyKeyAndTime = (stave: Stave) => {
        if (effectiveKeySignature && effectiveKeySignature !== "C") {
          try {
            stave.addKeySignature(effectiveKeySignature);
          } catch {
            // ignore
          }
        }
        if (timeSignature) {
          try {
            stave.addTimeSignature(timeSignature);
          } catch {
            // ignore
          }
        }
      };

      const makeNoteFromMidis = (
        noteMidis: number[],
        targetClef: "treble" | "bass",
        dur: "w" | "h" | "q" | "8" | "16",
        isActive: boolean,
        fallbackRestKey?: string
      ): StaveNote => {
        if (noteMidis.length === 0 && fallbackRestKey) {
          const rest = new StaveNote({
            clef: targetClef,
            keys: [fallbackRestKey],
            duration: `${dur}r`,
          });
          if (isActive) {
            rest.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          }
          return rest;
        }
        const safeMidis = noteMidis.length > 0 ? noteMidis : [targetClef === "bass" ? 48 : 60];
        const converted = safeMidis.map((m) =>
          midiToVexKeyWithKeySig(m, useFlats, keyAccByLetter)
        );
        const sn = new StaveNote({
          clef: targetClef,
          keys: converted.map((c) => c.key),
          duration: dur,
        });
        converted.forEach((c, ki) => {
          if (c.accidental) {
            sn.addModifier(new Accidental(c.accidental), ki);
          }
        });
        if (isActive) {
          sn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          sn.setStemStyle({ strokeStyle: "#1E3A8A" });
        }
        return sn;
      };

      const buildBeamsForNotes = (notes: StaveNote[]): Beam[] => {
        const beams: Beam[] = [];
        const beamable = notes.filter((_, i) => {
          const d = effectiveEvents[i]?.duration ?? "8";
          return d === "8" || d === "16";
        });
        if (beamable.length < 2) return beams;
        if (beamSize >= 2) {
          for (let i = 0; i < notes.length; i += beamSize) {
            const chunk = notes.slice(i, i + beamSize);
            const allBeamable = chunk.every((n, ci) => {
              const d = effectiveEvents[i + ci]?.duration ?? "8";
              return !n.isRest() && (d === "8" || d === "16");
            });
            if (chunk.length >= 2 && allBeamable) {
              beams.push(new Beam(chunk));
            }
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

      const primaryNotesForCursor: StaveNote[] = [];

      if (isGrandStaff) {
        const trebleStave = new Stave(24, 18, width - 40).addClef("treble");
        const bassStave = new Stave(24, 122, width - 40).addClef("bass");
        applyKeyAndTime(trebleStave);
        applyKeyAndTime(bassStave);

        const maxStart = Math.max(
          trebleStave.getNoteStartX(),
          bassStave.getNoteStartX()
        );
        trebleStave.setNoteStartX(maxStart);
        bassStave.setNoteStartX(maxStart);

        trebleStave.setContext(context).draw();
        bassStave.setContext(context).draw();

        new StaveConnector(trebleStave, bassStave)
          .setType(StaveConnector.type.BRACE)
          .setContext(context)
          .draw();
        new StaveConnector(trebleStave, bassStave)
          .setType(StaveConnector.type.SINGLE_LEFT)
          .setContext(context)
          .draw();
        new StaveConnector(trebleStave, bassStave)
          .setType(StaveConnector.type.SINGLE_RIGHT)
          .setContext(context)
          .draw();

        const trebleNotes: StaveNote[] = [];
        const bassNotes: StaveNote[] = [];

        effectiveEvents.forEach((ev, idx) => {
          const dur = ev.duration ?? "8";
          const midis = ev.midis.length > 0 ? ev.midis : [60];
          const isAct = idx === activeIndex;
          const rh = midis.filter((m) => m >= 60);
          const lh = midis.filter((m) => m < 60);

          const tn = makeNoteFromMidis(rh, "treble", dur, isAct, "b/4");
          const bn = makeNoteFromMidis(lh, "bass", dur, isAct, "d/3");
          trebleNotes.push(tn);
          bassNotes.push(bn);
          primaryNotesForCursor.push(rh.length > 0 ? tn : bn);
        });

        const vTreble = new Voice({
          numBeats: Math.max(1, Math.ceil(totalBeats)),
          beatValue: 4,
        })
          .setStrict(false)
          .addTickables(trebleNotes);
        const vBass = new Voice({
          numBeats: Math.max(1, Math.ceil(totalBeats)),
          beatValue: 4,
        })
          .setStrict(false)
          .addTickables(bassNotes);

        const formatW = Math.max(200, width - maxStart - 28);
        new Formatter()
          .joinVoices([vTreble])
          .joinVoices([vBass])
          .format([vTreble, vBass], formatW);

        vTreble.draw(context, trebleStave);
        vBass.draw(context, bassStave);
        buildBeamsForNotes(trebleNotes).forEach((b) => b.setContext(context).draw());
        buildBeamsForNotes(bassNotes).forEach((b) => b.setContext(context).draw());
      } else if (isGuitar || isBass) {
        const tuning = isGuitar
          ? GUITAR_TUNING
          : bassStrings === 5
          ? BASS_5_TUNING
          : BASS_4_TUNING;
        const staffClef: "treble" | "bass" = isGuitar ? "treble" : "bass";

        const notationStave = new Stave(24, 16, width - 40).addClef(staffClef);
        applyKeyAndTime(notationStave);
        const tabStave = new TabStave(24, 122, width - 40, {
          numLines: tuning.length,
        }).addTabGlyph();

        const maxStart = Math.max(
          notationStave.getNoteStartX(),
          tabStave.getNoteStartX()
        );
        notationStave.setNoteStartX(maxStart);
        tabStave.setNoteStartX(maxStart);

        notationStave.setContext(context).draw();
        tabStave.setContext(context).draw();

        new StaveConnector(notationStave, tabStave)
          .setType(StaveConnector.type.BRACKET)
          .setContext(context)
          .draw();
        new StaveConnector(notationStave, tabStave)
          .setType(StaveConnector.type.SINGLE_LEFT)
          .setContext(context)
          .draw();

        const staffNotes: StaveNote[] = [];
        const tabNotes: TabNote[] = [];
        let fretCenter = isGuitar ? 5 : 4;

        effectiveEvents.forEach((ev, idx) => {
          const dur = ev.duration ?? "8";
          const isAct = idx === activeIndex;
          const baseMidis = ev.midis.length > 0 ? ev.midis : [isGuitar ? 52 : 36];

          // Standard Guitar/Bass notation sounds 1 octave lower than written
          const writtenMidis = baseMidis.map((m) =>
            isGuitar
              ? fitToRange(m, 40, 84) + 12
              : fitToRange(m, tuning[tuning.length - 1], tuning[0] + 15) + 12
          );
          const sn = makeNoteFromMidis(writtenMidis, staffClef, dur, isAct);
          staffNotes.push(sn);
          primaryNotesForCursor.push(sn);

          const mapped = mapMidisToTabPositions(baseMidis, tuning, fretCenter);
          fretCenter = mapped.nextCenter;
          const tn = new TabNote({
            positions: mapped.positions,
            duration: dur,
          });
          if (isAct) {
            tn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          }
          tabNotes.push(tn);
        });

        const vStaff = new Voice({
          numBeats: Math.max(1, Math.ceil(totalBeats)),
          beatValue: 4,
        })
          .setStrict(false)
          .addTickables(staffNotes);
        const vTab = new Voice({
          numBeats: Math.max(1, Math.ceil(totalBeats)),
          beatValue: 4,
        })
          .setStrict(false)
          .addTickables(tabNotes);

        const formatW = Math.max(200, width - maxStart - 28);
        new Formatter()
          .joinVoices([vStaff])
          .joinVoices([vTab])
          .format([vStaff, vTab], formatW);

        vStaff.draw(context, notationStave);
        vTab.draw(context, tabStave);
        buildBeamsForNotes(staffNotes).forEach((b) => b.setContext(context).draw());
      } else if (isPercussion) {
        const stave = new Stave(18, 22, width - 36).addClef("percussion");
        if (timeSignature) {
          try {
            stave.addTimeSignature(timeSignature);
          } catch {
            // ignore
          }
        }
        stave.setContext(context).draw();

        const percNotes = effectiveEvents.map((ev, idx) => {
          const dur = ev.duration ?? "8";
          const keys = buildPercussionKeys(ev, idx);
          const sn = new StaveNote({
            clef: "percussion",
            keys,
            duration: dur,
          });
          if (idx === activeIndex) {
            sn.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
            sn.setStemStyle({ strokeStyle: "#1E3A8A" });
          }
          primaryNotesForCursor.push(sn);
          return sn;
        });

        const voice = new Voice({
          numBeats: Math.max(1, Math.ceil(totalBeats)),
          beatValue: 4,
        })
          .setStrict(false)
          .addTickables(percNotes);
        new Formatter()
          .joinVoices([voice])
          .format([voice], Math.max(200, width - stave.getNoteStartX() - 28));
        voice.draw(context, stave);
        buildBeamsForNotes(percNotes).forEach((b) => b.setContext(context).draw());
      } else {
        // Melodic / Wind single stave with transposition & clef
        const stave = new Stave(18, 22, width - 36).addClef(clef);
        applyKeyAndTime(stave);
        stave.setContext(context).draw();

        const staveNotes = effectiveEvents.map((ev, idx) => {
          const dur = ev.duration ?? "8";
          const baseMidis = ev.midis.length > 0 ? ev.midis : [60];
          const displayMidis =
            transposeSemitones !== 0
              ? baseMidis.map((m) => m + transposeSemitones)
              : baseMidis;
          const sn = makeNoteFromMidis(
            displayMidis,
            clef,
            dur,
            idx === activeIndex
          );
          primaryNotesForCursor.push(sn);
          return sn;
        });

        const voice = new Voice({
          numBeats: Math.max(1, Math.ceil(totalBeats)),
          beatValue: 4,
        })
          .setStrict(false)
          .addTickables(staveNotes);
        new Formatter()
          .joinVoices([voice])
          .format([voice], Math.max(200, width - stave.getNoteStartX() - 28));
        voice.draw(context, stave);
        buildBeamsForNotes(staveNotes).forEach((b) => b.setContext(context).draw());
      }

      // Highlight cursor behind active notehead
      const svg = el.querySelector("svg");
      if (svg && activeIndex >= 0 && primaryNotesForCursor[activeIndex]) {
        const activeNote = primaryNotesForCursor[activeIndex];
        const centerX = activeNote.getAbsoluteX() + 5;
        const rectW = 24;
        const rectX = centerX - rectW / 2;
        const svgNS = "http://www.w3.org/2000/svg";
        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", String(rectX));
        rect.setAttribute("y", "10");
        rect.setAttribute("width", String(rectW));
        rect.setAttribute("height", String(Math.max(60, height - 32)));
        rect.setAttribute("rx", "6");
        rect.setAttribute("fill", "rgba(30, 58, 138, 0.10)");
        rect.setAttribute("stroke", "rgba(30, 58, 138, 0.34)");
        rect.setAttribute("stroke-width", "1");
        svg.insertBefore(rect, svg.firstChild);
      }

      // Optional labels at bottom
      context.save();
      context.setFont("Inter, sans-serif", 10, "600");
      primaryNotesForCursor.forEach((sn, idx) => {
        const label = effectiveEvents[idx]?.label;
        if (!label) return;
        const x = sn.getAbsoluteX() + 4;
        context.setFillStyle(idx === activeIndex ? "#1E3A8A" : "#64748B");
        context.fillText(label, x - label.length * 2.6, height - 8);
      });
      context.restore();

      // Click handlers on SVG note groups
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
              playChord(ev.midis, 0.85, 0.045);
            } else if (ev.midis.length === 1) {
              if (activeInstrument === "bass") {
                playBassNote(ev.midis[0], 0.65);
              } else {
                playPianoNote(ev.midis[0], 0.65);
              }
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
      for (const h of cleanupHandlers) {
        h.el.removeEventListener("click", h.fn);
      }
      el.innerHTML = "";
    };
  }, [
    effectiveEvents,
    activeInstrument,
    bassStrings,
    clef,
    transposeSemitones,
    concertRootPc,
    timeSignature,
    keySignature,
    activeIndex,
    preferFlats,
    beamSize,
    onNoteClick,
    containerWidth,
  ]);

  const visualSelectedMidis = useMemo(() => {
    const idx =
      activeIndex >= 0 && activeIndex < effectiveEvents.length ? activeIndex : 0;
    return effectiveEvents[idx]?.midis ?? [];
  }, [effectiveEvents, activeIndex]);

  const visualRootPc = useMemo(() => {
    if (typeof concertRootPc === "number") return concertRootPc;
    const first = visualSelectedMidis[0];
    return typeof first === "number" ? ((first % 12) + 12) % 12 : 0;
  }, [concertRootPc, visualSelectedMidis]);

  const modeBadge =
    activeInstrument === "piano" || activeInstrument === "theory"
      ? "Piano · Grand Staff (Sol + Fa)"
      : activeInstrument === "guitar"
      ? "Guitarra · Pentagrama + TAB 6 cuerdas"
      : activeInstrument === "bass"
      ? `Bajo · Clave de Fa + TAB ${bassStrings} cuerdas`
      : activeInstrument === "percussion"
      ? "Percusión · Pentagrama Rítmico"
      : `Melódico / Viento · ${transpositionMeta.shortLabel}`;

  return (
    <div
      className={`bg-surface border border-line rounded-xl p-3 space-y-2.5 w-full max-w-full overflow-x-hidden ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {title && <p className="text-xs font-semibold text-ink">{title}</p>}
            <span className="text-[11px] font-medium text-accent">{modeBadge}</span>
          </div>
          {subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeInstrument === "bass" && (
            <div
              className="flex items-center gap-1 p-0.5 bg-subtle rounded-md"
              role="group"
              aria-label="Cuerdas de bajo"
            >
              {([4, 5] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setBassStrings(n)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                    bassStrings === n
                      ? "bg-surface text-accent shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {n} cuerdas
                </button>
              ))}
            </div>
          )}

          {activeInstrument === "melodic" && (
            <>
              <div
                className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md"
                role="group"
                aria-label="Transposición rápida"
              >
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
                      transpositionKey === t.key
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div
                className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-md"
                role="group"
                aria-label="Clave del pentagrama"
              >
                {(["treble", "bass"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setClef(c)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                      clef === c
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {c === "treble" ? "𝄞 Sol" : "𝄢 Fa"}
                  </button>
                ))}
              </div>
            </>
          )}

          {allowVisualToggle &&
            activeInstrument !== "percussion" &&
            activeInstrument !== "melodic" && (
              <button
                type="button"
                onClick={() => setShowVisualizer((v) => !v)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                  showVisualizer
                    ? "bg-accent text-white border-accent"
                    : "bg-subtle/70 border-line text-muted hover:text-ink"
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
          <div className="py-6 text-center text-xs text-muted">
            Sin notas para graficar en este ejercicio.
          </div>
        ) : (
          <div ref={containerRef} className="min-w-fit flex items-center" />
        )}
      </div>

      {showVisualizer && (
        <div className="pt-2 border-t border-line/70 w-full max-w-full overflow-x-auto">
          {activeInstrument === "guitar" ? (
            <FretboardVisualizer
              instrument="guitar_6"
              rootPitchClass={visualRootPc}
              scaleIntervals={scaleIntervals ?? [0, 2, 4, 5, 7, 9, 11]}
              scaleName={scaleName ?? "Patrón"}
              onPlayNote={(m, d) => playPianoNote(m, d ?? 0.55)}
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
              showMinimap={false}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
