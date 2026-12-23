// src/components/Piano88.tsx

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { PianoStep } from "../lib/pianoEngine";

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
  onKeyClick?: (midi: number) => void;
  onSelectionChange?: (midis: number[]) => void;
  autoScroll?: boolean;
  showMinimap?: boolean;
  className?: string;
}

const MIN_MIDI = 21;
const MAX_MIDI = 108;
const WHITE_KEY_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const WHITE_HEIGHT = 168;
const BLACK_HEIGHT = 104;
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

function highlightColor(step: PianoStep, hand: HandDisplay): string {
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
  onKeyClick,
  onSelectionChange,
  autoScroll = true,
  showMinimap = true,
  className = "",
}: Piano88Props) {
  const { whites, blacks } = useMemo(buildKeyboard, []);
  const whiteWidthPct = 100 / whites.length;

  const [internalSel, setInternalSel] = useState<number[]>([]);
  const isControlledSel = selectedMidis !== undefined;
  const selection = isControlledSel ? selectedMidis : internalSel;
  const selectionSet = useMemo(() => new Set(selection), [selection]);
  const lhSet = useMemo(() => new Set(lhMidis ?? []), [lhMidis]);
  const rhSet = useMemo(() => new Set(rhMidis ?? []), [rhMidis]);
  const guideSet = useMemo(() => new Set(guideMidis ?? []), [guideMidis]);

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
      blocks.push({
        label: "A0",
        startWhiteIdx: a0Idx,
        whiteCount: 2,
        targetMidi: 21,
        minMidi: 21,
        maxMidi: 23,
      });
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
      blocks.push({
        label: "C8",
        startWhiteIdx: c8Idx,
        whiteCount: 1,
        targetMidi: 108,
        minMidi: 108,
        maxMidi: 108,
      });
    }
    return blocks;
  }, [whites]);

  const scrollToMidi = (midi: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    let idx = whites.indexOf(midi);
    if (idx === -1) {
      for (let back = 1; back <= 2; back++) {
        const candidate = midi - back;
        const candidateIdx = whites.indexOf(candidate);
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

  const renderWhite = (midi: number, _idx: number) => {
    const step = stepByMidi.get(midi);
    const isActive = activeMidi === midi;
    const isSelected = selectionSet.has(midi);
    const isLH = lhSet.has(midi);
    const isRH = rhSet.has(midi);
    const isGuide = guideSet.has(midi);
    const isC = midi % 12 === 0;
    const pc = midi % 12;
    const noteName = NOTE_NAMES[pc];

    let base = "bg-white text-slate-500 border-slate-300 hover:bg-slate-100";
    if (step) base = `${highlightColor(step, hand)} border-slate-400`;
    if (isLH) base = "bg-violet-600 text-white border-violet-700";
    if (isRH) base = "bg-blue-600 text-white border-blue-700";
    if (isSelected) base = "bg-emerald-500 text-white border-emerald-600";
    if (isGuide && !isSelected) base = `${base} ring-2 ring-inset ring-amber-400`;
    if (isActive) base = "bg-amber-400 text-slate-900 border-amber-500 ring-2 ring-amber-300";

    const label = step ? labelFor(step, labelMode, hand) : isLH ? "LH" : isRH ? "RH" : "";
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
        {label && (
          <span
            className={`pointer-events-none text-[11px] font-bold leading-none mb-1 ${
              isActive ? "text-slate-900" : step || isSelected || isLH || isRH ? "text-white" : "text-slate-700"
            }`}
          >
            {label}
          </span>
        )}
        {showNoteName && !label && (
          <span className="pointer-events-none text-[10px] font-medium opacity-70">
            {noteName}
          </span>
        )}
        {showNoteName && label && (labelMode === "note" || isLH || isRH) && (
          <span className="pointer-events-none text-[9px] opacity-80">{noteName}</span>
        )}
      </button>
    );
  };

  const renderBlack = (bk: BlackKey) => {
    const { midi, afterWhiteIdx } = bk;
    const step = stepByMidi.get(midi);
    const isActive = activeMidi === midi;
    const isSelected = selectionSet.has(midi);
    const isLH = lhSet.has(midi);
    const isRH = rhSet.has(midi);
    const isGuide = guideSet.has(midi);
    const pc = midi % 12;
    const noteName = NOTE_NAMES[pc];

    let base = "bg-slate-900 text-slate-300 hover:bg-slate-700 border-slate-700";
    if (step) base = `${highlightColor(step, hand)} border-slate-950`;
    if (isLH) base = "bg-violet-600 text-white border-violet-800";
    if (isRH) base = "bg-blue-600 text-white border-blue-800";
    if (isSelected) base = "bg-emerald-500 text-white border-emerald-600";
    if (isGuide && !isSelected) base = `${base} ring-2 ring-inset ring-amber-400`;
    if (isActive) base = "bg-amber-400 text-slate-900 border-amber-500 ring-2 ring-amber-300";

    const label = step ? labelFor(step, labelMode, hand) : isLH ? "LH" : isRH ? "RH" : "";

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
        className={`absolute top-0 z-10 rounded-b-md border flex flex-col justify-end items-center pb-2 transition-colors cursor-pointer ${base}`}
      >
        {label && (
          <span
            className={`pointer-events-none text-[10px] font-bold leading-none ${
              isActive ? "text-slate-900" : step || isSelected || isLH || isRH ? "text-white" : "text-slate-300"
            }`}
          >
            {label}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={`flex flex-col gap-2.5 w-full max-w-full ${className}`}>
      {showMinimap && (
        <div className="relative h-7 rounded-lg bg-subtle border border-line overflow-hidden">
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
                className={`absolute inset-y-0 flex items-center justify-center text-[10px] font-semibold border-r border-line last:border-r-0 transition-colors cursor-pointer ${
                  active
                    ? "bg-accent text-white"
                    : "bg-transparent text-muted hover:bg-surface/80 hover:text-ink"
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
            minWidth: `${whites.length * 16}px`,
            height: WHITE_HEIGHT,
          }}
        >
          {whites.map((midi, idx) => renderWhite(midi, idx))}
          {blacks.map(renderBlack)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
          RH
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-violet-500" />
          LH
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
          <span className="ml-auto font-mono font-semibold text-emerald-700">
            {selection.length} seleccionada{selection.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </div>
  );
}

export default Piano88;