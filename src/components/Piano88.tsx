// src/components/Piano88.tsx

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { PianoStep } from "../lib/pianoEngine";
import { solveOptimalFingering } from "../lib/pianoFingeringHelper";

export type PianoLabelMode = "note" | "degree" | "finger";
export type HandDisplay = "RH" | "LH" | "both";

export interface Piano88Props {
  steps?: PianoStep[];
  hand?: HandDisplay;
  labelMode?: PianoLabelMode;
  activeIndex?: number | null;
  selectionMode?: boolean;
  selectedMidis?: number[];
  lhMidis?: number[];
  rhMidis?: number[];
  guideMidis?: number[];
  rhFingerByMidi?: Record<number, number>;
  lhFingerByMidi?: Record<number, number>;
  onKeyClick?: (midi: number) => void;
  onSelectionChange?: (midis: number[]) => void;
  autoScroll?: boolean;
  showMinimap?: boolean;
  defaultFocused?: boolean;
  showFocusToggle?: boolean;
  className?: string;
}

const MIN_MIDI = 21;
const MAX_MIDI = 108;
const WHITE_KEY_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const WHITE_HEIGHT = 172;
const BLACK_HEIGHT = 106;
const BLACK_WIDTH_PCT = 0.68;
const BLACK_OFFSET_PCT = 0.66;

interface BlackKey {
  midi: number;
  afterWhiteIdx: number;
}

function buildKeyboard(): { whites: number[]; blacks: BlackKey[] } {
  const whites: number[] = [];
  const blacks: BlackKey[] = [];
  let wIdx = 0;
  for (let m = MIN_MIDI; m <= MAX_MIDI; m++) {
    if (WHITE_KEY_PCS.has(m % 12)) {
      whites.push(m);
      wIdx++;
    } else {
      blacks.push({ midi: m, afterWhiteIdx: wIdx - 1 });
    }
  }
  return { whites, blacks };
}

function fingerFor(step: PianoStep, hand: HandDisplay): string {
  if (hand === "RH") return String(step.fingerRH);
  if (hand === "LH") return String(step.fingerLH);
  return `${step.fingerRH}/${step.fingerLH}`;
}

function labelFor(step: PianoStep, mode: PianoLabelMode, hand: HandDisplay): string {
  if (mode === "note") return step.noteName;
  if (mode === "degree") return String(step.degree);
  return fingerFor(step, hand);
}

function highlightColor(hand: HandDisplay): string {
  if (hand === "RH") return "bg-blue-500 text-white";
  if (hand === "LH") return "bg-violet-500 text-white";
  return "bg-indigo-500 text-white";
}

