import { useEffect, useRef, useState } from "react";
import { Accidental, Beam, Formatter, Renderer, Stave, StaveNote, Stem, TextBracket, Voice } from "vexflow";
import { sanitizeMidisForProfile } from "../lib/InstrumentRangeValidator";
import {
  computeHalfBarBeamGroups,
  detectOctaveBracket,
  durationToBeats as editorialDurationToBeats,
  getUniformStemDirection,
  padBarEventsToExactBeats,
} from "../lib/vexEditorialRules";

export interface VexScoreEvent {
  midis: number[];
  duration?: "w" | "h" | "q" | "8" | "16";
  label?: string;
  isRest?: boolean;
}

export interface WrittenKeyInfo {
  writtenRootPc: number;
  keySignature: string;
  preferFlats: boolean;
  /** Pitch class (0..11) -> human-readable written note name (e.g. "F♯", "B♭", "C") */
  noteLabels: string[];
  /** Pitch class (0..11) -> VexFlow key letter/accidental (e.g. { letter: "f", acc: "#" }) */
  pcSpelling: Array<{ letter: string; acc: "#" | "b" | "" }>;
  /** Map of diatonic letter ("c".."b") -> accidental imposed by the written key signature */
  keyAccByLetter: Record<string, "#" | "b">;
}

interface VexFlowScoreProps {
  events: VexScoreEvent[];
  clef?: "treble" | "bass";
  timeSignature?: string;
  keySignature?: string;
  concertRootPc?: number;
  transposeSemitones?: number;
  activeIndex?: number;
  title?: string;
  subtitle?: string;
  preferFlats?: boolean;
  beamSize?: number;
  height?: number;
  showClefToggle?: boolean;
  onClefChange?: (clef: "treble" | "bass") => void;
  onNoteClick?: (index: number, midis: number[]) => void;
}

const MAJOR_KEY_BY_PC: Record<number, { keySig: string; preferFlats: boolean }> = {
  0: { keySig: "C", preferFlats: true },
  1: { keySig: "Db", preferFlats: true },
  2: { keySig: "D", preferFlats: false },
  3: { keySig: "Eb", preferFlats: true },
  4: { keySig: "E", preferFlats: false },
  5: { keySig: "F", preferFlats: true },
  6: { keySig: "Gb", preferFlats: true },
  7: { keySig: "G", preferFlats: false },
  8: { keySig: "Ab", preferFlats: true },
  9: { keySig: "A", preferFlats: false },
  10: { keySig: "Bb", preferFlats: true },
  11: { keySig: "B", preferFlats: false }
};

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
  Gb: { b: "b", e: "b", a: "b", d: "b", g: "b", c: "b" }
};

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
  { letter: "b", acc: "" }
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
  { letter: "b", acc: "" }
];

const NATURAL_PC: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11
};

export function getWrittenKeyInfo(concertRootPc: number, transposeSemitones = 0): WrittenKeyInfo {
  const writtenRootPc = (((concertRootPc + transposeSemitones) % 12) + 12) % 12;
  const meta = MAJOR_KEY_BY_PC[writtenRootPc] ?? MAJOR_KEY_BY_PC[0];
  const baseSpelling = meta.preferFlats ? FLAT_SPELLING : SHARP_SPELLING;
  const keyAccByLetter = KEY_SIG_ACCIDENTALS[meta.keySig] ?? {};
  const pcSpelling = baseSpelling.map((s) => ({ letter: s.letter, acc: s.acc as "#" | "b" | "" }));
  const noteLabels = pcSpelling.map(
    (s) => `${s.letter.toUpperCase()}${s.acc === "#" ? "♯" : s.acc === "b" ? "♭" : ""}`
  );
  return {
    writtenRootPc,
    keySignature: meta.keySig,
    preferFlats: meta.preferFlats,
    noteLabels,
    pcSpelling,
    keyAccByLetter
  };
}

function resolveKeySignatureAccidentals(keySignature?: string, preferFlats = true): {
  keyAccByLetter: Record<string, "#" | "b">;
  useFlats: boolean;
} {
  if (!keySignature) {
    return { keyAccByLetter: {}, useFlats: preferFlats };
  }
  const normalized = keySignature.trim();
  const keyAccByLetter = KEY_SIG_ACCIDENTALS[normalized] ?? {};
  const hasSharps = Object.values(keyAccByLetter).includes("#");
  const hasFlats = Object.values(keyAccByLetter).includes("b");
  const useFlats = hasFlats ? true : hasSharps ? false : preferFlats;
  return { keyAccByLetter, useFlats };
}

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

  // Determine accidental modifier strictly relative to the active key signature
  const sigAcc = keyAccByLetter[spelling.letter];
  let accidental: string | null = null;

  if (Object.keys(keyAccByLetter).length === 0) {
    // No key signature: display explicit sharps/flats normally
    accidental = spelling.acc || null;
  } else if (spelling.acc === "") {
    // Natural note: only print natural sign if the key signature alters this letter
    if (sigAcc && NATURAL_PC[spelling.letter] === pc) {
      accidental = "n";
    }
  } else if (spelling.acc !== sigAcc) {
    // Chromatic sharp/flat not covered by key signature
    accidental = spelling.acc;
  }

  return { key: keyName, accidental };
}

