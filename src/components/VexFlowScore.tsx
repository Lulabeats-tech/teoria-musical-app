import { useEffect, useRef, useState } from "react";
import { Accidental, Beam, Formatter, Renderer, Stave, StaveNote, Voice } from "vexflow";
import { sanitizeMidisForProfile } from "../lib/InstrumentRangeValidator";

export interface VexScoreEvent {
  midis: number[];
  duration?: "w" | "h" | "q" | "8" | "16";
  label?: string;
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
      // Wait for container to become visible with valid width via ResizeObserver
      return;
    }

    const cleanupHandlers: Array<{ el: SVGGElement; fn: () => void }> = [];
    const noteSpacing = events.length > 10 ? 48 : events.length > 6 ? 62 : 76;
    const width = Math.max(360, events.length * noteSpacing + 128);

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
      renderer.resize(width, height);
      const context = renderer.getContext();
      context.setFillStyle("#1F2421");
      context.setStrokeStyle("#1F2421");

      const staveY = Math.max(12, Math.floor((height - 96) / 2));
      const stave = new Stave(12, staveY, width - 24);
      stave.addClef(clef);
      if (effectiveKeySignature && effectiveKeySignature !== "C") {
        try {
          stave.addKeySignature(effectiveKeySignature);
        } catch {
          // ignore invalid key signature
        }
      }
      if (timeSignature) {
        try {
          stave.addTimeSignature(timeSignature);
        } catch {
          // ignore invalid time signature
        }
      }
      stave.setContext(context).draw();

      const staveNotes = events.map((ev, idx) => {
        const dur = ev.duration ?? "8";
        const baseMidis = sanitizeMidisForProfile(
          ev.midis,
          clef === "bass" ? "bass" : "piano",
          clef === "bass" ? 48 : 60
        );
        const safeTranspose = Number.isFinite(transposeSemitones) ? transposeSemitones : 0;
        const displayMidis =
          safeTranspose !== 0 ? baseMidis.map((m) => m + safeTranspose) : baseMidis;
        const converted = displayMidis.map((m) =>
          midiToVexKeyWithKeySig(m, useFlats, keyAccByLetter)
        );
        const note = new StaveNote({
          clef,
          keys: converted.map((c) => c.key),
          duration: dur
        });

        converted.forEach((c, ki) => {
          if (c.accidental) {
            note.addModifier(new Accidental(c.accidental), ki);
          }
        });

        if (idx === activeIndex) {
          note.setStyle({ fillStyle: "#1E3A8A", strokeStyle: "#1E3A8A" });
          note.setStemStyle({ strokeStyle: "#1E3A8A" });
        }

        return note;
      });

      const totalBeats = events.reduce(
        (sum, ev) => sum + durationToBeats(ev.duration ?? "8"),
        0
      );
      const voice = new Voice({
        numBeats: Math.max(1, Math.ceil(totalBeats)),
        beatValue: 4
      }).setStrict(false);
      voice.addTickables(staveNotes);

      const beams: Beam[] = [];
      if (beamSize >= 2) {
        for (let i = 0; i < staveNotes.length; i += beamSize) {
          const chunk = staveNotes.slice(i, i + beamSize);
          const allBeamable = chunk.every((_, ci) => {
            const d = events[i + ci]?.duration ?? "8";
            return d === "8" || d === "16";
          });
          if (chunk.length >= 2 && allBeamable) {
            beams.push(new Beam(chunk));
          }
        }
      } else {
        const auto = Beam.generateBeams(staveNotes);
        beams.push(...auto);
      }

      new Formatter().joinVoices([voice]).format([voice], Math.max(220, width - 132));
      voice.draw(context, stave);
      beams.forEach((b) => b.setContext(context).draw());

      // Draw vertical highlight cursor behind the active notehead
      const svg = el.querySelector("svg");
      if (svg && activeIndex >= 0 && staveNotes[activeIndex]) {
        const activeNote = staveNotes[activeIndex];
        const centerX = activeNote.getAbsoluteX() + 5;
        const rectW = 24;
        const rectX = centerX - rectW / 2;
        const topY = Math.max(4, stave.getYForLine(0) - 18);
        const bottomY = Math.min(height - 24, stave.getYForLine(4) + 22);
        const svgNS = "http://www.w3.org/2000/svg";

        const cursorGroup = document.createElementNS(svgNS, "g");
        cursorGroup.setAttribute("class", "vf-active-cursor");

        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", String(rectX));
        rect.setAttribute("y", String(topY));
        rect.setAttribute("width", String(rectW));
        rect.setAttribute("height", String(Math.max(36, bottomY - topY)));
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

      // Draw optional compact labels below each notehead
      context.save();
      context.setFont("Inter, sans-serif", 10, "600");
      staveNotes.forEach((sn, idx) => {
        const label = events[idx]?.label;
        if (!label) return;
        const x = sn.getAbsoluteX() + 4;
        context.setFillStyle(idx === activeIndex ? "#1E3A8A" : "#64748B");
        context.fillText(label, x - label.length * 2.6, height - 10);
      });
      context.restore();

      // Attach click handlers cleanly returning sanitized ORIGINAL CONCERT PITCH midis
      if (onNoteClick && svg) {
        const noteEls = svg.querySelectorAll(".vf-stavenote");
        noteEls.forEach((node, idx) => {
          if (!events[idx]) return;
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