export function Piano88({
  steps = [],
  hand = "RH",
  labelMode = "note",
  activeIndex = null,
  selectionMode = false,
  selectedMidis,
  lhMidis,
  rhMidis,
  guideMidis,
  rhFingerByMidi,
  lhFingerByMidi,
  onKeyClick,
  onSelectionChange,
  autoScroll = true,
  showMinimap = true,
  defaultFocused = true,
  showFocusToggle = true,
  className = "",
}: Piano88Props) {
  const { whites: allWhites, blacks: allBlacks } = useMemo(buildKeyboard, []);
  const [focused, setFocused] = useState<boolean>(defaultFocused);

  useEffect(() => {
    setFocused(defaultFocused);
  }, [defaultFocused]);

  const [internalSel, setInternalSel] = useState<number[]>([]);
  const isControlledSel = selectedMidis !== undefined;
  const selection = isControlledSel ? selectedMidis : internalSel;
  const selectionSet = useMemo(() => new Set(selection), [selection]);
  const lhSet = useMemo(() => new Set(lhMidis ?? []), [lhMidis]);
  const rhSet = useMemo(() => new Set(rhMidis ?? []), [rhMidis]);
  const guideSet = useMemo(() => new Set(guideMidis ?? []), [guideMidis]);

  // Compute focused 3-octave window (zero ghost chords; wraps only real passed notes)
  const { whites, blacks, windowLabel } = useMemo(() => {
    if (!focused) {
      return { whites: allWhites, blacks: allBlacks, windowLabel: "A0–C8" };
    }
    const candidates: number[] = [
      ...steps.map((s) => s.midi),
      ...(selection ?? []),
      ...(lhMidis ?? []),
      ...(rhMidis ?? []),
    ].filter((m) => Number.isFinite(m));
    const minNote = candidates.length > 0 ? Math.min(...candidates) : 48;
    const maxNote = candidates.length > 0 ? Math.max(...candidates) : 84;
    const center = (minNote + maxNote) / 2;
    let startC = Math.floor((center - 18) / 12) * 12;
    if (minNote < startC) startC = Math.floor(minNote / 12) * 12;
    let endMidi = startC + 36;
    if (maxNote > endMidi) endMidi = Math.ceil(maxNote / 12) * 12;
    startC = Math.max(24, Math.min(72, startC));
    endMidi = Math.min(MAX_MIDI, Math.max(startC + 36, endMidi));

    const visWhites: number[] = [];
    const visBlacks: BlackKey[] = [];
    let wIdx = 0;
    for (let m = startC; m <= endMidi; m++) {
      if (WHITE_KEY_PCS.has(m % 12)) {
        visWhites.push(m);
        wIdx++;
      } else if (wIdx > 0) {
        visBlacks.push({ midi: m, afterWhiteIdx: wIdx - 1 });
      }
    }
    const sOct = Number.isFinite(startC) ? Math.floor(startC / 12) - 1 : 3;
    const eOct = Number.isFinite(endMidi) ? Math.floor(endMidi / 12) - 1 : 6;
    const safeLabel = visWhites.length > 0 ? `C${sOct}–C${eOct}` : "C3–C6";
    return {
      whites: visWhites.length > 0 ? visWhites : allWhites,
      blacks: visWhites.length > 0 ? visBlacks : allBlacks,
      windowLabel: safeLabel || "C3–C6",
    };
  }, [focused, allWhites, allBlacks, steps, selection, lhMidis, rhMidis]);

  const whiteWidthPct = 100 / whites.length;

  const optimalFingerByMidi = useMemo(() => {
    const map = new Map<number, { rh: number; lh: number }>();
    if (labelMode !== "finger" || steps.length === 0) return map;
    if (rhFingerByMidi || lhFingerByMidi) {
      for (const s of steps) {
        map.set(s.midi, {
          rh: rhFingerByMidi?.[s.midi] ?? s.fingerRH,
          lh: lhFingerByMidi?.[s.midi] ?? s.fingerLH,
        });
      }
      return map;
    }
    const midis = steps.map((s) => s.midi);
    const rhF = solveOptimalFingering(midis, "RH");
    const lhF = solveOptimalFingering(midis, "LH");
    for (let i = 0; i < steps.length; i++) {
      if (!map.has(steps[i].midi)) {
        map.set(steps[i].midi, { rh: rhF[i], lh: lhF[i] });
      }
    }
    return map;
  }, [labelMode, steps, rhFingerByMidi, lhFingerByMidi]);

  const toggleSelection = (midi: number) => {
    const next = selection.includes(midi)
      ? selection.filter((m) => m !== midi)
      : [...selection, midi];
    if (!isControlledSel) setInternalSel(next);
    onSelectionChange?.(next);
  };

  const stepByMidi = useMemo(() => {
    const map = new Map<number, PianoStep>();
    for (const s of steps) map.set(s.midi, s);
    return map;
  }, [steps]);

  const activeStep = activeIndex != null ? steps[activeIndex] ?? null : null;
  const activeMidi = activeStep?.midi ?? null;
  const activeRhMidi =
    activeIndex != null && rhMidis && rhMidis.length > activeIndex ? rhMidis[activeIndex] : null;
  const activeLhMidi =
    activeIndex != null && lhMidis && lhMidis.length > activeIndex ? lhMidis[activeIndex] : null;

  const keyRefs = useRef<Map<number, HTMLElement>>(new Map());
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const registerKey = (midi: number, el: HTMLElement | null) => {
    if (el) keyRefs.current.set(midi, el);
    else keyRefs.current.delete(midi);
  };

  useEffect(() => {
    if (!autoScroll || activeMidi == null) return;
    const el = keyRefs.current.get(activeMidi);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeMidi, autoScroll]);

  const octaveBlocks = useMemo(() => {
    const blocks: Array<{
      label: string;
      startWhiteIdx: number;
      whiteCount: number;
      targetMidi: number;
      minMidi: number;
      maxMidi: number;
    }> = [];

    const a0Idx = whites.indexOf(21);
    if (a0Idx !== -1) {
      blocks.push({ label: "A0", startWhiteIdx: a0Idx, whiteCount: 2, targetMidi: 21, minMidi: 21, maxMidi: 23 });
    }
    for (let oct = 1; oct <= 7; oct++) {
      const cMidi = 12 * (oct + 1);
      const startIdx = whites.indexOf(cMidi);
      if (startIdx === -1) continue;
      blocks.push({
        label: `C${oct}`,
        startWhiteIdx: startIdx,
        whiteCount: 7,
        targetMidi: cMidi,
        minMidi: cMidi,
        maxMidi: cMidi + 11,
      });
    }
    const c8Idx = whites.indexOf(108);
    if (c8Idx !== -1) {
      blocks.push({ label: "C8", startWhiteIdx: c8Idx, whiteCount: 1, targetMidi: 108, minMidi: 108, maxMidi: 108 });
    }
    return blocks;
  }, [whites]);

  const scrollToMidi = (midi: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    let idx = whites.indexOf(midi);
    if (idx === -1) {
      for (let back = 1; back <= 2; back++) {
        const candidateIdx = whites.indexOf(midi - back);
        if (candidateIdx !== -1) {
          idx = candidateIdx;
          break;
        }
      }
      if (idx === -1) return;
    }
    const pct = (idx + 0.5) / whites.length;
    const target = pct * container.scrollWidth - container.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  };

  const isOctaveActive = (minMidi: number, maxMidi: number) =>
    activeMidi != null && activeMidi >= minMidi && activeMidi <= maxMidi;

  const resolveKeyBadges = (midi: number, step?: PianoStep) => {
    const isLH = lhSet.has(midi);
    const isRH = rhSet.has(midi);
    const rhF = rhFingerByMidi?.[midi];
    const lhF = lhFingerByMidi?.[midi];
    const optF = optimalFingerByMidi.get(midi);

    if (hand === "both" && labelMode === "finger" && (rhF !== undefined || lhF !== undefined)) {
      return { top: rhF !== undefined ? String(rhF) : "", bottom: lhF !== undefined ? String(lhF) : "" };
    }
    if (step) {
      if (labelMode === "finger" && optF) {
        if (hand === "RH") return { top: String(optF.rh), bottom: "" };
        if (hand === "LH") return { top: "", bottom: String(optF.lh) };
        return { top: String(optF.rh), bottom: String(optF.lh) };
      }
      const txt = labelFor(step, labelMode, hand);
      return { top: hand !== "LH" ? txt : "", bottom: hand === "LH" ? txt : "" };
    }
    if (isRH && labelMode === "finger" && rhF !== undefined) return { top: String(rhF), bottom: "" };
    if (isLH && labelMode === "finger" && lhF !== undefined) return { top: "", bottom: String(lhF) };
    if (isRH) return { top: "RH", bottom: "" };
    if (isLH) return { top: "", bottom: "LH" };
    return { top: "", bottom: "" };
  };

  const renderWhite = (midi: number) => {
    const step = stepByMidi.get(midi);
    const isActive =
      activeMidi === midi ||
      (hand === "both" && (activeRhMidi === midi || activeLhMidi === midi));
    const isSelected = selectionSet.has(midi);
    const isLH = lhSet.has(midi);
    const isRH = rhSet.has(midi);
    const isGuide = guideSet.has(midi);
    const isC = midi % 12 === 0;
    const noteName = NOTE_NAMES[midi % 12];

    let base = "bg-white text-slate-500 border-slate-300 hover:bg-slate-100";
    if (step) base = `${highlightColor(hand)} border-slate-400`;
    if (isLH) base = "bg-violet-600 text-white border-violet-700";
    if (isRH) base = "bg-blue-600 text-white border-blue-700";
    if (isLH && isRH) base = "bg-indigo-600 text-white border-indigo-700";
    if (isSelected) base = "bg-emerald-500 text-white border-emerald-600";
    if (isGuide && !isSelected) base = `${base} ring-2 ring-inset ring-amber-400`;
    if (isActive) base = "bg-amber-400 text-slate-900 border-amber-500 ring-2 ring-amber-300";

    const badges = resolveKeyBadges(midi, step);
    const hasBadge = Boolean(badges.top || badges.bottom);
    const showNoteName = isC || (step && labelMode !== "note") || isLH || isRH;

    return (
      <button
        key={midi}
        type="button"
        ref={(el) => registerKey(midi, el)}
        aria-label={`${noteName}${Math.floor(midi / 12) - 1}`}
        onClick={() => {
          onKeyClick?.(midi);
          if (selectionMode) toggleSelection(midi);
        }}
        style={{ width: `${whiteWidthPct}%`, height: WHITE_HEIGHT }}
        className={`relative shrink-0 flex flex-col justify-end items-center pb-2 border-r transition-colors cursor-pointer ${base}`}
      >
        {badges.top && (
          <span
            className={`pointer-events-none text-[11px] font-bold leading-none mb-0.5 ${
              isActive ? "text-slate-900" : step || isSelected || isRH || isLH ? "text-white" : "text-blue-700"
            }`}
          >
            {badges.top}
          </span>
        )}
        {badges.bottom && (
          <span
            className={`pointer-events-none text-[11px] font-bold leading-none mb-0.5 ${
              isActive ? "text-slate-900" : step || isSelected || isRH || isLH ? "text-white/95" : "text-violet-700"
            }`}
          >
            {badges.bottom}
          </span>
        )}
        {showNoteName && !hasBadge && (
          <span className="pointer-events-none text-[10px] font-medium opacity-70">{noteName}</span>
        )}
        {showNoteName && hasBadge && (labelMode === "note" || isLH || isRH) && (
          <span className="pointer-events-none text-[9px] opacity-80">{noteName}</span>
        )}
      </button>
    );
  };

  const renderBlack = (bk: BlackKey) => {
    const { midi, afterWhiteIdx } = bk;
    const step = stepByMidi.get(midi);
    const isActive =
      activeMidi === midi ||
      (hand === "both" && (activeRhMidi === midi || activeLhMidi === midi));
    const isSelected = selectionSet.has(midi);
    const isLH = lhSet.has(midi);
    const isRH = rhSet.has(midi);
    const isGuide = guideSet.has(midi);
    const noteName = NOTE_NAMES[midi % 12];

    let base = "bg-slate-900 text-slate-300 hover:bg-slate-700 border-slate-700";
    if (step) base = `${highlightColor(hand)} border-slate-950`;
    if (isLH) base = "bg-violet-600 text-white border-violet-800";
    if (isRH) base = "bg-blue-600 text-white border-blue-800";
    if (isLH && isRH) base = "bg-indigo-600 text-white border-indigo-800";
    if (isSelected) base = "bg-emerald-500 text-white border-emerald-600";
    if (isGuide && !isSelected) base = `${base} ring-2 ring-inset ring-amber-400`;
    if (isActive) base = "bg-amber-400 text-slate-900 border-amber-500 ring-2 ring-amber-300";

    const badges = resolveKeyBadges(midi, step);
    const style: CSSProperties = {
      left: `${(afterWhiteIdx + BLACK_OFFSET_PCT) * whiteWidthPct}%`,
      width: `${BLACK_WIDTH_PCT * whiteWidthPct}%`,
      height: BLACK_HEIGHT,
    };

    return (
      <button
        key={midi}
        type="button"
        ref={(el) => registerKey(midi, el)}
        aria-label={`${noteName}${Math.floor(midi / 12) - 1}`}
        onClick={() => {
          onKeyClick?.(midi);
          if (selectionMode) toggleSelection(midi);
        }}
        style={style}
        className={`absolute top-0 z-10 rounded-b-md border flex flex-col justify-end items-center pb-1.5 transition-colors cursor-pointer ${base}`}
      >
        {badges.top && (
          <span
            className={`pointer-events-none text-[10px] font-bold leading-none ${
              isActive ? "text-slate-900" : step || isSelected || isRH || isLH ? "text-white" : "text-slate-200"
            }`}
          >
            {badges.top}
          </span>
        )}
        {badges.bottom && (
          <span
            className={`pointer-events-none text-[10px] font-bold leading-none mt-0.5 ${
              isActive ? "text-slate-900" : step || isSelected || isRH || isLH ? "text-white/95" : "text-violet-200"
            }`}
          >
            {badges.bottom}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={`flex flex-col gap-2.5 w-full max-w-full ${className}`}>
      {showFocusToggle && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-xs">
          <span className="font-mono text-[11px] text-slate-300">
            Rango visible:{" "}
            <strong className="text-white font-semibold">{windowLabel || "C3–C6"}</strong>
          </span>
          <button
            type="button"
            onClick={() => setFocused((v) => !v)}
            className="shrink-0 whitespace-nowrap px-3 py-1 rounded-md border border-slate-600 bg-slate-800 text-[11px] font-semibold text-white hover:bg-slate-700 cursor-pointer transition-colors"
          >
            {focused ? "Ver 88 teclas" : "Vista focalizada (3 octavas)"}
          </button>
        </div>
      )}

      {showMinimap && !focused && (
        <div className="relative h-7 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden">
          {octaveBlocks.map((block) => {
            const leftPct = (block.startWhiteIdx / whites.length) * 100;
            const widthPct = (block.whiteCount / whites.length) * 100;
            const active = isOctaveActive(block.minMidi, block.maxMidi);
            return (
              <button
                key={block.label}
                type="button"
                onClick={() => scrollToMidi(block.targetMidi)}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className={`absolute inset-y-0 flex items-center justify-center text-[10px] font-semibold border-r border-slate-700 last:border-r-0 transition-colors cursor-pointer ${
                  active
                    ? "bg-accent text-white"
                    : "bg-transparent text-slate-400 hover:bg-slate-700 hover:text-white"
                }`}
                title={`Ir a ${block.label}`}
              >
                {block.label}
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={scrollContainerRef}
        className="w-full overflow-x-auto pb-2 select-none max-w-full"
        style={{ scrollbarWidth: "thin" }}
      >
        <div
          className="relative flex"
          style={{
            minWidth: focused ? `${Math.max(520, whites.length * 30)}px` : `${whites.length * 17}px`,
            height: WHITE_HEIGHT,
          }}
        >
          {whites.map(renderWhite)}
          {blacks.map(renderBlack)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
          MD (RH)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-violet-500" />
          MI (LH)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
          Ambas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
          Paso activo
        </span>
        {selectionMode && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
            Seleccionada
          </span>
        )}
        {selectionMode && (
          <span className="ml-auto font-mono font-semibold text-emerald-600 dark:text-emerald-400">
            {selection.length} seleccionada{selection.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </div>
  );
}

export default Piano88;