function durationToBeats(dur: string): number {
  if (dur === "w") return 4;
  if (dur === "h") return 2;
  if (dur === "8") return 0.5;
  if (dur === "16") return 0.25;
  return 1;
}

export function VexFlowScore({
  events,
  clef = "treble",
  timeSignature,
  keySignature,
  concertRootPc,
  transposeSemitones = 0,
  activeIndex = -1,
  title,
  subtitle,
  preferFlats = true,
  beamSize = 0,
  height = 140,
  showClefToggle = false,
  onClefChange,
  onNoteClick
}: VexFlowScoreProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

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
  }, [events.length]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = "";
    if (!events || events.length === 0) return;

    const measuredWidth = Math.floor(el.parentElement?.clientWidth ?? el.clientWidth ?? containerWidth);
    if (measuredWidth <= 50) {
      return;
    }

    const cleanupHandlers: Array<{ el: SVGGElement; fn: () => void }> = [];
    const effectiveTimeSig = timeSignature ?? "4/4";
    const beatsPerBar = effectiveTimeSig.startsWith("3/")
      ? 3
      : effectiveTimeSig.startsWith("2/")
      ? 2
      : effectiveTimeSig.startsWith("6/")
      ? 3
      : 4;

    // Partition events strictly into real bars and pad the final partial bar to exact beatsPerBar
    const bars: Array<Array<{ ev: VexScoreEvent; globalIndex: number }>> = [];
    let curBar: Array<{ ev: VexScoreEvent; globalIndex: number }> = [];
    let curBeats = 0;
    for (let i = 0; i < events.length; i++) {
      const b = editorialDurationToBeats(events[i].duration ?? "8");
      if (curBar.length > 0 && curBeats + b > beatsPerBar + 1e-6) {
        bars.push(curBar);
        curBar = [];
        curBeats = 0;
      }
      curBar.push({ ev: events[i], globalIndex: i });
      curBeats += b;
    }
    if (curBar.length > 0) {
      const paddedBar = padBarEventsToExactBeats(
        curBar.map((item) => ({ ...item, duration: item.ev.duration ?? "8", isRest: item.ev.isRest })),
        beatsPerBar,
        (dur) => ({
          ev: { midis: [], duration: dur, isRest: true },
          globalIndex: -1,
          duration: dur,
          isRest: true,
        })
      );
      bars.push(paddedBar.map(({ ev, globalIndex }) => ({ ev, globalIndex })));
    }

    const barsPerSystem = bars.length <= 2 ? Math.max(1, bars.length) : 2;
    const numSystems = Math.max(1, Math.ceil(bars.length / barsPerSystem));
    const rowHeight = Math.max(158, height);
    const svgWidth = Math.max(540, Math.min(960, measuredWidth - 8));
    const svgHeight = numSystems * rowHeight + 12;
    const marginX = 16;
    const usableW = svgWidth - marginX * 2;

    const derivedKeyInfo =
      typeof concertRootPc === "number"
        ? getWrittenKeyInfo(concertRootPc, transposeSemitones)
        : null;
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

      const noteMetaByGlobalIndex = new Map<
        number,
        { note: StaveNote; labelY: number; sysTop: number; stave: Stave }
      >();

      for (let sysIdx = 0; sysIdx < numSystems; sysIdx++) {
        const sysBars = bars.slice(sysIdx * barsPerSystem, (sysIdx + 1) * barsPerSystem);
        const sysTop = sysIdx * rowHeight + 10;
        const staveY = sysTop + 14;
        const firstExtra = sysBars.length > 1 ? 62 : 0;
        const barBaseW = (usableW - firstExtra) / sysBars.length;
        let cursorX = marginX;

        sysBars.forEach((bar, colIdx) => {
          const isSystemStart = colIdx === 0;
          const isVeryFirst = sysIdx === 0 && colIdx === 0;
          const barW = barBaseW + (isSystemStart ? firstExtra : 0);

          const stave = new Stave(cursorX, staveY, barW);
          if (isSystemStart) {
            stave.addClef(clef);
            if (effectiveKeySignature && effectiveKeySignature !== "C") {
              try {
                stave.addKeySignature(effectiveKeySignature);
              } catch {
                // ignore invalid key signature
              }
            }
          }
          if (isVeryFirst && effectiveTimeSig) {
            try {
              stave.addTimeSignature(effectiveTimeSig);
            } catch {
              // ignore invalid time signature
            }
          }
          stave.setContext(context).draw();

          const displayMidisPerNote: number[][] = [];
          const staveNotes = bar.map(({ ev, globalIndex }) => {
            const dur = ev.duration ?? "8";
            if (ev.isRest) {
              displayMidisPerNote.push([]);
              return new StaveNote({
                clef,
                keys: [clef === "bass" ? "d/3" : "b/4"],
                duration: `${dur}r`,
              });
            }
            const baseMidis = sanitizeMidisForProfile(
              ev.midis,
              clef === "bass" ? "bass" : "piano",
              clef === "bass" ? 48 : 60
            );
            const safeTranspose = Number.isFinite(transposeSemitones) ? transposeSemitones : 0;
            const displayMidis =
              safeTranspose !== 0 ? baseMidis.map((m) => m + safeTranspose) : baseMidis;
            displayMidisPerNote.push(displayMidis);
            const converted = displayMidis.map((m) =>
              midiToVexKeyWithKeySig(m, useFlats, keyAccByLetter)
            );
            const stemDir = getUniformStemDirection(displayMidis, clef);
            const note = new StaveNote({
              clef,
              keys: converted.map((c) => c.key),
              duration: dur,
              autoStem: false,
              ...(dur !== "w" ? { stemDirection: stemDir === -1 ? Stem.DOWN : Stem.UP } : {}),
            });
            converted.forEach((c, ki) => {
              if (c.accidental) note.addModifier(new Accidental(c.accidental), ki);
            });
            if (globalIndex >= 0 && globalIndex === activeIndex) {
              note.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
              note.setStemStyle({ strokeStyle: "#1E3A8A" });
            }
            if (globalIndex >= 0) {
              noteMetaByGlobalIndex.set(globalIndex, {
                note,
                labelY: sysTop + rowHeight - 24,
                sysTop,
                stave,
              });
            }
            return note;
          });

          const barBeats = bar.reduce(
            (sum, item) => sum + durationToBeats(item.ev.duration ?? "8"),
            0
          );
          const voice = new Voice({
            numBeats: Math.max(beatsPerBar, Math.ceil(barBeats)),
            beatValue: 4,
          }).setStrict(false);
          voice.addTickables(staveNotes);

          // Strict half-bar editorial beaming (max 4 eighths per beam, uniform stem direction)
          const beamGroups = computeHalfBarBeamGroups(
            bar.map((item) => item.ev.duration ?? "8"),
            bar.map((item) => Boolean(item.ev.isRest)),
            beatsPerBar,
            beamSize
          );
          const beams: Beam[] = beamGroups.map((indices) => {
            const chunkMidis = indices.flatMap((idx) => displayMidisPerNote[idx] ?? []);
            const dir = getUniformStemDirection(chunkMidis, clef) === -1 ? Stem.DOWN : Stem.UP;
            const chunkNotes = indices.map((idx) => {
              staveNotes[idx].setStemDirection(dir);
              return staveNotes[idx];
            });
            return new Beam(chunkNotes);
          });

          const formatW = Math.max(80, barW - (stave.getNoteStartX() - cursorX) - 18);
          new Formatter().joinVoices([voice]).format([voice], formatW);
          voice.draw(context, stave);
          beams.forEach((b) => b.setContext(context).draw());

          // Editorial 8va / 8vb bracket when notes exceed >2 ledger lines
          const allBarMidis = displayMidisPerNote.flat();
          const octBracket = detectOctaveBracket(allBarMidis, clef);
          if (octBracket && staveNotes.length > 0) {
            const bracket = new TextBracket({
              start: staveNotes[0],
              stop: staveNotes[staveNotes.length - 1],
              text: octBracket,
              superscript: "",
              position: octBracket === "8va" ? TextBracket.Position.TOP : TextBracket.Position.BOTTOM,
            });
            bracket.setFont({ family: "Inter, sans-serif", size: 10, weight: "700" });
            bracket.setContext(context).draw();
          }

          cursorX += barW;
        });
      }

      // Draw vertical highlight cursor behind active notehead
      const svg = el.querySelector("svg");
      if (svg && activeIndex >= 0) {
        const activeMeta = noteMetaByGlobalIndex.get(activeIndex);
        if (activeMeta) {
          const centerX = activeMeta.note.getAbsoluteX() + 5;
          const rectW = 24;
          const rectX = centerX - rectW / 2;
          const topY = Math.max(4, activeMeta.stave.getYForLine(0) - 18);
          const bottomY = activeMeta.stave.getYForLine(4) + 22;
          const svgNS = "http://www.w3.org/2000/svg";

          const cursorGroup = document.createElementNS(svgNS, "g");
          cursorGroup.setAttribute("class", "vf-active-cursor");

          const rect = document.createElementNS(svgNS, "rect");
          rect.setAttribute("x", String(rectX));
          rect.setAttribute("y", String(topY));
          rect.setAttribute("width", String(rectW));
          rect.setAttribute("height", String(Math.max(40, bottomY - topY)));
          rect.setAttribute("rx", "6");
          rect.setAttribute("fill", "rgba(30, 58, 138, 0.12)");
          rect.setAttribute("stroke", "rgba(30, 58, 138, 0.38)");
          rect.setAttribute("stroke-width", "1.2");
          cursorGroup.appendChild(rect);

          const cap = document.createElementNS(svgNS, "rect");
          cap.setAttribute("x", String(rectX + 4));
          cap.setAttribute("y", String(topY - 2));
          cap.setAttribute("width", String(rectW - 8));
          cap.setAttribute("height", "3.5");
          cap.setAttribute("rx", "2");
          cap.setAttribute("fill", "#1E3A8A");
          cursorGroup.appendChild(cap);

          svg.insertBefore(cursorGroup, svg.firstChild);
        }
      }

      // Draw compact labels below each bar row with horizontal collision stagger
      context.save();
      context.setFont("Inter, sans-serif", 10, "600");
      const lastRightByRow = new Map<number, number>();
      const lastStagByRow = new Map<number, boolean>();
      noteMetaByGlobalIndex.forEach((meta, idx) => {
        const rawLabel = (events[idx]?.label ?? "").trim();
        if (!rawLabel) return;
        const label = rawLabel.length > 12 ? `${rawLabel.slice(0, 11)}…` : rawLabel;
        const centerX = meta.note.getAbsoluteX() + 4;
        const estW = Math.max(14, label.length * 6);
        const startX = Math.max(marginX, centerX - estW / 2);
        const rowKey = Math.round(meta.sysTop);
        const prevRight = lastRightByRow.get(rowKey) ?? -Infinity;
        const prevStag = lastStagByRow.get(rowKey) ?? false;
        const collides = startX < prevRight + 4;
        const useStag = collides && !prevStag;
        const drawY = useStag ? meta.labelY + 12 : meta.labelY;
        context.setFillStyle(idx === activeIndex ? "#1E3A8A" : "#475569");
        context.fillText(label, startX, drawY);
        lastRightByRow.set(rowKey, startX + estW);
        lastStagByRow.set(rowKey, useStag);
      });
      context.restore();

      // Attach click handlers returning sanitized ORIGINAL CONCERT PITCH midis
      if (onNoteClick && svg) {
        const noteEls = svg.querySelectorAll(".vf-stavenote");
        noteEls.forEach((node, idx) => {
          if (!events[idx] || events[idx].isRest) return;
          const g = node as SVGGElement;
          g.style.cursor = "pointer";
          const fn = () => {
            const safe = sanitizeMidisForProfile(events[idx].midis, undefined, 60);
            onNoteClick(idx, safe);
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
    events,
    clef,
    timeSignature,
    keySignature,
    concertRootPc,
    transposeSemitones,
    activeIndex,
    preferFlats,
    beamSize,
    height,
    onNoteClick,
    containerWidth
  ]);

  const hasHeader = Boolean(title || subtitle || showClefToggle || onClefChange);

  return (
    <div className="bg-surface border border-line rounded-xl p-3 w-full max-w-full overflow-x-auto">
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
          <div className="min-w-0">
            {title && <p className="text-xs font-semibold text-ink">{title}</p>}
            {subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}
          </div>
          {(showClefToggle || onClefChange) && (
            <div
              className="flex items-center gap-1 p-0.5 bg-subtle rounded-md shrink-0"
              role="group"
              aria-label="Clave del pentagrama"
            >
              {(["treble", "bass"] as const).map((c) => {
                const active = clef === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onClefChange?.(c)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {c === "treble" ? "𝄞 Sol" : "𝄢 Fa"}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      {!events || events.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted">
          Sin notas para graficar en este patrón.
        </div>
      ) : (
        <div ref={containerRef} className="min-w-fit flex items-center" />
      )}
    </div>
  );
}
